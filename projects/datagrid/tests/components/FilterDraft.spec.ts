import { fireEvent, screen, waitFor, within } from '@testing-library/dom'; // Angular
import { buildColumnTree, createDefaultConfig, type GridConfig } from '@gridwise/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderGrid as render } from '../helpers/renderGrid'; // Angular
import type { DataGrid } from '../../src/lib/DataGrid'; // Angular
import type { DataGridProps, GridColumnDef } from '../../src/lib/types'; // Angular
import { col } from '../fixtures';

interface Item {
  id: string;
  name: string;
  age: number;
  joined: string;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', age: 20, joined: '2024-01-02' },
  { id: 'b', name: 'Bob', age: 30, joined: '2024-02-02' },
  { id: 'c', name: 'Cleo', age: 40, joined: '2024-03-02' },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'age', header: 'Age', meta: { dataType: 'number' } },
  { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } },
];

let ref: { current: DataGrid<Item> | null } = { current: null };
let current: { whenStable: () => Promise<unknown> } | null = null;
const settle = () => current!.whenStable(); // Angular: act()
const onFilterChange = vi.fn();
beforeEach(() => {
  ref = { current: null };
  onFilterChange.mockClear();
});
const renderGrid = async (props: Partial<DataGridProps<Item>> = {}) => {
  const r = await render<Item>({ columns, data, getRowId: (r) => r.id, height: 300, onFilterChange, ...props }, { ref });
  current = r.fixture;
};
const renderSidebar = (props: Partial<DataGridProps<Item>> = {}) =>
  renderGrid({ sidebar: { columns: false, filters: true }, initialConfig: { sidebarOpen: true }, ...props });

const rows = () => [...document.querySelectorAll('[role="row"][data-row-id]')].map((r) => r.getAttribute('data-row-id'));
const openPopup = async (label: string) => {
  fireEvent.click(screen.getByRole('button', { name: `Filter ${label}` }));
  await settle();
  await screen.findByLabelText(`${label} Condition`);
};
const condition = (label: string) => screen.getByLabelText(`${label} Condition`);
const choose = async (label: string, op: string) => {
  fireEvent.change(condition(label), { target: { value: op } });
  await settle();
};
const type = async (label: string, value: string) => {
  fireEvent.input(screen.getByLabelText(`${label} Value`), { target: { value } });
  await settle();
};
const setFilters = async (columnFilters: GridConfig['columnFilters']) => {
  ref.current!.setConfig({ columnFilters });
  await settle();
};

const section = (label: string) =>
  within(screen.getByRole('complementary')).getByText(label, { selector: 'summary' }).closest('details') as HTMLDetailsElement;
/** The user opens or closes a section: the browser flips `open`, then fires `toggle`. */
const toggle = async (label: string) => {
  const open = !section(label).open;
  fireEvent.click(section(label).querySelector('summary')!);
  await settle();
  await waitFor(() => expect(section(label).open).toBe(open));
  // `toggle` is fired in a later task.
  await new Promise((r) => setTimeout(r, 20));
  await settle();
  expect(section(label).open).toBe(open);
};

describe('the filter editor keeps what is not finished', () => {
  it.each([
    ['Age', 'greaterThan', '20', { kind: 'number', op: 'greaterThan', value: 20 }, ['b', 'c']],
    ['Name', 'startsWith', 'B', { kind: 'text', op: 'startsWith', value: 'B' }, ['b']],
    ['Joined', 'before', '2024-02-02', { kind: 'date', op: 'before', value: '2024-02-02' }, ['a']],
  ])('keeps a condition chosen before its value: %s', async (label, op, value, filter, shown) => {
    await renderGrid();
    await openPopup(label);
    await choose(label, op);
    expect(condition(label)).toHaveValue(op);
    expect(onFilterChange).not.toHaveBeenCalled();
    await type(label, value);
    expect(onFilterChange.mock.calls).toEqual([[[{ id: label.toLowerCase(), value: filter }], '']]);
    expect(condition(label)).toHaveValue(op);
    expect(rows()).toEqual(shown);
  });

  it('keeps the condition when the value is emptied', async () => {
    await renderGrid();
    await openPopup('Age');
    await type('Age', '20');
    await choose('Age', 'greaterThan');
    await type('Age', '');
    expect(condition('Age')).toHaveValue('greaterThan');
    expect(rows()).toEqual(['a', 'b', 'c']);
    await type('Age', '30');
    expect(rows()).toEqual(['c']);
  });

  it('shows the filter set from elsewhere instead of the draft', async () => {
    await renderGrid();
    await openPopup('Age');
    await choose('Age', 'greaterThan');
    await setFilters([{ id: 'age', value: { kind: 'number', op: 'lessThan', value: 25 } }]);
    expect(condition('Age')).toHaveValue('lessThan');
    expect(screen.getByLabelText('Age Value')).toHaveValue(25);
    await setFilters([]);
    expect(condition('Age')).toHaveValue('equals');
  });

  it('keeps the draft when another column is filtered', async () => {
    await renderGrid();
    await openPopup('Age');
    await choose('Age', 'greaterThan');
    await setFilters([{ id: 'name', value: { kind: 'text', op: 'contains', value: 'b' } }]);
    expect(condition('Age')).toHaveValue('greaterThan');
  });

  it('undo replaces the draft', async () => {
    await renderGrid();
    await openPopup('Age');
    await type('Age', '30');
    await choose('Age', 'greaterThan');
    expect(rows()).toEqual(['c']);
    ref.current!.undo();
    await settle();
    expect(rows()).toEqual(['b']);
    expect(condition('Age')).toHaveValue('equals');
  });

  it('Clear filter puts the editor back to its start', async () => {
    await renderGrid();
    await openPopup('Age');
    await type('Age', '20');
    await choose('Age', 'greaterThan');
    fireEvent.click(screen.getByRole('button', { name: 'Clear filter' }));
    await settle();
    expect(condition('Age')).toHaveValue('equals');
    expect(screen.getByLabelText('Age Value')).toHaveValue(null);
  });

  it('between without an end value filters from its start, and the end value completes it', async () => {
    await renderGrid();
    await openPopup('Age');
    await choose('Age', 'between');
    await type('Age', '30');
    expect(rows()).toEqual(['b', 'c']);
    fireEvent.input(screen.getByLabelText('Age To'), { target: { value: '35' } });
    await settle();
    expect(rows()).toEqual(['b']);
  });

  it('sends a value typed back before the app has applied its config', async () => {
    // The app gets the changes but hasn't passed a new `config` yet.
    const config: GridConfig = createDefaultConfig(
      {
        version: 1,
        tree: buildColumnTree(['name', 'age', 'joined'].map((id) => col(id))),
        alignment: {},
        columnVisibility: {},
        density: 'standard',
        sidebarOpen: false,
      },
      { columnFilters: [{ id: 'age', value: { kind: 'number', op: 'equals', value: 20 } }] },
    );
    await renderGrid({ config });
    await openPopup('Age');
    await type('Age', '200');
    expect(screen.getByLabelText('Age Value')).toHaveValue(200);
    await type('Age', '20');
    expect(onFilterChange.mock.calls.map(([filters]) => filters[0].value.value)).toEqual([200, 20]);
  });

  it('closing the popup drops an unfinished condition', async () => {
    await renderGrid();
    await openPopup('Age');
    await choose('Age', 'greaterThan');
    fireEvent.keyDown(condition('Age'), { key: 'Escape' });
    await settle();
    await waitFor(() => expect(screen.queryByLabelText('Age Condition')).not.toBeInTheDocument());
    await openPopup('Age');
    expect(condition('Age')).toHaveValue('equals');
  });
});

describe('sidebar filter sections', () => {
  const ageFilter: GridConfig['columnFilters'] = [{ id: 'age', value: { kind: 'number', op: 'greaterThan', value: 20 } }];

  it('a section stays open when its value is emptied', async () => {
    await renderSidebar({ initialConfig: { sidebarOpen: true, columnFilters: ageFilter } });
    expect(section('Age').open).toBe(true);
    expect(section('Name').open).toBe(false);
    await type('Age', '');
    expect(rows()).toEqual(['a', 'b', 'c']);
    expect(section('Age').open).toBe(true);
    expect(condition('Age')).toHaveValue('greaterThan');
  });

  it('collapsing a section drops its unfinished condition', async () => {
    await renderSidebar();
    await toggle('Age');
    await choose('Age', 'greaterThan');
    expect(condition('Age')).toHaveValue('greaterThan');
    await toggle('Age');
    await toggle('Age');
    expect(condition('Age')).toHaveValue('equals');
  });

  it('leaving the Filters tab drops an unfinished condition', async () => {
    await renderSidebar({ sidebar: { columns: true, filters: true, defaultTab: 'filters' } });
    await toggle('Age');
    await choose('Age', 'greaterThan');
    fireEvent.click(screen.getByRole('tab', { name: 'Columns' }));
    await settle();
    fireEvent.click(screen.getByRole('tab', { name: 'Filters' }));
    await settle();
    expect(condition('Age')).toHaveValue('equals');
  });

  it('a section opens when a filter arrives, and then only the user closes it', async () => {
    await renderSidebar();
    await setFilters(ageFilter);
    expect(section('Age').open).toBe(true);
    await toggle('Age');
    await setFilters([...ageFilter, { id: 'name', value: { kind: 'text', op: 'contains', value: 'b' } }]);
    expect(section('Age').open).toBe(false);
    expect(section('Name').open).toBe(true);
    await setFilters([]);
    expect(section('Name').open).toBe(true);
  });
});
