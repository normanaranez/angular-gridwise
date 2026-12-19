import { fireEvent, screen, waitFor, within } from '@testing-library/dom'; // Angular
import { describe, expect, it, vi } from 'vitest'; // Angular
import { act } from '../helpers/renderHook'; // Angular
import { renderGrid } from '../helpers/renderGrid'; // Angular
import type { DataGrid } from '../../src/lib/DataGrid'; // Angular
import type { DataGridProps, GridColumnDef } from '../../src/lib/types'; // Angular

interface Item {
  id: string;
  path: string[];
  size?: number;
}

const items: Item[] = [
  { id: 'cv', path: ['Documents', 'cv.pdf'], size: 10 },
  { id: 'tax', path: ['Documents', 'Taxes', '2025.pdf'], size: 30 },
  { id: 'cat', path: ['Pictures', 'cat.png'], size: 5 },
];

const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'size', header: 'Size', meta: { dataType: 'number', aggregation: 'sum' } },
];

const treeLabels = () =>
  screen
    .getAllByRole('gridcell')
    .filter((c) => c.getAttribute('data-col-id') === 'dg-tree')
    .map((c) => c.textContent);

async function renderTree(extra: Partial<DataGridProps<Item>> = {}) {
  const ref = { current: null as DataGrid<Item> | null }; // Angular
  const view = await renderGrid<Item>(
    { columns, data: items, getRowId: (r) => r.id, height: 400, treeData: { getDataPath: (r) => r.path }, ...extra },
    { ref },
  );
  return Object.assign(ref, { fixture: view.fixture }); // Angular: the fixture settles events (React's act)
}

describe('tree data', () => {
  it('renders a treegrid with collapsed top-level rows and a tree column', async () => {
    await renderTree();
    expect(screen.getByRole('treegrid')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Group/ })).toBeInTheDocument();
    expect(treeLabels()).toEqual(['Documents', 'Pictures']);
    const docsRow = screen.getAllByRole('row').find((r) => r.textContent?.includes('Documents'));
    expect(docsRow).toHaveAttribute('aria-level', '1');
    expect(docsRow).toHaveAttribute('aria-expanded', 'false');
  });

  it('expands and collapses with the chevron', async () => {
    const { fixture } = await renderTree();
    fireEvent.click(screen.getAllByRole('button', { name: 'Expand row' })[0]!);
    await fixture.whenStable(); // Angular
    expect(treeLabels()).toEqual(['Documents', 'cv.pdf', 'Taxes', 'Pictures']);
    fireEvent.click(screen.getByRole('button', { name: 'Collapse row' }));
    await fixture.whenStable(); // Angular
    expect(treeLabels()).toEqual(['Documents', 'Pictures']);
  });

  it('opens levels with defaultExpanded and expands/collapses all through the ref', async () => {
    const ref = await renderTree({ treeData: { getDataPath: (r) => r.path, defaultExpanded: 1 } });
    expect(treeLabels()).toEqual(['Documents', 'cv.pdf', 'Taxes', 'Pictures', 'cat.png']);
    act(() => ref.current?.expandAll());
    await ref.fixture.whenStable(); // Angular
    expect(treeLabels()).toContain('2025.pdf');
    act(() => ref.current?.collapseAll());
    await ref.fixture.whenStable(); // Angular
    expect(treeLabels()).toEqual(['Documents', 'Pictures']);
  });

  it('shows aggregated values on parent rows', async () => {
    await renderTree();
    const docsRow = screen.getAllByRole('row').find((r) => r.textContent?.includes('Documents'))!;
    expect(within(docsRow).getByText('40')).toBeInTheDocument(); // 10 + 30
  });

  it('quick search keeps the ancestors of matching rows', async () => {
    // Angular: real timers (zoneless change detection runs on them); waits out the 250 ms search debounce.
    const { fixture } = await renderTree();
    fireEvent.input(screen.getByRole('searchbox'), { target: { value: '2025' } }); // Angular: React's onChange
    await new Promise((r) => setTimeout(r, 300));
    await fixture.whenStable();
    screen.getAllByRole('button', { name: 'Expand row' }).forEach((b) => fireEvent.click(b));
    await fixture.whenStable();
    screen.queryAllByRole('button', { name: 'Expand row' }).forEach((b) => fireEvent.click(b));
    await fixture.whenStable();
    expect(treeLabels()).toEqual(['Documents', 'Taxes', '2025.pdf']);
  });

  it('selecting a parent checkbox selects its descendants and reports data rows', async () => {
    const onSelectionChange = vi.fn();
    const { fixture } = await renderTree({
      selectionMode: 'multiple',
      checkboxSelection: true,
      onSelectionChange,
      treeData: { getDataPath: (r) => r.path, defaultExpanded: -1 },
    });
    const docsRow = screen.getAllByRole('row').find((r) => r.textContent?.includes('Documents'))!;
    fireEvent.click(within(docsRow).getByRole('checkbox'));
    await fixture.whenStable(); // Angular
    const last = onSelectionChange.mock.calls.at(-1)!;
    expect((last[1] as Item[]).map((i) => i.id).sort()).toEqual(['cv', 'tax']);
    // Unticking one child leaves the parent mixed.
    const cvRow = screen.getAllByRole('row').find((r) => r.textContent?.includes('cv.pdf'))!;
    fireEvent.click(within(cvRow).getByRole('checkbox'));
    await fixture.whenStable(); // Angular
    expect((within(docsRow).getByRole('checkbox') as HTMLInputElement).indeterminate).toBe(true);
  });

  it('ArrowRight expands and ArrowLeft collapses on the tree column', async () => {
    const { fixture } = await renderTree();
    const grid = screen.getByRole('treegrid');
    const firstCell = screen.getAllByRole('gridcell').find((c) => c.textContent === 'Documents')!;
    fireEvent.mouseDown(firstCell);
    fireEvent.mouseUp(firstCell);
    await fixture.whenStable(); // Angular
    fireEvent.keyDown(grid, { key: 'ArrowRight' });
    await fixture.whenStable(); // Angular
    expect(treeLabels()).toContain('cv.pdf');
    fireEvent.keyDown(grid, { key: 'ArrowLeft' });
    await fixture.whenStable(); // Angular
    expect(treeLabels()).not.toContain('cv.pdf');
  });

  it('supports nested children and parent ids', async () => {
    interface Person {
      id: string;
      name: string;
      managerId: string | null;
      reports?: Person[];
    }
    const flat: Person[] = [
      { id: '1', name: 'Ada', managerId: null },
      { id: '2', name: 'Grace', managerId: '1' },
    ];
    const { unmount } = await renderGrid<Person>({
      columns: [{ accessorKey: 'name', header: 'Name' }],
      data: flat,
      getRowId: (r) => r.id,
      treeData: { getParentId: (r) => r.managerId, getLabel: (r) => r.name, defaultExpanded: -1 },
    });
    expect(treeLabels()).toEqual(['Ada', 'Grace']);
    unmount();
    const nested: Person[] = [{ id: '1', name: 'Ada', managerId: null, reports: [{ id: '2', name: 'Grace', managerId: null }] }];
    await renderGrid<Person>({
      columns: [{ accessorKey: 'name', header: 'Name' }],
      data: nested,
      getRowId: (r) => r.id,
      treeData: { getChildren: (r) => r.reports, getLabel: (r) => r.name, defaultExpanded: -1 },
    });
    await waitFor(() => expect(treeLabels()).toEqual(['Ada', 'Grace']));
  });

  it('counts tree rows in the footer, not data rows', async () => {
    // 3 data rows + 3 folder rows (Documents, Taxes, Pictures); collapsed rows still count.
    await renderTree();
    expect(screen.getByText('6 rows')).toBeTruthy();
  });
});
