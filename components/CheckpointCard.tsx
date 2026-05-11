"use client";

// Pillar 4: Checkpoint Card. Overlays the workspace when the agent
// pauses for human input. Three variants: approval, clarification, review.

import { useState } from "react";
import type { CheckpointEvent } from "@/lib/runScript";

interface CheckpointCardProps {
  checkpoint: CheckpointEvent;
  onResolve: (choice: string) => void;
}

function renderInlineBold(body: string) {
  return body.split(/(\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return <span key={i}>{part}</span>;
  });
}

export function CheckpointCard({ checkpoint, onResolve }: CheckpointCardProps) {
  const [text, setText] = useState("");
  const variant = checkpoint.variant;

  const desc = renderInlineBold(checkpoint.body);

  const renderBody = () => {
    if (variant === "approval") {
      return (
        <>
          <p className="checkpoint-desc">{desc}</p>
          <div className="checkpoint-actions">
            {checkpoint.options.map((opt) => (
              <button
                key={opt.id}
                className={`ck-btn ${opt.primary ? "primary" : ""}`}
                onClick={() => onResolve(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </>
      );
    }

    if (variant === "clarification") {
      return (
        <>
          <p className="checkpoint-desc">{desc}</p>
          <textarea
            className="checkpoint-input"
            placeholder="Type your answer…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoFocus
          />
          <div className="checkpoint-actions">
            <button
              className="ck-btn primary"
              onClick={() => onResolve(text || "no preference")}
            >
              Submit
            </button>
            <button className="ck-btn ghost" onClick={() => onResolve("skip")}>
              Skip
            </button>
          </div>
        </>
      );
    }

    // review
    return (
      <>
        <p className="checkpoint-desc">{desc}</p>
        <div
          style={{
            background: "var(--bg)",
            border: "1px solid var(--line-soft)",
            padding: 10,
            fontFamily: "var(--font-mono)",
            fontSize: 11,
            marginBottom: 12,
            borderRadius: 4,
            whiteSpace: "pre-wrap",
          }}
        >
          {"Term: 5 → 3 years\nGoverning Law: California → Delaware\nRemedies: + injunctive relief"}
        </div>
        <div className="checkpoint-actions">
          <button className="ck-btn primary" onClick={() => onResolve("approve")}>
            Approve as-is
          </button>
          <button className="ck-btn" onClick={() => onResolve("edit")}>
            Edit before approving
          </button>
          <button className="ck-btn ghost" onClick={() => onResolve("reject")}>
            Reject
          </button>
        </div>
      </>
    );
  };

  return (
    <div className="checkpoint-overlay">
      <div className="checkpoint">
        <div className="checkpoint-head">
          <div className="checkpoint-tag">
            <span className="ico">!</span>
            CHECKPOINT · {variant.toUpperCase()}
          </div>
          <div className="checkpoint-meta">
            {checkpoint.meta.rule} · {checkpoint.meta.severity}
          </div>
        </div>
        <div className="checkpoint-body">
          <h3 className="checkpoint-title">{checkpoint.title}</h3>
          {renderBody()}
        </div>
      </div>
    </div>
  );
}
