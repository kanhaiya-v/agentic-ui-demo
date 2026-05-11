"use client";

// Floating sessions sidebar — opened from the workspace topbar to switch
// the agent's active session without leaving the workspace.

import { useEffect, useState } from "react";
import { SESSIONS, paginate } from "@/lib/sessions";
import { Pagination } from "./Pagination";

const PAGE_SIZE = 8;

interface SessionsSidebarProps {
  open: boolean;
  activeId: string | null;
  onClose: () => void;
  onSelect: (sessionId: string) => void;
}

export function SessionsSidebar({
  open,
  activeId,
  onClose,
  onSelect,
}: SessionsSidebarProps) {
  const [page, setPage] = useState(1);

  // Reset paging to land on the page containing the active session
  // whenever the sidebar is opened.
  useEffect(() => {
    if (!open) return;
    if (!activeId) {
      setPage(1);
      return;
    }
    const idx = SESSIONS.findIndex((s) => s.id === activeId);
    if (idx >= 0) {
      setPage(Math.floor(idx / PAGE_SIZE) + 1);
    } else {
      setPage(1);
    }
  }, [open, activeId]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const { pageItems, totalPages, total } = paginate(SESSIONS, page, PAGE_SIZE);

  return (
    <>
      <div
        className={`sidebar-backdrop ${open ? "open" : ""}`}
        onClick={onClose}
        aria-hidden={!open}
      />
      <aside
        className={`sidebar ${open ? "open" : ""}`}
        aria-label="Sessions"
        aria-hidden={!open}
      >
        <div className="sidebar-head">
          <div className="sidebar-title mono">Sessions</div>
          <button
            className="sidebar-close"
            onClick={onClose}
            aria-label="Close sessions panel"
          >
            ×
          </button>
        </div>

        <div className="sidebar-list">
          {pageItems.map((s) => {
            const active = s.id === activeId;
            return (
              <button
                key={s.id}
                className={`sidebar-item ${active ? "active" : ""}`}
                onClick={() => onSelect(s.id)}
              >
                <span className={`session-dot ${s.status}`} />
                <div className="sidebar-item-main">
                  <div className="sidebar-item-title">{s.title}</div>
                  <div className="sidebar-item-meta mono">
                    {s.agent} · {s.when}
                    {s.deviations != null && (
                      <>
                        {" "}
                        · {s.deviations} deviation
                        {s.deviations === 1 ? "" : "s"}
                      </>
                    )}
                    {s.status === "paused" && <> · awaiting input</>}
                  </div>
                </div>
                {active && <span className="sidebar-active-tag mono">live</span>}
              </button>
            );
          })}
        </div>

        <div className="sidebar-foot">
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
            pageSize={PAGE_SIZE}
            total={total}
            compact
          />
        </div>
      </aside>
    </>
  );
}
