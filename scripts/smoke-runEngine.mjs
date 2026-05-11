// Optional manual smoke test for the placeholder run engine.
//
// Run via tsx (you'll need to install it once):
//   npm i -D tsx
//   npx tsx scripts/smoke-runEngine.mjs
//
// Or just verify end-to-end through the dev server: see README.md.

import { startRun, subscribe, resolveCheckpoint, getSnapshot } from "../lib/runEngine.ts";

const runId = `smoke_${Date.now()}`;
const seenTypes = [];

const unsub = subscribe(runId, (event) => {
  seenTypes.push(event.type);
  if (event.type === "checkpoint.requested") {
    setTimeout(() => resolveCheckpoint(runId, { approved: true }), 100);
  }
});

startRun(runId, { topic: "smoke test" });

const start = Date.now();
while (!seenTypes.includes("run.completed") && Date.now() - start < 60000) {
  await new Promise((r) => setTimeout(r, 200));
}

unsub();

const snap = getSnapshot(runId);
console.log("Distinct event types observed:", [...new Set(seenTypes)]);
console.log("Total events:", snap?.eventCount);
console.log("Last sequence:", snap?.lastSequence);

const required = [
  "run.started",
  "plan.created",
  "step.started",
  "step.deliberation.delta",
  "step.action.committed",
  "step.action.result",
  "step.completed",
  "checkpoint.requested",
  "checkpoint.resolved",
  "artifact.created",
  "run.completed",
];

const missing = required.filter((t) => !seenTypes.includes(t));
if (missing.length) {
  console.error("MISSING event types:", missing);
  process.exit(1);
}
console.log("OK — all required event types observed.");
