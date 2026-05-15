"use client";

// Pillar 2: Agent Reasoning (formerly "Deliberation Stream").
// Numbered reasoning steps with token-by-token typewriter for the active
// step. Renders only what the run script provides — no fake placeholders.

import { useEffect, useRef } from "react";
import { RUN_SCRIPT } from "@/lib/runScript";

export interface DelibStep {
  step: number;
  text: string;
  fullText: string;
  streaming: boolean;
}

interface DeliberationStreamProps {
  steps: DelibStep[];
  runStatus: "idle" | "running" | "paused" | "done";
}

// Total deliberation steps in the current scripted run. Computed once at
// module load — the run script is static for this demo.
const TOTAL_STEPS = new Set(
  RUN_SCRIPT.events
    .filter((e): e is Extract<typeof RUN_SCRIPT.events[number], { kind: "deliberate" }> => e.kind === "deliberate")
    .map((e) => e.step)
).size;

export function DeliberationStream({
  steps,
  runStatus,
}: DeliberationStreamProps) {
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [steps]);

  return (
    <div className="pane" style={{ position: "relative" }}>
      <div className="pane-head">
        <div className="pane-title">Agent Reasoning</div>
        <div className="pane-meta">
          {steps.length > 0 ? `step ${steps.length}/${TOTAL_STEPS}` : "—"}
        </div>
      </div>
      <div className="pane-body" ref={bodyRef}>
        {steps.length === 0 && (
          <div className="empty" style={{ padding: 0 }}>
            Reasoning will stream here token-by-token while the agent works.
          </div>
        )}
        <div className="delib">
          {steps.map((s, i) => {
            const isLast = i === steps.length - 1;
            const isCurrent =
              isLast && (runStatus === "running" || runStatus === "paused");
            return (
              <div
                key={i}
                className={`delib-step ${isCurrent ? "current" : "done"}`}
              >
                <div className="delib-num">{s.step}</div>
                <div className="delib-text">
                  {s.text}
                  {isCurrent && s.streaming && <span className="caret" />}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
