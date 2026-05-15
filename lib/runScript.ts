// Scripted run for the Trip Planner agent.
// Each event has a `kind` that fans out to one or more pillar streams.
// The orchestrator in app/page.tsx plays this back with timing + typewriter.

export type Severity = "block" | "soft";

export interface Attachment {
  name: string;
  size: string;
  pages: number | null;
}

export interface Intent {
  user: string;
  org: string;
  prompt: string;
  attachments: Attachment[];
  submittedAt: string;
}

export interface DeliberateEvent {
  kind: "deliberate";
  step: number;
  text: string;
}

export interface ToolEvent {
  kind: "tool";
  id: string;
  name: string;
  args: Record<string, string | number | string[] | number[]>;
  status: "pending";
}

export interface ToolUpdateEvent {
  kind: "tool-update";
  id: string;
  status: "done" | "failed";
  duration: number;
  result: string;
}

export interface CheckpointEvent {
  kind: "checkpoint";
  id: string;
  variant: "approval" | "clarification" | "review";
  title: string;
  body: string;
  options: { id: string; label: string; primary?: boolean }[];
  meta: { rule: string; severity: Severity };
}

export interface CheckpointResolveEvent {
  kind: "checkpoint-resolve";
  id: string;
  choice: string;
}

export interface OutcomeReadyEvent {
  kind: "outcome-ready";
}

export type RunEvent =
  | DeliberateEvent
  | ToolEvent
  | ToolUpdateEvent
  | CheckpointEvent
  | CheckpointResolveEvent
  | OutcomeReadyEvent;

export interface Stat {
  label: string;
  value: string;
}

export interface ItineraryBlock {
  time: string; // "Morning" / "Afternoon" / "Evening" / specific time
  title: string;
  note?: string;
  /** Optional deep link to a booking site or info page. */
  booking_url?: string;
}

export interface ItineraryDay {
  day: number;
  date: string; // "Sun · Mar 22"
  title: string;
  blocks: ItineraryBlock[];
}

export interface BookingItem {
  id: string;
  category: "Flights" | "Lodging" | "Activity" | "Restaurant" | "Transit";
  title: string;
  price: number;
  currency: string;
  provider: string;
  booking_url: string;
  /** Price is an estimate — final price comes from the booking site. */
  estimate: boolean;
}

export interface BudgetItem {
  category: string;
  item: string;
  amount: number;
  currency: string;
}

export interface Citation {
  id: number;
  doc: string;
  loc: string;
}

export interface Outcome {
  summary: {
    title: string;
    subtitle: string;
    verdict: string;
    stats: Stat[];
    narrative: string;
  };
  itinerary: ItineraryDay[];
  bookings: BookingItem[];
  budget: BudgetItem[];
  citations: Citation[];
}

export interface RunScript {
  intent: Intent;
  events: RunEvent[];
  outcome: Outcome;
}

export const RUN_SCRIPT: RunScript = {
  intent: {
    user: "Mike Garcia",
    org: "Acme Travel",
    prompt:
      "Plan a 5-night trip to Tokyo in late March for two people. Budget around $5,500 total. We want to focus on food and culture, see the cherry blossoms, and avoid super-touristy stuff.",
    attachments: [
      { name: "travel_preferences.md", size: "8 KB", pages: null },
    ],
    submittedAt: "10:42 AM",
  },

  events: [
    // ── Step 1: orient ───────────────────────────────────────────────────
    {
      kind: "deliberate",
      step: 1,
      text: "Got it — 5 nights in Tokyo for two, late March, around $5,500, food and culture focused. Let me orient on Tokyo first: best neighborhoods, what's on, and what cherry blossom timing looks like for these dates.",
    },
    {
      kind: "tool",
      id: "t1",
      name: "destination_brief",
      args: { destination: "Tokyo, Japan" },
      status: "pending",
    },
    {
      kind: "tool-update",
      id: "t1",
      status: "done",
      duration: 380,
      result: "12 neighborhoods · peak bloom Mar 24–Apr 2",
    },

    // ── Step 2: flights ──────────────────────────────────────────────────
    {
      kind: "deliberate",
      step: 2,
      text: "Now flights. I'll surface direct and one-stop options so we can see the tradeoff — travel time vs. price.",
    },
    {
      kind: "tool",
      id: "t2",
      name: "search_flights",
      args: {
        origin: "SFO",
        destination: "HND",
        dates: "2026-03-22/2026-03-27",
        passengers: 2,
        cabin: "economy",
      },
      status: "pending",
    },
    {
      kind: "tool-update",
      id: "t2",
      status: "done",
      duration: 940,
      result: "3 options: direct $1,400/pp · 1-stop $1,020/pp · 2-stop $880/pp",
    },

    // ── Step 3: lodging ──────────────────────────────────────────────────
    {
      kind: "deliberate",
      step: 3,
      text: "Lodging next. For first-timers leaning food + culture, I'm comparing Shibuya (energy + transit), Shinjuku (similar but bigger), and Yanaka (quieter, more character). I'll look at mid-range options in all three.",
    },
    {
      kind: "tool",
      id: "t3",
      name: "search_lodging",
      args: {
        destination: "Tokyo",
        neighborhoods: ["Shibuya", "Shinjuku", "Yanaka"],
        nights: 5,
        guests: 2,
      },
      status: "pending",
    },
    {
      kind: "tool-update",
      id: "t3",
      status: "done",
      duration: 1280,
      result: "8 candidates across 3 neighborhoods",
    },

    // ── Step 4: discover cherry-blossom premium → checkpoint ─────────────
    {
      kind: "deliberate",
      step: 4,
      text: "Important catch: your dates (Mar 22–27) overlap with the cherry blossom peak. Hotel rates run about 60% higher than the weeks immediately before or after. That's a real tradeoff so I should surface it before I lock anything in.",
    },
    {
      kind: "checkpoint",
      id: "c1",
      variant: "approval",
      title: "Cherry blossom premium on your dates",
      body: "Your dates (**Mar 22–27**) fall during the peak cherry blossom window. Tokyo hotels run **~60% higher** than the weeks immediately before or after. A mid-range hotel in Shibuya is around **$260/night** during peak (≈$1,300 for 5 nights). Shift the trip by one week and the same hotel drops to around **$160/night** (≈$800 for 5 nights), but you'd miss peak bloom.",
      options: [
        { id: "pay_premium", label: "Pay the premium for peak bloom", primary: true },
        { id: "shift_dates", label: "Shift dates by one week to save" },
      ],
      meta: { rule: "cherry-blossom-window", severity: "block" },
    },
    { kind: "checkpoint-resolve", id: "c1", choice: "pay_premium" },

    // ── Step 5: attractions ──────────────────────────────────────────────
    {
      kind: "deliberate",
      step: 5,
      text: "Decision logged — peak bloom it is. Now I'll pick attractions matching food + culture, grouped by neighborhood so each day has good geographic flow without ping-ponging across the city.",
    },
    {
      kind: "tool",
      id: "t4",
      name: "places_search",
      args: {
        destination: "Tokyo",
        categories: ["temple", "garden", "museum", "market", "restaurant"],
        limit: 30,
      },
      status: "pending",
    },
    {
      kind: "tool-update",
      id: "t4",
      status: "done",
      duration: 1100,
      result: "26 candidates across 5 categories",
    },
    {
      kind: "tool",
      id: "t5",
      name: "cluster_by_geography",
      args: { places: 26, max_radius_km: 3 },
      status: "pending",
    },
    {
      kind: "tool-update",
      id: "t5",
      status: "done",
      duration: 240,
      result: "5 clusters: Asakusa · Shibuya/Harajuku · Roppongi · Ueno/Yanaka · Tsukiji",
    },

    // ── Step 6: compose itinerary ────────────────────────────────────────
    {
      kind: "deliberate",
      step: 6,
      text: "Composing day-by-day. Route each day around one cluster, mix temple/garden in the morning with food at lunch and one cultural anchor in the afternoon. Cherry blossom spots get prime slots — Meguro River and Ueno Park.",
    },
    {
      kind: "tool",
      id: "t6",
      name: "optimize_day_route",
      args: { days: 5, clusters: 5 },
      status: "pending",
    },
    {
      kind: "tool-update",
      id: "t6",
      status: "done",
      duration: 580,
      result: "5 days · 12 activities · 3 meals/day suggested",
    },

    // ── Step 7: budget ───────────────────────────────────────────────────
    {
      kind: "deliberate",
      step: 7,
      text: "Budget check. Flights, hotel (with the cherry blossom premium), food, activities, transit, plus a small buffer for incidentals. Let me total against the $5,500 target.",
    },
    {
      kind: "tool",
      id: "t7",
      name: "compute_budget",
      args: { components: 6, currency: "USD" },
      status: "pending",
    },
    {
      kind: "tool-update",
      id: "t7",
      status: "done",
      duration: 320,
      result: "$5,200 total — $300 under budget",
    },

    // ── Step 8: assemble ─────────────────────────────────────────────────
    {
      kind: "deliberate",
      step: 8,
      text: "All set. Assembling the deliverable: day-by-day itinerary, booking checklist with deep links, budget breakdown, and a short Q&A. You'll book directly on Skyscanner and Booking.com — I'm just handing you the search URLs pre-filled with the right dates.",
    },
    { kind: "outcome-ready" },
  ],

  outcome: {
    summary: {
      title: "Tokyo Cherry Blossom Trip",
      subtitle: "5 nights · 2 travelers · Mar 22–27, 2026",
      verdict: "Ready to book — itinerary fits your $5,500 budget with $300 to spare.",
      stats: [
        { label: "Nights", value: "5" },
        { label: "Activities", value: "12" },
        { label: "Est. budget", value: "$5,200" },
        { label: "Bookings", value: "6" },
      ],
      narrative:
        "Five days centered on cherry blossom season (peak bloom Mar 24–Apr 2), with mornings at temples and gardens, afternoons at museums or markets, and evenings reserved for great food. A central hotel in Shibuya gives you transit access without paying for absolute peak rates. Direct flights are worth the premium for a 5-night trip — they save you the better part of a day on each end.",
    },

    itinerary: [
      {
        day: 1,
        date: "Sun · Mar 22",
        title: "Arrival + Shibuya orientation",
        blocks: [
          {
            time: "Afternoon",
            title: "Arrive Haneda · check in to Shibuya hotel",
            note: "Direct from SFO, ~11h. Pick up Suica card at the airport.",
          },
          {
            time: "Evening",
            title: "Walk Shibuya Crossing + dinner at Uobei",
            note: "Conveyor-belt sushi, ~$15pp. Low-key first night.",
            booking_url:
              "https://www.google.com/maps/search/?api=1&query=Uobei+Shibuya",
          },
        ],
      },
      {
        day: 2,
        date: "Mon · Mar 23",
        title: "Asakusa + Ueno cherry blossoms",
        blocks: [
          {
            time: "Morning",
            title: "Senso-ji Temple at opening",
            note: "Beat the crowds — get there by 8am.",
            booking_url:
              "https://www.google.com/maps/search/?api=1&query=Senso-ji+Temple+Tokyo",
          },
          {
            time: "Lunch",
            title: "Sometaro (okonomiyaki)",
            note: "Classic Asakusa spot, you cook at the table.",
          },
          {
            time: "Afternoon",
            title: "Ueno Park hanami",
            note: "Peak cherry blossom — bring a small picnic blanket.",
          },
          {
            time: "Evening",
            title: "Yanaka Ginza shopping street + dinner",
            note: "Old-Tokyo feel, less touristy than Asakusa.",
          },
        ],
      },
      {
        day: 3,
        date: "Tue · Mar 24",
        title: "Shibuya + Harajuku + Meguro River",
        blocks: [
          {
            time: "Morning",
            title: "Meiji Shrine + Yoyogi Park",
            note: "Quiet forest walk, then people-watch in Yoyogi.",
            booking_url:
              "https://www.google.com/maps/search/?api=1&query=Meiji+Shrine+Tokyo",
          },
          {
            time: "Lunch",
            title: "Afuri ramen (Harajuku)",
            note: "Yuzu-shio ramen — light and citrusy.",
          },
          {
            time: "Afternoon",
            title: "Nezu Museum + garden",
            note: "Beautiful Japanese art collection + a hidden garden.",
            booking_url:
              "https://www.google.com/maps/search/?api=1&query=Nezu+Museum+Tokyo",
          },
          {
            time: "Evening",
            title: "Meguro River cherry blossom walk",
            note: "Most photogenic blossom corridor in the city; lit up at night.",
          },
        ],
      },
      {
        day: 4,
        date: "Wed · Mar 25",
        title: "Tsukiji + Roppongi",
        blocks: [
          {
            time: "Morning",
            title: "Tsukiji Outer Market food tour",
            note: "Sushi breakfast, tamago, daikon, tea — 3-hour guided walk.",
            booking_url:
              "https://www.getyourguide.com/tokyo-l193/tsukiji-tour",
          },
          {
            time: "Afternoon",
            title: "TeamLab Planets immersive art",
            note: "Pre-book for a 2pm entry; barefoot through water installations.",
            booking_url: "https://planets.teamlab.art/tokyo/",
          },
          {
            time: "Evening",
            title: "Roppongi izakaya crawl",
            note: "Three small bars within walking distance, hop with locals.",
          },
        ],
      },
      {
        day: 5,
        date: "Thu · Mar 26",
        title: "Yanaka, last-day souvenirs, depart Fri",
        blocks: [
          {
            time: "Morning",
            title: "Yanaka cemetery + temple walk",
            note: "Peaceful, almost rural — old wooden houses + cherry trees.",
          },
          {
            time: "Lunch",
            title: "Hantei (kushiage)",
            note: "Deep-fried skewers omakase-style. Reservation recommended.",
          },
          {
            time: "Afternoon",
            title: "Last souvenirs in Nippori fabric town",
            note: "Affordable Japanese textiles + handmade goods.",
          },
          {
            time: "Evening",
            title: "Quiet dinner near hotel + pack",
            note: "Early flight tomorrow — keep it simple.",
          },
        ],
      },
    ],

    bookings: [
      {
        id: "b1",
        category: "Flights",
        title: "SFO → HND · Mar 22 · direct",
        price: 1400,
        currency: "USD",
        provider: "Skyscanner",
        booking_url:
          "https://www.skyscanner.com/transport/flights/sfo/hnd/260322/260327/",
        estimate: true,
      },
      {
        id: "b2",
        category: "Flights",
        title: "HND → SFO · Mar 27 · direct",
        price: 1400,
        currency: "USD",
        provider: "Skyscanner",
        booking_url:
          "https://www.skyscanner.com/transport/flights/hnd/sfo/260327/",
        estimate: true,
      },
      {
        id: "b3",
        category: "Lodging",
        title: "Shibuya mid-range hotel · 5 nights",
        price: 1300,
        currency: "USD",
        provider: "Booking.com",
        booking_url:
          "https://www.booking.com/searchresults.html?ss=Shibuya+Tokyo&checkin=2026-03-22&checkout=2026-03-27&group_adults=2",
        estimate: true,
      },
      {
        id: "b4",
        category: "Activity",
        title: "TeamLab Planets · Mar 25, 14:00",
        price: 72,
        currency: "USD",
        provider: "Official site",
        booking_url: "https://planets.teamlab.art/tokyo/",
        estimate: false,
      },
      {
        id: "b5",
        category: "Activity",
        title: "Tsukiji morning food tour · Mar 25",
        price: 190,
        currency: "USD",
        provider: "GetYourGuide",
        booking_url:
          "https://www.getyourguide.com/tokyo-l193/tsukiji-tour",
        estimate: true,
      },
      {
        id: "b6",
        category: "Transit",
        title: "Suica IC card preload",
        price: 80,
        currency: "USD",
        provider: "Apple Wallet / JR East",
        booking_url: "https://www.jreast.co.jp/multi/en/pass/suica.html",
        estimate: false,
      },
    ],

    budget: [
      {
        category: "Flights",
        item: "Round-trip direct · 2 travelers",
        amount: 2800,
        currency: "USD",
      },
      {
        category: "Lodging",
        item: "Shibuya hotel · 5 nights · cherry blossom premium",
        amount: 1300,
        currency: "USD",
      },
      {
        category: "Food",
        item: "3 meals/day · 2 travelers (mid-range)",
        amount: 500,
        currency: "USD",
      },
      {
        category: "Activities",
        item: "Tours, museums, entry fees",
        amount: 250,
        currency: "USD",
      },
      {
        category: "Transit",
        item: "Suica top-ups, local trains, occasional taxi",
        amount: 150,
        currency: "USD",
      },
      {
        category: "Buffer",
        item: "Souvenirs + incidentals",
        amount: 200,
        currency: "USD",
      },
    ],

    citations: [
      {
        id: 1,
        doc: "Japan Meteorological Corporation",
        loc: "Cherry blossom forecast — Mar 2026",
      },
      {
        id: 2,
        doc: "Booking.com price history",
        loc: "Tokyo hotels · Mar vs. Apr 2025",
      },
      {
        id: 3,
        doc: "Skyscanner",
        loc: "SFO → HND March 2026 fares",
      },
      {
        id: 4,
        doc: "Tokyo Cheapo neighborhood guide",
        loc: "Shibuya · Shinjuku · Yanaka comparison",
      },
    ],
  },
};
