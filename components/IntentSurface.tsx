"use client";

// Pillar 1: Trip Agent (intent surface).
// A chat thread with the user's prompt + attachments, an agent ack,
// and a follow-up composer at the bottom of the column.

import { Icon } from "./icons";
import type { Intent } from "@/lib/runScript";

interface IntentSurfaceProps {
  intent: Intent;
  status: "idle" | "running" | "paused" | "done";
}

export function IntentSurface({ intent, status }: IntentSurfaceProps) {
  return (
    <div className="col" style={{ position: "relative" }}>
      <div className="pane" style={{ borderBottom: "none" }}>
        <div className="pane-head">
          <div className="pane-title">Trip Agent</div>
          <div className="pane-meta">run_8c3a · {intent.submittedAt}</div>
        </div>
        <div className="pane-body" style={{ paddingBottom: 0 }}>
          <div className="intent-thread">
            <div className="msg user">
              <div className="msg-meta">
                <div className="avatar user">MG</div>
                <span>{intent.user}</span>
                <span>·</span>
                <span>{intent.submittedAt}</span>
              </div>
              <div className="msg-body">
                {intent.prompt}
                {intent.attachments.length > 0 && (
                  <div className="attachments">
                    {intent.attachments.map((a, i) => (
                      <div className="attachment" key={i}>
                        <Icon.doc />
                        <span className="name">{a.name}</span>
                        <span className="size">{a.size}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="msg agent">
              <div className="msg-meta">
                <div className="avatar agent">TA</div>
                <span>Trip Agent</span>
                <span>·</span>
                <span>{intent.submittedAt}</span>
              </div>
              <div
                className="msg-body"
                style={{ fontSize: 12, color: "var(--muted)" }}
              >
                {status === "idle" && "Ready when you are."}
                {status === "running" &&
                  "On it. Researching flights, lodging, and things to do — I'll narrate as I go."}
                {status === "paused" &&
                  "Paused — I need your input on a tradeoff before continuing. See the checkpoint."}
                {status === "done" &&
                  "Trip is ready. Itinerary, bookings, and budget are on the Outcome Canvas."}
              </div>
            </div>
          </div>
        </div>
        <div className="composer">
          <div className="composer-row">
            <textarea
              placeholder="Send a follow-up — e.g. 'can we add a day trip to Kamakura?'"
              defaultValue=""
            />
            <div className="composer-actions">
              <div className="chip-row">
                <span className="chip">
                  <Icon.attach /> Attach
                </span>
                <span className="chip">Preferences</span>
              </div>
              <button className="send-btn" disabled>
                <Icon.send /> Send
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
