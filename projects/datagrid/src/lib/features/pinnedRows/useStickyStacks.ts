import { afterRenderEffect, signal, type Signal } from '@angular/core';

export interface StickyStacks {
  top: number;
  bottom: number;
}

/**
 * Heights of the sticky blocks at the top (header, pinned top rows) and bottom
 * (pinned bottom rows, totals) of the scroll element, measured because borders
 * and header rows make them differ from a multiple of the row height.
 *
 * Angular port of React's `useStickyStacks`: measured after render (React: a layout effect), again when `deps` change.
 * Never runs on the server.
 */
export function injectStickyStacks(scroll: () => HTMLElement | undefined, deps: () => unknown[]): Signal<StickyStacks> {
  const size = signal<StickyStacks>({ top: 0, bottom: 0 });
  afterRenderEffect((onCleanup) => {
    deps();
    const el = scroll();
    if (!el) return;
    const find = (side: string) => el.querySelector<HTMLElement>(`:scope > [data-dg-sticky="${side}"]`);
    const measure = () => {
      const next = { top: find('top')?.offsetHeight ?? 0, bottom: find('bottom')?.offsetHeight ?? 0 };
      size.update((prev) => (prev.top === next.top && prev.bottom === next.bottom ? prev : next));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    for (const side of ['top', 'bottom']) {
      const node = find(side);
      if (node) observer.observe(node);
    }
    onCleanup(() => observer.disconnect());
  });
  return size.asReadonly();
}
