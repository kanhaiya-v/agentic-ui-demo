// Scripted run for the NDA review agent — ported from the design's
// run-data.js. Each event has a `kind` that fans out to one or more
// pillar streams. The orchestrator in app/page.tsx just plays this back.

export type Severity = "block" | "soft";
export type Party = "Both" | "Acme" | "Northstar";

export interface Attachment {
  name: string;
  size: string;
  pages: number | null;
}

export interface Intent {
  user: string;
  org: string;
  prompt: string;
  attachments: Attachment[];
  submittedAt: string;
}

export interface DeliberateEvent {
  kind: "deliberate";
  step: number;
  text: string;
}

export interface ToolEvent {
  kind: "tool";
  id: string;
  name: string;
  args: Record<string, string | number | string[] | number[]>;
  status: "pending";
}

export interface ToolUpdateEvent {
  kind: "tool-update";
  id: string;
  status: "done" | "failed";
  duration: number;
  result: string;
}

export interface CheckpointEvent {
  kind: "checkpoint";
  id: string;
  variant: "approval" | "clarification" | "review";
  title: string;
  body: string;
  options: { id: string; label: string; primary?: boolean }[];
  meta: { rule: string; severity: Severity };
}

export interface CheckpointResolveEvent {
  kind: "checkpoint-resolve";
  id: string;
  choice: string;
}

export interface OutcomeReadyEvent {
  kind: "outcome-ready";
}

export type RunEvent =
  | DeliberateEvent
  | ToolEvent
  | ToolUpdateEvent
  | CheckpointEvent
  | CheckpointResolveEvent
  | OutcomeReadyEvent;

export interface Stat {
  label: string;
  value: string;
}

export interface RedlineItem {
  id: string;
  clause: string;
  severity: Severity;
  before: string;
  after: string;
  reason: string;
}

export interface Obligation {
  party: Party;
  text: string;
  clause: string;
  due: string;
}

export interface Citation {
  id: number;
  doc: string;
  loc: string;
}

export interface Outcome {
  summary: {
    title: string;
    subtitle: string;
    verdict: string;
    stats: Stat[];
    narrative: string;
  };
  redline: RedlineItem[];
  obligations: Obligation[];
  citations: Citation[];
}

export interface RunScript {
  intent: Intent;
  events: RunEvent[];
  outcome: Outcome;
}

export const RUN_SCRIPT: RunScript = {
  intent: {
    user: "Mike Garcia",
    org: "Acme Legal",
    prompt:
      "Review the attached NDA from Northstar Robotics against our standard playbook. Flag any deviations, generate a redline, and surface obligations.",
    attachments: [
      { name: "Northstar_MutualNDA_v3.pdf", size: "284 KB", pages: 7 },
      { name: "Acme_NDA_Playbook_v12.md", size: "41 KB", pages: null },
    ],
    submittedAt: "10:42 AM",
  },

  events: [
    // ── Step 1: read the document ─────────────────────────────────────────
    {
      kind: "deliberate",
      step: 1,
      text: "Loading the contract and playbook. Need the full text and the controlling playbook clauses before I can compare.",
    },
    {
      kind: "tool",
      id: "t1",
      name: "read_document",
      args: { path: "Northstar_MutualNDA_v3.pdf" },
      status: "pending",
    },
    {
      kind: "tool-update",
      id: "t1",
      status: "done",
      duration: 420,
      result: "7 pages, 14 clauses extracted",
    },
    {
      kind: "tool",
      id: "t2",
      name: "load_playbook",
      args: { playbook: "Acme_NDA_Playbook_v12.md" },
      status: "pending",
    },
    {
      kind: "tool-update",
      id: "t2",
      status: "done",
      duration: 110,
      result: "26 rules loaded",
    },

    // ── Step 2: extract & classify clauses ────────────────────────────────
    {
      kind: "deliberate",
      step: 2,
      text: "Now I'll classify each clause so I can map them onto playbook rules. The categories that matter most for an NDA are term, scope, governing law, and remedies.",
    },
    {
      kind: "tool",
      id: "t3",
      name: "extract_clauses",
      args: { document: "Northstar_MutualNDA_v3.pdf", taxonomy: "nda_v2" },
      status: "pending",
    },
    {
      kind: "tool-update",
      id: "t3",
      status: "done",
      duration: 1240,
      result: "14 clauses → 9 categories",
    },

    // ── Step 3: compare against playbook ──────────────────────────────────
    {
      kind: "deliberate",
      step: 3,
      text: "Comparing each clause to the playbook. I'm looking for hard deviations (block) versus soft deviations (flag).",
    },
    {
      kind: "tool",
      id: "t4",
      name: "compare_with_playbook",
      args: { strictness: "standard" },
      status: "pending",
    },
    {
      kind: "tool-update",
      id: "t4",
      status: "done",
      duration: 880,
      result: "3 deviations: 1 hard, 2 soft",
    },

    // ── Step 4: human checkpoint on the hard deviation ────────────────────
    {
      kind: "deliberate",
      step: 4,
      text: "Found a hard deviation: the term clause is 5 years; our playbook caps at 3. This is a block-level rule so I need to confirm before continuing.",
    },
    {
      kind: "checkpoint",
      id: "c1",
      variant: "approval",
      title: "Term length exceeds playbook limit",
      body: "Clause 8 sets the confidentiality term at **5 years**. The Acme NDA Playbook v12 caps NDA terms at **3 years** for non-strategic counterparties. Northstar Robotics is classified as Tier 3 (non-strategic).",
      options: [
        { id: "negotiate", label: "Negotiate down to 3 years", primary: true },
        { id: "accept", label: "Accept the 5-year term" },
      ],
      meta: { rule: "PB-NDA-08", severity: "block" },
    },
    { kind: "checkpoint-resolve", id: "c1", choice: "negotiate" },

    // ── Step 5: search obligations ────────────────────────────────────────
    {
      kind: "deliberate",
      step: 5,
      text: "Decision logged. Now extracting obligations so the business team has a clean list of what we're committing to.",
    },
    {
      kind: "tool",
      id: "t5",
      name: "extract_obligations",
      args: { parties: ["Acme", "Northstar"] },
      status: "pending",
    },
    {
      kind: "tool-update",
      id: "t5",
      status: "done",
      duration: 540,
      result: "8 obligations (5 mutual, 3 Acme-only)",
    },

    // ── Step 6: generate redline ──────────────────────────────────────────
    {
      kind: "deliberate",
      step: 6,
      text: "Drafting the redline. Suggested edits will track the playbook's language for each flagged clause.",
    },
    {
      kind: "tool",
      id: "t6",
      name: "generate_redline",
      args: { format: "docx", policy: "playbook_v12" },
      status: "pending",
    },
    {
      kind: "tool-update",
      id: "t6",
      status: "done",
      duration: 1980,
      result: "redline.docx (3 edits)",
    },

    // ── Step 7: assemble the outcome ──────────────────────────────────────
    {
      kind: "deliberate",
      step: 7,
      text: "Assembling the deliverable: redline doc, obligations table, and a short summary of what changed and why.",
    },
    { kind: "outcome-ready" },
  ],

  outcome: {
    summary: {
      title: "NDA Review — Northstar Robotics",
      subtitle: "Mutual NDA · 7 pages · reviewed against Playbook v12",
      verdict: "Ready to send back with 3 edits",
      stats: [
        { label: "Clauses", value: "14" },
        { label: "Deviations", value: "3" },
        { label: "Obligations", value: "8" },
        { label: "Edits", value: "3" },
      ],
      narrative:
        "The agreement is largely standard. One block-level deviation (term length) was flagged and resolved by negotiating down to 3 years. Two soft deviations on governing law and injunctive relief were redlined to match Acme's preferred language.",
    },
    redline: [
      {
        id: "r1",
        clause: "Clause 8 — Term",
        severity: "block",
        before:
          "This Agreement shall remain in effect for a period of five (5) years from the Effective Date.",
        after:
          "This Agreement shall remain in effect for a period of three (3) years from the Effective Date.",
        reason: "Playbook PB-NDA-08 caps NDA term at 3 years for Tier 3 counterparties.",
      },
      {
        id: "r2",
        clause: "Clause 12 — Governing Law",
        severity: "soft",
        before:
          "This Agreement shall be governed by the laws of the State of California.",
        after:
          "This Agreement shall be governed by the laws of the State of Delaware.",
        reason: "Playbook PB-NDA-12 prefers Delaware as governing law.",
      },
      {
        id: "r3",
        clause: "Clause 14 — Remedies",
        severity: "soft",
        before:
          "The parties agree that monetary damages shall be the sole remedy for any breach.",
        after:
          "The parties agree that the non-breaching party shall be entitled to seek injunctive relief in addition to any other available remedies.",
        reason: "Playbook PB-NDA-14 requires injunctive relief language.",
      },
    ],
    obligations: [
      {
        party: "Both",
        text: "Maintain confidentiality of disclosed information.",
        clause: "§3",
        due: "ongoing",
      },
      {
        party: "Both",
        text: "Use information solely for evaluation purposes.",
        clause: "§4",
        due: "ongoing",
      },
      {
        party: "Both",
        text: "Return or destroy materials within 30 days of termination.",
        clause: "§9",
        due: "T+30d",
      },
      {
        party: "Acme",
        text: "Notify Northstar of any subpoena requesting disclosure.",
        clause: "§7.2",
        due: "≤5 days",
      },
      {
        party: "Acme",
        text: "Restrict access to need-to-know personnel.",
        clause: "§5",
        due: "ongoing",
      },
      {
        party: "Northstar",
        text: "Notify Acme of any subpoena requesting disclosure.",
        clause: "§7.2",
        due: "≤5 days",
      },
      {
        party: "Both",
        text: "No public announcement of the discussions without consent.",
        clause: "§11",
        due: "ongoing",
      },
      {
        party: "Acme",
        text: "Track recipients of confidential information in a log.",
        clause: "§5.3",
        due: "ongoing",
      },
    ],
    citations: [
      { id: 1, doc: "Northstar_MutualNDA_v3.pdf", loc: "p.3 §8" },
      { id: 2, doc: "Acme_NDA_Playbook_v12.md", loc: "PB-NDA-08" },
      { id: 3, doc: "Northstar_MutualNDA_v3.pdf", loc: "p.5 §12" },
      { id: 4, doc: "Acme_NDA_Playbook_v12.md", loc: "PB-NDA-12" },
    ],
  },
};
