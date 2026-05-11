"use client";

// Pillar 5: Outcome Canvas. Generic shell with tabbed artifact renderers.
// Each tab dispatches to its own sub-view: Summary, Redline, Obligations, Q&A.
// Adding a new artifact type = adding a new tab + sub-view; the shell stays.

import { useState } from "react";
import type { Outcome } from "@/lib/runScript";

interface OutcomeCanvasProps {
  outcome: Outcome;
  ready: boolean;
}

type TabId = "summary" | "redline" | "obligations" | "qa";

export function OutcomeCanvas({ outcome, ready }: OutcomeCanvasProps) {
  const [tab, setTab] = useState<TabId>("summary");

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: "summary", label: "Summary" },
    { id: "redline", label: "Redline", count: outcome.redline.length },
    { id: "obligations", label: "Obligations", count: outcome.obligations.length },
    { id: "qa", label: "Q&A" },
  ];

  return (
    <div className="col" style={{ position: "relative" }}>
      <div className="pane-head">
        <div className="pane-title">Outcome</div>
        <div className="pane-meta">
          {ready ? "deliverable · 3 artifacts" : "building…"}
        </div>
      </div>

      {!ready && (
        <div className="outcome-empty">
          <div className="outcome-empty-inner">
            <div className="icon">∅</div>
            <h3>No deliverable yet</h3>
            <p>
              The agent will assemble the redline, obligations, and summary here
              once the run completes.
            </p>
          </div>
        </div>
      )}

      {ready && (
        <>
          <div className="outcome-tabs">
            {tabs.map((t) => (
              <button
                key={t.id}
                className={`outcome-tab ${tab === t.id ? "active" : ""}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
                {t.count != null && <span className="count">{t.count}</span>}
              </button>
            ))}
          </div>
          <div className="pane-body tight" style={{ overflow: "auto" }}>
            {tab === "summary" && <SummaryView outcome={outcome} />}
            {tab === "redline" && <RedlineView items={outcome.redline} />}
            {tab === "obligations" && (
              <ObligationsView items={outcome.obligations} />
            )}
            {tab === "qa" && <QAView outcome={outcome} />}
          </div>
        </>
      )}
    </div>
  );
}

function SummaryView({ outcome }: { outcome: Outcome }) {
  return (
    <div className="summary-wrap">
      <h1>{outcome.summary.title}</h1>
      <div className="sub">{outcome.summary.subtitle}</div>
      <div className="verdict">
        <strong>Verdict:</strong> {outcome.summary.verdict}
      </div>
      <div className="stats-grid">
        {outcome.summary.stats.map((s) => (
          <div className="stat" key={s.label}>
            <div className="label">{s.label}</div>
            <div className="value">{s.value}</div>
          </div>
        ))}
      </div>
      <div className="narrative">{outcome.summary.narrative}</div>

      <h2>Citations</h2>
      <div className="citations">
        {outcome.citations.map((c) => (
          <div className="citation" key={c.id}>
            <span className="num">{c.id}</span>
            <span className="doc">{c.doc}</span>
            <span className="loc">{c.loc}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function RedlineView({ items }: { items: Outcome["redline"] }) {
  return (
    <div className="redline-list">
      {items.map((r) => (
        <div className="redline-item" key={r.id}>
          <div className="redline-head">
            <span className="redline-clause">{r.clause}</span>
            <span className={`severity ${r.severity}`}>
              {r.severity === "block" ? "Block" : "Soft"}
            </span>
          </div>
          <div className="redline-diff">
            <div className="diff-side before">
              <div className="label">Before</div>
              <div className="text">{r.before}</div>
            </div>
            <div className="diff-side after">
              <div className="label">After</div>
              <div className="text">{r.after}</div>
            </div>
          </div>
          <div className="redline-reason">
            <span className="lbl">why →</span>
            {r.reason}
          </div>
        </div>
      ))}
    </div>
  );
}

function ObligationsView({ items }: { items: Outcome["obligations"] }) {
  return (
    <div className="obligations">
      <table className="obligations-table">
        <thead>
          <tr>
            <th style={{ width: 90 }}>Party</th>
            <th>Obligation</th>
            <th style={{ width: 60 }}>Clause</th>
            <th style={{ width: 90 }}>Due</th>
          </tr>
        </thead>
        <tbody>
          {items.map((o, i) => (
            <tr key={i}>
              <td>
                <span className={`party-pill ${o.party.toLowerCase()}`}>
                  {o.party}
                </span>
              </td>
              <td>{o.text}</td>
              <td className="due">{o.clause}</td>
              <td className="due">{o.due}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function QAView({ outcome }: { outcome: Outcome }) {
  return (
    <div className="qa-wrap">
      <div className="qa-q">Q: What deviations did you find from our playbook?</div>
      <div className="qa-a">
        Three deviations. The most material is{" "}
        <strong>Clause 8 (Term)</strong>, which sets a 5-year confidentiality
        period
        <span className="qa-cite">1</span>
        — our playbook caps Tier 3 NDAs at 3 years
        <span className="qa-cite">2</span>. Clause 12 specifies California
        governing law where Delaware is preferred
        <span className="qa-cite">3,4</span>, and Clause 14 limits remedies to
        monetary damages, omitting the injunctive relief language we typically
        require.
      </div>

      <h2>Sources</h2>
      <div className="citations">
        {outcome.citations.map((c) => (
          <div className="citation" key={c.id}>
            <span className="num">{c.id}</span>
            <span className="doc">{c.doc}</span>
            <span className="loc">{c.loc}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
