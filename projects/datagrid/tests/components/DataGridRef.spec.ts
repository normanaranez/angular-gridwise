/** Angular-only: the component is the ref (`DataGridRef`); React covers these methods across later twins. */
import { ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { screen } from '@testing-library/dom';
import { describe, expect, it, vi } from 'vitest';
import type { DataGrid } from '../../src/lib/DataGrid';
import type { DataGridRef, FetchPage, GridColumnDef } from '../../src/lib/types';
import { flatColumns, makePeople, type Person } from '../fixtures';
import { renderGrid } from '../helpers/renderGrid';

const getRowId = (r: Person) => r.id;
const setup = async (extra: Partial<Parameters<typeof renderGrid<Person>>[0]> = {}) => {
  const ref = { current: null as DataGrid<Person> | null };
  const result = await renderGrid<Person>({ columns: flatColumns, data: makePeople(5), getRowId, ...extra }, { ref });
  return { ...result, grid: ref.current! };
};

describe('DataGridRef', () => {
  it('implements every DataGridRef member', async () => {
    const { grid } = await setup();
    const ref: DataGridRef<Person> = grid;
    expect(typeof ref.exportData).toBe('function');
    expect(typeof ref.views.apply).toBe('function');
  });

  it('getConfig / setConfig / exportConfig / importConfig round-trip the layout', async () => {
    const { grid, fixture } = await setup();
    grid.setConfig({ density: 'compact', columnVisibility: { age: false } });
    await fixture.whenStable();
    expect(grid.getConfig().density).toBe('compact');
    expect(screen.queryByRole('columnheader', { name: /Age/ })).toBeNull();
    const json = grid.exportConfig();
    grid.resetConfig();
    await fixture.whenStable();
    expect(grid.getConfig().density).toBe('standard');
    expect(screen.getByRole('columnheader', { name: /Age/ })).toBeInTheDocument();
    grid.importConfig(json);
    await fixture.whenStable();
    expect(grid.getConfig().density).toBe('compact');
    expect(screen.queryByRole('columnheader', { name: /Age/ })).toBeNull();
  });

  it('selectAll selects every row id and acrossPages switches to all mode', async () => {
    const { grid, fixture } = await setup({ selectionMode: 'multiple' });
    grid.selectAll();
    await fixture.whenStable();
    expect(grid.getSelectionState()).toEqual({ mode: 'some', selectedIds: ['1', '2', '3', '4', '5'] });
    grid.selectAll({ acrossPages: true });
    await fixture.whenStable();
    expect(grid.getSelectionState()).toEqual({ mode: 'all', excludedIds: [] });
    grid.clearSelection();
    expect(grid.getSelectionState()).toEqual({ mode: 'some', selectedIds: [] });
  });

  it('getSelectedRows returns the selected data', async () => {
    const people = makePeople(5);
    const { grid, fixture } = await setup({ data: people, selectionMode: 'multiple' });
    document.querySelector<HTMLInputElement>('[data-row-id="3"] input[type="checkbox"]')!.click();
    await fixture.whenStable();
    expect(grid.getSelectedRows()).toEqual([people[2]]);
  });

  it('views actions apply at once and the getters read the new state', async () => {
    const { grid } = await setup();
    grid.setConfig({ density: 'compact' });
    grid.views.saveAsNew('Compact');
    const id = grid.views.activeView?.id;
    expect(grid.views.activeView?.name).toBe('Compact');
    expect(grid.views.state.views.map((v) => v.name)).toContain('Compact');
    grid.views.clearActive();
    expect(grid.views.activeView).toBeUndefined();
    grid.views.rename(id!, 'Dense');
    expect(grid.views.state.views.find((v) => v.id === id)?.name).toBe('Dense');
  });

  it('startEditing opens an editable cell and stopEditing closes it', async () => {
    const columns: GridColumnDef<Person>[] = [{ accessorKey: 'firstName', header: 'First name', meta: { editable: true } }];
    const { grid, fixture } = await setup({ columns });
    grid.startEditing('2', 'firstName');
    await fixture.whenStable();
    expect(grid.getConfig()).toBeDefined();
    expect((grid as unknown as { grid: { editing: { active: unknown } } }).grid.editing.active).toEqual({ rowId: '2', columnId: 'firstName' });
    grid.stopEditing({ cancel: true });
    await fixture.whenStable();
    expect((grid as unknown as { grid: { editing: { active: unknown } } }).grid.editing.active).toBeNull();
  });

  it('destroying the grid during a fetch logs no error', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const handler = TestBed.inject(ErrorHandler);
    const handled = vi.spyOn(handler, 'handleError');
    let resolve!: (v: Awaited<ReturnType<FetchPage<Person>>>) => void;
    const fetchPage: FetchPage<Person> = () => new Promise((r) => (resolve = r));
    const { unmount } = await setup({ data: undefined, fetchPage });
    unmount();
    resolve({ rows: makePeople(3), nextCursor: null });
    await new Promise((r) => setTimeout(r, 50));
    expect(errors).not.toHaveBeenCalled();
    expect(handled).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});
