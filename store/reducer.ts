// Same reducer as the original frontend, ported to TypeScript with proper
// types so reducer drift between events and state is caught at compile time.
//
// Pure function: (state, event) => newState. No side effects, no fetches.
// This is what makes the agent loop replayable and the UI deterministic.

import {
  AgentEvent,
  EventType,
  Plan,
  CheckpointPrompt,
  ActionResult,
} from "@/lib/events";

export type RunStatus =
  | "idle"
  | "starting"
  | "running"
  | "paused"
  | "completed"
  | "failed";

export interface ActionRow {
  tool: string;
  args: Record<string, unknown>;
  result: ActionResult | null;
}

export interface StepRow {
  id: string;
  title: string;
  tool: string;
  status: "running" | "completed" | "failed";
  deliberation: string;
  actions: ActionRow[];
  error?: string;
}

export interface Artifact {
  id: string;
  type: string;
  content: string;
}

export interface AppState {
  status: RunStatus;
  runId: string | null;
  intent: { topic: string } | null;
  plan: Plan | null;
  steps: StepRow[];
  artifacts: Record<string, Artifact>;
  checkpoint: CheckpointPrompt | null;
  error: string | null;
}

export const initialState: AppState = {
  status: "idle",
  runId: null,
  intent: null,
  plan: null,
  steps: [],
  artifacts: {},
  checkpoint: null,
  error: null,
};

type AnyEvent = AgentEvent<Record<string, unknown>>;

export function reducer(state: AppState, event: AnyEvent): AppState {
  const data = event.data as Record<string, unknown>;

  switch (event.type) {
    case EventType.RUN_STARTED:
      return {
        ...state,
        status: "running",
        intent: data.intent as { topic: string },
      };

    case EventType.RUN_PAUSED:
      return { ...state, status: "paused" };

    case EventType.RUN_RESUMED:
      return { ...state, status: "running" };

    case EventType.RUN_COMPLETED:
      return { ...state, status: "completed" };

    case EventType.RUN_FAILED:
      return { ...state, status: "failed", error: data.error as string };

    case EventType.PLAN_CREATED:
    case EventType.PLAN_REVISED:
      return { ...state, plan: data.plan as Plan };

    case EventType.STEP_STARTED:
      return {
        ...state,
        steps: [
          ...state.steps,
          {
            id: data.stepId as string,
            title: data.title as string,
            tool: data.tool as string,
            status: "running",
            deliberation: "",
            actions: [],
          },
        ],
      };

    case EventType.STEP_DELIBERATION_DELTA: {
      const stepId = data.stepId as string;
      const delta = data.delta as string;
      return {
        ...state,
        steps: state.steps.map((s) =>
          s.id === stepId ? { ...s, deliberation: s.deliberation + delta } : s
        ),
      };
    }

    case EventType.STEP_ACTION_COMMITTED: {
      const stepId = data.stepId as string;
      return {
        ...state,
        steps: state.steps.map((s) =>
          s.id === stepId
            ? {
                ...s,
                actions: [
                  ...s.actions,
                  {
                    tool: data.tool as string,
                    args: data.args as Record<string, unknown>,
                    result: null,
                  },
                ],
              }
            : s
        ),
      };
    }

    case EventType.STEP_ACTION_RESULT: {
      const stepId = data.stepId as string;
      return {
        ...state,
        steps: state.steps.map((s) => {
          if (s.id !== stepId) return s;
          const actions = [...s.actions];
          const idx = actions.length - 1;
          if (idx >= 0) {
            actions[idx] = {
              ...actions[idx],
              result: data.result as ActionResult,
            };
          }
          return { ...s, actions };
        }),
      };
    }

    case EventType.STEP_COMPLETED:
      return {
        ...state,
        steps: state.steps.map((s) =>
          s.id === (data.stepId as string)
            ? { ...s, status: "completed" }
            : s
        ),
      };

    case EventType.STEP_FAILED:
      return {
        ...state,
        steps: state.steps.map((s) =>
          s.id === (data.stepId as string)
            ? { ...s, status: "failed", error: data.error as string }
            : s
        ),
      };

    case EventType.ARTIFACT_CREATED:
    case EventType.ARTIFACT_UPDATED: {
      const id = data.id as string;
      return {
        ...state,
        artifacts: {
          ...state.artifacts,
          [id]: {
            id,
            type: data.artifactType as string,
            content: data.content as string,
          },
        },
      };
    }

    case EventType.CHECKPOINT_REQUESTED:
      return {
        ...state,
        status: "paused",
        checkpoint: {
          id: data.id as string,
          prompt: data.prompt as string,
          kind: data.kind as string,
        },
      };

    case EventType.CHECKPOINT_RESOLVED:
      return { ...state, checkpoint: null, status: "running" };

    default:
      return state;
  }
}
