import { NextResponse } from "next/server";
import { resolveCheckpoint } from "@/lib/runEngine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const runId = params.id;
  let body: { approved?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const ok = resolveCheckpoint(runId, { approved: body?.approved === true });
  if (!ok) {
    return NextResponse.json(
      { error: "No pending checkpoint for this run" },
      { status: 404 }
    );
  }
  return NextResponse.json({ ok: true });
}
