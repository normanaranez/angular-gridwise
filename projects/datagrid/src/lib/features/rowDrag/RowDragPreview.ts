import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject } from '@angular/core';
import { injectGridUi } from '../../components/GridContext';
import { Icon } from '../../components/Icons';

/** Offset from the pointer, so the preview never sits under it (and never hides the row being pointed at). */
const OFFSET = 12;

/**
 * Follows the pointer during a pointer drag: which row is held, and where it will land. Screen readers get the same
 * through announcements, so it's hidden from them. Angular: React's `createPortal` is the host moved into the grid's
 * portal (as `ShortcutsDialog` does), and removed by hand when destroyed.
 */
@Component({
  selector: '[gw-row-drag-preview]',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    @if (shown(); as s) {
      <div
        aria-hidden="true"
        data-dg-drag-preview=""
        [attr.data-drop]="s.target?.position ?? null"
        class="dg-drag-preview pointer-events-none fixed z-50 flex max-w-72 items-center gap-2 rounded-md border border-dg-border bg-dg-menu px-2.5 py-1.5 text-sm text-dg-text shadow-lg"
        style="left: 0; top: 0"
        [style.transform]="'translate(' + (s.x + offset) + 'px, ' + (s.y + offset) + 'px)'"
      >
        <svg gwIcon="grip" class="size-3.5 shrink-0 text-dg-muted"></svg>
        <span class="truncate">{{ ui.rowDrag.previewText() }}</span>
      </div>
    }
  `,
})
export class RowDragPreview {
  protected readonly ui = injectGridUi();
  protected readonly offset = OFFSET;
  // Pointer coordinates are from the viewport's left edge, also in RTL.
  protected readonly shown = computed(() => {
    const s = this.ui.rowDrag.state();
    if (!s || s.mode !== 'pointer' || s.x === undefined || s.y === undefined || !this.ui.rowDrag.previewText()) return null;
    return { target: s.target, x: s.x, y: s.y };
  });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    effect(() => {
      const portal = this.ui.portal();
      if (portal && host.parentElement !== portal) portal.appendChild(host);
    });
    inject(DestroyRef).onDestroy(() => host.remove());
  }
}
