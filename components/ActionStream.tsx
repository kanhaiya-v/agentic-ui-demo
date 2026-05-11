"use client";

// Pillar 3: Agent Log (formerly "Action Stream").
// Append-only audit trail of every tool call. Each row: tool name, args,
// status (pending/done/failed), result, and duration.

import { useEffect, useRef } from "react";

export interface ActionRow {
  id: string;
  name: string;
  args: Record<string, string | number | string[] | number[]>;
  status: "pending" | "done" | "failed";
  duration: number;
  result: string;
}

interface ActionStreamProps {
  actions: ActionRow[];
}

function FormattedArgs({
  args,
}: {
  args: Record<string, string | number | string[] | number[]>;
}) {
  const entries = Object.entries(args);
  return (
    <>
      {entries.map(([k, v], i) => (
        <span key={k}>
          {i > 0 && ", "}
          <span className="k">{k}:</span>{" "}
          {Array.isArray(v) ? `[${v.join(", ")}]` : `"${String(v)}"`}
        </span>
      ))}
    </>
  );
}

export function ActionStream({ actions }: ActionStreamProps) {
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [actions]);

  return (
    <div className="pane" style={{ position: "relative" }}>
      <div className="pane-head">
        <div className="pane-title">Agent Log</div>
        <div className="pane-meta">{actions.length} calls</div>
      </div>
      <div className="pane-body tight" ref={bodyRef}>
        {actions.length === 0 && (
          <div className="empty">No tool calls yet. Each call appends here.</div>
        )}
        <div className="actions">
          {actions.map((a) => (
            <div key={a.id} className={`action ${a.status}`}>
              <span className="marker" />
              <div className="action-main">
                <div className="action-name">
                  {a.name}
                  <span style={{ color: "var(--muted-2)" }}>(</span>
                  <span className="action-args">
                    <FormattedArgs args={a.args} />
                  </span>
                  <span style={{ color: "var(--muted-2)" }}>)</span>
                </div>
                {a.status === "pending" && (
                  <div className="action-result" style={{ color: "var(--warn)" }}>
                    running…
                  </div>
                )}
                {a.status === "done" && (
                  <div className="action-result">→ {a.result}</div>
                )}
                {a.status === "failed" && (
                  <div className="action-result failed">✗ {a.result}</div>
                )}
              </div>
              <div className="action-time">
                {a.status === "pending" ? "··· ms" : `${a.duration} ms`}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
