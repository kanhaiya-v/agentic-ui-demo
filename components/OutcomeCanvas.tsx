"use client";

// Pillar 5: Outcome Canvas. Generic shell with tabbed artifact renderers.
// For Trip Planner: Summary · Itinerary · Bookings · Budget · Q&A.
// Adding a new artifact type = a new tab + sub-view; the shell stays.

import { useState } from "react";
import type { Outcome, BookingItem } from "@/lib/runScript";

interface OutcomeCanvasProps {
  outcome: Outcome;
  ready: boolean;
}

type TabId = "summary" | "itinerary" | "bookings" | "budget" | "qa";

export function OutcomeCanvas({ outcome, ready }: OutcomeCanvasProps) {
  const [tab, setTab] = useState<TabId>("summary");

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: "summary", label: "Summary" },
    { id: "itinerary", label: "Itinerary", count: outcome.itinerary.length },
    { id: "bookings", label: "Bookings", count: outcome.bookings.length },
    { id: "budget", label: "Budget", count: outcome.budget.length },
    { id: "qa", label: "Q&A" },
  ];

  return (
    <div className="col" style={{ position: "relative" }}>
      <div className="pane-head">
        <div className="pane-title">Outcome</div>
        <div className="pane-meta">
          {ready ? "deliverable · 4 artifacts" : "building…"}
        </div>
      </div>

      {!ready && (
        <div className="outcome-empty">
          <div className="outcome-empty-inner">
            <div className="icon">∅</div>
            <h3>No deliverable yet</h3>
            <p>
              The agent will assemble the itinerary, bookings checklist, budget
              breakdown, and Q&amp;A here once the run completes.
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
            {tab === "itinerary" && (
              <ItineraryView days={outcome.itinerary} />
            )}
            {tab === "bookings" && (
              <BookingsView items={outcome.bookings} />
            )}
            {tab === "budget" && <BudgetView items={outcome.budget} />}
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

function ItineraryView({ days }: { days: Outcome["itinerary"] }) {
  return (
    <div className="itinerary">
      {days.map((d) => (
        <div className="itinerary-day" key={d.day}>
          <div className="itinerary-day-head">
            <span className="itinerary-day-num mono">Day {d.day}</span>
            <span className="itinerary-day-date mono">{d.date}</span>
            <span className="itinerary-day-title">{d.title}</span>
          </div>
          <div className="itinerary-blocks">
            {d.blocks.map((b, i) => (
              <div className="itinerary-block" key={i}>
                <div className="itinerary-block-time mono">{b.time}</div>
                <div className="itinerary-block-main">
                  <div className="itinerary-block-title">{b.title}</div>
                  {b.note && (
                    <div className="itinerary-block-note">{b.note}</div>
                  )}
                </div>
                {b.booking_url && (
                  <a
                    className="itinerary-link mono"
                    href={b.booking_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    open ↗
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function bookingHref(b: BookingItem) {
  return b.booking_url;
}

function BookingsView({ items }: { items: BookingItem[] }) {
  // Group by category so the checklist is scannable
  const grouped = items.reduce<Record<string, BookingItem[]>>((acc, item) => {
    (acc[item.category] ??= []).push(item);
    return acc;
  }, {});
  const categories = Object.keys(grouped);

  return (
    <div className="bookings">
      {categories.map((cat) => (
        <div className="bookings-group" key={cat}>
          <div className="bookings-group-head mono">{cat}</div>
          {grouped[cat].map((b) => (
            <div className="booking-row" key={b.id}>
              <div className="booking-row-main">
                <div className="booking-row-title">{b.title}</div>
                <div className="booking-row-meta mono">
                  <span className={`booking-price ${b.estimate ? "est" : ""}`}>
                    {b.estimate ? "est. " : ""}${b.price.toLocaleString()} {b.currency}
                  </span>
                  <span className="booking-sep">·</span>
                  <span>{b.provider}</span>
                </div>
              </div>
              <a
                className="booking-open"
                href={bookingHref(b)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Book <span className="mono">↗</span>
              </a>
            </div>
          ))}
        </div>
      ))}
      <div className="bookings-foot mono">
        Estimates come from recent searches. Final price is confirmed at the
        booking site.
      </div>
    </div>
  );
}

function BudgetView({ items }: { items: Outcome["budget"] }) {
  const total = items.reduce((sum, b) => sum + b.amount, 0);
  return (
    <div className="budget">
      <table className="data-table">
        <thead>
          <tr>
            <th style={{ width: 110 }}>Category</th>
            <th>Item</th>
            <th style={{ width: 110, textAlign: "right" }}>Est. amount</th>
          </tr>
        </thead>
        <tbody>
          {items.map((b, i) => (
            <tr key={i}>
              <td>
                <span
                  className={`budget-pill ${b.category.toLowerCase()}`}
                >
                  {b.category}
                </span>
              </td>
              <td>{b.item}</td>
              <td
                className="mono budget-amount"
                style={{ textAlign: "right" }}
              >
                ${b.amount.toLocaleString()}
              </td>
            </tr>
          ))}
          <tr className="budget-total-row">
            <td colSpan={2} className="mono">
              Total estimated cost
            </td>
            <td
              className="mono budget-amount"
              style={{ textAlign: "right" }}
            >
              ${total.toLocaleString()}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function QAView({ outcome }: { outcome: Outcome }) {
  return (
    <div className="qa-wrap">
      <div className="qa-q">Q: When&apos;s peak cherry blossom in 2026, and did we catch it?</div>
      <div className="qa-a">
        Late March, with full bloom in Tokyo forecast for{" "}
        <strong>Mar 24–Apr 2</strong>
        <span className="qa-cite">1</span>. Your dates (Mar 22–27) catch the
        start of peak — already in bloom, but less crowded than the absolute
        peak weekend. The hotel premium on those dates
        <span className="qa-cite">2</span> is what triggered the earlier
        checkpoint. For the bloom itself, I&apos;ve routed you through Ueno
        Park (Day 2) and the Meguro River (Day 3), both reliable spots
        <span className="qa-cite">4</span>.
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
