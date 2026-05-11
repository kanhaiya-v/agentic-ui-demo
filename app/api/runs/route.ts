import { NextResponse } from "next/server";
import { startRun } from "@/lib/runEngine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: { intent?: { topic?: string } };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const topic = body?.intent?.topic;
  if (!topic) {
    return NextResponse.json(
      { error: "intent.topic is required" },
      { status: 400 }
    );
  }
  const runId = `run_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  startRun(runId, { topic });
  return NextResponse.json({ runId });
}
