// SSE endpoint. Replays any backlog from ?fromSeq=N, then streams new events
// as they're emitted. Heartbeats keep proxies from closing the connection.
//
// We return a Response whose body is a ReadableStream. When the client
// disconnects, the stream's `cancel` callback unsubscribes us from the bus.

import { getEvents, subscribe } from "@/lib/runEngine";
import { AgentEvent } from "@/lib/events";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const encoder = new TextEncoder();

function sseChunk(event: AgentEvent) {
  return encoder.encode(`data: ${JSON.stringify(event)}\n\n`);
}

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const runId = params.id;
  const { searchParams } = new URL(req.url);
  const fromSeq = parseInt(searchParams.get("fromSeq") ?? "0", 10) || 0;

  let unsubscribe: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;
  let closed = false;

  const stream = new ReadableStream({
    start(controller) {
      const safeEnqueue = (chunk: Uint8Array) => {
        if (closed) return;
        try {
          controller.enqueue(chunk);
        } catch {
          // Stream already closed.
        }
      };

      // 1. Replay backlog
      const backlog = getEvents(runId, fromSeq);
      for (const event of backlog) safeEnqueue(sseChunk(event));

      // 2. Subscribe for new events
      unsubscribe = subscribe(runId, (event) => safeEnqueue(sseChunk(event)));

      // 3. Heartbeat so proxies don't close the connection
      heartbeat = setInterval(() => {
        safeEnqueue(encoder.encode(": heartbeat\n\n"));
      }, 15000);

      // Abort signal cleanup
      req.signal.addEventListener("abort", () => {
        closed = true;
        if (unsubscribe) unsubscribe();
        if (heartbeat) clearInterval(heartbeat);
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
    cancel() {
      closed = true;
      if (unsubscribe) unsubscribe();
      if (heartbeat) clearInterval(heartbeat);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
