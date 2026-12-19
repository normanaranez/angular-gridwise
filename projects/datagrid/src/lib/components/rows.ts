// Angular-only helpers for finding a grid's own rows. Kept out of layout.ts, which is copied verbatim from React.

/**
 * The first element matching `selector` that belongs to this grid, not to a grid nested in one of its detail panels.
 * React queries the scroll element directly, so a nested grid with the same row ids took the outer grid's focus and
 * drop targets (docs/FEATURE_PARITY.md "Findings in React", fixed with approval 2026-12-19).
 */
export function ownElement<T extends Element = HTMLElement>(scrollEl: HTMLElement | null | undefined, selector: string): T | null {
  if (!scrollEl) return null;
  for (const el of scrollEl.querySelectorAll<T & Element>(selector)) {
    if (el.closest('[role="grid"],[role="treegrid"]') === scrollEl) return el;
  }
  return null;
}

/** Rows before the current page, so `aria-rowindex` is a row's place in the whole list. */
export function pageOffset(grid: { pagination: { pageIndex: number; pageSize: number } | null }): number {
  return grid.pagination ? grid.pagination.pageIndex * grid.pagination.pageSize : 0;
}
