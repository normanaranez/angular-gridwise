import { computed, DestroyRef, effect, inject, signal, untracked, type Signal } from '@angular/core';
import type { RowData } from '@tanstack/angular-table';
import type { AngularVirtualizer } from '@tanstack/angular-virtual';
import type { GridRow, RowDropEvent } from '../../types';
import type { GridLocale } from '../i18n/locales/en';
import { blockedIds, isNoop, keyboardSlots, pointerPosition, type DropTarget, type SlotRow } from './dropSlots';

export interface RowDragState {
  rowId: string;
  target: DropTarget | null;
  mode: 'pointer' | 'keyboard';
  /** Pointer position (pointer drags), for the preview. */
  x?: number;
  y?: number;
}

export interface RowDragUi<TData extends RowData = RowData> {
  /** Grips are shown but do nothing (sorted or grouped). */
  disabled: Signal<boolean>;
  state: Signal<RowDragState | null>;
  /** What the drag preview says: the row, or the row and where it will land. */
  previewText: Signal<string | null>;
  canDrag: (row: GridRow<TData>) => boolean;
  onHandleMouseDown: (row: GridRow<TData>, e: MouseEvent) => void;
  onHandleKeyDown: (row: GridRow<TData>, e: KeyboardEvent) => void;
}

export interface UseRowDragArgs<TData extends RowData> {
  enabled: boolean;
  disabled: boolean;
  tree: boolean;
  rows: GridRow<TData>[];
  isDroppable: (row: GridRow<TData>) => boolean;
  scrollEl: Signal<HTMLDivElement | undefined>;
  rowVirtualizer: AngularVirtualizer<HTMLDivElement, HTMLDivElement>;
  onRowDrop: ((event: RowDropEvent<TData>) => void) | undefined;
  canDropRow: ((event: RowDropEvent<TData>) => boolean) | undefined;
  announce: (text: string) => void;
  labelOf: (row: GridRow<TData>) => string;
  locale: GridLocale;
  /** After a keyboard drop or cancel: put focus back on the row's grip (or its cell, if the grip is gone). */
  refocus: (rowId: string) => void;
}

const DRAG_THRESHOLD = 4;
const EDGE = 40;

/**
 * Row drag by pointer and keyboard (port of React's `useRowDrag`). Angular: React's effects keyed on "a row is held"
 * and "a pointer drag runs" are synced where the state changes (`setState`), so the window listeners, the autoscroll
 * frame and the body cursor exist exactly while they are needed, and `DestroyRef` removes them if the grid goes away
 * mid-drag. A held row (or its target) that leaves `rows` ends the drag with no drop.
 */
export function injectRowDrag<TData extends RowData>(argsFn: () => UseRowDragArgs<TData>): RowDragUi<TData> {
  const latest = () => untracked(argsFn);
  const state = signal<RowDragState | null>(null);
  let keyboard: { slots: DropTarget[]; index: number; start: number } | null = null;
  let pointer: { rowId: string; x: number; y: number; started: boolean; lastX: number; lastY: number } | null = null;

  const slotRows = (): SlotRow[] => {
    const a = latest();
    return a.rows.map((r) => ({
      id: r.id,
      depth: r.depth,
      expandedWithChildren: r.getIsExpanded() && r.subRows.length > 0,
      droppable: a.isDroppable(r),
    }));
  };
  // Rows by id, rebuilt when the rows change: lookups run for every drop position, so they must be O(1).
  let byId: { rows: GridRow<TData>[]; map: Map<string, GridRow<TData>> } | null = null;
  const rowByIdIn = (rows: GridRow<TData>[], id: string) => {
    if (byId?.rows !== rows) byId = { rows, map: new Map(rows.map((r) => [r.id, r])) };
    return byId.map.get(id);
  };
  const rowById = (id: string) => rowByIdIn(latest().rows, id);
  const eventFor = (rowId: string, target: DropTarget): RowDropEvent<TData> | null => {
    const row = rowById(rowId);
    const targetRow = rowById(target.rowId);
    if (!row || !targetRow) return null;
    return { row: row.original, rowId, targetRow: targetRow.original, targetRowId: target.rowId, position: target.position };
  };
  const allowed = (rowId: string) => (target: DropTarget) => {
    if (target.position === 'inside' && !latest().tree) return false;
    const event = eventFor(rowId, target);
    return !!event && (latest().canDropRow?.(event) ?? true);
  };
  const say = (rowId: string, text: (label: string) => string) => {
    const row = rowById(rowId);
    if (row) latest().announce(text(latest().labelOf(row)));
  };

  /* --------------------- listeners, frame and cursor --------------------- */

  let windowOn = false;
  let frame = 0;
  let cursor: string | null = null;
  const setState = (next: RowDragState | null) => {
    state.set(next);
    if (next && !windowOn) {
      window.addEventListener('keydown', onKey, true);
      window.addEventListener('pointerdown', onPointerDown, true);
      window.addEventListener('focusin', onFocusIn, true);
      windowOn = true;
    } else if (!next && windowOn) removeWindow();
    if (next?.mode === 'pointer') startPointerDrag();
    else stopPointerDrag();
  };
  const removeWindow = () => {
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('pointerdown', onPointerDown, true);
    window.removeEventListener('focusin', onFocusIn, true);
    windowOn = false;
  };
  const startPointerDrag = () => {
    if (!frame) frame = requestAnimationFrame(tick);
    // A grabbing hand everywhere while a row is held, not only over the grip.
    if (cursor === null) {
      cursor = document.body.style.cursor;
      document.body.style.cursor = 'grabbing';
    }
  };
  const stopPointerDrag = () => {
    // Only a running frame is cancelled: destroy runs this on the server too, where there is no cancelAnimationFrame.
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (cursor !== null) {
      document.body.style.cursor = cursor;
      cursor = null;
    }
  };

  const drop = (s: RowDragState) => {
    setState(null);
    keyboard = null;
    if (!s.target) return false;
    const event = eventFor(s.rowId, s.target);
    if (!event) return false;
    const target = rowById(s.target.rowId);
    const a = latest();
    a.onRowDrop?.(event);
    say(s.rowId, (label) => a.locale.rowDrop(label, event.position, target ? a.labelOf(target) : ''));
    return true;
  };
  const cancel = (s: RowDragState) => {
    setState(null);
    keyboard = null;
    say(s.rowId, latest().locale.rowDragCancel);
  };

  /* ------------------------------ keyboard ------------------------------ */

  const moveKeyboard = (s: RowDragState, step: 1 | -1) => {
    const k = keyboard;
    if (!k || !k.slots.length) return;
    // From "where it is": down goes to `start`, up to `start - 1`.
    const next = k.index < 0 ? (step === 1 ? k.start : k.start - 1) : k.index + step;
    const index = Math.max(0, Math.min(k.slots.length - 1, next));
    k.index = index;
    const target = k.slots[index] as DropTarget;
    setState({ ...s, target });
    const a = latest();
    const targetRow = rowById(target.rowId);
    const rowIndex = a.rows.findIndex((r) => r.id === target.rowId);
    if (rowIndex >= 0) a.rowVirtualizer.scrollToIndex(rowIndex, { align: 'auto' });
    say(s.rowId, (label) => a.locale.rowDragOver(label, target.position, targetRow ? a.labelOf(targetRow) : ''));
  };

  // While a row is lifted, its keys belong to the drag: capture them before the grid's navigation and shortcuts,
  // wherever focus is (the grip may scroll out of view and unmount).
  function onKey(e: KeyboardEvent): void {
    const s = untracked(state);
    if (!s) return;
    // Keys typed outside the grid (focus moved away) are not the drag's.
    const scroll = untracked(latest().scrollEl);
    const target = e.target as Node | null;
    if (target && target !== document.body && scroll && !scroll.contains(target)) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      // A pointer drag ends here too: the mouse up that follows drops nothing.
      pointer = null;
      cancel(s);
      if (s.mode === 'keyboard') latest().refocus(s.rowId);
      return;
    }
    if (s.mode !== 'keyboard') return;
    if (e.key === 'Tab') {
      cancel(s);
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      moveKeyboard(s, e.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (!drop(s)) say(s.rowId, latest().locale.rowDragCancel);
      latest().refocus(s.rowId);
      return;
    }
    // Everything else waits until the row is dropped.
    if (!e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      e.stopPropagation();
    }
  }
  // A keyboard drag ends when the user clicks anywhere or focus leaves the grid.
  function onPointerDown(): void {
    const s = untracked(state);
    if (s?.mode === 'keyboard') cancel(s);
  }
  function onFocusIn(e: FocusEvent): void {
    const s = untracked(state);
    const scroll = untracked(latest().scrollEl);
    if (s?.mode === 'keyboard' && scroll && !scroll.contains(e.target as Node)) cancel(s);
  }

  /* ------------------------------- pointer ------------------------------ */

  const targetAt = (rowId: string, x: number, y: number): DropTarget | null => {
    const el = document.elementFromPoint?.(x, y)?.closest<HTMLElement>('[data-row-id]');
    const scroll = untracked(latest().scrollEl);
    // Angular: only this grid's rows, not those of a grid nested in a detail panel (React finding, fixed 2026-12-19).
    if (!el || !scroll?.contains(el) || el.closest('[role="grid"],[role="treegrid"]') !== scroll) return null;
    const id = el.getAttribute('data-row-id') as string;
    const rows = slotRows();
    const dragIndex = rows.findIndex((r) => r.id === rowId);
    const row = rows.find((r) => r.id === id);
    if (!row || !row.droppable || dragIndex < 0 || blockedIds(rows, dragIndex).has(id)) return null;
    const rect = el.getBoundingClientRect();
    const fraction = rect.height ? (y - rect.top) / rect.height : 0.5;
    const target: DropTarget = { rowId: id, position: pointerPosition(fraction, latest().tree, row.expandedWithChildren) };
    if (isNoop(rows, dragIndex, target) || !allowed(rowId)(target)) return null;
    return target;
  };

  // Near the top or bottom edge, scroll, and re-read the row under the still pointer.
  function tick(): void {
    const p = pointer;
    const scroll = untracked(latest().scrollEl);
    if (p && scroll) {
      const rect = scroll.getBoundingClientRect();
      const speed = p.lastY < rect.top + EDGE ? -12 : p.lastY > rect.bottom - EDGE ? 12 : 0;
      if (speed && rect.height) {
        scroll.scrollTop += speed;
        const s = untracked(state);
        if (s) state.set({ ...s, target: targetAt(s.rowId, p.lastX, p.lastY) });
      }
    }
    frame = requestAnimationFrame(tick);
  }

  let documentOn: { move: (e: MouseEvent) => void; up: (e: MouseEvent) => void } | null = null;
  const removeDocument = () => {
    if (!documentOn) return;
    document.removeEventListener('mousemove', documentOn.move);
    document.removeEventListener('mouseup', documentOn.up);
    documentOn = null;
  };

  const onHandleMouseDown = (row: GridRow<TData>, e: MouseEvent) => {
    e.stopPropagation();
    if (e.button !== 0 || latest().disabled) return;
    e.preventDefault();
    removeDocument();
    pointer = { rowId: row.id, x: e.clientX, y: e.clientY, started: false, lastX: e.clientX, lastY: e.clientY };
    const move = (ev: MouseEvent) => {
      const p = pointer;
      if (!p) return;
      p.lastX = ev.clientX;
      p.lastY = ev.clientY;
      if (!p.started) {
        if (Math.abs(ev.clientX - p.x) < DRAG_THRESHOLD && Math.abs(ev.clientY - p.y) < DRAG_THRESHOLD) return;
        p.started = true;
      }
      setState({ rowId: p.rowId, mode: 'pointer', target: targetAt(p.rowId, ev.clientX, ev.clientY), x: ev.clientX, y: ev.clientY });
    };
    const up = (ev: MouseEvent) => {
      removeDocument();
      const p = pointer;
      pointer = null;
      if (!p?.started) return;
      const s = untracked(state);
      if (!s || s.mode !== 'pointer') return;
      drop({ ...s, target: targetAt(p.rowId, ev.clientX, ev.clientY) ?? s.target });
    };
    documentOn = { move, up };
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', up);
  };

  const onHandleKeyDown = (row: GridRow<TData>, e: KeyboardEvent) => {
    if (untracked(state) || (e.key !== ' ' && e.key !== 'Enter')) return;
    e.preventDefault();
    const a = latest();
    if (a.disabled) return;
    const rows = slotRows();
    const dragIndex = rows.findIndex((r) => r.id === row.id);
    if (dragIndex < 0) return;
    const { slots, start } = keyboardSlots(rows, dragIndex, a.tree, allowed(row.id));
    keyboard = { slots, index: -1, start };
    setState({ rowId: row.id, mode: 'keyboard', target: null });
    say(row.id, a.locale.rowDragStart);
  };

  // Angular: a held row or its target that leaves the rows (new data, a filter) ends the drag; nothing is dropped.
  effect(() => {
    const rows = argsFn().rows;
    untracked(() => {
      const s = state();
      if (!s) return;
      if (rowByIdIn(rows, s.rowId) && (!s.target || rowByIdIn(rows, s.target.rowId))) return;
      pointer = null;
      keyboard = null;
      removeDocument();
      setState(null);
    });
  });

  // Angular: `rowDrag` turned off ends a drag in progress, with no drop. React kept the window key handler, which
  // swallowed every key until Tab, Escape or a click (React finding, fixed with approval 2026-12-19).
  effect(() => {
    if (argsFn().enabled) return;
    untracked(() => {
      if (!state() && !pointer) return;
      pointer = null;
      keyboard = null;
      removeDocument();
      setState(null);
    });
  });

  inject(DestroyRef).onDestroy(() => {
    pointer = null;
    keyboard = null;
    removeDocument();
    setState(null);
  });

  const enabled = computed(() => argsFn().enabled);
  return {
    disabled: computed(() => !enabled() || argsFn().disabled),
    state: computed(() => (enabled() ? state() : null)),
    previewText: computed(() => {
      const s = state();
      if (!enabled() || !s) return null;
      const a = argsFn();
      const dragged = rowByIdIn(a.rows, s.rowId);
      if (!dragged) return null;
      const targetRow = s.target ? rowByIdIn(a.rows, s.target.rowId) : undefined;
      return s.target && targetRow ? a.locale.rowDragOver(a.labelOf(dragged), s.target.position, a.labelOf(targetRow)) : a.labelOf(dragged);
    }),
    canDrag: (row) => latest().enabled && latest().isDroppable(row),
    onHandleMouseDown: (row, e) => {
      if (latest().enabled) onHandleMouseDown(row, e);
    },
    onHandleKeyDown: (row, e) => {
      if (latest().enabled) onHandleKeyDown(row, e);
    },
  };
}
