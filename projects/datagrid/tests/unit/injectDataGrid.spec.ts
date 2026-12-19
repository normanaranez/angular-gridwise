// Angular-only: what React covers through <DataGrid> component tests, checked on the headless instance, plus the
// Angular contract (signals follow the grid, injection context required).
import { ChangeDetectionStrategy, Component, computed, effect, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '../helpers/renderHook';
import { injectDataGrid, type InjectDataGridOptions } from '../../src/lib/core/useDataGrid';
import type { FetchPage, GridColumnDef } from '../../src/lib/types';

interface Person {
  id: string;
  name: string;
  team: string;
  age: number;
}

const people: Person[] = [
  { id: '1', name: 'Cy', team: 'b', age: 30 },
  { id: '2', name: 'Ada', team: 'a', age: 20 },
  { id: '3', name: 'Bob', team: 'b', age: 40 },
];

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'team', header: 'Team' },
  { accessorKey: 'age', header: 'Age', meta: { dataType: 'number' } },
];

type Opts = Partial<InjectDataGridOptions<Person>>;

function setup(opts: Opts = {}) {
  return renderHook((p: Opts) => injectDataGrid<Person>(() => ({ columns, data: people, getRowId: (r) => r.id, ...opts, ...p })), {
    initialProps: {} as Opts,
  });
}

const many = (n: number): Person[] => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}`, team: 'a', age: i }));
const ids = (h: ReturnType<typeof setup>) => h.result.current.rows.map((r) => r.id);

describe('injectDataGrid', () => {
  it('rows follow actions.setSorting in display order', () => {
    const h = setup();
    expect(ids(h)).toEqual(['1', '2', '3']);
    act(() => h.result.current.actions.setSorting([{ id: 'name', desc: false }]));
    expect(ids(h)).toEqual(['2', '3', '1']);
    expect(h.result.current.config.sorting).toEqual([{ id: 'name', desc: false }]);
  });

  it('actions.setColumnFilter and setGlobalFilter filter the rows', () => {
    const h = setup();
    act(() => h.result.current.actions.setColumnFilter('team', { kind: 'text', op: 'equals', value: 'b' }));
    expect(ids(h)).toEqual(['1', '3']);
    act(() => h.result.current.actions.setGlobalFilter('bob'));
    expect(ids(h)).toEqual(['3']);
    act(() => h.result.current.actions.clearFilters());
    expect(ids(h)).toEqual(['1', '2', '3']);
  });

  it('actions.setGrouping groups the rows into group rows', () => {
    const h = setup();
    expect(h.result.current.grouped).toBe(false);
    act(() => h.result.current.actions.setGrouping(['team']));
    expect(h.result.current.grouped).toBe(true);
    const rows = h.result.current.rows;
    expect(rows.map((r) => h.result.current.isGroupRow(r))).toEqual([true, true]);
    expect(h.result.current.allRowIds.sort()).toEqual(['1', '2', '3']);
  });

  it('pagination shows the first pageSize rows and pages forward', () => {
    const h = setup({ data: many(12), pagination: true, pageSize: 5 });
    expect(ids(h)).toEqual(['p0', 'p1', 'p2', 'p3', 'p4']);
    expect(h.result.current.pagination).toMatchObject({ pageIndex: 0, pageSize: 5, pageCount: 3, rowCount: 12, canPreviousPage: false, canNextPage: true });
    act(() => h.result.current.pagination!.setPagination({ pageIndex: 2 }));
    expect(ids(h)).toEqual(['p10', 'p11']);
    expect(h.result.current.pagination).toMatchObject({ pageIndex: 2, canNextPage: false, canPreviousPage: true });
  });

  it('pageSize defaults to 25 with pagination', () => {
    const h = setup({ data: many(30), pagination: true });
    expect(h.result.current.pagination?.pageSize).toBe(25);
    expect(h.result.current.rows).toHaveLength(25);
  });

  it('a sort change goes back to the first page', () => {
    const h = setup({ data: many(12), pagination: true, pageSize: 5 });
    act(() => h.result.current.pagination!.setPagination({ pageIndex: 1 }));
    expect(h.result.current.pagination?.pageIndex).toBe(1);
    act(() => h.result.current.actions.setSorting([{ id: 'age', desc: true }]));
    expect(h.result.current.pagination?.pageIndex).toBe(0);
    expect(ids(h)[0]).toBe('p11');
  });

  it('data that shrinks below the current page clamps the page index, and the clamp sticks', () => {
    const onPaginationChange = vi.fn();
    const h = setup({ data: many(12), pagination: true, pageSize: 5, onPaginationChange });
    act(() => h.result.current.pagination!.setPagination({ pageIndex: 2 }));
    h.rerender({ data: many(6) });
    expect(h.result.current.pagination?.pageIndex).toBe(1);
    expect(ids(h)).toEqual(['p5']);
    expect(onPaginationChange).toHaveBeenLastCalledWith({ pageIndex: 1, pageSize: 5 });
    // Angular: the stored page follows the clamp (React stores it while rendering), so growing data stays on page 2.
    h.rerender({ data: many(12) });
    expect(h.result.current.pagination?.pageIndex).toBe(1);
  });

  it('selection.count and selectedRows follow the selection', () => {
    const h = setup({ selectionMode: 'multiple' });
    expect(h.result.current.selection.count).toBe(0);
    act(() => h.result.current.selection.toggle('1'));
    act(() => h.result.current.selection.toggle('3'));
    expect(h.result.current.selection.count).toBe(2);
    expect(h.result.current.selection.selectedRows().map((r) => r.name)).toEqual(['Cy', 'Bob']);
    expect(h.result.current.selection.checkState('3')).toBe('checked');
  });

  it('tree.expandAll opens every parent and collapseAll closes them', () => {
    const files = [
      { id: 'a', name: 'src', team: '', age: 0, path: ['src'] },
      { id: 'b', name: 'lib', team: '', age: 0, path: ['src', 'lib'] },
      { id: 'c', name: 'x.ts', team: '', age: 0, path: ['src', 'lib', 'x.ts'] },
    ];
    const h = setup({ data: files, treeData: { getDataPath: (r: Person) => (r as (typeof files)[number]).path } });
    expect(h.result.current.tree).not.toBeNull();
    expect(ids(h)).toEqual(['a']);
    act(() => h.result.current.tree!.expandAll());
    expect(ids(h)).toEqual(['a', 'b', 'c']);
    act(() => h.result.current.tree!.collapseAll());
    expect(ids(h)).toEqual(['a']);
  });

  it('history.undo reverts actions.setDensity', () => {
    const h = setup();
    expect(h.result.current.history.canUndo).toBe(false);
    act(() => h.result.current.actions.setDensity('compact'));
    expect(h.result.current.config.density).toBe('compact');
    expect(h.result.current.history.canUndo).toBe(true);
    act(() => h.result.current.history.undo());
    expect(h.result.current.config.density).toBe('standard');
  });

  it('data.isServer is true with fetchPage, and the server rows load', async () => {
    const fetchPage: FetchPage<Person> = vi.fn(async () => ({ rows: people, nextCursor: null, totalCount: 3 }));
    const h = setup({ data: undefined, fetchPage });
    expect(h.result.current.data.isServer).toBe(true);
    await waitFor(() => expect(ids(h)).toEqual(['1', '2', '3']));
    expect(h.result.current.data.totalCount).toBe(3);
    expect(setup().result.current.data.isServer).toBe(false);
  });

  it('a computed over grid.rows follows the grid', () => {
    const h = setup();
    const names = computed(() => h.result.current.rows.map((r) => r.original.name));
    expect(names()).toEqual(['Cy', 'Ada', 'Bob']);
    act(() => h.result.current.actions.setSorting([{ id: 'age', desc: true }]));
    expect(names()).toEqual(['Bob', 'Cy', 'Ada']);
    h.rerender({ data: people.slice(0, 1) });
    expect(names()).toEqual(['Cy']);
  });

  it('options returns the current options object', () => {
    const h = setup({ pagination: false });
    expect(h.result.current.options.pagination).toBe(false);
    h.rerender({ pagination: true });
    expect(h.result.current.options.pagination).toBe(true);
  });

  it('throws NG0203 outside an injection context', () => {
    const data = signal(people);
    expect(() => injectDataGrid<Person>(() => ({ columns, data: data(), getRowId: (r) => r.id }))).toThrow(/NG0203/);
  });
  // Angular: actions are commands; one called from an app effect must not make that effect depend on the grid's state
  // (React's useEffect(…, [sort]) runs once). Hosted in a component, where the grid's effects are view effects.
  it('an effect that calls actions.setSorting and setColumnFilter runs once per change', async () => {
    const onSortChange = vi.fn();
    const onFilterChange = vi.fn();
    @Component({ selector: 'gw-effect-host', template: '{{ grid.rows.length }}', changeDetection: ChangeDetectionStrategy.OnPush })
    class EffectHost {
      readonly sort = signal<{ id: string; desc: boolean }[]>([]);
      readonly team = signal('b');
      readonly grid = injectDataGrid<Person>(() => ({ columns, data: people, getRowId: (r) => r.id, onSortChange, onFilterChange }));
      constructor() {
        effect(() => {
          const sort = this.sort();
          if (onSortChange.mock.calls.length > 10) return; // stops a loop so the assertion can report it
          this.grid.actions.setSorting(sort);
        });
        effect(() => {
          const team = this.team();
          if (onFilterChange.mock.calls.length > 10) return;
          this.grid.actions.setColumnFilter('team', { kind: 'text', op: 'equals', value: team });
        });
      }
    }
    const fixture = TestBed.createComponent(EffectHost);
    await fixture.whenStable();
    fixture.componentInstance.sort.set([{ id: 'name', desc: true }]);
    await fixture.whenStable();
    expect(onSortChange).toHaveBeenCalledTimes(2);
    expect(onFilterChange).toHaveBeenCalledTimes(1);
    expect(fixture.nativeElement.textContent).toBe('2');
  });

  it('an effect that toggles a group row selects it once', async () => {
    @Component({ selector: 'gw-toggle-host', template: '{{ grid.selection.count }}', changeDetection: ChangeDetectionStrategy.OnPush })
    class ToggleHost {
      readonly pick = signal<string | null>(null);
      runs = 0;
      readonly grid = injectDataGrid<Person>(() => ({
        columns,
        data: people,
        getRowId: (r) => r.id,
        selectionMode: 'multiple',
        initialConfig: { grouping: ['team'] },
      }));
      constructor() {
        effect(() => {
          const id = this.pick();
          if (!id || ++this.runs > 10) return;
          this.grid.selection.toggle(id);
        });
      }
    }
    const fixture = TestBed.createComponent(ToggleHost);
    await fixture.whenStable();
    const group = fixture.componentInstance.grid.rows.find((r) => fixture.componentInstance.grid.isGroupRow(r) && r.id.includes('b'))!;
    fixture.componentInstance.pick.set(group.id);
    await fixture.whenStable();
    expect(fixture.componentInstance.runs).toBe(1);
    expect(fixture.componentInstance.grid.selection.count).toBe(2);
  });
});
