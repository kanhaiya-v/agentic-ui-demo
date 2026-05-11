"use client";

// The home/landing view. Big centered composer with a textarea, file
// attachments, and a send button. Below that: prompt ideas + recent
// sessions. On submit, the parent (page.tsx) initiates the FLIP-morph
// transition into the workspace.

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
    icon: "▤",
    title: "Review an NDA against our playbook",
    body: "Flag deviations, generate a redline, surface obligations.",
  },
  {
    icon: "⇄",
    title: "Compare two MSA drafts",
    body: "Diff clause-by-clause and call out material changes.",
  },
  {
    icon: "⊙",
    title: "Extract obligations from a signed contract",
    body: "Build a tracker of what we owe and when.",
  },
  {
    icon: "⌕",
    title: "Find every contract with auto-renewal",
    body: "Across the repository, with notice windows.",
  },
  {
    icon: "✎",
    title: "Draft a vendor DPA from a template",
    body: "Customize using the counterparty's data flows.",
  },
  {
    icon: "⌃",
    title: "Summarize a 60-page services agreement",
    body: "Plain-language brief for the business owner.",
  },
];

const RECENT_SESSIONS: {
  title: string;
  agent: string;
  when: string;
  status: "done" | "paused" | "failed";
  deviations: number | null;
}[] = [
  {
    title: "MSA review — Helio Networks",
    agent: "contract-reviewer",
    when: "2h ago",
    status: "done",
    deviations: 2,
  },
  {
    title: "Q4 renewals tracker",
    agent: "obligations-extractor",
    when: "yesterday",
    status: "done",
    deviations: 0,
  },
  {
    title: "DPA draft — Globex",
    agent: "drafting-agent",
    when: "yesterday",
    status: "paused",
    deviations: null,
  },
  {
    title: "NDA batch (12 docs)",
    agent: "contract-reviewer",
    when: "3d ago",
    status: "done",
    deviations: 7,
  },
];

export function HomeView({
  onSubmit,
  transitioning,
  onViewAllSessions,
}: HomeViewProps) {
  const [prompt, setPrompt] = useState("");
  const [files, setFiles] = useState<FileEntry[]>([
    { name: "Northstar_MutualNDA_v3.pdf", size: "284 KB" },
  ]);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    taRef.current?.focus();
  }, []);

  const submit = () => {
    const text =
      prompt.trim() ||
      "Review the attached NDA against our standard playbook. Flag any deviations, generate a redline, and surface obligations.";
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
            Acme Legal · Contract Agent
          </div>
          <h1 className="home-hello-title">
            <span>What can I </span>
            <span className="serif">review</span>
            <span> for you, Mike?</span>
          </h1>
          <div className="home-hello-sub">
            Drop a contract or describe what you need. I&apos;ll work through it
            step by step and pause for your input when it matters.
          </div>
        </div>

        <div className="hero-composer">
          <div className="hero-composer-inner">
            <textarea
              ref={taRef}
              className="hero-textarea"
              placeholder="Ask the contract agent — e.g. 'Review this NDA from Northstar against our playbook and flag deviations…'"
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
                        name: `Document_${files.length + 1}.pdf`,
                        size: "—",
                      },
                    ])
                  }
                >
                  <span className="mono">+</span> Attach
                </button>
                <button className="hero-chip">
                  <span className="mono">⌥</span> Playbook v12
                </button>
                <button className="hero-chip">
                  <span className="mono">≡</span> contract-reviewer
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
