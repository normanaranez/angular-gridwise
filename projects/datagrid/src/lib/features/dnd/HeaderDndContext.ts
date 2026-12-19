import { afterNextRender, DestroyRef, Directive, effect, inject, Injector, input, PLATFORM_ID, signal, untracked } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import type { CdkDragDrop, CdkDragMove, CdkDragStart } from '@angular/cdk/drag-drop';
import { GRID_UI } from '../../components/GridContext';
import { isSystemColumn } from '../../core/columns';

/** What a drop list carries: the sibling ids it shows, in order. */
export type ColumnDropData = string[];

export interface DropRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

// dnd-kit's live region and instructions get one id each per page.
let nextId = 0;

/** The group panel's drop id, as React's `GroupPanel` exports it (here, so the panel can import this file). */
export const GROUP_PANEL_ID = '__group_panel__';

function pointInside(el: HTMLElement | null, p: { x: number; y: number }): boolean {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
}

/**
 * dnd-kit's accessibility elements for one drag context: hidden screen-reader instructions (for draggables'
 * `aria-describedby`) and an assertive live region, both in the grid's portal, as dnd-kit puts them in `container`.
 * Browser only; removed with the injector.
 */
export function injectDndRegion(instructionsText: () => string): { describedById: string; announce: (text: string) => void } {
  const uid = nextId++;
  const describedById = `DndDescribedBy-${uid}`;
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return { describedById, announce: () => undefined };
  const ui = inject(GRID_UI);
  const instructions = document.createElement('div');
  instructions.id = describedById;
  instructions.style.display = 'none';
  const region = document.createElement('div');
  region.id = `DndLiveRegion-${uid}`;
  region.setAttribute('role', 'status');
  region.setAttribute('aria-live', 'assertive');
  region.setAttribute('aria-atomic', 'true');
  // dnd-kit hides its live region with inline styles, not a class (so it isn't the grid's `.dg-sr` announcer).
  region.style.cssText =
    'position: fixed; top: 0; left: 0; width: 1px; height: 1px; margin: -1px; border: 0; padding: 0; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(100%); white-space: nowrap;';
  effect(() => {
    instructions.textContent = instructionsText();
    const portal = ui.portal();
    if (portal && instructions.parentElement !== portal) portal.append(instructions, region);
  });
  inject(DestroyRef).onDestroy(() => {
    instructions.remove();
    region.remove();
  });
  return { describedById, announce: (text) => void (region.textContent = text) };
}

const INSTRUCTIONS =
  'To pick up a column, press Space. Use the arrow keys to move it within its group, then press Space or Enter to drop it, or Escape to cancel.';

/**
 * React's `ColumnDndContext` (dnd-kit) on Angular CDK: put `gwColumnDnd` on an `<ng-container>` around the header or
 * the sidebar tree. Draggable columns inject it.
 *
 * - Pointer drags are CDK's: one `cdkDropList` per run of siblings (only siblings are drop targets, as React's
 *   `siblingCollision`), with `drop()` as its `cdkDropListDropped`. A drop outside the list lands at the nearest
 *   sibling in any list (React's closestCenter), so a column can pass a group or move into a pinned region.
 * - CDK has no keyboard dragging, so this is React's `KeyboardSensor` setup: Space picks a column up, arrows move it
 *   among its siblings, Space or Enter drops it, Escape cancels.
 * - Both announce with React's dnd-kit strings in a live region, and draggables are described by React's
 *   screen-reader instructions; both elements go in the grid's portal, as React passes `container`.
 */
@Directive({ selector: '[gwColumnDnd]', exportAs: 'gwColumnDnd' })
export class ColumnDndContext {
  /** Applies the move rules; returns false when the drop isn't allowed. */
  readonly onMove = input.required<(activeId: string, overId: string, dropRect?: DropRect | null) => boolean>({ alias: 'gwColumnDnd' });
  readonly axis = input<'horizontal' | 'vertical' | 'free'>('horizontal', { alias: 'gwColumnDndAxis' });

  private readonly ui = inject(GRID_UI);
  private readonly injector = inject(Injector);

  /** The keyboard drag in progress: the column picked up and the sibling it is over. */
  readonly keyboard = signal<{ id: string; over: string } | null>(null);

  private readonly region = injectDndRegion(() => INSTRUCTIONS);
  /** The id of the instructions element, for draggables' `aria-describedby`. */
  readonly describedById = this.region.describedById;
  /** Ends the Escape listener of the pointer drag in progress. */
  private stopEscape: (() => void) | null = null;
  /** Escape was pressed during the pointer drag in progress: its drop snaps back. */
  private pointerCancelled = false;
  /** This grid's group panel, a drop target for headers (set by the panel while it shows). */
  readonly panelEl = signal<HTMLElement | null>(null);
  /** A header is being dragged over the group panel (React: the panel's `isOver`). */
  readonly overPanel = signal(false);
  /**
   * Marks this context's draggables (`data-dg-dnd`, with the column id in `data-dg-dnd-id`), so a drop outside the
   * dragged column's own list finds its siblings in other lists (other header rows, other pinned regions) and only
   * this grid's (not a nested grid's).
   */
  readonly token = `dg-dnd-${nextId++}`;
  /** Where the dragged column and its siblings were when the pointer drag started (centres, viewport pixels). */
  private startCenters = new Map<string, { x: number; y: number }>();
  /** The dragged column's scrolling ancestors and their scroll offsets at the start (dnd-kit's scroll adjustment). */
  private startScroll: { el: Element; left: number; top: number }[] = [];

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopEscape?.());
  }

  private label(id: string): string {
    return untracked(() => this.ui.grid.getLabel(id));
  }

  private announce(text: string): void {
    this.region.announce(text);
  }

  /* -------------------------------- pointer ------------------------------- */

  started(e: CdkDragStart): void {
    this.announce(`Picked up column ${this.label(String(e.source.data))}.`);
    const placeholder = e.source.getPlaceholderElement();
    this.startCenters = this.measureSiblings(String(e.source.data), placeholder);
    this.startScroll = [];
    for (let el = placeholder.parentElement; el; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight) this.startScroll.push({ el, left: el.scrollLeft, top: el.scrollTop });
    }
    this.pointerCancelled = false;
    this.stopEscape?.();
    // dnd-kit's pointer sensor cancels on Escape; CDK has no key for it. Listen in the capture phase, before the
    // grid's hotkeys, and end a mouse drag at once with the mouseup CDK waits for (a touch drag ends when lifted).
    const byMouse = e.event.type.startsWith('mouse');
    const onKey = (k: KeyboardEvent) => {
      if (k.key !== 'Escape') return;
      k.preventDefault();
      k.stopPropagation();
      this.pointerCancelled = true;
      if (byMouse) document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    };
    document.addEventListener('keydown', onKey, true);
    this.stopEscape = () => {
      document.removeEventListener('keydown', onKey, true);
      this.stopEscape = null;
    };
  }

  /** Tracks whether the pointer is over the group panel, for its drop highlight and React's onDragOver message. */
  moved(e: CdkDragMove): void {
    const over = pointInside(untracked(this.panelEl), e.pointerPosition);
    if (over === untracked(this.overPanel)) return;
    this.overPanel.set(over);
    if (over) this.announce(`Column ${this.label(String(e.source.data))} is over the group-by panel.`);
  }

  drop(e: CdkDragDrop<ColumnDropData>): void {
    const activeId = String(e.item.data);
    const cancelled = this.pointerCancelled;
    this.pointerCancelled = false;
    this.overPanel.set(false);
    this.stopEscape?.();
    // Angular: the panel is not a CDK list (CDK would move the header's placeholder into it). A header let go over
    // this grid's panel is React's drop on GROUP_PANEL_ID, with the drop point as its rect.
    const panel = untracked(this.panelEl);
    if (!cancelled && !e.isPointerOverContainer && pointInside(panel, e.dropPoint)) {
      const rect = { left: e.dropPoint.x, top: e.dropPoint.y, width: 0, height: 0 };
      // React's onDragEnd message, with the panel's id as its label (getLabel falls back to the id; flagged).
      // Angular: React says "at __group_panel__" (the panel has no label); the wording matches its drag-over message
      // (React finding, fixed with approval 2026-12-19).
      this.announce(`Dropped column ${this.label(activeId)} on the group-by panel.`);
      untracked(() => this.onMove()(activeId, GROUP_PANEL_ID, rect));
      return;
    }
    if (cancelled) {
      this.announce('Drop cancelled.');
      return;
    }
    // Angular: CDK only sorts inside the column's own list (one per run of siblings per header row and pinned region).
    // Let go anywhere else, React's siblingCollision still drops: dnd-kit's closestCenter among every same-parent
    // column, from the dragged column's centre moved along the drag's axis.
    if (!e.isPointerOverContainer || e.container !== e.previousContainer) {
      const overId = this.closestSibling(activeId, e.distance);
      if (overId === null) {
        this.announce('Drop cancelled.');
        return;
      }
      this.announce(`Dropped column ${this.label(activeId)} at ${this.label(overId)}.`);
      if (overId !== activeId) untracked(() => this.onMove()(activeId, overId, null));
      return;
    }
    const overId = e.container.data[e.currentIndex];
    if (overId === undefined) return;
    this.announce(`Dropped column ${this.label(activeId)} at ${this.label(overId)}.`);
    if (overId === activeId) return;
    untracked(() => this.onMove()(activeId, overId, null));
  }

  /**
   * The centres of `activeId` and its same-parent columns. The dragged column is measured from CDK's placeholder, which
   * sits where it was: CDK parks the dragged element itself off-screen in `<body>` while the preview follows the pointer.
   */
  private measureSiblings(activeId: string, placeholder: HTMLElement): Map<string, { x: number; y: number }> {
    const centers = new Map<string, { x: number; y: number }>();
    const center = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };
    // The placeholder is a clone of the marked element (the header cell, or the sidebar's li with its children, as
    // React measures the sortable li).
    centers.set(activeId, center(placeholder));
    const parentOf = (id: string) => untracked(() => this.ui.grid.columnIndex.get(id))?.parentId ?? null;
    const parent = parentOf(activeId);
    const els = document.querySelectorAll<HTMLElement>(`[data-dg-dnd="${this.token}"]:not(.cdk-drag-preview)`);
    for (const el of els) {
      const id = el.getAttribute('data-dg-dnd-id');
      // React's useSortable({ disabled }) disables the droppable too: system and unmovable columns are never targets.
      const enabled = (cid: string) => !isSystemColumn(cid) && untracked(() => this.ui.grid.actions.canMoveColumn(cid));
      if (id === null || id === activeId || !enabled(id) || parentOf(id) !== parent || el.closest('.cdk-drag-preview')) continue;
      centers.set(id, center(el));
    }
    return centers;
  }

  /** dnd-kit's closestCenter: the same-parent column whose centre is nearest the dragged column's moved centre. */
  private closestSibling(activeId: string, distance: { x: number; y: number }): string | null {
    const from = this.startCenters.get(activeId);
    if (!from) return null;
    const axis = untracked(this.axis);
    // The centres were measured before any scrolling during the drag; dnd-kit adds the scroll delta to droppable rects.
    // CDK's `distance` only follows the document and `cdkScrollable` ancestors, so add the grid's own scrolling here.
    let scrollX = 0;
    let scrollY = 0;
    for (const s of this.startScroll) {
      scrollX += s.el.scrollLeft - s.left;
      scrollY += s.el.scrollTop - s.top;
    }
    const at = {
      x: from.x + (axis === 'vertical' ? 0 : distance.x + scrollX),
      y: from.y + (axis === 'horizontal' ? 0 : distance.y + scrollY),
    };
    let best: string | null = null;
    let bestDistance = Infinity;
    for (const [id, c] of this.startCenters) {
      const d = Math.hypot(c.x - at.x, c.y - at.y);
      if (d < bestDistance) {
        best = id;
        bestDistance = d;
      }
    }
    return best;
  }

  /* ------------------------------- keyboard ------------------------------- */

  /**
   * Handles a key on a draggable column (`siblings`: the ids it may move among, in order). Returns true when the key
   * belonged to the drag; the caller then does nothing else with it.
   */
  keydown(e: KeyboardEvent, id: string, siblings: readonly string[], disabled = false): boolean {
    const drag = this.keyboard();
    if (!drag) {
      if (e.code !== 'Space' && e.key !== ' ') return false;
      if (disabled) return false;
      this.consume(e);
      this.keyboard.set({ id, over: id });
      this.announce(`Picked up column ${this.label(id)}.`);
      return true;
    }
    if (drag.id !== id) return false;
    const rtl = untracked(this.ui.isRtl);
    const vertical = this.axis() === 'vertical';
    const step =
      e.key === (vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight')
        ? 1
        : e.key === (vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft')
          ? -1
          : 0;
    if (step || e.key.startsWith('Arrow')) {
      this.consume(e);
      if (!step) return true;
      const i = siblings.indexOf(drag.over);
      const over = siblings[i + step];
      // No sibling that way: the column stays over the last one it reached, as dnd-kit finds no droppable.
      if (over === undefined) return true;
      this.keyboard.set({ id, over });
      this.announce(`Column ${this.label(id)} is over ${this.label(over)}.`);
      return true;
    }
    if (e.key === 'Escape') {
      this.consume(e);
      this.keyboard.set(null);
      this.announce(`Moving column ${this.label(id)} was cancelled.`);
      return true;
    }
    if (e.code === 'Space' || e.key === ' ' || e.key === 'Enter') {
      this.consume(e);
      this.keyboard.set(null);
      this.announce(`Dropped column ${this.label(id)} at ${this.label(drag.over)}.`);
      if (drag.over !== id) {
        const el = e.currentTarget as HTMLElement | null;
        untracked(() => this.onMove()(id, drag.over, null));
        // Moving the element in the DOM drops focus: put it back. A move into another pinned region renders a new
        // header for the column, so look it up by id when the old one is gone.
        afterNextRender(
          () => {
            const target = el?.isConnected
              ? el
              : untracked(this.ui.rootEl)?.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${CSS.escape(id)}"]`);
            target?.focus();
          },
          { injector: this.injector },
        );
      }
      return true;
    }
    return false;
  }

  /**
   * Ends the keyboard drag of `id`, if any, as Escape does. dnd-kit's keyboard sensor stops when the dragged element
   * loses focus or goes away; called on those.
   */
  cancel(id: string): void {
    if (untracked(this.keyboard)?.id !== id) return;
    this.keyboard.set(null);
    this.announce(`Moving column ${this.label(id)} was cancelled.`);
  }

  private consume(e: KeyboardEvent): void {
    e.preventDefault();
    // The grid's hotkeys listen further up (arrows move the focused cell).
    e.stopPropagation();
  }
}
