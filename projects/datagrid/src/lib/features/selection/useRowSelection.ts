import type { SelectionMode, SelectionState } from '../../types';

/* Pure selection operations (unit-tested). */

export const emptySelection: SelectionState = { mode: 'some', selectedIds: [] };

export function isRowSelected(state: SelectionState, id: string): boolean {
  return state.mode === 'all' ? !state.excludedIds.includes(id) : state.selectedIds.includes(id);
}

export function toggleRow(state: SelectionState, id: string, mode: SelectionMode): SelectionState {
  if (mode === 'none') return state;
  const selected = isRowSelected(state, id);
  if (mode === 'single') return { mode: 'some', selectedIds: selected ? [] : [id] };
  if (state.mode === 'all') {
    return {
      mode: 'all',
      excludedIds: selected ? [...state.excludedIds, id] : state.excludedIds.filter((x) => x !== id),
    };
  }
  return {
    mode: 'some',
    selectedIds: selected ? state.selectedIds.filter((x) => x !== id) : [...state.selectedIds, id],
  };
}

export function setRowsSelected(state: SelectionState, ids: readonly string[], value: boolean): SelectionState {
  if (state.mode === 'all') {
    const excluded = new Set(state.excludedIds);
    for (const id of ids) {
      if (value) excluded.delete(id);
      else excluded.add(id);
    }
    return { mode: 'all', excludedIds: [...excluded] };
  }
  const selected = new Set(state.selectedIds);
  for (const id of ids) {
    if (value) selected.add(id);
    else selected.delete(id);
  }
  return { mode: 'some', selectedIds: [...selected] };
}

export function selectAllAcrossPages(): SelectionState {
  return { mode: 'all', excludedIds: [] };
}

/** Number of selected rows. `totalCount` is needed to count `mode: 'all'`. */
export function countSelected(state: SelectionState, totalCount: number | undefined): number | undefined {
  if (state.mode === 'some') return state.selectedIds.length;
  return totalCount === undefined ? undefined : Math.max(0, totalCount - state.excludedIds.length);
}

export interface RowSelectionApi {
  state: SelectionState;
  isSelected: (id: string) => boolean;
  /** Click semantics: plain click selects only this row, Ctrl/Cmd toggles, Shift selects a range. */
  handleRowClick: (id: string, index: number, event: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }) => void;
  toggle: (id: string, index?: number, shiftKey?: boolean) => void;
  setRows: (ids: readonly string[], value: boolean) => void;
  selectAllAcrossPages: () => void;
  clear: () => void;
  setState: (state: SelectionState) => void;
  /** Sets the anchor for the next Shift-click range (used by group rows, which select through `setRows`). */
  setAnchor: (index: number) => void;
}
