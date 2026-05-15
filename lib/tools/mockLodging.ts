// Mock lodging data generator for the search_lodging Custom Tool.
//
// v1 returns plausible-looking hotels keyed by destination + price band. A
// small hand-curated set covers common demo destinations; everything else
// gets generic-but-plausible options. Real lodging will be swapped in via
// Amadeus or similar later.

export type PriceBand = "budget" | "mid" | "luxury";

export interface LodgingOption {
  id: string;
  name: string;
  neighborhood: string;
  price_per_night: number;
  total_price: number;
  currency: "USD";
  stars: number;
  rating: number;
  amenities: string[];
  booking_url: string;
  estimate: true;
}

interface CuratedHotel {
  name: string;
  neighborhood: string;
  pricePerNight: number;
  stars: number;
  rating: number;
  amenities: string[];
}

// Hand-curated hotels per destination — keeps the demo grounded.
const CURATED: Record<string, Record<PriceBand, CuratedHotel[]>> = {
  tokyo: {
    budget: [
      { name: "Hotel Mystays Asakusabashi", neighborhood: "Asakusa", pricePerNight: 110, stars: 3, rating: 4.1, amenities: ["wifi", "breakfast"] },
      { name: "Sotetsu Fresa Inn Shimbashi", neighborhood: "Shimbashi", pricePerNight: 125, stars: 3, rating: 4.2, amenities: ["wifi"] },
    ],
    mid: [
      { name: "Shibuya Stream Excel Hotel Tokyu", neighborhood: "Shibuya", pricePerNight: 260, stars: 4, rating: 4.4, amenities: ["wifi", "breakfast", "gym"] },
      { name: "Hotel Gracery Shinjuku", neighborhood: "Shinjuku", pricePerNight: 240, stars: 4, rating: 4.3, amenities: ["wifi", "breakfast"] },
      { name: "Asakusa View Hotel", neighborhood: "Asakusa", pricePerNight: 220, stars: 4, rating: 4.2, amenities: ["wifi", "onsen", "breakfast"] },
    ],
    luxury: [
      { name: "Park Hyatt Tokyo", neighborhood: "Shinjuku", pricePerNight: 720, stars: 5, rating: 4.7, amenities: ["wifi", "spa", "pool", "breakfast"] },
      { name: "Aman Tokyo", neighborhood: "Otemachi", pricePerNight: 1450, stars: 5, rating: 4.8, amenities: ["wifi", "spa", "pool", "fine dining"] },
    ],
  },
  lisbon: {
    budget: [
      { name: "Lisbon Story Guesthouse", neighborhood: "Baixa", pricePerNight: 85, stars: 2, rating: 4.4, amenities: ["wifi", "breakfast"] },
      { name: "Hello Lisbon Marquês de Pombal", neighborhood: "Marquês de Pombal", pricePerNight: 95, stars: 3, rating: 4.3, amenities: ["wifi"] },
    ],
    mid: [
      { name: "Memmo Alfama Hotel", neighborhood: "Alfama", pricePerNight: 220, stars: 4, rating: 4.6, amenities: ["wifi", "rooftop pool", "breakfast"] },
      { name: "The Vintage Lisbon", neighborhood: "Avenida", pricePerNight: 240, stars: 5, rating: 4.5, amenities: ["wifi", "gym", "breakfast"] },
    ],
    luxury: [
      { name: "Four Seasons Hotel Ritz Lisbon", neighborhood: "Avenida", pricePerNight: 580, stars: 5, rating: 4.7, amenities: ["wifi", "spa", "pool", "breakfast"] },
    ],
  },
  reykjavik: {
    budget: [
      { name: "Loft Hostel Reykjavik", neighborhood: "City Centre", pricePerNight: 90, stars: 2, rating: 4.3, amenities: ["wifi", "kitchen"] },
    ],
    mid: [
      { name: "Hotel Borg by Keahotels", neighborhood: "City Centre", pricePerNight: 320, stars: 4, rating: 4.5, amenities: ["wifi", "breakfast"] },
      { name: "Sand Hotel by Keahotels", neighborhood: "Laugavegur", pricePerNight: 285, stars: 4, rating: 4.4, amenities: ["wifi", "breakfast"] },
    ],
    luxury: [
      { name: "The Reykjavik EDITION", neighborhood: "Harbour", pricePerNight: 620, stars: 5, rating: 4.6, amenities: ["wifi", "spa", "breakfast"] },
    ],
  },
};

function bookingUrlFor(destination: string, checkIn: string, checkOut: string, guests: number): string {
  const dest = encodeURIComponent(destination);
  return `https://www.booking.com/searchresults.html?ss=${dest}&checkin=${checkIn}&checkout=${checkOut}&group_adults=${guests}`;
}

function nightsBetween(checkIn: string, checkOut: string): number {
  const a = new Date(checkIn).getTime();
  const b = new Date(checkOut).getTime();
  if (isNaN(a) || isNaN(b) || b <= a) return 1;
  return Math.round((b - a) / (24 * 60 * 60 * 1000));
}

export interface LodgingSearchInput {
  destination: string;
  check_in: string;
  check_out: string;
  guests?: number;
  price_band?: PriceBand;
  neighborhoods?: string[];
}

export interface LodgingSearchOutput {
  search: LodgingSearchInput;
  options: LodgingOption[];
  notes: string;
}

export function searchLodgingMock(input: LodgingSearchInput): LodgingSearchOutput {
  const guests = input.guests ?? 1;
  const band: PriceBand = input.price_band ?? "mid";
  const nights = nightsBetween(input.check_in, input.check_out);
  const url = bookingUrlFor(input.destination, input.check_in, input.check_out, guests);
  const destKey = input.destination.toLowerCase().split(",")[0].trim();

  // Pick curated entries for the destination + band if we have them.
  let pool = CURATED[destKey]?.[band];

  // Fallback: synthesize 2 generic options for unknown destinations.
  if (!pool || pool.length === 0) {
    const basePrice = band === "budget" ? 90 : band === "luxury" ? 480 : 220;
    pool = [
      {
        name: `${input.destination} Boutique Hotel`,
        neighborhood: "City Centre",
        pricePerNight: basePrice,
        stars: band === "budget" ? 3 : band === "luxury" ? 5 : 4,
        rating: 4.3,
        amenities: ["wifi", "breakfast"],
      },
      {
        name: `${input.destination} Riverside Inn`,
        neighborhood: "Old Town",
        pricePerNight: Math.round(basePrice * 1.1),
        stars: band === "budget" ? 3 : 4,
        rating: 4.1,
        amenities: ["wifi"],
      },
    ];
  }

  // Filter by requested neighborhoods if any.
  const requested = input.neighborhoods?.map((n) => n.toLowerCase()) ?? [];
  const filtered =
    requested.length > 0
      ? pool.filter((h) => requested.includes(h.neighborhood.toLowerCase()))
      : pool;
  const finalPool = filtered.length > 0 ? filtered : pool;

  const options: LodgingOption[] = finalPool.slice(0, 3).map((h, i) => ({
    id: `l${i + 1}-${h.neighborhood.toLowerCase().replace(/\s+/g, "-")}`,
    name: h.name,
    neighborhood: h.neighborhood,
    price_per_night: h.pricePerNight,
    total_price: h.pricePerNight * nights,
    currency: "USD",
    stars: h.stars,
    rating: h.rating,
    amenities: h.amenities,
    booking_url: url,
    estimate: true,
  }));

  return {
    search: { ...input, guests, price_band: band },
    options,
    notes: "Mock pricing v1 — final price confirmed at booking site.",
  };
}
