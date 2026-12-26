import { emptySelection, selectAllAcrossPages, setRowsSelected, toggleRow } from '@gridwise/core';
import { computed, signal, untracked } from '@angular/core';
import type { SelectionMode, SelectionState } from '../../types';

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

/** Row selection state and click handling. Angular port of React's `useRowSelection`. */
export function injectRowSelection(
  options: () => {
    mode: SelectionMode;
    /** Row ids at a visible index: one id for a data row, a collapsed group's rows, nothing for an open group. */
    getRowIdsAt: (index: number) => string[];
    isSelectable: (id: string) => boolean;
    onChange?: (state: SelectionState) => void;
  },
): RowSelectionApi {
  const opts = computed(options);
  const state = signal<SelectionState>(emptySelection);
  let anchor: number | null = null;

  const setState = (next: SelectionState) => {
    state.set(next);
    untracked(opts).onChange?.(next);
  };

  const selectedSet = computed(() => {
    const s = state();
    return new Set(s.mode === 'all' ? s.excludedIds : s.selectedIds);
  });
  const isSelected = (id: string) => (state().mode === 'all' ? !selectedSet().has(id) : selectedSet().has(id));

  const rangeIds = (from: number, to: number) => {
    const { getRowIdsAt, isSelectable } = untracked(opts);
    const ids: string[] = [];
    for (let i = Math.min(from, to); i <= Math.max(from, to); i++) {
      for (const id of getRowIdsAt(i)) if (isSelectable(id)) ids.push(id);
    }
    return ids;
  };

  const toggle: RowSelectionApi['toggle'] = (id, index, shiftKey) => {
    const { mode, isSelectable } = untracked(opts);
    if (mode === 'none' || !isSelectable(id)) return;
    const current = untracked(state);
    if (shiftKey && mode === 'multiple' && anchor !== null && index !== undefined) {
      setState(setRowsSelected(current, rangeIds(anchor, index), true));
      return;
    }
    if (index !== undefined) anchor = index;
    setState(toggleRow(current, id, mode));
  };

  const handleRowClick: RowSelectionApi['handleRowClick'] = (id, index, event) => {
    const { mode, isSelectable } = untracked(opts);
    if (mode === 'none' || !isSelectable(id)) return;
    if (event.shiftKey && mode === 'multiple' && anchor !== null) {
      setState(setRowsSelected(emptySelection, rangeIds(anchor, index), true));
      return;
    }
    anchor = index;
    if ((event.metaKey || event.ctrlKey) && mode === 'multiple') {
      setState(toggleRow(untracked(state), id, mode));
      return;
    }
    setState({ mode: 'some', selectedIds: [id] });
  };

  return {
    get state() {
      return state();
    },
    isSelected,
    handleRowClick,
    toggle,
    setRows: (ids, value) => setState(setRowsSelected(untracked(state), ids.filter(untracked(opts).isSelectable), value)),
    selectAllAcrossPages: () => setState(selectAllAcrossPages()),
    clear: () => setState(emptySelection),
    setState,
    setAnchor: (index) => {
      anchor = index;
    },
  };
}
