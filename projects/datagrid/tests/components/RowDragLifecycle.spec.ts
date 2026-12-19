import { fireEvent } from '@testing-library/dom';
import { describe, expect, test, vi } from 'vitest';
import { act } from '../helpers/renderHook';
import { renderGrid as render } from '../helpers/renderGrid';
import type { DataGridProps, GridColumnDef, RowDropEvent } from '../../src/lib/types';

// Angular-only: what the row drag leaves behind when the grid or its rows change mid-drag (plan Review Focus 2 and 3).

interface Item {
  id: string;
  name: string;
}
const items: Item[] = [
  { id: 'a', name: 'Ada' },
  { id: 'b', name: 'Bob' },
  { id: 'c', name: 'Cy' },
  { id: 'd', name: 'Di' },
];
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];

async function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const onRowDrop = vi.fn<(e: RowDropEvent<Item>) => void>();
  const base = { columns, data: items, getRowId: (r: Item) => r.id, height: 400, rowDrag: true, onRowDrop };
  const utils = await render<Item>({ ...base, ...props });
  const settle = () => utils.fixture.whenStable();
  return { onRowDrop, settle, base, ...utils };
}
const rowEl = (id: string) => document.querySelector<HTMLElement>(`[data-row-id="${id}"]`);
const handleOf = (id: string) => rowEl(id)!.querySelector<HTMLButtonElement>('[data-dg-drag-handle]')!;

describe('row drag lifecycle', () => {
  test('destroying the grid mid pointer drag removes its listeners and restores the cursor', async () => {
    const { onRowDrop, settle, unmount } = await renderGrid();
    const raf = vi.spyOn(window, 'requestAnimationFrame');
    fireEvent.mouseDown(handleOf('a'), { button: 0, clientX: 10, clientY: 20 });
    fireEvent.mouseMove(document, { clientX: 50, clientY: 60 });
    await settle();
    expect(document.body.style.cursor).toBe('grabbing');
    unmount();
    expect(document.body.style.cursor).toBe('');
    raf.mockClear();
    await new Promise((r) => setTimeout(r, 50));
    // No autoscroll frame keeps running for a grid that is gone.
    expect(raf).not.toHaveBeenCalled();
    raf.mockRestore();
    fireEvent.mouseMove(document, { clientX: 60, clientY: 70 });
    fireEvent.mouseUp(document, { clientX: 60, clientY: 70 });
    expect(onRowDrop).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(document.body, { key: 'Escape' })).toBe(true);
  });

  test('destroying the grid mid keyboard drag leaves window keys alone', async () => {
    const { onRowDrop, settle, unmount } = await renderGrid();
    act(() => handleOf('b').focus());
    fireEvent.keyDown(document.activeElement!, { key: ' ' });
    await settle();
    unmount();
    expect(fireEvent.keyDown(document.body, { key: 'ArrowDown' })).toBe(true);
    expect(fireEvent.keyDown(document.body, { key: ' ' })).toBe(true);
    expect(onRowDrop).not.toHaveBeenCalled();
  });

  test('a lifted row that leaves the data ends the drag with no drop', async () => {
    const { onRowDrop, settle, rerender, base } = await renderGrid();
    act(() => handleOf('b').focus());
    fireEvent.keyDown(document.activeElement!, { key: ' ' });
    await settle();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    await settle();
    await rerender({ ...base, data: items.filter((i) => i.id !== 'b') });
    await settle();
    expect(document.querySelector('[data-drop]')).toBeNull();
    expect(fireEvent.keyDown(document.body, { key: ' ' })).toBe(true);
    expect(onRowDrop).not.toHaveBeenCalled();
  });

  test('a drop target that leaves the data ends the drag with no drop', async () => {
    const { onRowDrop, settle, rerender, base } = await renderGrid();
    act(() => handleOf('b').focus());
    fireEvent.keyDown(document.activeElement!, { key: ' ' });
    await settle();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    await settle();
    expect(rowEl('c')).toHaveAttribute('data-drop', 'after');
    await rerender({ ...base, data: items.filter((i) => i.id !== 'c') });
    await settle();
    expect(document.querySelector('[data-dragging]')).toBeNull();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: ' ' });
    expect(onRowDrop).not.toHaveBeenCalled();
  });
});
