import { fireEvent, screen } from '@testing-library/dom';
import { expect, test } from 'vitest';
import type { DataGridProps, GridColumnDef } from '../../src/lib/types';
import { renderGrid as mount } from '../helpers/renderGrid';

interface Item {
  id: string;
  name: string;
}
const items: Item[] = [
  { id: 'a', name: 'Ada' },
  { id: 'b', name: 'Bob' },
  { id: 'c', name: 'Cy' },
];
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];
const renderGrid = (props: Partial<DataGridProps<Item>> = {}) =>
  mount<Item>({ columns, data: items, getRowId: (r) => r.id, height: 400, selectionMode: 'multiple', ...props });
const row = (id: string) => document.querySelector(`[data-row-id="${id}"]`)!;

test('Space on a focused header leaves the selection alone; on a cell it still toggles the row', async () => {
  const { fixture } = await renderGrid();
  const cell = row('b').querySelector('[data-col-id="name"]')!;
  fireEvent.mouseDown(cell);
  await fixture.whenStable();
  fireEvent.mouseUp(cell);
  await fixture.whenStable();
  const before = row('b').getAttribute('aria-selected');
  const header = screen.getByRole('columnheader', { name: /Name/ });
  header.focus();
  fireEvent.keyDown(header, { key: ' ', code: 'Space' });
  await fixture.whenStable();
  expect(row('b')).toHaveAttribute('aria-selected', before);
  fireEvent.keyDown(header, { key: 'Escape', code: 'Escape' });
  await fixture.whenStable();

  header.blur();
  fireEvent.keyDown(cell, { key: ' ', code: 'Space' });
  await fixture.whenStable();
  expect(row('b')).not.toHaveAttribute('aria-selected', before);
});

test('the select-all box stays mixed when some rows can’t be selected', async () => {
  const { fixture } = await renderGrid({ checkboxSelection: true, isRowSelectable: (r) => r.id !== 'c' });
  const all = screen.getByRole<HTMLInputElement>('checkbox', { name: 'Select all rows' });
  fireEvent.click(all);
  await fixture.whenStable();
  expect(row('a')).toHaveAttribute('aria-selected', 'true');
  expect(all.indeterminate).toBe(true);
  // Nothing changes, so nothing renders again: the browser alone would clear the mark.
  fireEvent.click(all);
  await fixture.whenStable();
  expect(all.indeterminate).toBe(true);
  expect(all.checked).toBe(false);
});
