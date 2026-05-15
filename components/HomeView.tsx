"use client";

// The home/landing view. Big centered composer with a textarea, file
// attachments, and a send button. Below that: prompt ideas + recent
// sessions, plus a "View all sessions" button. On submit, the parent
// (page.tsx) initiates the FLIP-morph transition into the workspace.

import { useEffect, useRef, useState } from "react";

interface FileEntry {
  name: string;
  size: string;
}

interface HomeViewProps {
  onSubmit: (payload: { prompt: string; files: FileEntry[] }) => void;
  transitioning: boolean;
  onViewAllSessions: () => void;
}

const PROMPT_IDEAS = [
  {
    icon: "✿",
    title: "Plan a 5-day Tokyo trip in cherry blossom season",
    body: "Food + culture focus, late March dates, mid-range budget.",
  },
  {
    icon: "▤",
    title: "Weekend getaway in Lisbon under $1,500",
    body: "Two travelers, walking-friendly stays, good seafood.",
  },
  {
    icon: "❄",
    title: "Solo trip to Reykjavik for the Northern Lights",
    body: "Best aurora dates + day-trip routes from the city.",
  },
  {
    icon: "⇄",
    title: "Compare Bali and Costa Rica for a beach week",
    body: "Same dates, same budget — surface where each wins.",
  },
  {
    icon: "✎",
    title: "Family of four in Mexico City for spring break",
    body: "Kid-friendly museums, neighborhoods, food spots.",
  },
  {
    icon: "⌃",
    title: "Sketch a two-week Patagonia adventure",
    body: "El Chaltén, Torres del Paine, with rest days.",
  },
];

const RECENT_SESSIONS: {
  title: string;
  agent: string;
  when: string;
  status: "done" | "paused" | "failed";
  destination: string;
}[] = [
  {
    title: "Weekend in Lisbon",
    agent: "trip-planner",
    when: "2h ago",
    status: "done",
    destination: "Lisbon, Portugal",
  },
  {
    title: "Northern Lights in Reykjavik",
    agent: "trip-planner",
    when: "yesterday",
    status: "done",
    destination: "Reykjavik, Iceland",
  },
  {
    title: "Bali vs. Costa Rica beach week",
    agent: "trip-comparator",
    when: "yesterday",
    status: "paused",
    destination: "Bali · Costa Rica",
  },
  {
    title: "Patagonia hiking adventure",
    agent: "trip-planner",
    when: "3d ago",
    status: "done",
    destination: "Patagonia, Argentina",
  },
];

export function HomeView({
  onSubmit,
  transitioning,
  onViewAllSessions,
}: HomeViewProps) {
  const [prompt, setPrompt] = useState("");
  const [files, setFiles] = useState<FileEntry[]>([
    { name: "travel_preferences.md", size: "8 KB" },
  ]);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    taRef.current?.focus();
  }, []);

  const submit = () => {
    const text =
      prompt.trim() ||
      "Plan a 5-night trip to Tokyo in late March for two people. Budget around $5,500 total. Food and culture focus, see the cherry blossoms.";
    onSubmit({ prompt: text, files });
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      submit();
    }
  };

  const fillPrompt = (idea: (typeof PROMPT_IDEAS)[number]) => {
    setPrompt(idea.title + ".");
    taRef.current?.focus();
  };

  return (
    <div className={`home-root ${transitioning ? "home-leaving" : ""}`}>
      <div className="home-bg" />

      <div className="home-inner">
        <div className="home-hello">
          <div className="home-hello-eyebrow mono">
            Acme Travel · Trip Agent
          </div>
          <h1 className="home-hello-title">
            <span>Where shall I </span>
            <span className="serif">plan</span>
            <span> a trip for you, Mike?</span>
          </h1>
          <div className="home-hello-sub">
            Drop a destination or describe what you have in mind. I&apos;ll
            research flights, lodging, and things to do — pausing to ask when
            there&apos;s a real tradeoff.
          </div>
        </div>

        <div className="hero-composer">
          <div className="hero-composer-inner">
            <textarea
              ref={taRef}
              className="hero-textarea"
              placeholder="Ask the trip agent — e.g. 'Plan a 5-day Tokyo trip for two in late March, ~$5,500, food and culture focus…'"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={onKey}
              rows={3}
            />
            {files.length > 0 && (
              <div className="hero-files">
                {files.map((f, i) => (
                  <div className="hero-file" key={i}>
                    <span className="hero-file-icon">▤</span>
                    <span className="hero-file-name">{f.name}</span>
                    <span className="hero-file-size">{f.size}</span>
                    <button
                      className="hero-file-x"
                      onClick={() =>
                        setFiles(files.filter((_, j) => j !== i))
                      }
                      aria-label="Remove"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="hero-actions">
              <div className="hero-actions-left">
                <button
                  className="hero-chip"
                  onClick={() =>
                    setFiles([
                      ...files,
                      {
                        name: `wishlist_${files.length + 1}.md`,
                        size: "—",
                      },
                    ])
                  }
                >
                  <span className="mono">+</span> Attach
                </button>
                <button className="hero-chip">
                  <span className="mono">⌥</span> Preferences
                </button>
                <button className="hero-chip">
                  <span className="mono">≡</span> trip-planner
                </button>
              </div>
              <div className="hero-actions-right">
                <span className="hero-hint mono">⌘ + ↵</span>
                <button
                  className="hero-send"
                  onClick={submit}
                  disabled={transitioning}
                >
                  Send <span className="mono">→</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="home-sections">
          <div className="home-section">
            <div className="home-section-head">
              <div className="home-section-title mono">Prompt ideas</div>
              <div className="home-section-meta mono">6 starters</div>
            </div>
            <div className="prompt-ideas">
              {PROMPT_IDEAS.map((idea, i) => (
                <button
                  key={i}
                  className="prompt-idea"
                  onClick={() => fillPrompt(idea)}
                >
                  <span className="prompt-idea-icon mono">{idea.icon}</span>
                  <div className="prompt-idea-text">
                    <div className="prompt-idea-title">{idea.title}</div>
                    <div className="prompt-idea-body">{idea.body}</div>
                  </div>
                  <span className="prompt-idea-arrow mono">→</span>
                </button>
              ))}
            </div>
          </div>

          <div className="home-section">
            <div className="home-section-head">
              <div className="home-section-title mono">Recent sessions</div>
              <div className="home-section-meta mono">last 7 days</div>
            </div>
            <div className="recent-sessions">
              {RECENT_SESSIONS.map((s, i) => (
                <button key={i} className="recent-session">
                  <div className={`recent-status ${s.status}`} />
                  <div className="recent-session-main">
                    <div className="recent-session-title">{s.title}</div>
                    <div className="recent-session-meta mono">
                      {s.agent} · {s.when} · {s.destination}
                      {s.status === "paused" && <> · awaiting input</>}
                    </div>
                  </div>
                  <span className="recent-session-arrow mono">↗</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="home-view-all">
          <button
            className="home-view-all-btn"
            onClick={onViewAllSessions}
            disabled={transitioning}
          >
            View all sessions <span className="mono">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
