"use client";

// The app entry. View state machine:
//   home → transitioning → workspace (FLIP-morph on home submit)
//   home → sessions → workspace            (from the table's row action)
//   workspace ↔ sidebar open               (in-place session switch)

import { useCallback, useEffect, useState } from "react";
import {
  RUN_SCRIPT,
  type Intent,
  type CheckpointEvent,
} from "@/lib/runScript";
import { SESSIONS, type Session } from "@/lib/sessions";
import { HomeView } from "@/components/HomeView";
import { Topbar } from "@/components/Topbar";
import { Transport } from "@/components/Transport";
import { IntentSurface } from "@/components/IntentSurface";
import { DeliberationStream, type DelibStep } from "@/components/DeliberationStream";
import { ActionStream, type ActionRow } from "@/components/ActionStream";
import { CheckpointCard } from "@/components/CheckpointCard";
import { OutcomeCanvas } from "@/components/OutcomeCanvas";
import { SessionsPage } from "@/components/SessionsPage";
import { SessionsSidebar } from "@/components/SessionsSidebar";

type View = "home" | "transitioning" | "workspace" | "sessions";

const DEFAULT_SESSION_ID = SESSIONS[0]?.id ?? "run_8c3a";

// Derive a tailored intent from a session row — keeps the workspace's
// surrounding chrome session-specific even though every session shares the
// one scripted RUN_SCRIPT for playback.
function intentForSession(session: Session): Intent {
  const parts: string[] = [`Plan: ${session.title}.`];
  if (session.destination) parts.push(`Destination: ${session.destination}.`);
  if (session.nights != null) parts.push(`Length: ${session.nights} nights.`);
  if (session.travelers != null) {
    parts.push(
      `Party: ${session.travelers} traveler${session.travelers === 1 ? "" : "s"}.`
    );
  }
  if (session.budget != null) {
    parts.push(`Budget: ~$${session.budget.toLocaleString()}.`);
  }
  return {
    ...RUN_SCRIPT.intent,
    prompt: parts.join(" "),
    attachments: RUN_SCRIPT.intent.attachments,
    submittedAt: session.when,
  };
}

export default function App() {
  const [view, setView] = useState<View>("home");
  const [sessionsLeaving, setSessionsLeaving] = useState(false);
  const [intent, setIntent] = useState<Intent>(RUN_SCRIPT.intent);
  const [activeSessionId, setActiveSessionId] = useState<string>(DEFAULT_SESSION_ID);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Run state
  const [cursor, setCursor] = useState(0);
  const [delibSteps, setDelibSteps] = useState<DelibStep[]>([]);
  const [actions, setActions] = useState<ActionRow[]>([]);
  const [checkpoint, setCheckpoint] = useState<CheckpointEvent | null>(null);
  const [outcomeReady, setOutcomeReady] = useState(false);
  const [playing, setPlaying] = useState(false);

  const totalEvents = RUN_SCRIPT.events.length;

  const activeSession =
    SESSIONS.find((s) => s.id === activeSessionId) ?? SESSIONS[0];

  // Reset run state (cursor, delib, actions, checkpoint, outcome, playing)
  const resetRunState = useCallback((startPlaying: boolean) => {
    setCursor(0);
    setDelibSteps([]);
    setActions([]);
    setCheckpoint(null);
    setOutcomeReady(false);
    setPlaying(startPlaying);
  }, []);

  // Submit from HomeView — populate intent and start the FLIP transition.
  const handleHomeSubmit = useCallback(
    ({
      prompt,
      files,
    }: {
      prompt: string;
      files: { name: string; size: string }[];
    }) => {
      setIntent({
        ...RUN_SCRIPT.intent,
        prompt,
        attachments:
          files.length > 0
            ? files.map((f) => ({ name: f.name, size: f.size, pages: null }))
            : RUN_SCRIPT.intent.attachments,
      });
      setActiveSessionId(DEFAULT_SESSION_ID);
      resetRunState(false);
      setView("transitioning");
    },
    [resetRunState]
  );

  // FLIP animation: morph the hero composer into the workspace's intent composer
  useEffect(() => {
    if (view !== "transitioning") return;
    const hero = document.querySelector<HTMLElement>(".hero-composer");
    const target = document.querySelector<HTMLElement>(".workspace .composer");

    if (!hero || !target) {
      const t = setTimeout(() => {
        setView("workspace");
        setTimeout(() => setPlaying(true), 200);
      }, 280);
      return () => clearTimeout(t);
    }

    target.classList.add("flip-target-hidden");
    const a = hero.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const dx = b.left - a.left;
    const dy = b.top - a.top;
    const sx = b.width / a.width;
    const sy = b.height / a.height;

    hero.style.transformOrigin = "top left";
    hero.style.transition = "none";
    hero.style.transform = "translate(0px, 0px) scale(1, 1)";
    void hero.offsetWidth;
    hero.style.transition =
      "transform 560ms cubic-bezier(0.65, 0, 0.35, 1), opacity 220ms ease-out 380ms";
    requestAnimationFrame(() => {
      hero.style.transform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
      hero.style.opacity = "0";
    });

    const t1 = setTimeout(() => {
      target.classList.remove("flip-target-hidden");
      setView("workspace");
      setTimeout(() => setPlaying(true), 200);
    }, 600);

    return () => {
      clearTimeout(t1);
      target.classList.remove("flip-target-hidden");
      hero.style.transition = "";
      hero.style.transform = "";
      hero.style.opacity = "";
    };
  }, [view]);

  const goHome = useCallback(() => {
    setView("home");
    setSessionsLeaving(false);
    setSidebarOpen(false);
    resetRunState(false);
  }, [resetRunState]);

  const reset = useCallback(() => {
    resetRunState(true);
  }, [resetRunState]);

  const openSessionsPage = useCallback(() => {
    setSessionsLeaving(false);
    setView("sessions");
  }, []);

  const closeSessionsPage = useCallback(() => {
    setSessionsLeaving(true);
    setTimeout(() => {
      setView("home");
      setSessionsLeaving(false);
    }, 240);
  }, []);

  // Open a specific session in the workspace. Used by both the sessions
  // table row action and the floating sidebar.
  const openSession = useCallback(
    (sessionId: string, opts: { animateOut?: boolean } = {}) => {
      const session = SESSIONS.find((s) => s.id === sessionId);
      if (!session) return;
      setActiveSessionId(session.id);
      setIntent(intentForSession(session));
      resetRunState(true);

      if (opts.animateOut) {
        setSessionsLeaving(true);
        setTimeout(() => {
          setView("workspace");
          setSessionsLeaving(false);
        }, 240);
      } else {
        setView("workspace");
      }
    },
    [resetRunState]
  );

  const handleSessionsRowOpen = useCallback(
    (sessionId: string) => openSession(sessionId, { animateOut: true }),
    [openSession]
  );

  const handleSidebarSelect = useCallback(
    (sessionId: string) => {
      openSession(sessionId);
      setSidebarOpen(false);
    },
    [openSession]
  );

  const status: "idle" | "running" | "paused" | "done" = checkpoint
    ? "paused"
    : cursor >= totalEvents
    ? "done"
    : cursor === 0
    ? "idle"
    : "running";

  // Process the next scripted event
  const processNext = useCallback(() => {
    setCursor((c) => {
      if (c >= totalEvents) return c;
      const ev = RUN_SCRIPT.events[c];

      if (ev.kind === "deliberate") {
        const stepIdx = ev.step;
        setDelibSteps((prev) => {
          const cleaned = prev.map((s) => ({ ...s, streaming: false }));
          return [
            ...cleaned,
            { step: stepIdx, text: "", streaming: true, fullText: ev.text },
          ];
        });
      } else if (ev.kind === "tool") {
        setActions((prev) => [
          ...prev,
          {
            id: ev.id,
            name: ev.name,
            args: ev.args,
            status: "pending",
            duration: 0,
            result: "",
          },
        ]);
      } else if (ev.kind === "tool-update") {
        setActions((prev) =>
          prev.map((a) =>
            a.id === ev.id
              ? {
                  ...a,
                  status: ev.status,
                  duration: ev.duration,
                  result: ev.result,
                }
              : a
          )
        );
      } else if (ev.kind === "checkpoint") {
        setCheckpoint(ev);
        setPlaying(false);
        return c + 1;
      } else if (ev.kind === "checkpoint-resolve") {
        return c;
      } else if (ev.kind === "outcome-ready") {
        setOutcomeReady(true);
      }
      return c + 1;
    });
  }, [totalEvents]);

  // Streaming typewriter for the active deliberation step
  useEffect(() => {
    const last = delibSteps[delibSteps.length - 1];
    if (!last || !last.streaming || last.text === last.fullText) return;
    const charsPerTick = 3;
    const tickMs = 18;
    const handle = setTimeout(() => {
      setDelibSteps((prev) => {
        const copy = [...prev];
        const i = copy.length - 1;
        const cur = copy[i];
        if (!cur.streaming) return prev;
        const nextLen = Math.min(
          cur.fullText.length,
          cur.text.length + charsPerTick
        );
        copy[i] = {
          ...cur,
          text: cur.fullText.slice(0, nextLen),
          streaming: nextLen < cur.fullText.length,
        };
        return copy;
      });
    }, tickMs);
    return () => clearTimeout(handle);
  }, [delibSteps]);

  // Ticker that advances events while playing
  useEffect(() => {
    if (!playing || checkpoint) return;
    if (cursor >= totalEvents) {
      setPlaying(false);
      return;
    }

    const ev = RUN_SCRIPT.events[cursor];
    let delay = 600;

    if (ev.kind === "deliberate") {
      const last = delibSteps[delibSteps.length - 1];
      if (last && last.streaming) {
        const remaining = last.fullText.length - last.text.length;
        delay = Math.max(120, remaining * 6);
      } else if (
        delibSteps.length === 0 ||
        delibSteps[delibSteps.length - 1].step !== ev.step
      ) {
        delay = 200;
      } else {
        delay = 250;
      }
    } else if (ev.kind === "tool") {
      delay = 200;
    } else if (ev.kind === "tool-update") {
      delay = Math.min(900, (ev.duration || 600) * 0.6);
    } else if (ev.kind === "checkpoint") {
      delay = 400;
    } else if (ev.kind === "checkpoint-resolve") {
      delay = 0;
    } else if (ev.kind === "outcome-ready") {
      delay = 600;
    }

    const handle = setTimeout(processNext, delay);
    return () => clearTimeout(handle);
  }, [playing, cursor, checkpoint, delibSteps, processNext, totalEvents]);

  const resolveCheckpoint = useCallback(() => {
    setCheckpoint(null);
    setCursor((c) => {
      const next = RUN_SCRIPT.events[c];
      return next && next.kind === "checkpoint-resolve" ? c + 1 : c;
    });
    setPlaying(true);
  }, []);

  const showWorkspaceChrome = view === "workspace";
  const sessionTitle = activeSession?.title;

  return (
    <div className="app">
      {(view === "home" || view === "transitioning") && (
        <HomeView
          onSubmit={handleHomeSubmit}
          transitioning={view === "transitioning"}
          onViewAllSessions={openSessionsPage}
        />
      )}

      {view === "sessions" && (
        <SessionsPage
          onOpen={handleSessionsRowOpen}
          onBack={closeSessionsPage}
          leaving={sessionsLeaving}
        />
      )}

      <Topbar
        status={status}
        onHome={goHome}
        sessionTitle={sessionTitle}
        onToggleSidebar={
          showWorkspaceChrome ? () => setSidebarOpen((o) => !o) : undefined
        }
        sidebarOpen={sidebarOpen}
      />

      <div
        className={`workspace ${
          view === "home" ? "workspace-enter" : "workspace-enter-active"
        }`}
      >
        <IntentSurface intent={intent} status={status} />

        <OutcomeCanvas outcome={RUN_SCRIPT.outcome} ready={outcomeReady} />

        <div className="col col-mid last" style={{ position: "relative" }}>
          <DeliberationStream steps={delibSteps} runStatus={status} />
          <ActionStream actions={actions} />

          {checkpoint && (
            <CheckpointCard
              checkpoint={checkpoint}
              onResolve={resolveCheckpoint}
            />
          )}
        </div>
      </div>

      <Transport
        playing={playing}
        status={status}
        progress={cursor / totalEvents}
        onPlayPause={() => setPlaying((p) => !p)}
        onStep={() => {
          setPlaying(false);
          processNext();
        }}
        onReset={reset}
      />

      <SessionsSidebar
        open={sidebarOpen && showWorkspaceChrome}
        activeId={activeSessionId}
        onClose={() => setSidebarOpen(false)}
        onSelect={handleSidebarSelect}
      />
    </div>
  );
}
