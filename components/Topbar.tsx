"use client";

// Top app bar: brand, breadcrumbs, sessions toggle, run-status pill.
// The sessions toggle (next to the breadcrumbs) opens the floating
// SessionsSidebar so the user can switch sessions without leaving the
// workspace.

interface TopbarProps {
  status: "idle" | "running" | "paused" | "done";
  onHome: () => void;
  /** Optional — shown only when the workspace is visible. */
  onToggleSidebar?: () => void;
  /** When true, the Sessions button gets the "active" treatment. */
  sidebarOpen?: boolean;
  /** Current session title for the trailing breadcrumb. */
  sessionTitle?: string;
}

export function Topbar({
  status,
  onHome,
  onToggleSidebar,
  sidebarOpen,
  sessionTitle,
}: TopbarProps) {
  return (
    <div className="topbar">
      <div className="left">
        <button
          className="brand"
          onClick={onHome}
          style={{
            background: "transparent",
            border: "none",
            padding: 0,
            cursor: "pointer",
            font: "inherit",
            color: "inherit",
          }}
        >
          <div className="brand-mark">A</div>
          <span>Agentic UI</span>
        </button>
        <div className="crumbs">
          <span>Acme Travel</span>
          <span className="sep">/</span>
          <span>Trip Agent</span>
          <span className="sep">/</span>
          <span style={{ color: "var(--ink)" }}>
            {sessionTitle ?? "Tokyo cherry blossom trip"}
          </span>
        </div>
        {onToggleSidebar && (
          <button
            className={`topbar-sessions-btn mono ${sidebarOpen ? "active" : ""}`}
            onClick={onToggleSidebar}
            aria-expanded={sidebarOpen ? "true" : "false"}
            title="Switch session"
          >
            <span className="topbar-sessions-icon" aria-hidden>
              ≡
            </span>
            Sessions
          </button>
        )}
      </div>
      <div className="right">
        <span className={`runtag ${status}`}>
          <span className="dot" />
          {status === "running" && "running"}
          {status === "paused" && "paused — input needed"}
          {status === "done" && "completed"}
          {status === "idle" && "idle"}
        </span>
      </div>
    </div>
  );
}
