// Custom Tool endpoint: search_flights
//
// Called by Lyzr from the flight-finder managed agent. v1 returns mocked
// flight options shaped by a distance-band heuristic. Real flight pricing
// (Duffel etc.) plugs in by swapping the mock body for a live API call —
// the route signature stays the same.

import { NextResponse, type NextRequest } from 'next/server';
import { verifyLyzrCall } from '@/lib/tools/auth';
import {
  searchFlightsMock,
  type FlightSearchInput,
} from '@/lib/tools/mockFlights';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!verifyLyzrCall(req)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  let body: Partial<FlightSearchInput>;
  try {
    body = (await req.json()) as Partial<FlightSearchInput>;
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const { origin, destination, depart_date } = body;
  if (!origin || !destination || !depart_date) {
    return NextResponse.json(
      {
        error: 'missing_required_fields',
        required: ['origin', 'destination', 'depart_date'],
        received: body,
      },
      { status: 400 },
    );
  }

  const result = searchFlightsMock({
    origin,
    destination,
    depart_date,
    return_date: body.return_date,
    passengers: body.passengers,
    cabin: body.cabin,
  });

  return NextResponse.json(result);
}
