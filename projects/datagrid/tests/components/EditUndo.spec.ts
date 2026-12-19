import { fireEvent, screen, waitFor } from '@testing-library/dom'; // Angular
import { describe, expect, test, vi } from 'vitest';
import { act, renderHook } from '../helpers/renderHook'; // Angular
import { renderGrid as render } from '../helpers/renderGrid'; // Angular
import type { DataGrid } from '../../src/lib/DataGrid'; // Angular
import type { CellEditParams, DataGridProps, GridColumnDef } from '../../src/lib/types'; // Angular
import type { EditingInternal } from '../../src/lib/features/editing/useCellEditing';
import { injectDataGrid } from '../../src/lib/core/useDataGrid'; // Angular

interface Item {
  id: string;
  name: string;
  price: number;
}

const items: Item[] = [
  { id: 'a', name: 'Ada', price: 10 },
  { id: 'b', name: 'Bob', price: 20 },
];

const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', meta: { editable: true } },
  { accessorKey: 'price', header: 'Price', meta: { dataType: 'number', editable: true } },
];

// Angular: React's act() flushes after each event; these steps await the fixture instead.
let settle: () => Promise<void> = async () => undefined;

async function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const ref = { current: null as DataGrid<Item> | null }; // Angular
  const utils = await render<Item>({ columns, data: items, getRowId: (r) => r.id, height: 400, ...props }, { ref });
  settle = () => utils.fixture.whenStable(); // Angular
  return Object.assign(ref, { rerender: utils.rerender }); // Angular: the ref, plus rerender for the gone-rows test
}

const cellEl = (rowId: string, colId: string) =>
  document.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [role="gridcell"][data-col-id="${colId}"]`)!;

async function editCell(rowId: string, colId: string, text: string) {
  const el = cellEl(rowId, colId);
  fireEvent.mouseDown(el);
  fireEvent.mouseUp(el);
  await settle(); // Angular
  fireEvent.keyDown(screen.getByRole('grid'), { key: 'Enter' });
  await settle(); // Angular
  const input = await screen.findByRole('textbox', { name: /^Edit/ });
  fireEvent.input(input, { target: { value: text } }); // Angular: React's change
  await settle(); // Angular
  fireEvent.keyDown(input, { key: 'Enter' });
  await settle(); // Angular
  await waitFor(() => expect(screen.queryByRole('textbox', { name: /^Edit/ })).not.toBeInTheDocument());
}

const undoKey = async () => {
  fireEvent.keyDown(screen.getByRole('grid'), { key: 'z', ctrlKey: true });
  await settle(); // Angular
};

async function flush() {
  await Promise.resolve();
  await Promise.resolve();
  await new Promise((r) => setTimeout(r, 0)); // Angular: React's async act
  await settle(); // Angular
}

describe('undo and redo of edits', () => {
  test('Mod+Z undoes an edit through onCellEdit with source "undo"', async () => {
    const onCellEdit = vi.fn();
    await renderGrid({ onCellEdit });
    await editCell('a', 'name', 'Ada L.');
    await undoKey();
    await flush();
    expect(onCellEdit).toHaveBeenLastCalledWith(expect.objectContaining({ rowId: 'a', columnId: 'name', oldValue: 'Ada L.', newValue: 'Ada', source: 'undo' }));
    expect(cellEl('a', 'name')).toHaveTextContent('Ada');
  });

  test('redo re-applies it with source "redo"', async () => {
    const onCellEdit = vi.fn();
    const ref = await renderGrid({ onCellEdit });
    await editCell('a', 'name', 'Ada L.');
    act(() => ref.current?.undo());
    await flush();
    act(() => ref.current?.redo());
    await flush();
    expect(onCellEdit).toHaveBeenLastCalledWith(expect.objectContaining({ oldValue: 'Ada', newValue: 'Ada L.', source: 'redo' }));
    expect(cellEl('a', 'name')).toHaveTextContent('Ada L.');
  });

  test('undo alternates correctly between an edit and a column resize', async () => {
    const onCellEdit = vi.fn();
    const ref = await renderGrid({ onCellEdit });
    await editCell('a', 'name', 'First');
    act(() => ref.current?.setConfig({ columnSizing: { price: 222 } }));
    await settle(); // Angular
    await editCell('b', 'name', 'Second');
    act(() => ref.current?.undo());
    await flush();
    expect(cellEl('b', 'name')).toHaveTextContent('Bob');
    expect(ref.current?.getConfig().columnSizing.price).toBe(222);
    act(() => ref.current?.undo());
    await flush();
    expect(ref.current?.getConfig().columnSizing.price).not.toBe(222);
    expect(cellEl('a', 'name')).toHaveTextContent('First');
    act(() => ref.current?.undo());
    await flush();
    expect(cellEl('a', 'name')).toHaveTextContent('Ada');
    act(() => ref.current?.redo());
    await flush();
    expect(cellEl('a', 'name')).toHaveTextContent('First');
    act(() => ref.current?.redo());
    await flush();
    expect(ref.current?.getConfig().columnSizing.price).toBe(222);
  });

  test('a failed save leaves no undo step', async () => {
    const onCellEdit = vi.fn((p: CellEditParams<Item>) => (p.newValue === 'Bad' ? Promise.reject(new Error('no')) : undefined));
    const ref = await renderGrid({ onCellEdit });
    await editCell('a', 'name', 'Good');
    await editCell('b', 'name', 'Bad');
    await flush();
    act(() => ref.current?.undo());
    await flush();
    // The failed edit is skipped: undo reverts the successful one.
    expect(onCellEdit).toHaveBeenLastCalledWith(expect.objectContaining({ rowId: 'a', newValue: 'Ada', source: 'undo' }));
  });

  test('a batch with one failed cell undoes only the cells that saved', async () => {
    const onCellEdit = vi.fn((p: CellEditParams<Item>) => (p.rowId === 'b' && p.source !== 'undo' ? Promise.reject(new Error('no')) : undefined));
    const h = renderHook(() => injectDataGrid<Item>(() => ({ columns, data: items, getRowId: (r) => r.id, onCellEdit }))); // Angular
    const editing = () => h.result.current.editing as EditingInternal<Item>;
    const batch: CellEditParams<Item>[] = [
      { row: items[0] as Item, rowId: 'a', columnId: 'price', oldValue: 10, newValue: 11, source: 'paste' },
      { row: items[1] as Item, rowId: 'b', columnId: 'price', oldValue: 20, newValue: 21, source: 'paste' },
    ];
    await editing().applyBatch(batch, true);
    onCellEdit.mockClear();
    act(() => editing().undo());
    await Promise.resolve();
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 0)); // Angular: React's async act (no fixture to settle here)
    expect(onCellEdit).toHaveBeenCalledTimes(1);
    expect(onCellEdit).toHaveBeenCalledWith(expect.objectContaining({ rowId: 'a', columnId: 'price', newValue: 10, source: 'undo' }));
  });

  test('a failed undo save puts the step back', async () => {
    let failUndo = true;
    const onCellEdit = vi.fn((p: CellEditParams<Item>) => (p.source === 'undo' && failUndo ? Promise.reject(new Error('no')) : undefined));
    const ref = await renderGrid({ onCellEdit });
    await editCell('a', 'name', 'Changed');
    act(() => ref.current?.undo());
    await flush();
    expect(cellEl('a', 'name')).toHaveTextContent('Changed');
    failUndo = false;
    act(() => ref.current?.undo());
    await flush();
    expect(cellEl('a', 'name')).toHaveTextContent('Ada');
  });

  test('a new edit clears redo', async () => {
    const onCellEdit = vi.fn();
    const ref = await renderGrid({ onCellEdit });
    await editCell('a', 'name', 'One');
    act(() => ref.current?.undo());
    await flush();
    await editCell('b', 'name', 'Two');
    onCellEdit.mockClear();
    act(() => ref.current?.redo());
    await flush();
    expect(onCellEdit).not.toHaveBeenCalled();
    expect(cellEl('a', 'name')).toHaveTextContent('Ada');
  });
});

describe('undo and redo: gone rows and partial failures (0.6)', () => {
  test('undo skips a step whose rows are gone and undoes the one before, in one press', async () => {
    const onCellEdit = vi.fn();
    const ref = await renderGrid({ onCellEdit });
    await editCell('a', 'name', 'Ada L.');
    await editCell('b', 'name', 'Bob L.');
    await ref.rerender({ columns, data: [items[0]!], getRowId: (r) => r.id, height: 400, onCellEdit }); // Angular
    act(() => ref.current?.undo());
    await flush();
    expect(cellEl('a', 'name')).toHaveTextContent('Ada');
    expect(onCellEdit).toHaveBeenLastCalledWith(expect.objectContaining({ rowId: 'a', newValue: 'Ada', source: 'undo' }));
  });

  test('a partly failed undo puts back only the cells that failed', async () => {
    let failName = true;
    const onCellEdit = vi.fn((p: CellEditParams<Item>) => (p.source === 'undo' && p.columnId === 'name' && failName ? Promise.reject(new Error('no')) : undefined));
    const ref = await renderGrid({ onCellEdit, editMode: 'row' });
    const name = cellEl('a', 'name');
    fireEvent.mouseDown(name);
    fireEvent.mouseUp(name);
    await settle(); // Angular
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'F2' });
    await settle(); // Angular
    fireEvent.input(await screen.findByRole('textbox', { name: 'Edit Name' }), { target: { value: 'Changed' } });
    await settle(); // Angular
    const price = screen.getByRole('textbox', { name: 'Edit Price' });
    fireEvent.input(price, { target: { value: '11' } });
    await settle(); // Angular
    fireEvent.keyDown(price, { key: 'Enter' });
    await flush();
    act(() => ref.current?.undo());
    await flush();
    expect(cellEl('a', 'price')).toHaveTextContent('10');
    expect(cellEl('a', 'name')).toHaveTextContent('Changed');
    failName = false;
    onCellEdit.mockClear();
    act(() => ref.current?.undo());
    await flush();
    expect(onCellEdit.mock.calls.map(([p]) => p.columnId)).toEqual(['name']);
    expect(cellEl('a', 'name')).toHaveTextContent('Ada');
  });
});

describe('ref.canUndo (0.6)', () => {
  test('is current right after undo and redo, before the grid re-renders', async () => {
    const ref = await renderGrid();
    await editCell('a', 'name', 'Ada L.');
    let afterUndo: boolean | undefined;
    let afterRedo: boolean | undefined;
    act(() => {
      ref.current!.undo();
      afterUndo = ref.current!.canUndo();
      ref.current!.redo();
      afterRedo = ref.current!.canRedo();
    });
    expect(afterUndo).toBe(false);
    expect(afterRedo).toBe(false);
  });
});

describe('a failed redo after a newer edit (1.0)', () => {
  test('does not come back: the newer edit cleared redo', async () => {
    let rejectRedo: (e: Error) => void = () => undefined;
    const onCellEdit = vi.fn((p: CellEditParams<Item>) => (p.source === 'redo' ? new Promise<void>((_, rej) => (rejectRedo = rej)) : undefined));
    const ref = await renderGrid({ onCellEdit });
    await editCell('a', 'name', 'Ada L.');
    act(() => ref.current!.undo());
    await flush();
    act(() => ref.current!.redo());
    await flush();
    await editCell('b', 'name', 'Bob L.');
    rejectRedo(new Error('no'));
    await flush();
    expect(ref.current!.canRedo()).toBe(false);
  });
});
