/**
 * Numbered pagination. Shows Previous · pages · Next.
 * Truncates with ellipsis when there are many pages.
 *
 * Props:
 *   currentPage: 0-indexed (matches Spring Page)
 *   totalPages: number
 *   onPageChange: (newPage: number) => void
 */
export default function Pagination({ currentPage, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  const pageNumbers = buildPageNumbers(currentPage, totalPages);

  return (
    <nav className="flex items-center justify-center gap-2 mt-8" aria-label="Pagination">
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 0}
        className="px-3 py-2 text-sm bg-white border border-cream-border rounded text-ink-soft hover:text-ink hover:border-ink-soft disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        Previous
      </button>
      {pageNumbers.map((p, i) =>
        p === '…' ? (
          <span key={`ellipsis-${i}`} className="px-2 text-ink-faint">
            …
          </span>
        ) : (
          <button
            type="button"
            key={p}
            onClick={() => onPageChange(p)}
            className={`min-w-[2.5rem] px-3 py-2 text-sm rounded border transition-colors ${
              p === currentPage
                ? 'bg-teal text-white border-teal font-semibold'
                : 'bg-white border-cream-border text-ink-soft hover:text-ink hover:border-ink-soft'
            }`}
          >
            {p + 1}
          </button>
        )
      )}
      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages - 1}
        className="px-3 py-2 text-sm bg-white border border-cream-border rounded text-ink-soft hover:text-ink hover:border-ink-soft disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        Next
      </button>
    </nav>
  );
}

function buildPageNumbers(current, total) {
  const result = [];
  if (total <= 7) {
    for (let i = 0; i < total; i++) result.push(i);
    return result;
  }
  // Always show first, last, current, and neighbors. Use '…' for gaps.
  const pages = new Set([0, total - 1, current, current - 1, current + 1]);
  const sorted = [...pages].filter((p) => p >= 0 && p < total).sort((a, b) => a - b);
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) result.push('…');
    result.push(sorted[i]);
  }
  return result;
}
