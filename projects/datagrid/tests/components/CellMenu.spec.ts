import { fireEvent, screen, waitFor, within } from '@testing-library/dom'; // Angular
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderGrid as render } from '../helpers/renderGrid'; // Angular
import type { DataGrid } from '../../src/lib/DataGrid'; // Angular
import type { DataGridProps, GridColumnDef } from '../../src/lib/types'; // Angular

interface Item {
  id: string;
  name: string;
  dept: string;
  age: number;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', dept: 'Sales', age: 30 },
  { id: 'b', name: 'Bob', dept: 'Tech', age: 40 },
  { id: 'c', name: 'Cy', dept: 'Sales', age: 50 },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'dept', header: 'Department' },
  { accessorKey: 'age', header: 'Age', meta: { dataType: 'number' } },
];

let clipboard: string[] = [];
beforeEach(() => {
  clipboard = [];
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn(async (t: string) => void clipboard.push(t)) } });
});
afterEach(() => vi.restoreAllMocks());

// Angular: React's act() flushes after each event; these steps await the fixture instead.
let settle: () => Promise<void> = async () => undefined;

const renderGrid = async (extra: Partial<DataGridProps<Item>> = {}) => {
  const utils = await render<Item>({ columns, data, getRowId: (r) => r.id, height: 400, cellContextMenu: true, ...extra });
  settle = () => utils.fixture.whenStable(); // Angular
  return utils;
};
const cell = (rowId: string, colId: string) =>
  document.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [role="gridcell"][data-col-id="${colId}"]`)!;
const menu = () => screen.getByRole('menu');
const item = (name: string | RegExp) => within(menu()).getByRole('menuitem', { name });
const dataRowNames = () =>
  screen.getAllByRole('row').filter((r) => r.hasAttribute('data-row-id')).map((r) => r.querySelector('[data-col-id="name"]')?.textContent);
// Angular: each event, then a settle.
const contextMenu = async (el: Element) => {
  const result = fireEvent.contextMenu(el);
  await settle();
  return result;
};
const click = async (el: Element) => {
  fireEvent.click(el);
  await settle();
};

describe('cell context menu', () => {
  it('without cellContextMenu, right-click opens no grid menu', async () => {
    await renderGrid({ cellContextMenu: false });
    const e = await contextMenu(cell('a', 'name'));
    expect(e).toBe(true); // not prevented: the browser's menu opens
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('right-clicking a cell opens the cell menu with the default items', async () => {
    await renderGrid();
    await contextMenu(cell('a', 'name'));
    expect(menu().getAttribute('aria-label')).toBe('Name: Ada');
    const names = Array.from(menu().querySelectorAll('[role^=menuitem]')).map((b) => b.textContent);
    for (const n of ['Copy', 'Copy with headers', 'Filter by “Ada”', 'Pin left', 'Pin right', 'Unpin', 'Autosize this column', 'Export CSV', 'Export Excel']) {
      expect(names.some((t) => t?.includes(n))).toBe(true);
    }
  });

  // A key pressed straight after the right-click (before the next frame) must reach the menu, or Escape
  // lands on the cell and the menu stays open (the flaky cell-menu e2e).
  it('the menu takes focus as soon as it opens, so an immediate Escape closes it', async () => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 0);
    await renderGrid();
    await contextMenu(cell('a', 'name'));
    expect(menu().contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await settle(); // Angular
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('Copy copies the cell, and Copy with headers adds the column name', async () => {
    await renderGrid();
    await contextMenu(cell('b', 'dept'));
    await click(item('Copy'));
    await waitFor(() => expect(clipboard.at(-1)).toBe('Tech'));
    await contextMenu(cell('b', 'dept'));
    await click(item('Copy with headers'));
    await waitFor(() => expect(clipboard.at(-1)).toBe('Department\nTech'));
  });

  it('Copy inside a selected range copies the range', async () => {
    await renderGrid();
    fireEvent.mouseDown(cell('a', 'name'));
    await settle(); // Angular
    fireEvent.mouseEnter(cell('b', 'dept'));
    await settle(); // Angular
    fireEvent.mouseUp(cell('b', 'dept'));
    await settle(); // Angular
    await contextMenu(cell('b', 'name'));
    await click(item('Copy'));
    await waitFor(() => expect(clipboard.at(-1)).toBe('Ada\tSales\nBob\tTech'));
  });

  it('Filter by value sets an equals filter on that column', async () => {
    const onFilterChange = vi.fn();
    await renderGrid({ onFilterChange });
    await contextMenu(cell('a', 'dept'));
    await click(item('Filter by “Sales”'));
    expect(dataRowNames()).toEqual(['Ada', 'Cy']);
    expect(onFilterChange.mock.lastCall![0]).toEqual([{ id: 'dept', value: { kind: 'text', op: 'equals', value: 'Sales' } }]);
    await contextMenu(cell('c', 'age'));
    await click(item('Filter by “50”'));
    expect(dataRowNames()).toEqual(['Cy']);
  });

  it('getContextMenuItems receives kind cell with row and value and can add items', async () => {
    const onSelect = vi.fn();
    const getContextMenuItems = vi.fn((p: Parameters<NonNullable<DataGridProps<Item>['getContextMenuItems']>>[0]) =>
      p.kind === 'cell' ? [{ id: 'mine', label: 'Mine', onSelect }, ...p.defaultItems.filter((i) => i.id === 'copy')] : p.defaultItems,
    );
    await renderGrid({ getContextMenuItems });
    await contextMenu(cell('b', 'age'));
    const params = getContextMenuItems.mock.calls.find((c) => c[0].kind === 'cell')![0];
    expect(params).toMatchObject({ kind: 'cell', columnId: 'age', value: 40 });
    expect(params.row!.id).toBe('b');
    expect(Array.from(menu().querySelectorAll('[role^=menuitem]')).map((b) => b.textContent)).toEqual(['Mine', 'Copy']);
    await click(item('Mine'));
    expect(onSelect).toHaveBeenCalled();
  });

  it('onCellContextMenu still fires', async () => {
    const onCellContextMenu = vi.fn();
    await renderGrid({ onCellContextMenu });
    await contextMenu(cell('a', 'name'));
    expect(onCellContextMenu).toHaveBeenCalledWith(expect.objectContaining({ columnId: 'name', value: 'Ada' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('Shift+F10 on the focused cell opens the menu and Escape returns focus to the cell', async () => {
    await renderGrid();
    fireEvent.mouseDown(cell('a', 'name'));
    fireEvent.mouseUp(cell('a', 'name'));
    await settle(); // Angular
    const grid = screen.getByRole('grid');
    fireEvent.keyDown(grid, { key: 'ArrowDown' });
    await settle(); // Angular
    await waitFor(() => expect(document.activeElement).toBe(cell('b', 'name')));
    fireEvent.keyDown(document.activeElement!, { key: 'F10', shiftKey: true });
    await settle(); // Angular
    await waitFor(() => expect(menu().getAttribute('aria-label')).toBe('Name: Bob'));
    await waitFor(() => expect(menu().contains(document.activeElement)).toBe(true));
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await settle(); // Angular
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(cell('b', 'name')));
  });

  it('a group row menu has no Filter by value', async () => {
    await renderGrid({ initialConfig: { grouping: ['dept'] }, showGroupPanel: true });
    const group = await waitFor(() => screen.getAllByRole('row').find((r) => r.textContent?.includes('Sales') && r.hasAttribute('data-row-id'))!);
    const groupCell = group.querySelector<HTMLElement>('[role="gridcell"]:not([data-col-id^="__"])')!;
    await contextMenu(groupCell);
    expect(within(menu()).queryByRole('menuitem', { name: /Filter by/ })).toBeNull();
    expect(item('Copy')).toBeInTheDocument();
  });
});

describe('ref.copySelection', () => {
  it('used directly as a click handler, it copies without headers', async () => {
    const ref = { current: null as DataGrid<Item> | null }; // Angular
    const utils = await render<Item>({ columns, data, getRowId: (r) => r.id, height: 400 }, { ref }); // Angular
    settle = () => utils.fixture.whenStable(); // Angular
    fireEvent.mouseDown(cell('a', 'name'));
    await settle(); // Angular
    fireEvent.mouseEnter(cell('b', 'dept'));
    await settle(); // Angular
    fireEvent.mouseUp(cell('b', 'dept'));
    await settle(); // Angular
    // onClick={ref.current.copySelection} passes the click event.
    const text = await (ref.current!.copySelection as unknown as (e: unknown) => Promise<string>)({ type: 'click' });
    expect(text).toBe('Ada\tSales\nBob\tTech');
  });
});
