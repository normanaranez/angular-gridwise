import { fireEvent, screen, waitFor } from '@testing-library/dom'; // Angular
import { ChangeDetectionStrategy, Component, input } from '@angular/core'; // Angular
import { describe, expect, test, vi } from 'vitest';
import { act, renderHook } from '../helpers/renderHook'; // Angular
import { renderGrid as render } from '../helpers/renderGrid'; // Angular
import type { CellEditParams, DataGridProps, GridColumnDef } from '../../src/lib/types'; // Angular
import type { EditingInternal } from '../../src/lib/features/editing/useCellEditing';
import { createEditHistory } from '../../src/lib/features/editing/editHistory';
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
  { accessorKey: 'name', header: 'Name', meta: { editable: true, validate: (v) => (v ? null : 'Required') } },
  { accessorKey: 'price', header: 'Price', meta: { dataType: 'number', editable: true } },
];

function deferred() {
  let resolve!: () => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

// Angular: React's act() flushes after each event; these steps await the fixture instead.
let settle: () => Promise<void> = async () => undefined;

async function flush() {
  for (let i = 0; i < 5; i++) await Promise.resolve();
  await new Promise((r) => setTimeout(r, 0)); // Angular: React's async act
  await settle(); // Angular
}

const priceEdit = (oldValue: number, newValue: number): CellEditParams<Item> => ({
  row: items[0] as Item,
  rowId: 'a',
  columnId: 'price',
  oldValue,
  newValue,
  source: 'editor',
});

function harness(saves: ReturnType<typeof deferred>[], data: Item[] = items) {
  settle = async () => undefined; // Angular: no fixture in the headless cases
  const onCellEdit = vi.fn(() => (saves.shift() as ReturnType<typeof deferred>).promise);
  const h = renderHook((props: { data: Item[] }) => injectDataGrid<Item>(() => ({ columns, data: props.data, getRowId: (r) => r.id, onCellEdit })), {
    initialProps: { data },
  });
  const editing = () => h.result.current.editing as EditingInternal<Item>;
  const price = () => h.result.current.table.getRow('a').getValue('price');
  return { h, editing, price };
}

describe('save ordering (review C1, I1)', () => {
  test('when both saves fail, the cell goes back to the source value and stops saving', async () => {
    const A = deferred();
    const B = deferred();
    const { editing, price } = harness([A, B]);
    act(() => void editing().applyBatch([priceEdit(10, 11)], true));
    act(() => void editing().applyBatch([priceEdit(11, 12)], true));
    A.reject(new Error('first'));
    B.reject(new Error('second'));
    await flush();
    expect(price()).toBe(10);
    expect(editing().getStatus('a', 'price')).toBeUndefined();
  });

  test('when the older save succeeds and the newer fails, the older value shows as saved', async () => {
    const A = deferred();
    const B = deferred();
    const { editing, price } = harness([A, B]);
    act(() => void editing().applyBatch([priceEdit(10, 11)], true));
    act(() => void editing().applyBatch([priceEdit(11, 12)], true));
    A.resolve();
    await flush(); // Angular: React's act(async () => A.resolve())
    B.reject(new Error('second'));
    await flush();
    expect(price()).toBe(11);
    expect(editing().getStatus('a', 'price')).toBe('saved');
  });

  test('the app writing an older saved value keeps a newer pending edit on screen', async () => {
    const A = deferred();
    const B = deferred();
    const { h, editing, price } = harness([A, B]);
    act(() => void editing().applyBatch([priceEdit(10, 11)], true));
    act(() => void editing().applyBatch([priceEdit(11, 12)], true));
    A.resolve();
    await flush(); // Angular: React's act(async () => A.resolve())
    h.rerender({ data: items.map((i) => (i.id === 'a' ? { ...i, price: 11 } : i)) });
    await flush();
    expect(price()).toBe(12);
    expect(editing().getStatus('a', 'price')).toBe('saving');
  });
});

const cellEl = (rowId: string, colId: string) =>
  document.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [role="gridcell"][data-col-id="${colId}"]`)!;
const focusCell = async (el: HTMLElement) => {
  fireEvent.mouseDown(el);
  fireEvent.mouseUp(el);
  await settle(); // Angular
};
const renderGrid = async (props: Partial<DataGridProps<Item>> = {}) => {
  const base = { columns, data: items, getRowId: (r: Item) => r.id, height: 400 }; // Angular
  const utils = await render<Item>({ ...base, ...props });
  settle = () => utils.fixture.whenStable(); // Angular
  return { rerender: (next: Partial<DataGridProps<Item>>) => utils.rerender({ ...base, ...next }) }; // Angular
};

// Angular: React's function component editor is a component with signal inputs (CellEditorProps' fields it uses).
const seen: string[] = [];
@Component({
  selector: 'gw-test-spin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div role="spinbutton" tabindex="0" [attr.aria-label]="ariaLabel()" (keydown)="seen.push($event.key)"></div>`,
})
class Spin {
  readonly ariaLabel = input.required<string>();
  protected readonly seen = seen;
}

describe('grid behaviour (review I2–I6)', () => {
  test('a grid with no editable column leaves Escape, F2, Backspace and Delete alone', async () => {
    await renderGrid({ columns: columns.map((c) => ({ ...c, meta: { ...c.meta, editable: false } })) });
    await focusCell(cellEl('a', 'name'));
    for (const key of ['Escape', 'F2', 'Backspace', 'Delete']) {
      expect(fireEvent.keyDown(screen.getByRole('grid'), { key }), key).toBe(true);
    }
  });

  test('typing into a focusable custom editor reaches it, not the grid', async () => {
    seen.length = 0; // Angular
    await renderGrid({ columns: [columns[0] as GridColumnDef<Item>, { accessorKey: 'price', header: 'Price', meta: { editable: true, editor: Spin } }] });
    await focusCell(cellEl('a', 'price'));
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'F2' });
    await settle(); // Angular
    const spin = await screen.findByRole('spinbutton', { name: 'Edit Price' });
    fireEvent.keyDown(spin, { key: '5' });
    expect(seen).toContain('5');
  });

  test('cancelling an invalid edit leaves no error on the cell', async () => {
    await renderGrid();
    await focusCell(cellEl('a', 'name'));
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'F2' });
    await settle(); // Angular
    const input = await screen.findByRole('textbox', { name: 'Edit Name' });
    fireEvent.input(input, { target: { value: '' } }); // Angular: React's change
    await settle(); // Angular
    fireEvent.keyDown(input, { key: 'Enter' });
    await settle(); // Angular
    await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'));
    fireEvent.keyDown(input, { key: 'Escape' });
    await settle(); // Angular
    await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Edit Name' })).not.toBeInTheDocument());
    expect(cellEl('a', 'name')).not.toHaveAttribute('aria-invalid');
    expect(cellEl('a', 'name').querySelector('[role="img"]')).toBeNull();
  });

  test('the toolbar Undo button undoes an edit', async () => {
    await renderGrid({ showToolbar: true, toolbarControls: { undoRedo: true }, onCellEdit: () => undefined });
    await focusCell(cellEl('a', 'name'));
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'F2' });
    await settle(); // Angular
    const input = await screen.findByRole('textbox', { name: 'Edit Name' });
    fireEvent.input(input, { target: { value: 'Ann' } }); // Angular: React's change
    await settle(); // Angular
    fireEvent.keyDown(input, { key: 'Enter' });
    await settle(); // Angular
    await waitFor(() => expect(cellEl('a', 'name')).toHaveTextContent('Ann'));
    const undo = screen.getByRole('button', { name: 'Undo' });
    await waitFor(() => expect(undo).toBeEnabled()); // Angular: the toolbar refreshes after the save settles
    fireEvent.click(undo);
    await flush();
    expect(cellEl('a', 'name')).toHaveTextContent('Ada');
  });

  test('a row that disappears while editing ends the edit for good', async () => {
    const { rerender } = await renderGrid();
    await focusCell(cellEl('b', 'name'));
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'F2' });
    await settle(); // Angular
    fireEvent.input(await screen.findByRole('textbox', { name: 'Edit Name' }), { target: { value: 'Zed' } }); // Angular: React's change
    await rerender({ data: [items[0] as Item] });
    await flush();
    await rerender({ data: items });
    await flush();
    expect(screen.queryByRole('textbox', { name: 'Edit Name' })).not.toBeInTheDocument();
  });
});

describe('edit history (review I7)', () => {
  test('a failed undo goes back in timeline order, behind newer edits', () => {
    let seq = 0;
    const h = createEditHistory(50, () => ++seq);
    const edit = (v: string) => [{ rowId: 'a', columnId: 'name', oldValue: 'x', newValue: v }];
    h.push(edit('S'));
    const moved = h.undo()!;
    const e = h.push(edit('E'));
    h.restore(moved, 'undo');
    expect(h.undo()?.id).toBe(e.id);
  });
});
