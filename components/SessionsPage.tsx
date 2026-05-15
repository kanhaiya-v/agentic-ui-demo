"use client";

// Full-screen sessions table view. Lives alongside the home view as another
// "screen" inside the app's view state machine. From here the user clicks
// a row's action button to jump into the agent workspace for that session.

import { useMemo, useState } from "react";
import { SESSIONS, paginate, type Session } from "@/lib/sessions";
import { Pagination } from "./Pagination";

const PAGE_SIZE = 10;

interface SessionsPageProps {
  onOpen: (sessionId: string) => void;
  onBack: () => void;
  leaving: boolean;
}

function fmtBudget(s: Session): React.ReactNode {
  if (s.budget == null) return <span className="dim">—</span>;
  return `$${s.budget.toLocaleString()}`;
}

function fmtNights(s: Session): React.ReactNode {
  if (s.nights == null) return <span className="dim">—</span>;
  return s.nights;
}

export function SessionsPage({ onOpen, onBack, leaving }: SessionsPageProps) {
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<"all" | "done" | "paused" | "failed">(
    "all"
  );

  const filtered = useMemo(
    () => (filter === "all" ? SESSIONS : SESSIONS.filter((s) => s.status === filter)),
    [filter]
  );
  const { pageItems, totalPages, total } = paginate(filtered, page, PAGE_SIZE);

  // If the current page no longer exists after filtering, jump back to 1.
  if (page > totalPages && page !== 1) {
    setPage(1);
  }

  return (
    <div
      className={`sessions-root ${leaving ? "sessions-leaving" : "sessions-entering"}`}
    >
      <div className="sessions-inner">
        <div className="sessions-head">
          <div className="sessions-eyebrow mono">Acme Travel · All sessions</div>
          <h1 className="sessions-title">
            <span>Every </span>
            <span className="serif">trip</span>
            <span> the agent has planned</span>
          </h1>
          <div className="sessions-sub">
            Browse every run by the Trip Agent and its siblings. Open one to
            see the full reasoning, action log, itinerary, and bookings.
          </div>
        </div>

        <div className="sessions-toolbar">
          <button className="sessions-back" onClick={onBack}>
            ← Back to home
          </button>
          <div className="sessions-filter-row">
            {(["all", "done", "paused", "failed"] as const).map((f) => (
              <button
                key={f}
                className={`sessions-filter mono ${filter === f ? "active" : ""}`}
                onClick={() => {
                  setFilter(f);
                  setPage(1);
                }}
              >
                {f === "all" ? "All" : f[0].toUpperCase() + f.slice(1)}
                <span className="count">
                  {f === "all"
                    ? SESSIONS.length
                    : SESSIONS.filter((s) => s.status === f).length}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="sessions-card">
          <table className="sessions-table">
            <thead>
              <tr>
                <th style={{ width: 18 }} aria-label="Status" />
                <th>Session</th>
                <th style={{ width: 170 }}>Agent</th>
                <th style={{ width: 180 }}>Destination</th>
                <th style={{ width: 90 }}>When</th>
                <th style={{ width: 70, textAlign: "right" }}>Nights</th>
                <th style={{ width: 90, textAlign: "right" }}>Budget</th>
                <th style={{ width: 110, textAlign: "right" }} />
              </tr>
            </thead>
            <tbody>
              {pageItems.map((s) => (
                <tr key={s.id} className="sessions-row">
                  <td>
                    <span className={`session-dot ${s.status}`} />
                  </td>
                  <td>
                    <div className="session-cell-title">{s.title}</div>
                    <div className="session-cell-meta mono">{s.id}</div>
                  </td>
                  <td className="mono session-cell-mono">{s.agent}</td>
                  <td className="session-cell-counterparty">
                    {s.destination}
                  </td>
                  <td className="mono session-cell-mono dim">{s.when}</td>
                  <td className="mono session-cell-mono" style={{ textAlign: "right" }}>
                    {fmtNights(s)}
                  </td>
                  <td className="mono session-cell-mono" style={{ textAlign: "right" }}>
                    {fmtBudget(s)}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <button
                      className="session-open"
                      onClick={() => onOpen(s.id)}
                    >
                      Open <span className="mono">→</span>
                    </button>
                  </td>
                </tr>
              ))}
              {pageItems.length === 0 && (
                <tr>
                  <td colSpan={8} className="sessions-empty">
                    No sessions match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          pageSize={PAGE_SIZE}
          total={total}
        />
      </div>
    </div>
  );
}
