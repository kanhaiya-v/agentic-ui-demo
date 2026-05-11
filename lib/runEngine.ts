// Placeholder backend.
//
// Same event-driven architecture as the real backend (shared schema, append-only
// ledger, pub/sub fan-out, checkpoint-via-Promise pause/resume), but the
// "agent" is a scripted sequence of emissions instead of a real LLM-driven
// orchestrator. The UI cannot tell the difference — every visible thing comes
// from an event in the ledger.
//
// Wraps state in globalThis so HMR re-imports during `next dev` don't reset
// the in-memory ledger and subscribers.

import {
  AgentEvent,
  EventType,
  EventTypeValue,
  Plan,
  SearchResult,
} from "./events";

type Subscriber = (event: AgentEvent) => void;

interface PlatformState {
  ledger: Map<string, AgentEvent[]>;
  subscribers: Map<string, Set<Subscriber>>;
  checkpointWaiters: Map<string, (decision: { approved: boolean }) => void>;
  seqs: Map<string, number>;
}

const g = globalThis as unknown as { __agentPlatform?: PlatformState };
g.__agentPlatform ??= {
  ledger: new Map(),
  subscribers: new Map(),
  checkpointWaiters: new Map(),
  seqs: new Map(),
};
const state = g.__agentPlatform;

// --- low-level ledger ops --------------------------------------------------

function nextSeq(runId: string): number {
  const current = state.seqs.get(runId) ?? 0;
  const next = current + 1;
  state.seqs.set(runId, next);
  return next;
}

function emit<T>(runId: string, type: EventTypeValue, data: T): AgentEvent<T> {
  const event: AgentEvent<T> = {
    id: `evt_${runId}_${nextSeq(runId)}`,
    type,
    runId,
    sequence: state.seqs.get(runId) ?? 0,
    timestamp: Date.now(),
    data,
  };
  const log = state.ledger.get(runId) ?? [];
  log.push(event as AgentEvent);
  state.ledger.set(runId, log);
  const subs = state.subscribers.get(runId);
  if (subs) for (const s of subs) s(event as AgentEvent);
  return event;
}

export function getEvents(runId: string, fromSeq = 0): AgentEvent[] {
  const log = state.ledger.get(runId) ?? [];
  return log.filter((e) => e.sequence > fromSeq);
}

export function subscribe(runId: string, fn: Subscriber): () => void {
  const set = state.subscribers.get(runId) ?? new Set();
  set.add(fn);
  state.subscribers.set(runId, set);
  return () => {
    set.delete(fn);
  };
}

export function getSnapshot(runId: string) {
  const log = state.ledger.get(runId);
  if (!log || log.length === 0) return null;
  // Lightweight snapshot — the frontend reducer can do the rest from events.
  return {
    runId,
    eventCount: log.length,
    lastSequence: log[log.length - 1].sequence,
    events: log,
  };
}

export function resolveCheckpoint(
  runId: string,
  decision: { approved: boolean }
): boolean {
  const waiter = state.checkpointWaiters.get(runId);
  if (!waiter) return false;
  waiter(decision);
  state.checkpointWaiters.delete(runId);
  return true;
}

// --- the scripted run -----------------------------------------------------

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const FAKE_RESULTS: Record<string, SearchResult[]> = {
  history: [
    {
      title: "Origins of the topic",
      snippet:
        "Early developments traced back to the 1960s, with foundational work by several research groups.",
    },
    {
      title: "Key milestones",
      snippet:
        "Major breakthroughs occurred in 1985, 2003, and 2017, each shifting the field substantially.",
    },
  ],
  applications: [
    {
      title: "Industrial uses",
      snippet:
        "Widely deployed in manufacturing, logistics, and quality control since the early 2000s.",
    },
    {
      title: "Consumer applications",
      snippet:
        "Recently entered consumer products, particularly in mobile and home automation.",
    },
  ],
  challenges: [
    {
      title: "Open problems",
      snippet:
        "Scalability, energy consumption, and interpretability remain active research areas.",
    },
    {
      title: "Ethical concerns",
      snippet:
        "Questions about bias, privacy, and concentration of power continue to drive policy debates.",
    },
  ],
  future: [
    {
      title: "Emerging directions",
      snippet:
        "Hybrid approaches and biological inspiration are showing promising early results.",
    },
    {
      title: "Industry forecasts",
      snippet:
        "Analysts predict 5x growth over the next decade, though estimates vary widely.",
    },
  ],
  default: [
    {
      title: "General overview",
      snippet:
        "A broad introduction to the topic covering its origins and current state.",
    },
    {
      title: "Recent developments",
      snippet:
        "Activity in the past year has focused on practical applications and standardization.",
    },
  ],
};

function pickResults(query: string): SearchResult[] {
  const q = query.toLowerCase();
  if (q.includes("histor") || q.includes("origin")) return FAKE_RESULTS.history;
  if (q.includes("appli") || q.includes("use")) return FAKE_RESULTS.applications;
  if (q.includes("challeng") || q.includes("problem") || q.includes("limit"))
    return FAKE_RESULTS.challenges;
  if (q.includes("future") || q.includes("next") || q.includes("emerg"))
    return FAKE_RESULTS.future;
  return FAKE_RESULTS.default;
}

function buildReport(
  topic: string,
  findings: { question: string; results: SearchResult[] }[]
) {
  const sections = findings
    .map((f) => {
      const points = f.results
        .map((r) => `- **${r.title}** — ${r.snippet}`)
        .join("\n");
      return `## ${f.question}\n\n${points}`;
    })
    .join("\n\n");

  return (
    `# Research Report: ${topic}\n\n` +
    `*Generated by the research agent. Compiled from ${findings.length} sub-questions.*\n\n` +
    sections +
    "\n\n" +
    `## Summary\n\nThis report synthesizes findings across ${findings.length} dimensions of "${topic}". ` +
    `Each section above represents an independent inquiry, with sources surfaced through web search.`
  );
}

async function streamDeliberation(runId: string, stepId: string, text: string) {
  // Tokenize on whitespace and stream realistic chunks.
  const tokens = text.match(/\S+\s*/g) ?? [];
  for (const token of tokens) {
    await sleep(30 + Math.random() * 50);
    emit(runId, EventType.STEP_DELIBERATION_DELTA, {
      stepId,
      delta: token,
    });
  }
}

function makeStepId(plan: Plan, idx: number) {
  return plan.steps[idx].id;
}

async function waitForCheckpoint(
  runId: string,
  checkpointId: string,
  prompt: string
) {
  emit(runId, EventType.CHECKPOINT_REQUESTED, {
    id: checkpointId,
    prompt,
    kind: "approval",
  });

  const decision = await new Promise<{ approved: boolean }>((resolve) => {
    state.checkpointWaiters.set(runId, resolve);
  });

  emit(runId, EventType.CHECKPOINT_RESOLVED, {
    id: checkpointId,
    decision,
  });

  return decision;
}

let stepCounter = 0;
const newStepId = () => `step_${++stepCounter}`;

export function startRun(runId: string, intent: { topic: string }) {
  // Seed the ledger so getEvents always works, even before the first emit.
  state.ledger.set(runId, []);
  state.seqs.set(runId, 0);

  // Fire-and-forget. Errors get captured into a run.failed event.
  void (async () => {
    try {
      emit(runId, EventType.RUN_STARTED, { intent });

      const subQuestions = [
        `Historical origins of ${intent.topic}`,
        `Practical applications of ${intent.topic}`,
        `Challenges and limitations of ${intent.topic}`,
        `Future directions for ${intent.topic}`,
      ];

      const searchSteps = subQuestions.map((q) => ({
        id: newStepId(),
        kind: "search" as const,
        title: q,
        tool: "web_search",
        args: { query: q },
      }));
      const synthesizeStep = {
        id: newStepId(),
        kind: "synthesize" as const,
        title: "Compile findings into a report",
        tool: "synthesize_report",
        args: { topic: intent.topic },
      };
      const plan: Plan = {
        id: `plan_${Date.now()}`,
        intent,
        steps: [...searchSteps, synthesizeStep],
      };

      emit(runId, EventType.PLAN_CREATED, { plan });

      // Initial planning narrative
      await streamDeliberation(
        runId,
        plan.id,
        `The user wants to research "${intent.topic}". I'll break this into four sub-questions covering history, applications, challenges, and future. For each I'll run a web search, then I'll pause for human review before synthesizing the final report.`
      );

      // Execute search steps
      const findings: { question: string; results: SearchResult[] }[] = [];
      for (const step of searchSteps) {
        emit(runId, EventType.STEP_STARTED, {
          stepId: step.id,
          title: step.title,
          tool: step.tool,
        });

        await streamDeliberation(
          runId,
          step.id,
          `Now investigating: "${step.title}". I'll formulate a focused search query and call the web_search tool. The results will inform the corresponding section of the report.`
        );

        emit(runId, EventType.STEP_ACTION_COMMITTED, {
          stepId: step.id,
          tool: step.tool,
          args: step.args,
        });

        // Simulate network latency
        await sleep(800 + Math.random() * 600);

        const results = pickResults(step.args.query);
        emit(runId, EventType.STEP_ACTION_RESULT, {
          stepId: step.id,
          result: { query: step.args.query, results },
        });

        emit(runId, EventType.STEP_COMPLETED, { stepId: step.id });

        findings.push({ question: step.title, results });
      }

      // Checkpoint
      const decision = await waitForCheckpoint(
        runId,
        `cp_${runId}_synth`,
        `I've gathered findings across ${findings.length} sub-questions. Approve generating the final report?`
      );

      if (!decision.approved) {
        emit(runId, EventType.RUN_FAILED, {
          error: "User declined to proceed past checkpoint",
        });
        return;
      }

      // Synthesize
      emit(runId, EventType.STEP_STARTED, {
        stepId: synthesizeStep.id,
        title: synthesizeStep.title,
        tool: synthesizeStep.tool,
      });

      await streamDeliberation(
        runId,
        synthesizeStep.id,
        `All sub-questions answered. The findings are ready to compose into a report on "${intent.topic}". I'll call the synthesize_report tool with the accumulated findings.`
      );

      emit(runId, EventType.STEP_ACTION_COMMITTED, {
        stepId: synthesizeStep.id,
        tool: synthesizeStep.tool,
        args: { ...synthesizeStep.args, findings },
      });

      await sleep(1200);

      const report = buildReport(intent.topic, findings);
      emit(runId, EventType.STEP_ACTION_RESULT, {
        stepId: synthesizeStep.id,
        result: { report },
      });
      emit(runId, EventType.STEP_COMPLETED, { stepId: synthesizeStep.id });

      emit(runId, EventType.ARTIFACT_CREATED, {
        id: `art_${runId}_report`,
        artifactType: "markdown_report",
        content: report,
      });

      emit(runId, EventType.RUN_COMPLETED, {});
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      emit(runId, EventType.RUN_FAILED, { error: msg });
    }
  })();
}
