"use client";

// Small paginator. Renders prev / page numbers (with ellipses) / next,
// styled to match the design's mono + line-soft aesthetic.

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (p: number) => void;
  pageSize: number;
  total: number;
  /** Compact mode for narrow contexts (sidebar). Hides page numbers. */
  compact?: boolean;
}

function pageNumbers(page: number, totalPages: number): (number | "…")[] {
  const out: (number | "…")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) out.push(i);
    return out;
  }
  const window = new Set<number>([1, totalPages, page, page - 1, page + 1]);
  const pages: number[] = Array.from(window)
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b);
  let prev = 0;
  for (const p of pages) {
    if (p - prev > 1) out.push("…");
    out.push(p);
    prev = p;
  }
  return out;
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  pageSize,
  total,
  compact = false,
}: PaginationProps) {
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  return (
    <div className="pager">
      <div className="pager-info mono">
        {start}–{end} of {total}
      </div>
      <div className="pager-controls">
        <button
          className="pager-btn"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          ← Prev
        </button>
        {!compact &&
          pageNumbers(page, totalPages).map((p, i) =>
            p === "…" ? (
              <span key={`e${i}`} className="pager-ellipsis mono">
                …
              </span>
            ) : (
              <button
                key={p}
                className={`pager-num mono ${p === page ? "active" : ""}`}
                onClick={() => onPageChange(p)}
              >
                {p}
              </button>
            )
          )}
        {compact && (
          <span className="pager-num mono active" aria-current="page">
            {page} / {totalPages}
          </span>
        )}
        <button
          className="pager-btn"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
        >
          Next →
        </button>
      </div>
    </div>
  );
}
