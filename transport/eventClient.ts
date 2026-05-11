// SSE client with reconnect-from-sequence semantics.
//
// Tracks the highest event.sequence we've seen. When the connection drops,
// it reconnects with ?fromSeq={lastSeq+1} so the server can replay anything
// we missed. The reducer is idempotent on out-of-order or duplicate events
// because we drop any event whose sequence is <= our high water mark.

import { AgentEvent } from "@/lib/events";

type EventHandler = (event: AgentEvent<Record<string, unknown>>) => void;

export class EventClient {
  private runId: string;
  private onEvent: EventHandler;
  private lastSeq = 0;
  private es: EventSource | null = null;
  private closed = false;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(runId: string, onEvent: EventHandler) {
    this.runId = runId;
    this.onEvent = onEvent;
  }

  connect(): void {
    if (this.closed) return;
    const fromSeq = this.lastSeq;
    const url = `/api/runs/${this.runId}/events?fromSeq=${fromSeq}`;
    this.es = new EventSource(url);

    this.es.onmessage = (msg) => {
      try {
        const event = JSON.parse(msg.data) as AgentEvent<
          Record<string, unknown>
        >;
        // Drop duplicates that might arrive after a reconnect race
        if (event.sequence <= this.lastSeq) return;
        this.lastSeq = event.sequence;
        this.onEvent(event);
      } catch (e) {
        console.error("Bad event payload:", e);
      }
    };

    this.es.onerror = () => {
      // EventSource auto-reconnects, but we want explicit control so we can
      // request a backlog from our last sequence on reconnection.
      if (this.es) this.es.close();
      this.es = null;
      if (!this.closed) {
        this.retryTimer = setTimeout(() => this.connect(), 1000);
      }
    };
  }

  close(): void {
    this.closed = true;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    if (this.es) this.es.close();
  }
}
