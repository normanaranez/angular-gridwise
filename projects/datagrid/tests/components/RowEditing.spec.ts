import { fireEvent, screen, waitFor, within } from '@testing-library/dom'; // Angular
import { describe, expect, test, vi } from 'vitest';
import { act } from '../helpers/renderHook'; // Angular
import { renderGrid as render } from '../helpers/renderGrid'; // Angular
import type { DataGrid } from '../../src/lib/DataGrid'; // Angular
import type { CellEditParams, DataGridProps, GridColumnDef } from '../../src/lib/types'; // Angular

interface Item {
  id: string;
  name: string;
  price: number;
  active: boolean;
  sku: string;
}

const items: Item[] = [
  { id: 'a', name: 'Ada', price: 10, active: true, sku: 'A1' },
  { id: 'b', name: 'Bob', price: 20, active: false, sku: 'B1' },
];

const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', meta: { editable: true, validate: (v) => (v ? null : 'Name is required') } },
  { accessorKey: 'price', header: 'Price', meta: { dataType: 'number', editable: true } },
  { accessorKey: 'active', header: 'Active', meta: { dataType: 'boolean', editable: true, editor: 'checkbox' } },
  { accessorKey: 'sku', header: 'SKU' },
];

// Angular: React's act() flushes after each event; these steps await the fixture instead.
let settle: () => Promise<void> = async () => undefined;

async function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const ref = { current: null as DataGrid<Item> | null }; // Angular
  const onCellsEdit = vi.fn<(edits: CellEditParams<Item>[]) => void>();
  const utils = await render<Item>(
    { columns, data: items, getRowId: (r) => r.id, height: 400, editMode: 'row', onCellsEdit, ...props },
    { ref },
  );
  settle = () => utils.fixture.whenStable(); // Angular
  return { ref, onCellsEdit };
}

const gridEl = () => screen.getByRole('grid');
const rowEl = (id: string) => document.querySelector<HTMLElement>(`[data-row-id="${id}"]`)!;
const cellEl = (rowId: string, colId: string) =>
  document.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [role="gridcell"][data-col-id="${colId}"]`)!;
const focusCell = async (el: HTMLElement) => {
  fireEvent.mouseDown(el);
  fireEvent.mouseUp(el);
  await settle(); // Angular
};
const editors = (rowId: string) => within(rowEl(rowId)).queryAllByRole('textbox');
const editsOf = (fn: { mock: { calls: CellEditParams<Item>[][][] } }) =>
  (fn.mock.calls.at(-1)?.[0] ?? []).map((e) => `${e.rowId}.${e.columnId}=${String(e.newValue)}:${e.source}`);
// Angular: React's fireEvent.change on an input is an `input` event here; each event is settled.
const change = async (el: HTMLElement, value: string) => {
  fireEvent.input(el, { target: { value } });
  await settle();
};
const keyOn = async (el: HTMLElement, k: string, init: Partial<KeyboardEventInit> = {}) => {
  fireEvent.keyDown(el, { key: k, ...init });
  await settle();
};

async function startRow(rowId: string, colId = 'name') {
  await focusCell(cellEl(rowId, colId));
  fireEvent.keyDown(gridEl(), { key: 'F2' });
  await settle(); // Angular
  await waitFor(() => expect(editors(rowId).length).toBeGreaterThan(0));
}

async function flush() {
  await Promise.resolve();
  await Promise.resolve();
  await settle(); // Angular
}

describe('row editing', () => {
  test('starting an edit opens editors on every editable cell of the row', async () => {
    await renderGrid();
    await startRow('a');
    expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' })).toHaveValue('Ada');
    expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit Price' })).toHaveValue('10');
    expect(within(rowEl('a')).getByRole('checkbox', { name: 'Edit Active' })).toBeChecked();
    expect(within(cellEl('a', 'sku')).queryByRole('textbox')).toBeNull();
    await waitFor(() => expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' })).toHaveFocus());
  });

  test("Tab moves between the row's editors without saving and stops at the ends", async () => {
    const { onCellsEdit } = await renderGrid();
    await startRow('a');
    const name = within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' });
    await change(name, 'Ann');
    await keyOn(name, 'Tab');
    await waitFor(() => expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit Price' })).toHaveFocus());
    expect(onCellsEdit).not.toHaveBeenCalled();
    const price = within(rowEl('a')).getByRole('textbox', { name: 'Edit Price' });
    // Price is the last text editor (Active is a checkbox): Tab stays put.
    await keyOn(price, 'Tab');
    await flush();
    expect(price).toHaveFocus();
    await keyOn(price, 'Tab', { shiftKey: true });
    await waitFor(() => expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' })).toHaveValue('Ann'));
    await waitFor(() => expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' })).toHaveFocus());
    expect(onCellsEdit).not.toHaveBeenCalled();
  });

  test('Enter saves changed cells as one batch with source "row" and moves down', async () => {
    const { onCellsEdit } = await renderGrid();
    await startRow('a');
    const name = within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' });
    await change(name, 'Ann');
    await change(within(rowEl('a')).getByRole('textbox', { name: 'Edit Price' }), '12');
    await keyOn(name, 'Enter');
    await flush();
    expect(onCellsEdit).toHaveBeenCalledTimes(1);
    expect(editsOf(onCellsEdit)).toEqual(['a.name=Ann:row', 'a.price=12:row']);
    expect(editors('a')).toHaveLength(0);
    expect(cellEl('a', 'name')).toHaveTextContent('Ann');
    await waitFor(() => expect(cellEl('b', 'name')).toHaveFocus());
  });

  test('Escape discards every draft in the row', async () => {
    const { onCellsEdit } = await renderGrid();
    await startRow('a');
    const name = within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' });
    await change(name, 'Ann');
    await change(within(rowEl('a')).getByRole('textbox', { name: 'Edit Price' }), '12');
    await keyOn(name, 'Escape');
    await flush();
    expect(editors('a')).toHaveLength(0);
    expect(onCellsEdit).not.toHaveBeenCalled();
    expect(cellEl('a', 'name')).toHaveTextContent('Ada');
    expect(cellEl('a', 'price')).toHaveTextContent('10');
  });

  test('an invalid cell keeps the row open and focuses the first invalid editor', async () => {
    const { onCellsEdit } = await renderGrid();
    await startRow('a', 'price');
    await change(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' }), '');
    const price = within(rowEl('a')).getByRole('textbox', { name: 'Edit Price' });
    await change(price, '15');
    await keyOn(price, 'Enter');
    await flush();
    expect(onCellsEdit).not.toHaveBeenCalled();
    const name = within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' });
    expect(name).toHaveAttribute('aria-invalid', 'true');
    await waitFor(() => expect(name).toHaveFocus());
  });

  test('moving focus to another row saves the row', async () => {
    const { onCellsEdit } = await renderGrid();
    await startRow('a');
    const name = within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' });
    await change(name, 'Ann');
    fireEvent.focusOut(name, { relatedTarget: cellEl('b', 'sku') }); // Angular: React's onBlur is the bubbling focusout
    await flush();
    expect(editsOf(onCellsEdit)).toEqual(['a.name=Ann:row']);
    expect(editors('a')).toHaveLength(0);
  });

  test('a checkbox toggles inside the draft and saves with the row', async () => {
    const { onCellsEdit } = await renderGrid();
    await startRow('a');
    fireEvent.click(within(rowEl('a')).getByRole('checkbox', { name: 'Edit Active' }));
    await settle(); // Angular
    expect(onCellsEdit).not.toHaveBeenCalled();
    expect(within(rowEl('a')).getByRole('checkbox', { name: 'Edit Active' })).not.toBeChecked();
    await keyOn(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' }), 'Enter');
    await flush();
    expect(editsOf(onCellsEdit)).toEqual(['a.active=false:row']);
  });

  test('a saved row is one undo step', async () => {
    const { ref } = await renderGrid();
    await startRow('a');
    await change(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' }), 'Ann');
    await change(within(rowEl('a')).getByRole('textbox', { name: 'Edit Price' }), '12');
    await keyOn(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' }), 'Enter');
    await flush();
    act(() => ref.current?.undo());
    await flush();
    expect(cellEl('a', 'name')).toHaveTextContent('Ada');
    expect(cellEl('a', 'price')).toHaveTextContent('10');
  });
});

describe('row editing: validation (0.6)', () => {
  const strict: GridColumnDef<Item>[] = [
    { accessorKey: 'name', header: 'Name', meta: { editable: true, validate: (v) => (v ? null : 'Name is required') } },
    { accessorKey: 'price', header: 'Price', meta: { dataType: 'number', editable: true, validate: (v) => (Number(v) > 0 ? null : 'Price must be positive') } },
    { accessorKey: 'sku', header: 'SKU', meta: { editable: true, validate: (v) => (String(v).length === 3 ? null : 'SKU has 3 characters') } },
  ];

  test('every invalid cell is marked, and the first one gets focus', async () => {
    const { onCellsEdit } = await renderGrid({ columns: strict });
    await startRow('a', 'sku');
    await change(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' }), '');
    await change(within(rowEl('a')).getByRole('textbox', { name: 'Edit Price' }), '-1');
    const sku = within(rowEl('a')).getByRole('textbox', { name: 'Edit SKU' });
    await change(sku, 'ABC');
    await keyOn(sku, 'Enter');
    await flush();
    expect(onCellsEdit).not.toHaveBeenCalled();
    expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' })).toHaveAttribute('aria-invalid', 'true');
    expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit Price' })).toHaveAttribute('aria-invalid', 'true');
    expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit SKU' })).not.toHaveAttribute('aria-invalid');
    await waitFor(() => expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' })).toHaveFocus());
  });

  test('a cell the user did not change is not validated, so old data cannot block the save', async () => {
    // 'A1' fails the SKU rule, but the user only edits the name.
    const { onCellsEdit } = await renderGrid({ columns: strict });
    await startRow('a');
    const name = within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' });
    await change(name, 'Ada L');
    await keyOn(name, 'Enter');
    await flush();
    expect(editsOf(onCellsEdit)).toEqual(['a.name=Ada L:row']);
  });
});

describe('row editing: saving state (0.6)', () => {
  test('the row is aria-busy while its edits save', async () => {
    let finish: () => void = () => undefined;
    const onCellsEdit = vi.fn(() => new Promise<void>((r) => (finish = r)));
    await renderGrid({ onCellsEdit });
    await startRow('a');
    const name = within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' });
    await change(name, 'Ada L');
    await keyOn(name, 'Enter');
    await waitFor(() => expect(rowEl('a')).toHaveAttribute('aria-busy', 'true'));
    expect(rowEl('b')).not.toHaveAttribute('aria-busy');
    finish();
    await new Promise((r) => setTimeout(r, 0)); // Angular: React's async act
    await settle();
    await waitFor(() => expect(rowEl('a')).not.toHaveAttribute('aria-busy'));
  });
});
