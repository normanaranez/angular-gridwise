import { computed, DestroyRef, inject, signal, untracked, type Signal } from '@angular/core';
import type { AngularTable, RowData } from '@tanstack/angular-table';
import type { GridFeatures } from '../../core/features';
import type { EditingInternal } from '../editing/useCellEditing';
import { fillTarget, type FillBounds } from '@gridwise/core';

/**
 * The fill handle (React's `useFillHandle`).
 *
 * Angular: React's per-render `corner` and `dragging` are signals. React attaches its document listeners in an
 * effect keyed on "dragging"; here `start` attaches them and every way a drag ends (mouse up, Escape, destroy)
 * removes them, so a grid destroyed mid-drag leaves nothing behind.
 */
export interface FillUi {
  /** The cell that shows the handle, or null (fill off, nothing focused, or editing). */
  corner: Signal<{ rowId: string; columnId: string } | null>;
  /** Whether the cell is in the block a drag would fill (outlined while dragging). */
  isPreview: (rowId: string, columnId: string) => boolean;
  dragging: Signal<boolean>;
  /** Mouse down on the handle. */
  start: (e: MouseEvent) => void;
  /** The pointer entered a cell while dragging. */
  over: (rowId: string, columnId: string) => void;
}

interface Drag {
  source: FillBounds;
  target: FillBounds | null;
}

export interface UseFillHandleArgs<TData extends RowData> {
  table: AngularTable<GridFeatures, TData>;
  editing: EditingInternal<TData>;
  mode: boolean | 'series' | undefined;
}

const ids = (min: number, max: number, list: readonly { id: string }[] | readonly string[]) => {
  const set = new Set<string>();
  for (let i = min; i <= max; i++) {
    const item = list[i];
    if (item !== undefined) set.add(typeof item === 'string' ? item : item.id);
  }
  return set;
};

export function injectFillHandle<TData extends RowData>(argsFn: () => UseFillHandleArgs<TData>): FillUi {
  const drag = signal<Drag | null>(null);
  const args = computed(argsFn);
  const on = computed(() => {
    const { mode, editing } = args();
    return !!mode && editing.hasEditableColumns && !editing.active;
  });
  const ctx = computed(() => (on() ? args().editing.getRangeContext() : undefined));
  const source = computed<FillBounds | null>(() => {
    const c = ctx();
    if (c?.bounds) return c.bounds;
    if (!c?.focused) return null;
    const { rowIndex, columnIndex } = c.focused;
    return { minRowIndex: rowIndex, maxRowIndex: rowIndex, minColumnIndex: columnIndex, maxColumnIndex: columnIndex };
  });
  const corner = computed(() => {
    const s = source();
    const c = ctx();
    if (!s || !c || drag()) return null;
    const row = c.rows[s.maxRowIndex];
    const columnId = c.columnIds[s.maxColumnIndex];
    return row && columnId ? { rowId: row.id, columnId } : null;
  });
  const preview = computed(() => {
    const d = drag();
    const c = ctx();
    if (!d?.target || !c) return null;
    const { source: s, target: t } = d;
    return {
      rows: ids(t.minRowIndex, t.maxRowIndex, c.rows),
      columns: ids(t.minColumnIndex, t.maxColumnIndex, c.columnIds),
      sourceRows: ids(s.minRowIndex, s.maxRowIndex, c.rows),
      sourceColumns: ids(s.minColumnIndex, s.maxColumnIndex, c.columnIds),
    };
  });
  // Rows by id, only while dragging: a pointer over a cell needs its position.
  const rowIndex = computed(() => {
    const c = ctx();
    return drag() && c ? new Map(c.rows.map((r, i) => [r.id, i])) : null;
  });

  let detach: (() => void) | null = null;
  const end = () => {
    detach?.();
    detach = null;
    drag.set(null);
  };
  const finish = () =>
    untracked(() => {
      const d = drag();
      const c = ctx();
      const { editing, table } = args();
      end();
      if (!d?.target || !c) return;
      const filled = editing.fill(d.source, d.target, args().mode === 'series');
      const first = filled && c.rows[filled.minRowIndex];
      const last = filled && c.rows[filled.maxRowIndex];
      const firstColumn = filled && c.columnIds[filled.minColumnIndex];
      const lastColumn = filled && c.columnIds[filled.maxColumnIndex];
      if (first && last && firstColumn && lastColumn) {
        table.selectCellRange({ anchorRowId: first.id, anchorColumnId: firstColumn, focusRowId: last.id, focusColumnId: lastColumn });
      }
    });
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    // Cancelled: the mouse up that follows fills nothing.
    end();
  };
  inject(DestroyRef).onDestroy(() => detach?.());

  return {
    corner,
    isPreview: (rowId, columnId) => {
      const p = preview();
      return !!p && p.rows.has(rowId) && p.columns.has(columnId) && !(p.sourceRows.has(rowId) && p.sourceColumns.has(columnId));
    },
    dragging: computed(() => drag() !== null),
    start: (e) =>
      untracked(() => {
        const s = source();
        if (e.button !== 0 || !s || !on()) return;
        // Not a range selection start, and no text selection while dragging.
        e.preventDefault();
        e.stopPropagation();
        detach?.();
        document.addEventListener('mouseup', finish);
        document.addEventListener('keydown', onKey, true);
        detach = () => {
          document.removeEventListener('mouseup', finish);
          document.removeEventListener('keydown', onKey, true);
        };
        drag.set({ source: s, target: null });
      }),
    over: (rowId, columnId) =>
      untracked(() => {
        const d = drag();
        const r = rowIndex()?.get(rowId);
        const c = ctx()?.columnIds.indexOf(columnId) ?? -1;
        if (!d || r === undefined || c < 0) return;
        drag.set({ source: d.source, target: fillTarget(d.source, { rowIndex: r, columnIndex: c }) });
      }),
  };
}
