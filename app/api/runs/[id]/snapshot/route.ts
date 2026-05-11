import { NextResponse } from "next/server";
import { getSnapshot } from "@/lib/runEngine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const snapshot = getSnapshot(params.id);
  if (!snapshot) {
    return NextResponse.json({ error: "Run not found" }, { status: 404 });
  }
  return NextResponse.json(snapshot);
}
