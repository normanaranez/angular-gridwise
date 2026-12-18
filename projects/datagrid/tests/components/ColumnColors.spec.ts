import { screen } from '@testing-library/dom';
import { describe, expect, it, vi } from 'vitest';
import { renderGrid as render } from '../helpers/renderGrid'; // Angular
import type { DataGridProps, GridColumnDef } from '../../src/lib/types'; // Angular

interface Item {
  id: string;
  name: string;
  dept: string;
  salary: number;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', dept: 'Sales', salary: 40000 },
  { id: 'b', name: 'Bob', dept: 'Tech', salary: 90000 },
];

const renderGrid = (columns: GridColumnDef<Item>[], extra: Partial<DataGridProps<Item>> = {}) =>
  render<Item>({ columns, data, getRowId: (r) => r.id, height: 400, ...extra }); // Angular
const cell = (rowId: string, colId: string) =>
  document.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [role="gridcell"][data-col-id="${colId}"]`)!;
const bg = (el: HTMLElement) => el.style.getPropertyValue('--dg-cell-bg');
const header = (name: string) => screen.getAllByRole('columnheader').find((h) => h.textContent?.includes(name))!;

describe('column colours', () => {
  it('a static cellBgColor colours every cell of the column and no other', async () => {
    await renderGrid([
      { accessorKey: 'name', header: 'Name', meta: { cellBgColor: '#eef2ff' } },
      { accessorKey: 'salary', header: 'Salary' },
    ]);
    expect(bg(cell('a', 'name'))).toBe('#eef2ff');
    expect(bg(cell('b', 'name'))).toBe('#eef2ff');
    expect(cell('a', 'name').hasAttribute('data-bg')).toBe(true);
    expect(bg(cell('a', 'salary'))).toBe('');
    expect(cell('a', 'salary').hasAttribute('data-bg')).toBe(false);
  });

  it('a cellBgColor function gets the value and source row, and null leaves the cell uncoloured', async () => {
    const color = vi.fn((value: unknown) => (Number(value) < 50000 ? '#fee2e2' : null));
    await renderGrid([
      { accessorKey: 'name', header: 'Name' },
      { accessorKey: 'salary', header: 'Salary', meta: { cellBgColor: color } },
    ]);
    expect(bg(cell('a', 'salary'))).toBe('#fee2e2');
    expect(bg(cell('b', 'salary'))).toBe('');
    expect(cell('b', 'salary').hasAttribute('data-bg')).toBe(false);
    expect(color).toHaveBeenCalledWith(40000, data[0]);
  });

  it('cell colours follow new data', async () => {
    const columns: GridColumnDef<Item>[] = [
      { accessorKey: 'salary', header: 'Salary', meta: { cellBgColor: (v) => (Number(v) < 50000 ? '#fee2e2' : null) } },
    ];
    const { rerender } = await renderGrid(columns);
    expect(bg(cell('b', 'salary'))).toBe('');
    await rerender({ columns, data: [data[0]!, { ...data[1]!, salary: 10 }], getRowId: (r) => r.id, height: 400 }); // Angular
    expect(bg(cell('b', 'salary'))).toBe('#fee2e2');
  });

  it('group rows and footer totals are not coloured', async () => {
    await renderGrid(
      [
        { accessorKey: 'dept', header: 'Dept' },
        { accessorKey: 'salary', header: 'Salary', meta: { aggregation: 'sum', cellBgColor: '#fee2e2' } },
      ],
      { initialConfig: { grouping: ['dept'] }, showFooterTotals: true },
    );
    expect(document.querySelectorAll('[data-bg]')).toHaveLength(0);
  });

  it('headerBgColor colours the header cell', async () => {
    await renderGrid([
      { accessorKey: 'name', header: 'Name', meta: { headerBgColor: 'rgb(238, 242, 255)' } },
      { accessorKey: 'salary', header: 'Salary' },
    ]);
    expect(header('Name').style.backgroundColor).toBe('rgb(238, 242, 255)');
    expect(header('Salary').style.backgroundColor).toBe('');
  });
});
