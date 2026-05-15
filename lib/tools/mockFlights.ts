// Mock flight data generator for the search_flights Custom Tool.
//
// v1 returns plausible-looking flight options shaped by the route's rough
// distance band. Real flight pricing will be swapped in via Duffel later;
// the agent prompt and Lyzr tool registration won't need to change.

export interface FlightLeg {
  depart: string; // ISO datetime
  arrive: string; // ISO datetime
  airline: string;
  duration_minutes: number;
  from: string;
  to: string;
}

export interface FlightOption {
  id: string;
  stops: number;
  outbound: FlightLeg;
  return: FlightLeg | null;
  price_per_person: number;
  total_price: number;
  currency: "USD";
  airlines: string[];
  duration_minutes: number;
  layover_cities?: string[];
  booking_url: string;
  estimate: true;
}

/** Crude distance band based on common-route heuristics. */
type DistanceBand = "domestic" | "short_haul" | "medium_haul" | "long_haul";

const LONG_HAUL_PAIRS = new Set([
  "SFO-HND", "SFO-NRT", "SFO-LHR", "SFO-CDG", "SFO-FRA", "SFO-SIN", "SFO-HKG",
  "LAX-HND", "LAX-NRT", "LAX-ICN", "LAX-SYD", "LAX-LHR",
  "JFK-LHR", "JFK-CDG", "JFK-FRA", "JFK-FCO", "JFK-MAD", "JFK-NRT",
  "EWR-LHR", "EWR-CDG",
]);

const SHORT_HAUL_PAIRS = new Set([
  "SFO-LAX", "SFO-SEA", "SFO-LAS", "SFO-PDX",
  "JFK-BOS", "JFK-DCA", "JFK-MIA",
  "LHR-CDG", "LHR-AMS", "LHR-FCO",
  "BCN-MAD",
]);

function bandFor(origin: string, destination: string): DistanceBand {
  const a = origin.toUpperCase();
  const b = destination.toUpperCase();
  const fwd = `${a}-${b}`;
  const rev = `${b}-${a}`;
  if (LONG_HAUL_PAIRS.has(fwd) || LONG_HAUL_PAIRS.has(rev)) return "long_haul";
  if (SHORT_HAUL_PAIRS.has(fwd) || SHORT_HAUL_PAIRS.has(rev)) return "short_haul";
  // Same first letter often correlates with same continent — rough fallback.
  if (a[0] === b[0]) return "medium_haul";
  return "long_haul";
}

interface BandPricing {
  direct: number;
  oneStop: number;
  twoStop: number;
  directMinutes: number;
  oneStopMinutes: number;
  twoStopMinutes: number;
}

const PRICING: Record<DistanceBand, BandPricing> = {
  domestic:    { direct: 280, oneStop: 220, twoStop: 180, directMinutes: 180, oneStopMinutes: 360, twoStopMinutes: 600 },
  short_haul:  { direct: 320, oneStop: 240, twoStop: 200, directMinutes: 180, oneStopMinutes: 360, twoStopMinutes: 540 },
  medium_haul: { direct: 620, oneStop: 480, twoStop: 380, directMinutes: 360, oneStopMinutes: 600, twoStopMinutes: 840 },
  long_haul:   { direct: 1400, oneStop: 1020, twoStop: 880, directMinutes: 660, oneStopMinutes: 900, twoStopMinutes: 1200 },
};

const CARRIERS_BY_BAND: Record<DistanceBand, string[]> = {
  domestic:    ["United", "American", "Delta", "Southwest"],
  short_haul:  ["United", "Alaska", "JetBlue"],
  medium_haul: ["British Airways", "Lufthansa", "Air France"],
  long_haul:   ["ANA", "JAL", "United", "Singapore Airlines"],
};

/** YYYY-MM-DD → YYMMDD (Skyscanner deep-link format). */
function compactDate(iso: string): string {
  return iso.slice(2).replace(/-/g, "");
}

function makeSkyscannerUrl(
  origin: string,
  destination: string,
  depart: string,
  returnDate: string | undefined,
): string {
  const o = origin.toLowerCase();
  const d = destination.toLowerCase();
  const dep = compactDate(depart);
  const ret = returnDate ? compactDate(returnDate) : "";
  return `https://www.skyscanner.com/transport/flights/${o}/${d}/${dep}/${ret}/`;
}

function makeLeg(
  from: string,
  to: string,
  departDate: string,
  durationMinutes: number,
  airline: string,
  departHour = 11,
): FlightLeg {
  // Build a synthetic ISO datetime — Mar 22 at 11:00 local, etc.
  const departISO = `${departDate}T${String(departHour).padStart(2, "0")}:00:00`;
  const arriveBase = new Date(departISO);
  arriveBase.setMinutes(arriveBase.getMinutes() + durationMinutes);
  const arriveISO = arriveBase.toISOString().replace(/\.\d{3}Z$/, "Z");
  return {
    depart: departISO,
    arrive: arriveISO,
    airline,
    duration_minutes: durationMinutes,
    from: from.toUpperCase(),
    to: to.toUpperCase(),
  };
}

export interface FlightSearchInput {
  origin: string;
  destination: string;
  depart_date: string;
  return_date?: string;
  passengers?: number;
  cabin?: "economy" | "premium_economy" | "business" | "first";
}

export interface FlightSearchOutput {
  search: FlightSearchInput;
  options: FlightOption[];
  notes: string;
}

export function searchFlightsMock(input: FlightSearchInput): FlightSearchOutput {
  const passengers = input.passengers ?? 1;
  const cabin = input.cabin ?? "economy";
  const band = bandFor(input.origin, input.destination);
  const price = PRICING[band];
  const carriers = CARRIERS_BY_BAND[band];

  // Cabin multipliers — economy 1x, premium 1.6x, business 3.5x, first 6x.
  const cabinMultiplier =
    cabin === "premium_economy" ? 1.6 :
    cabin === "business" ? 3.5 :
    cabin === "first" ? 6.0 :
    1.0;

  const booking_url = makeSkyscannerUrl(
    input.origin, input.destination, input.depart_date, input.return_date,
  );

  const directPP = Math.round(price.direct * cabinMultiplier);
  const oneStopPP = Math.round(price.oneStop * cabinMultiplier);
  const twoStopPP = Math.round(price.twoStop * cabinMultiplier);

  const buildOption = (
    id: string,
    stops: number,
    minutes: number,
    pricePerPerson: number,
    airline: string,
    layovers?: string[],
  ): FlightOption => ({
    id,
    stops,
    outbound: makeLeg(input.origin, input.destination, input.depart_date, minutes, airline, 11),
    return: input.return_date
      ? makeLeg(input.destination, input.origin, input.return_date, minutes, airline, 16)
      : null,
    price_per_person: pricePerPerson,
    total_price: pricePerPerson * passengers,
    currency: "USD",
    airlines: [airline],
    duration_minutes: minutes,
    ...(layovers ? { layover_cities: layovers } : {}),
    booking_url,
    estimate: true,
  });

  return {
    search: { ...input, passengers, cabin },
    options: [
      buildOption("f1-direct", 0, price.directMinutes, directPP, carriers[0]),
      buildOption("f2-onestop", 1, price.oneStopMinutes, oneStopPP, carriers[1] ?? carriers[0], ["ICN"]),
      buildOption("f3-twostop", 2, price.twoStopMinutes, twoStopPP, carriers[2] ?? carriers[0], ["LAX", "ICN"]),
    ],
    notes: "Mock pricing v1 — final prices confirmed at booking site.",
  };
}
