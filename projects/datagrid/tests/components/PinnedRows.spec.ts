import { fireEvent, screen, within } from '@testing-library/dom'; // Angular
import { ChangeDetectionStrategy, Component, input } from '@angular/core'; // Angular
import { flexRenderComponent } from '@tanstack/angular-table'; // Angular
import { describe, expect, it, vi } from 'vitest';
import { act } from '../helpers/renderHook'; // Angular
import { renderGrid as render } from '../helpers/renderGrid'; // Angular
import type { DataGrid } from '../../src/lib/DataGrid'; // Angular
import type { DataGridProps, GridColumnDef } from '../../src/lib/types'; // Angular

// Angular: React's `<b>{String(getValue())}</b>` cell renderer.
@Component({ selector: 'gw-test-bold', changeDetection: ChangeDetectionStrategy.OnPush, template: '<b>{{ text() }}</b>' })
class Bold {
  readonly text = input('');
}

interface Item {
  id: string;
  name: string;
  amount: number;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', amount: 10 },
  { id: 'b', name: 'Bob', amount: 20 },
  { id: 'c', name: 'Cy', amount: 30 },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', cell: ({ getValue }) => flexRenderComponent(Bold, { inputs: { text: String(getValue()) } }) },
  { accessorKey: 'amount', header: 'Amount', meta: { valueFormatter: (v) => `$${String(v)}` } },
];
const top: Item[] = [{ id: 'mine', name: 'Me', amount: 99 }];
const bottom: Item[] = [{ id: 'total', name: 'Total', amount: 60 }];

const pinned = (side: 'top' | 'bottom') => Array.from(document.querySelectorAll<HTMLElement>(`[data-pinned="${side}"]`));
const dataRowTexts = () =>
  screen
    .getAllByRole('row')
    .filter((r) => r.hasAttribute('data-row-id') && !r.hasAttribute('data-pinned'))
    .map((r) => r.textContent);

function renderGrid(extra: Partial<DataGridProps<Item>> = {}, ref?: { current: DataGrid<Item> | null }) {
  return render<Item>(
    { columns, data, getRowId: (r) => r.id, height: 400, pinnedTopRows: top, pinnedBottomRows: bottom, ...extra },
    ref ? { ref } : {},
  );
}

describe('pinned rows', () => {
  it('pinned top and bottom rows render with the column renderers', async () => {
    await renderGrid();
    expect(pinned('top')).toHaveLength(1);
    expect(pinned('bottom')).toHaveLength(1);
    expect(within(pinned('top')[0]!).getByText('Me').tagName).toBe('B');
    expect(pinned('top')[0]!.textContent).toContain('$99');
    expect(pinned('bottom')[0]!.textContent).toContain('$60');
  });

  it('pinned rows are not sorted or filtered with the data', async () => {
    const { fixture } = await renderGrid();
    fireEvent.click(screen.getByRole('columnheader', { name: /Amount/ }));
    await fixture.whenStable(); // Angular
    fireEvent.click(screen.getByRole('columnheader', { name: /Amount/ }));
    await fixture.whenStable(); // Angular
    expect(dataRowTexts()[0]).toContain('Cy');
    expect(pinned('top')[0]!.textContent).toContain('Me');
    fireEvent.input(screen.getByRole('searchbox'), { target: { value: 'zzz' } }); // Angular: React's onChange
    await fixture.whenStable(); // Angular
    expect(pinned('top')).toHaveLength(1);
    expect(pinned('bottom')).toHaveLength(1);
  });

  it('pinned rows are not selectable and not in export', async () => {
    const blobs: Blob[] = [];
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, writable: true, value: (b: Blob) => (blobs.push(b), 'blob:test') }); // Angular: writable, specs share a worker
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, writable: true, value: () => undefined }); // Angular: writable, specs share a worker
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const ref = { current: null as DataGrid<Item> | null }; // Angular
    await renderGrid({ selectionMode: 'multiple' }, ref);
    expect(within(pinned('top')[0]!).queryByRole('checkbox')).toBeNull();
    await act(() => ref.current!.exportData({ format: 'csv' }));
    const csv = new TextDecoder().decode(new Uint8Array(await blobs.at(-1)!.arrayBuffer()));
    expect(csv).toContain('Ada');
    expect(csv).not.toContain('Me');
    expect(csv).not.toContain('Total');
    vi.restoreAllMocks();
  });

  it('a pinned row id equal to a data row id renders both', async () => {
    await renderGrid({ pinnedTopRows: [{ id: 'a', name: 'Pinned Ada', amount: 1 }] });
    expect(pinned('top')[0]!.textContent).toContain('Pinned Ada');
    expect(dataRowTexts().some((t) => t?.includes('Ada') && !t.includes('Pinned'))).toBe(true);
  });

  it('classNames.pinnedRow styles pinned rows', async () => {
    await renderGrid({ classNames: { pinnedRow: 'my-pin' } });
    expect(pinned('top')[0]!.className).toContain('my-pin');
    expect(pinned('bottom')[0]!.className).toContain('my-pin');
  });

  it('aria-rowcount counts pinned rows', async () => {
    await renderGrid();
    // One header row, three data rows, two pinned rows.
    expect(screen.getByRole('grid').getAttribute('aria-rowcount')).toBe('6');
  });

  it('without pinned rows nothing extra renders', async () => {
    await render<Item>({ columns, data, getRowId: (r) => r.id, height: 400 });
    expect(document.querySelectorAll('[data-pinned]')).toHaveLength(0);
  });
});
