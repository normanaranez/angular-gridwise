import { screen, within } from '@testing-library/dom'; // Angular
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { renderGrid as render } from '../helpers/renderGrid'; // Angular
import type { DataGrid } from '../../src/lib/DataGrid'; // Angular
import type { GridColumnDef } from '../../src/lib/types'; // Angular

interface Item {
  id: string;
  age: number | null;
  joined: string | null;
}
const data: Item[] = [
  { id: 'a', age: 30, joined: '2024-01-02' },
  { id: 'b', age: null, joined: null },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'age', header: 'Age', meta: { dataType: 'number' } },
  { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } },
];
const options = (select: HTMLElement) => within(select).getAllByRole('option').map((o) => (o as HTMLOptionElement).value);

test('the number filter offers long operator names and notBlank, and shows an old saved op by its new name', async () => {
  const ref: { current: DataGrid<Item> | null } = { current: null }; // Angular
  const { fixture } = await render<Item>({ columns, data, getRowId: (r) => r.id, height: 300 }, { ref });
  // A config saved before 0.6 (no schemaVersion, short op) is upgraded on import.
  ref.current!.importConfig(JSON.stringify({ columnFilters: [{ id: 'age', value: { kind: 'number', op: 'gte', value: 10 } }] }));
  await fixture.whenStable(); // Angular: act()
  await userEvent.click(screen.getByRole('button', { name: 'Filter Age' }));
  await fixture.whenStable(); // Angular
  const select = await screen.findByRole('combobox', { name: 'Age Condition' });
  expect(options(select)).toEqual(['equals', 'notEquals', 'lessThan', 'lessThanOrEqual', 'greaterThan', 'greaterThanOrEqual', 'between', 'blank', 'notBlank']);
  expect(select).toHaveValue('greaterThanOrEqual');
});

test('the date filter offers blank and notBlank', async () => {
  const { fixture } = await render<Item>({ columns, data, getRowId: (r) => r.id, height: 300 });
  await userEvent.click(screen.getByRole('button', { name: 'Filter Joined' }));
  await fixture.whenStable(); // Angular
  const select = await screen.findByRole('combobox', { name: 'Joined Condition' });
  expect(options(select)).toContain('blank');
  expect(options(select)).toContain('notBlank');
});

test('a config saved before 0.6 still filters when passed back as initialConfig or through ref.setConfig', async () => {
  // Saved from onConfigChange in 0.5: no schemaVersion, short op.
  const saved = { columnFilters: [{ id: 'age', value: { kind: 'number', op: 'gte', value: 30 } }] } as never;
  const people: Item[] = [
    { id: 'old', age: 40, joined: null },
    { id: 'young', age: 10, joined: null },
  ];
  const shown = () => [...document.querySelectorAll('[role="row"][data-row-id]')].map((r) => r.getAttribute('data-row-id'));
  const { unmount } = await render<Item>({ columns, data: people, getRowId: (r) => r.id, height: 300, initialConfig: saved });
  expect(shown()).toEqual(['old']);
  unmount();
  const ref: { current: DataGrid<Item> | null } = { current: null }; // Angular
  const { fixture } = await render<Item>({ columns, data: people, getRowId: (r) => r.id, height: 300 }, { ref });
  ref.current!.setConfig(saved);
  await fixture.whenStable(); // Angular: act()
  expect(shown()).toEqual(['old']);
});
