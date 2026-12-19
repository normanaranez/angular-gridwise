import { computed, effect, untracked } from '@angular/core';
import { injectVirtualizer, type AngularVirtualizer } from '@tanstack/angular-virtual';

export interface GridVirtualizerOptions {
  /** Angular: the scroll element itself (React passes a ref). */
  scrollElement: HTMLDivElement | undefined;
  rowCount: number;
  rowHeight: number;
  getRowHeight?: (index: number) => number;
  getRowKey: (index: number) => string;
  dynamicRowHeight: boolean;
  overscan: number;
  /** Widths of the unpinned (center) columns, in display order. */
  centerColumnSizes: number[];
  startPinnedWidth: number;
  endPinnedWidth: number;
  columnOverscan: number;
  isRtl: boolean;
  /** Header height, so scrolled-to rows are not hidden under the sticky header. */
  headerHeight: number;
  /** Height of the sticky stack at the bottom (pinned bottom rows, totals), so scrolled-to rows stay clear of it. */
  footerHeight?: number;
}

/**
 * Row and column virtualizers. Pinned columns are rendered outside the column
 * virtualizer and never virtualized away; the virtualizer only sees the center
 * columns, padded by the pinned widths on each side.
 *
 * Angular port of React's `useGridVirtualizer`: options come as a function.
 */
export function injectGridVirtualizer(options: () => GridVirtualizerOptions): {
  rowVirtualizer: AngularVirtualizer<HTMLDivElement, HTMLDivElement>;
  columnVirtualizer: AngularVirtualizer<HTMLDivElement, HTMLDivElement>;
} {
  const opts = computed(options);

  const rowVirtualizer = injectVirtualizer<HTMLDivElement, HTMLDivElement>(() => {
    const { scrollElement, rowCount, rowHeight, getRowHeight, getRowKey, dynamicRowHeight, overscan, headerHeight, footerHeight = 0 } = opts();
    return {
      count: rowCount,
      scrollElement,
      estimateSize: getRowHeight ?? (() => rowHeight),
      getItemKey: getRowKey,
      overscan,
      scrollPaddingStart: headerHeight,
      scrollPaddingEnd: footerHeight,
      initialRect: { width: 1024, height: 600 },
      ...(dynamicRowHeight ? { measureElement: (el: HTMLDivElement) => el.getBoundingClientRect().height } : {}),
    };
  });

  const columnVirtualizer = injectVirtualizer<HTMLDivElement, HTMLDivElement>(() => {
    const { scrollElement, centerColumnSizes, columnOverscan, startPinnedWidth, endPinnedWidth, isRtl } = opts();
    return {
      horizontal: true,
      count: centerColumnSizes.length,
      scrollElement,
      estimateSize: (i: number) => centerColumnSizes[i] ?? 150,
      overscan: columnOverscan,
      paddingStart: startPinnedWidth,
      paddingEnd: endPinnedWidth,
      isRtl,
      initialRect: { width: 1024, height: 600 },
    };
  });

  // Column widths change on resize: re-measure the horizontal virtualizer.
  const sizeKey = computed(() => `${opts().centerColumnSizes.join(',')}|${opts().startPinnedWidth}|${opts().endPinnedWidth}`);
  effect(() => {
    sizeKey();
    untracked(() => columnVirtualizer.measure());
  });

  effect(() => {
    const { rowHeight, dynamicRowHeight } = opts();
    void rowHeight;
    if (!dynamicRowHeight) untracked(() => rowVirtualizer.measure());
  });

  return { rowVirtualizer, columnVirtualizer };
}
