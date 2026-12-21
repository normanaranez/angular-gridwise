import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, Injector, signal, untracked } from '@angular/core';
import { CdkDrag, CdkDragHandle, CdkDragPreview, CdkDropList, moveItemInArray, type CdkDragDrop, type CdkDragMove, type CdkDragStart } from '@angular/cdk/drag-drop';
import type { RowData } from '@tanstack/angular-table';
import { injectGridUi } from '../../components/GridContext';
import { Icon } from '../../components/Icons';
import { ColumnDndContext, GROUP_PANEL_ID, injectDndRegion } from '../dnd/HeaderDndContext';

export { GROUP_PANEL_ID };

/** Class strings and icon sizes for each `groupPanelSize`; `small` is the original look. */
const SIZES = {
  small: { text: 'text-xs', chip: 'gap-1 px-2 py-0.5', button: 'px-1.5 py-0.5', icon: 12, lead: 14 },
  medium: { text: 'text-sm', chip: 'gap-1.5 px-2.5 py-1', button: 'px-2 py-1', icon: 14, lead: 16 },
  large: { text: 'text-base', chip: 'gap-1.5 px-3 py-1.5', button: 'px-2.5 py-1.5', icon: 16, lead: 18 },
} as const;

/** `dg-group-chip` (styles.css) tints a chip with the theme's text colour, so it stands out in every theme. */
const CHIP = 'dg-group-chip inline-flex items-center rounded-full border';

function centreInside(p: { x: number; y: number }, box: DOMRect | undefined): boolean {
  if (!box) return true;
  return p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom;
}

/**
 * "Group by" drop zone: drag a header here (it lands where it's dropped among the chips), or use the header menu.
 * Port of React's `GroupPanel`. Chips are sortable by pointer (a CDK list, `mixed` orientation, so they can wrap) or
 * keyboard (the bridge below, React's dnd-kit KeyboardSensor); one let go outside the panel is ungrouped. A header
 * drop goes through the grid's `ColumnDndContext` (see `drop` there), which this panel registers with.
 */
@Component({
  selector: '[gw-group-panel]',
  imports: [Icon, CdkDropList, CdkDrag, CdkDragHandle, CdkDragPreview],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'region',
    '[attr.aria-label]': 't().groupBy',
    'data-dg-group-panel': '',
    '[attr.data-dg-size]': 'size()',
    '[style.min-height.px]': 'ui.props().groupPanelHeight ?? 40',
    '[class]': "'flex flex-wrap items-center gap-1.5 border-b border-dg-border px-2 py-1.5 ' + s().text + (dnd?.overPanel() ? ' bg-dg-range' : '')",
  },
  template: `
    <svg gwIcon="group" aria-hidden="true" [width]="s().lead" [height]="s().lead" class="shrink-0 text-dg-muted"></svg>
    @if (grouping().length === 0) {
      <span class="text-dg-muted">{{ t().groupPanelPlaceholder }}</span>
    }
    <span
      class="flex flex-wrap items-center gap-1.5"
      cdkDropList
      cdkDropListOrientation="mixed"
      [cdkDropListData]="grouping()"
      (cdkDropListDropped)="dropped($event)"
    >
      @for (id of grouping(); track id; let i = $index) {
        <span
          [attr.data-dg-group-chip]="id"
          [class]="CHIP + ' ' + s().chip + (lifted() === id || dragging() === id ? ' opacity-40' : '') + (overChip() === id ? ' ring-1 ring-dg-accent' : '')"
          cdkDrag
          [cdkDragData]="id"
          (cdkDragStarted)="started($event)"
          (cdkDragMoved)="moved($event)"
        >
          @if (i > 0) {
            <span aria-hidden="true" class="text-dg-muted">›</span>
          }
          <span
            cdkDragHandle
            role="button"
            tabindex="0"
            [attr.aria-roledescription]="t().groupChipRoleDescription"
            [attr.aria-describedby]="describedById"
            aria-disabled="false"
            [attr.aria-pressed]="lifted() === id || null"
            class="cursor-grab touch-none rounded-dg"
            (keydown)="keydown($event, id)"
            (blur)="cancel(id)"
          >{{ ui.grid.getLabel(id) }}</span>
          <button type="button" [attr.aria-label]="t().ungroup + ' ' + ui.grid.getLabel(id)" class="rounded-full hover:text-dg-danger" (click)="remove(id)">
            <svg gwIcon="close" [width]="s().icon" [height]="s().icon"></svg>
          </button>
          <!-- CDK resets background, border and padding on the preview root (@layer cdk-resets): the chip is a child. -->
          <span *cdkDragPreview data-dg-group-chip-preview="">
            <span
              [class]="
                'inline-flex items-center rounded-full border bg-dg-menu shadow-dg-menu ' +
                s().chip + ' ' + s().text + ' ' +
                (outside() ? 'border-dg-danger text-dg-danger' : 'border-dg-border text-dg-text')
              "
            >
              @if (outside()) {
                <svg gwIcon="close" aria-hidden="true" [width]="s().icon" [height]="s().icon"></svg>
              }
              {{ ui.grid.getLabel(id) }}
            </span>
          </span>
        </span>
      }
    </span>
    @if (grouping().length) {
      <span class="ms-auto flex gap-1">
        <button type="button" [class]="'rounded-dg hover:bg-dg-hover ' + s().button" (click)="ui.grid.table.toggleAllRowsExpanded(true)">
          {{ t().expandAll }}
        </button>
        <button type="button" [class]="'rounded-dg hover:bg-dg-hover ' + s().button" (click)="ui.grid.table.toggleAllRowsExpanded(false)">
          {{ t().collapseAll }}
        </button>
      </span>
    }
  `,
})
export class GroupPanel<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  protected readonly dnd = inject(ColumnDndContext, { optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  protected readonly CHIP = CHIP;
  protected readonly t = computed(() => this.ui.grid.locale);
  protected readonly grouping = computed(() => this.ui.grid.config.grouping ?? []);
  protected readonly size = computed(() => this.ui.props().groupPanelSize ?? 'small');
  protected readonly s = computed(() => SIZES[this.size()]);

  private readonly region = injectDndRegion(() => this.t().groupChipInstructions);
  protected readonly describedById = this.region.describedById;

  /** The chip a pointer drag holds, and whether its pointer is outside the panel. */
  protected readonly dragging = signal<string | null>(null);
  protected readonly outside = signal(false);
  /** The keyboard drag: the chip picked up and the position (index) it would drop at. */
  private readonly keyboard = signal<{ id: string; index: number } | null>(null);
  protected readonly lifted = computed(() => this.keyboard()?.id ?? null);
  protected readonly overChip = computed(() => {
    const k = this.keyboard();
    if (!k) return null;
    const at = this.grouping()[k.index];
    return at !== k.id ? (at ?? null) : null;
  });

  constructor() {
    this.dnd?.panelEl.set(this.host);
    inject(DestroyRef).onDestroy(() => {
      if (untracked(() => this.dnd?.panelEl()) === this.host) this.dnd?.panelEl.set(null);
    });
  }

  private label(id: string): string {
    return untracked(() => this.ui.grid.getLabel(id));
  }

  protected remove(id: string): void {
    const grouping = untracked(this.grouping);
    this.ui.grid.actions.setGrouping(grouping.filter((g) => g !== id));
  }

  private move(id: string, to: number): void {
    const next = [...untracked(this.grouping)];
    moveItemInArray(next, next.indexOf(id), to);
    this.ui.grid.actions.setGrouping(next);
  }

  /* -------------------------------- pointer ------------------------------- */

  protected started(e: CdkDragStart): void {
    const id = String(e.source.data);
    this.dragging.set(id);
    this.outside.set(false);
    this.region.announce(this.t().groupChipPickedUp(this.label(id)));
  }

  protected moved(e: CdkDragMove): void {
    const outside = !centreInside(e.pointerPosition, this.host.getBoundingClientRect());
    if (outside === untracked(this.outside)) return;
    this.outside.set(outside);
    if (outside) this.region.announce(this.t().groupChipOutside(this.label(String(e.source.data))));
  }

  protected dropped(e: CdkDragDrop<string[]>): void {
    const id = String(e.item.data);
    this.dragging.set(null);
    this.outside.set(false);
    const t = untracked(this.t);
    // Outside the panel nothing is under the chip, so letting go removes it.
    if (!centreInside(e.dropPoint, this.host.getBoundingClientRect())) {
      this.region.announce(t.groupChipRemoved(this.label(id)));
      this.remove(id);
      return;
    }
    const total = untracked(this.grouping).length;
    this.region.announce(t.groupChipDropped(this.label(id), e.currentIndex + 1, total));
    if (e.currentIndex !== e.previousIndex) this.move(id, e.currentIndex);
  }

  /* ------------------------------- keyboard ------------------------------- */

  protected keydown(e: KeyboardEvent, id: string): void {
    const t = untracked(this.t);
    const k = untracked(this.keyboard);
    const grouping = untracked(this.grouping);
    if (!k) {
      if (e.code !== 'Space' && e.key !== ' ') return;
      this.consume(e);
      this.keyboard.set({ id, index: grouping.indexOf(id) });
      this.region.announce(t.groupChipPickedUp(this.label(id)));
      return;
    }
    if (k.id !== id) return;
    const rtl = untracked(this.ui.isRtl);
    const step =
      e.key === 'ArrowDown' || e.key === (rtl ? 'ArrowLeft' : 'ArrowRight')
        ? 1
        : e.key === 'ArrowUp' || e.key === (rtl ? 'ArrowRight' : 'ArrowLeft')
          ? -1
          : 0;
    if (step) {
      this.consume(e);
      const index = Math.max(0, Math.min(grouping.length - 1, k.index + step));
      if (index === k.index) return;
      this.keyboard.set({ id, index });
      this.region.announce(t.groupChipMoved(this.label(id), index + 1, grouping.length));
      return;
    }
    if (e.key === 'Escape') {
      this.consume(e);
      this.cancel(id);
      return;
    }
    if (e.code === 'Space' || e.key === ' ' || e.key === 'Enter') {
      this.consume(e);
      this.keyboard.set(null);
      this.region.announce(t.groupChipDropped(this.label(id), k.index + 1, grouping.length));
      if (k.index !== grouping.indexOf(id)) {
        const el = e.currentTarget as HTMLElement;
        this.move(id, k.index);
        // The chip keeps its element (tracked by id), but moving it in the DOM drops focus: put it back.
        afterNextRender(() => el.isConnected && el.focus(), { injector: this.injector });
      }
    }
  }

  /** Ends the keyboard drag of `id`, if any (Escape, or focus leaving the chip, as dnd-kit's sensor does). */
  protected cancel(id: string): void {
    if (untracked(this.keyboard)?.id !== id) return;
    this.keyboard.set(null);
    this.region.announce(untracked(this.t).groupChipCancelled(this.label(id)));
  }

  private consume(e: KeyboardEvent): void {
    e.preventDefault();
    // The grid's hotkeys listen further up.
    e.stopPropagation();
  }
}
