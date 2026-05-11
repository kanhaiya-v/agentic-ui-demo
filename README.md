# agentic-ui-demo

A Next.js 14 (App Router) implementation of the Agentic UI design system, applied to AI contract review. Built with TypeScript, Tailwind, and shadcn-style components. Self-contained — both the UI and the placeholder backend live in this repo.

## What's in here

This app implements the same five-pillar UI as the original `frontend/`, but using Next.js Route Handlers (instead of Express) for the API surface and a placeholder run engine in `lib/runEngine.ts` (instead of the real orchestrator from `backend/`). Everything else — the event schema, the reducer, the SSE transport, the architectural pattern — mirrors the original so swapping the placeholder for the real orchestrator is a localized change.

The placeholder backend emits the same event types as the real one. The UI cannot tell the difference: every visible thing flows through an event in the ledger.

## Layout

```
next-app/
├── app/
│   ├── layout.tsx                   html shell + globals.css
│   ├── page.tsx                     client component owning the store + SSE
│   ├── globals.css                  Tailwind + shadcn CSS variables
│   └── api/runs/
│       ├── route.ts                 POST → start a run
│       └── [id]/
│           ├── events/route.ts      GET SSE stream
│           ├── checkpoint/route.ts  POST → resolve a paused run
│           └── snapshot/route.ts    GET derived state
├── components/
│   ├── ui/                          shadcn primitives (button, input, card, ...)
│   ├── IntentSurface.tsx            Pillar 1 — user states intent
│   ├── DeliberationStream.tsx       Pillar 2 — streaming agent thoughts
│   ├── ActionStream.tsx             Pillar 3 — tool calls and results
│   ├── CheckpointCard.tsx           Pillar 4 — human-in-the-loop prompts
│   ├── OutcomeCanvas.tsx            Pillar 5 — the deliverable
│   ├── MarkdownArtifact.tsx         per-domain artifact renderer
│   └── RunHeader.tsx                small status component
├── store/
│   ├── reducer.ts                   pure (state, event) → state
│   └── store.ts                     external store, useSyncExternalStore-friendly
├── transport/
│   └── eventClient.ts               SSE client with reconnect-from-sequence
├── lib/
│   ├── events.ts                    event schema + types
│   ├── runEngine.ts                 placeholder backend (scripted run)
│   └── utils.ts                     cn() helper
├── tailwind.config.ts
├── components.json                  shadcn config
└── package.json
```

## Run it

```bash
cd next-app
npm install
npm run dev
```

Then open http://localhost:3001 (the original Express demo runs on :3000, so they can run side by side).

Type a topic (try `quantum computing`), click **Start research**, watch deliberation tokens stream in, approve the checkpoint when it appears, see the markdown report.

## Endpoints

The API surface is identical to the original Express backend:

- `POST /api/runs` — body `{ intent: { topic } }` → `{ runId }`
- `GET /api/runs/[id]/events?fromSeq=N` — SSE stream (replays backlog from N, then live)
- `POST /api/runs/[id]/checkpoint` — body `{ approved: boolean }` resolves the pending checkpoint
- `GET /api/runs/[id]/snapshot` — current ledger state for the run

## Replacing the placeholder backend

Everything in `lib/runEngine.ts` is the placeholder. To wire up the real orchestrator from the original `backend/` folder, swap the four functions exported here (`startRun`, `subscribe`, `resolveCheckpoint`, `getSnapshot`) for calls into the real runtime. The route handlers and the entire frontend stay untouched — the API contract is the same.

## Notes on `next dev` and in-process state

The placeholder run engine keeps state in module-scope maps (ledger, subscribers, checkpoint waiters). This works because `next dev` and `next start` both run as a single long-lived Node process. To survive HMR re-imports during development, the maps are stashed on `globalThis.__agentPlatform` so the same instance is reused across module reloads.

If you eventually deploy this to a serverless platform where each request can land on a different instance, you'll need persistent storage (SQLite, Postgres, Redis pub/sub) before pause/resume and SSE work correctly. That maps to feature #3 in the original handoff document.

## Type safety

```bash
npx tsc --noEmit
```

The reducer, the events, the store, and the API routes all share the schema in `lib/events.ts`. Type errors here usually mean reducer drift between events and state — fix at the source.
