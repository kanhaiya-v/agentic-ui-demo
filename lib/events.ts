// The event schema. Mirrors shared/events.js from the original repo, but with
// types so reducer drift between events and state is caught at compile time.

export const EventType = {
  RUN_STARTED: "run.started",
  RUN_PAUSED: "run.paused",
  RUN_RESUMED: "run.resumed",
  RUN_COMPLETED: "run.completed",
  RUN_FAILED: "run.failed",

  PLAN_CREATED: "plan.created",
  PLAN_REVISED: "plan.revised",

  STEP_STARTED: "step.started",
  STEP_DELIBERATION_DELTA: "step.deliberation.delta",
  STEP_ACTION_PROPOSED: "step.action.proposed",
  STEP_ACTION_COMMITTED: "step.action.committed",
  STEP_ACTION_RESULT: "step.action.result",
  STEP_COMPLETED: "step.completed",
  STEP_FAILED: "step.failed",

  ARTIFACT_CREATED: "artifact.created",
  ARTIFACT_UPDATED: "artifact.updated",

  CHECKPOINT_REQUESTED: "checkpoint.requested",
  CHECKPOINT_RESOLVED: "checkpoint.resolved",
} as const;

export type EventTypeValue = (typeof EventType)[keyof typeof EventType];

export interface AgentEvent<TData = unknown> {
  id: string;
  type: EventTypeValue;
  runId: string;
  sequence: number;
  timestamp: number;
  data: TData;
}

export interface PlanStep {
  id: string;
  kind: "search" | "synthesize";
  title: string;
  tool: string;
  args: Record<string, unknown>;
}

export interface Plan {
  id: string;
  intent: { topic: string };
  steps: PlanStep[];
}

export interface SearchResult {
  title: string;
  snippet: string;
}

export interface ActionResult {
  query?: string;
  results?: SearchResult[];
  report?: string;
  [k: string]: unknown;
}

export interface CheckpointPrompt {
  id: string;
  prompt: string;
  kind: string;
}

export interface CheckpointDecision {
  id: string;
  decision: { approved: boolean };
}
