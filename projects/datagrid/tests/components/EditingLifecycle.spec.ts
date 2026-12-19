import { fireEvent, screen } from '@testing-library/dom';
import { describe, expect, test, vi } from 'vitest';
import { renderGrid as render } from '../helpers/renderGrid';
import type { DataGridProps, GridColumnDef } from '../../src/lib/types';

// Angular-only: editing when the grid or its rows change under an open editor or a pending save (plan Review Focus).

interface Item {
  id: string;
  name: string;
}
const items: Item[] = [
  { id: 'a', name: 'Ada' },
  { id: 'b', name: 'Bob' },
];
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name', meta: { editable: true } }];

async function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const base = { columns, data: items, getRowId: (r: Item) => r.id, height: 300 };
  const utils = await render<Item>({ ...base, ...props });
  return { base, settle: () => utils.fixture.whenStable(), ...utils };
}
const cellEl = (rowId: string) => document.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [role="gridcell"][data-col-id="name"]`)!;

describe('editing lifecycle', () => {
  test('an editor whose row leaves the data closes without an error', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { base, settle, rerender } = await renderGrid();
    fireEvent.doubleClick(cellEl('a'));
    await settle();
    expect(await screen.findByRole('textbox', { name: 'Edit Name' })).toBeInTheDocument();
    await rerender({ ...base, data: items.filter((i) => i.id !== 'a') });
    await settle();
    expect(screen.queryByRole('textbox', { name: 'Edit Name' })).not.toBeInTheDocument();
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  test('a save that settles after the grid is destroyed is ignored', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let reject: (e: Error) => void = () => undefined;
    const onCellEdit = vi.fn(() => new Promise<void>((_, rej) => (reject = rej)));
    const { settle, unmount } = await renderGrid({ onCellEdit });
    fireEvent.doubleClick(cellEl('a'));
    await settle();
    const input = await screen.findByRole('textbox', { name: 'Edit Name' });
    fireEvent.input(input, { target: { value: 'Ann' } });
    await settle();
    fireEvent.keyDown(input, { key: 'Enter' });
    await settle();
    expect(onCellEdit).toHaveBeenCalledTimes(1);
    unmount();
    reject(new Error('late'));
    for (let i = 0; i < 5; i++) await Promise.resolve();
    await new Promise((r) => setTimeout(r, 0));
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  test('destroying the grid mid fill drag removes its listeners', async () => {
    const added = vi.spyOn(document, 'addEventListener');
    const removed = vi.spyOn(document, 'removeEventListener');
    const { settle, unmount } = await renderGrid({ fillHandle: true });
    fireEvent.mouseDown(cellEl('a'));
    fireEvent.mouseUp(cellEl('a'));
    await settle();
    added.mockClear();
    fireEvent.mouseDown(document.querySelector<HTMLElement>('[data-dg-fill-handle]')!, { button: 0 });
    await settle();
    const listeners = added.mock.calls.filter(([type]) => type === 'mouseup' || type === 'keydown');
    expect(listeners.map(([type]) => type).sort()).toEqual(['keydown', 'mouseup']);
    unmount();
    for (const [type, fn] of listeners) expect(removed.mock.calls.some(([t, f]) => t === type && f === fn), type).toBe(true);
    added.mockRestore();
    removed.mockRestore();
  });
});
