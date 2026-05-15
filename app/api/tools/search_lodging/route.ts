// Custom Tool endpoint: search_lodging
//
// Called by Lyzr from the lodging-curator managed agent. v1 returns mocked
// lodging shaped by a hand-curated catalog plus generic fallback for unknown
// destinations. Same swap-in pattern as search_flights when we plug a real
// API later.

import { NextResponse, type NextRequest } from "next/server";
import { verifyLyzrCall } from "@/lib/tools/auth";
import { searchLodgingMock, type LodgingSearchInput } from "@/lib/tools/mockLodging";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!verifyLyzrCall(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: Partial<LodgingSearchInput>;
  try {
    body = (await req.json()) as Partial<LodgingSearchInput>;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const { destination, check_in, check_out } = body;
  if (!destination || !check_in || !check_out) {
    return NextResponse.json(
      {
        error: "missing_required_fields",
        required: ["destination", "check_in", "check_out"],
        received: body,
      },
      { status: 400 },
    );
  }

  const result = searchLodgingMock({
    destination,
    check_in,
    check_out,
    guests: body.guests,
    price_band: body.price_band,
    neighborhoods: body.neighborhoods,
  });

  return NextResponse.json(result);
}
