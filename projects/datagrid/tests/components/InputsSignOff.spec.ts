/**
 * Angular-only (Phase 6 sign-off): one behaviour test for each input and output that no React test exercises
 * (React's suite doesn't bind these props either), so every row of `docs/FEATURE_PARITY.md` is proven by a test.
 */
import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fireEvent, screen, waitFor } from '@testing-library/dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataGrid } from '../../src/lib/DataGrid';
import { memoryStorageAdapter } from '../../src/lib/features/persistence/storageAdapters';
import { defaultTheme, materialTheme } from '../../src/lib';
import type { DataGridProps, FetchPage, GridConfig, GridColumnDef } from '../../src/lib/types';
import { flatColumns, makePeople, type Person } from '../fixtures';
import { renderGrid, tplOf } from '../helpers/renderGrid';

const getRowId = (r: Person) => r.id;
const firstNames = () =>
  [...document.querySelectorAll('[role="row"][data-row-id] [data-col-id="firstName"]')].map((c) => c.textContent?.trim());

/** Captures the CSV text the grid downloads (as `RowGrouping.spec.ts`). */
function captureCsv() {
  const blobs: Blob[] = [];
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, writable: true, value: (b: Blob) => (blobs.push(b), 'blob:test') });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, writable: true, value: () => undefined });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
  return async () => new TextDecoder().decode(new Uint8Array(await blobs.at(-1)!.arrayBuffer()).slice(3));
}

afterEach(() => vi.restoreAllMocks());

describe('inputs no React test binds', () => {
  it('manualSorting keeps the rows in data order while the sort is set', async () => {
    const data = [...makePeople(3)].reverse();
    await renderGrid({ columns: flatColumns, data, getRowId, manualSorting: true, initialConfig: { sorting: [{ id: 'firstName', desc: false }] } });
    expect(firstNames()).toEqual(['First3', 'First2', 'First1']);
    expect(screen.getByRole('columnheader', { name: /First name/ })).toHaveAttribute('aria-sort', 'ascending');
  });

  it('without manualSorting the same sort reorders the rows', async () => {
    const data = [...makePeople(3)].reverse();
    await renderGrid({ columns: flatColumns, data, getRowId, initialConfig: { sorting: [{ id: 'firstName', desc: false }] } });
    expect(firstNames()).toEqual(['First1', 'First2', 'First3']);
  });

  it('manualFiltering keeps every row while the search is set', async () => {
    await renderGrid({ columns: flatColumns, data: makePeople(3), getRowId, manualFiltering: true, initialConfig: { globalFilter: 'First2' } });
    expect(firstNames()).toEqual(['First1', 'First2', 'First3']);
  });

  it('rowHeight sets the height of every row', async () => {
    await renderGrid({ columns: flatColumns, data: makePeople(2), getRowId, rowHeight: 52 });
    const rows = [...document.querySelectorAll<HTMLElement>('[role="row"][data-row-id]')];
    expect(rows.map((r) => r.style.height)).toEqual(['52px', '52px']);
  });

  it('dynamicRowHeight lets rows grow with their content, from rowHeight', async () => {
    await renderGrid({ columns: flatColumns, data: makePeople(1), getRowId, rowHeight: 52, dynamicRowHeight: true });
    const row = document.querySelector<HTMLElement>('[role="row"][data-row-id="1"]')!;
    expect(row.style.height).toBe('');
    expect(row.querySelector<HTMLElement>('.flex')!.style.minHeight).toBe('52px');
  });

  it('without manualFiltering the same search hides the other rows', async () => {
    await renderGrid({ columns: flatColumns, data: makePeople(3), getRowId, initialConfig: { globalFilter: 'First2' } });
    expect(firstNames()).toEqual(['First2']);
  });

  it('checkboxSelection false hides the checkbox column even with multiple selection', async () => {
    await renderGrid({ columns: flatColumns, data: makePeople(2), getRowId, selectionMode: 'multiple', checkboxSelection: false });
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    expect(document.querySelector('[data-col-id="__select__"]')).toBeNull();
  });

  it('checkboxSelection true shows the checkbox column with single selection', async () => {
    await renderGrid({ columns: flatColumns, data: makePeople(2), getRowId, selectionMode: 'single', checkboxSelection: true });
    expect(document.querySelectorAll('[role="row"][data-row-id] [data-col-id="__select__"]')).toHaveLength(2);
  });

  it('theme names the preset on the grid and paints its colours', async () => {
    const root = async (theme?: typeof materialTheme) => {
      document.body.innerHTML = '';
      await renderGrid({ columns: flatColumns, data: makePeople(1), getRowId, ...(theme ? { theme } : {}) });
      return document.querySelector<HTMLElement>('[data-dg-theme]')!;
    };
    const vars = (el: HTMLElement) => [...el.style].filter((n) => n.startsWith('--dg-')).map((n) => `${n}:${el.style.getPropertyValue(n)}`).join(';');
    const plain = vars(await root());
    const material = await root(materialTheme);
    expect(material).toHaveAttribute('data-dg-theme', materialTheme.name);
    expect(materialTheme.name).not.toBe(defaultTheme.name);
    expect(vars(material)).not.toBe(plain);
  });

  it('height sets the height of the grid', async () => {
    await renderGrid({ columns: flatColumns, data: makePeople(1), getRowId, height: 321 });
    expect(document.querySelector<HTMLElement>('[data-dg-theme]')!.style.height).toBe('321px');
  });

  it('overscan sets how many rows render beyond the visible ones', async () => {
    const { rerender } = await renderGrid({ columns: flatColumns, data: makePeople(300), getRowId, overscan: 0 });
    const without = firstNames().length;
    await rerender({ columns: flatColumns, data: makePeople(300), getRowId, overscan: 20 });
    await waitFor(() => expect(firstNames().length).toBe(without + 20));
  });

  it('columnOverscan sets how many columns render beyond the visible ones', async () => {
    const wide: GridColumnDef<Person>[] = Array.from({ length: 40 }, (_, i) => ({ id: `c${i}`, header: `C${i}`, accessorFn: (r: Person) => r.age, size: 150 }));
    const headers = () => screen.getAllByRole('columnheader').length;
    const { rerender } = await renderGrid({ columns: wide, data: makePeople(3), getRowId, columnOverscan: 0 });
    const without = headers();
    expect(without).toBeLessThan(40);
    await rerender({ columns: wide, data: makePeople(3), getRowId, columnOverscan: 5 });
    await waitFor(() => expect(headers()).toBe(without + 5));
  });

  it('defaultColumn applies to every column that does not set its own value', async () => {
    const columns: GridColumnDef<Person>[] = [{ accessorKey: 'firstName', header: 'First name' }, { accessorKey: 'city', header: 'City', size: 90 }];
    await renderGrid({ columns, data: makePeople(2), getRowId, defaultColumn: { size: 222 } });
    const width = (name: RegExp) => screen.getByRole('columnheader', { name }).style.width;
    expect([width(/First name/), width(/City/)]).toEqual(['222px', '90px']);
  });

  it('copyHeaders puts the header labels first when copying selected rows', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => undefined } });
    const ref = { current: null as DataGrid<Person> | null };
    const { rerender } = await renderGrid({ columns: flatColumns, data: makePeople(2), getRowId, checkboxSelection: true }, { ref });
    ref.current!.selectAll();
    expect((await ref.current!.copySelection()).split('\n')[0]).toBe('First1\tLast1\t20\tParis');
    await rerender({ columns: flatColumns, data: makePeople(2), getRowId, checkboxSelection: true, copyHeaders: true });
    ref.current!.selectAll();
    expect((await ref.current!.copySelection()).split('\n').slice(0, 2)).toEqual(['First name\tLast name\tAge\tCity', 'First1\tLast1\t20\tParis']);
  });

  it('colorMode sets the mode the theme paints', async () => {
    await renderGrid({ columns: flatColumns, data: makePeople(1), getRowId, colorMode: 'dark' });
    expect(document.querySelector('[data-dg-mode]')).toHaveAttribute('data-dg-mode', 'dark');
  });

  it('storage, storageKey, configVersion and migrate load an older stored config through migrate', async () => {
    const storage = memoryStorageAdapter({ 'people:config': JSON.stringify({ version: 1, dens: 'compact' }) });
    const migrate = vi.fn((raw: Record<string, unknown>) => ({ density: raw['dens'] as GridConfig['density'] }));
    const ref = { current: null as DataGrid<Person> | null };
    await renderGrid({ columns: flatColumns, data: makePeople(1), getRowId, storage, storageKey: 'people', configVersion: 2, migrate }, { ref });
    await waitFor(() => expect(ref.current!.getConfig().density).toBe('compact'));
    expect(migrate).toHaveBeenCalledWith(expect.anything(), 1);
  });

  it('fetchAllForExport supplies every row for an "all" export of a server grid', async () => {
    const read = captureCsv();
    const fetchPage: FetchPage<Person> = async () => ({ rows: makePeople(2), nextCursor: 'more' });
    const fetchAllForExport: NonNullable<DataGridProps<Person>['fetchAllForExport']> = vi.fn(async () => makePeople(5));
    const ref = { current: null as DataGrid<Person> | null };
    await renderGrid({ columns: flatColumns, fetchPage, fetchAllForExport, getRowId }, { ref });
    await waitFor(() => expect(firstNames()).toContain('First1'));
    await ref.current!.exportData({ format: 'csv', scope: 'all' });
    expect((await read()).split('\r\n')).toHaveLength(6);
    expect(fetchAllForExport).toHaveBeenCalledWith(expect.objectContaining({ sorting: [], globalFilter: '', signal: expect.any(AbortSignal) }));
  });

  it('a loadingState template replaces the loading text', async () => {
    const fetchPage: FetchPage<Person> = () => new Promise(() => undefined);
    await renderGrid({ columns: flatColumns, fetchPage, getRowId, loadingState: tplOf('<b>Fetching people</b>') });
    expect(await screen.findByText('Fetching people')).toBeInTheDocument();
  });

  it('an errorState template gets the error and a retry', async () => {
    let fail = true;
    const fetchPage: FetchPage<Person> = async () => {
      if (fail) throw new Error('offline');
      return { rows: makePeople(1), nextCursor: null };
    };
    @Component({
      imports: [DataGrid],
      template: `
        <ng-template #err let-error let-retry="retry">
          <span>Down: {{ $any(error).message }}</span>
          <button type="button" (click)="retry()">Retry now</button>
        </ng-template>
        <gw-data-grid [columns]="columns" [fetchPage]="fetchPage" [getRowId]="getRowId" [errorState]="err" />
      `,
    })
    class Host {
      columns = flatColumns;
      fetchPage = fetchPage;
      getRowId = getRowId;
    }
    TestBed.createComponent(Host).detectChanges();
    await waitFor(() => expect(screen.getByText('Down: offline')).toBeInTheDocument());
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry now' }));
    await waitFor(() => expect(firstNames()).toEqual(['First1']));
  });
});

describe('outputs no React test listens to', () => {
  it('[(config)] two-way binds the layout: configChange emits each change', async () => {
    @Component({
      imports: [DataGrid],
      template: `<gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [(config)]="config" />`,
    })
    class Host {
      columns = flatColumns;
      data = makePeople(2);
      getRowId = getRowId;
      config = signal<GridConfig | undefined>(undefined);
      grid = viewChild.required(DataGrid);
    }
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.componentInstance.grid().setConfig({ density: 'compact' });
    await waitFor(() => expect(fixture.componentInstance.config()?.density).toBe('compact'));
  });

  it('rowClick and cellClick report the clicked row and cell', async () => {
    const onRowClick = vi.fn();
    const onCellClick = vi.fn();
    await renderGrid({ columns: flatColumns, data: makePeople(2), getRowId, onRowClick, onCellClick });
    fireEvent.click(document.querySelector('[data-row-id="2"] [data-col-id="city"]')!);
    expect(onRowClick).toHaveBeenCalledWith(expect.objectContaining({ id: '2' }), expect.any(MouseEvent));
    expect(onCellClick).toHaveBeenCalledWith(expect.objectContaining({ columnId: 'city', value: 'Berlin', row: expect.objectContaining({ id: '2' }) }));
  });

  it('columnVisibilityChange emits the visibility when a column is hidden from its menu', async () => {
    const onColumnVisibilityChange = vi.fn();
    await renderGrid({ columns: flatColumns, data: makePeople(2), getRowId, onColumnVisibilityChange });
    fireEvent.click(screen.getByRole('button', { name: 'City column menu' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: /Hide column/ }));
    await waitFor(() => expect(onColumnVisibilityChange).toHaveBeenCalledWith(expect.objectContaining({ city: false })));
  });

  it('scrollEnd emits once when the last row of complete data is on screen', async () => {
    const onScrollEnd = vi.fn();
    await renderGrid({ columns: flatColumns, data: makePeople(3), getRowId, onScrollEnd });
    await waitFor(() => expect(onScrollEnd).toHaveBeenCalledTimes(1));
    await new Promise((r) => setTimeout(r, 250));
    expect(onScrollEnd).toHaveBeenCalledTimes(1);
  });

  it('export emits the options of each export', async () => {
    captureCsv();
    const onExport = vi.fn();
    const ref = { current: null as DataGrid<Person> | null };
    await renderGrid({ columns: flatColumns, data: makePeople(2), getRowId, onExport }, { ref });
    await ref.current!.exportData({ format: 'csv', scope: 'all' });
    expect(onExport).toHaveBeenCalledWith(expect.objectContaining({ format: 'csv', scope: 'all' }));
  });
});
