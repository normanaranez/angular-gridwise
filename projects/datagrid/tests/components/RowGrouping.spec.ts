import { fireEvent, screen, waitFor, within } from '@testing-library/dom'; // Angular
import { ChangeDetectionStrategy, Component, input } from '@angular/core'; // Angular
import { flexRenderComponent } from '@tanstack/angular-table'; // Angular
import { describe, expect, it, vi, type Mock } from 'vitest'; // Angular
import { act } from '../helpers/renderHook'; // Angular
import { renderGrid as render } from '../helpers/renderGrid'; // Angular
import type { DataGrid } from '../../src/lib/DataGrid'; // Angular
import type { DataGridProps, GridColumnDef } from '../../src/lib/types'; // Angular

interface Person {
  id: string;
  name: string;
  dept: string | null | undefined;
  team: string;
  salary: number;
}

const people: Person[] = [
  { id: 'a', name: 'Ada', dept: 'Sales', team: 'A', salary: 10 },
  { id: 'b', name: 'Bob', dept: 'Sales', team: 'A', salary: 20 },
  { id: 'c', name: 'Cy', dept: 'Sales', team: 'A', salary: 30 },
  { id: 'd', name: 'Di', dept: 'Tech', team: 'B', salary: 40 },
  { id: 'e', name: 'Ed', dept: 'Tech', team: 'B', salary: 50 },
  { id: 'f', name: 'Flo', dept: 'Tech', team: 'B', salary: 60 },
];

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'dept', header: 'Department' },
  { accessorKey: 'team', header: 'Team' },
  { accessorKey: 'salary', header: 'Salary', meta: { dataType: 'number', aggregation: 'sum' } },
];

type Props = Partial<DataGridProps<Person>>;

async function renderGrid(extra: Props = {}) {
  const ref = { current: null as DataGrid<Person> | null }; // Angular
  const onSelectionChange = vi.fn();
  const utils = await render<Person>(
    {
      columns,
      data: people,
      getRowId: (r) => r.id,
      height: 500,
      showGroupPanel: true,
      selectionMode: 'multiple',
      checkboxSelection: true,
      initialConfig: { grouping: ['dept'] },
      onSelectionChange,
      ...extra,
    },
    { ref },
  );
  // Angular: `settle` stands in for React's act() around each event.
  const settle = () => utils.fixture.whenStable();
  return { ref, onSelectionChange, settle, ...utils };
}

/** The rendered row whose text contains `text`. */
const rowWith = (text: string) => {
  const row = screen.getAllByRole('row').find((r) => r.textContent?.includes(text));
  if (!row) throw new Error(`no row with "${text}"`);
  return row;
};
const checkboxIn = (row: HTMLElement) => within(row).getByRole('checkbox') as HTMLInputElement;
const lastSelectedIds = (fn: Mock) => ((fn.mock.calls.at(-1)?.[1] ?? []) as Person[]).map((p) => p.id).sort();

describe('row grouping: selection', () => {
  it('group checkbox selects every row in the group, even collapsed', async () => {
    const { onSelectionChange, settle } = await renderGrid();
    fireEvent.click(checkboxIn(rowWith('Sales')));
    await settle();
    expect(lastSelectedIds(onSelectionChange)).toEqual(['a', 'b', 'c']);
    expect(checkboxIn(rowWith('Sales')).checked).toBe(true);
  });

  it('group checkbox is mixed when some rows are selected', async () => {
    const { settle } = await renderGrid();
    fireEvent.click(checkboxIn(rowWith('Sales')));
    await settle();
    fireEvent.click(within(rowWith('Sales')).getByRole('button', { name: 'Expand row' }));
    await settle();
    fireEvent.click(checkboxIn(rowWith('Bob')));
    await settle();
    const group = checkboxIn(rowWith('Sales'));
    expect(group.checked).toBe(false);
    expect(group.indeterminate).toBe(true);
  });

  it('select all selects data rows only', async () => {
    const { ref, settle } = await renderGrid();
    act(() => ref.current?.selectAll());
    await settle();
    expect(ref.current?.getSelectedRows().map((p) => p.id).sort()).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
    const header = screen.getByRole('checkbox', { name: 'Select all rows' }) as HTMLInputElement;
    expect(header.checked).toBe(true);
  });

  it('shift-click across a collapsed group selects its rows', async () => {
    const { onSelectionChange, settle } = await renderGrid({ initialConfig: { grouping: ['dept'] } });
    // Open Tech only; Sales stays collapsed above it.
    fireEvent.click(within(rowWith('Tech')).getByRole('button', { name: 'Expand row' }));
    await settle();
    // Anchor on the collapsed Sales group, then shift-click Di inside the open Tech group.
    fireEvent.click(checkboxIn(rowWith('Sales')));
    await settle();
    fireEvent.click(checkboxIn(rowWith('Di')), { shiftKey: true });
    await settle();
    expect(lastSelectedIds(onSelectionChange)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('selection survives a grouping change', async () => {
    const { ref, settle } = await renderGrid();
    fireEvent.click(checkboxIn(rowWith('Sales')));
    await settle();
    fireEvent.click(screen.getByRole('button', { name: 'Ungroup Department' }));
    await settle();
    expect(ref.current?.getSelectedRows().map((p) => p.id).sort()).toEqual(['a', 'b', 'c']);
    expect(checkboxIn(rowWith('Ada')).checked).toBe(true);
  });
});

const groupLabels = () =>
  screen
    .getAllByRole('row')
    .filter((r) => r.getAttribute('aria-expanded') !== null)
    .map((r) => `${r.getAttribute('aria-level')}:${r.getAttribute('aria-expanded')}`);

describe('row grouping: expansion, keyboard and ARIA', () => {
  it('groupDefaultExpanded={1} opens the first level only', async () => {
    await renderGrid({ initialConfig: { grouping: ['dept', 'team'] }, groupDefaultExpanded: 1 });
    expect(groupLabels()).toEqual(['1:true', '2:false', '1:true', '2:false']);
  });

  it('groupDefaultExpanded={-1} opens every level', async () => {
    await renderGrid({ initialConfig: { grouping: ['dept', 'team'] }, groupDefaultExpanded: -1 });
    expect(groupLabels()).toEqual(['1:true', '2:true', '1:true', '2:true']);
    expect(screen.getByText('Ada')).toBeInTheDocument();
  });

  it('a group the user collapses stays collapsed when data changes', async () => {
    const { rerender, settle } = await renderGrid({ groupDefaultExpanded: -1 });
    fireEvent.click(within(rowWith('Sales')).getByRole('button', { name: 'Collapse row' }));
    await settle();
    await rerender({
      columns,
      data: [...people, { id: 'g', name: 'Gus', dept: 'Sales', team: 'A', salary: 70 }],
      getRowId: (r) => r.id,
      height: 500,
      showGroupPanel: true,
      initialConfig: { grouping: ['dept'] },
      groupDefaultExpanded: -1,
    });
    expect(rowWith('Sales')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Gus')).not.toBeInTheDocument();
  });

  it('the grid is a treegrid with aria-level while grouped', async () => {
    await renderGrid({ groupDefaultExpanded: -1 });
    expect(screen.getByRole('treegrid')).toBeInTheDocument();
    expect(rowWith('Sales')).toHaveAttribute('aria-level', '1');
    expect(rowWith('Ada')).toHaveAttribute('aria-level', '2');
  });

  it('arrow keys expand and collapse a group, and ← on a row focuses its group', async () => {
    const { settle } = await renderGrid();
    const grid = screen.getByRole('treegrid');
    const focusCell = async (cell: HTMLElement) => {
      fireEvent.mouseDown(cell);
      fireEvent.mouseUp(cell);
      await settle(); // Angular
    };
    const key = async (k: string) => {
      fireEvent.keyDown(grid, { key: k });
      await settle(); // Angular
    };
    await focusCell(within(rowWith('Sales')).getAllByRole('gridcell')[1]!);
    await key('ArrowRight');
    expect(rowWith('Sales')).toHaveAttribute('aria-expanded', 'true');
    await key('ArrowLeft');
    expect(rowWith('Sales')).toHaveAttribute('aria-expanded', 'false');
    await key('Enter');
    expect(rowWith('Sales')).toHaveAttribute('aria-expanded', 'true');
    await focusCell(within(rowWith('Ada')).getAllByRole('gridcell').find((c) => c.textContent === 'Ada')!);
    fireEvent.keyDown(grid, { key: 'ArrowLeft' });
    await waitFor(() => expect(document.activeElement?.closest('[role="row"]')?.textContent).toContain('Sales'));
  });

  it('blank values form one "(Blank)" group', async () => {
    const blanks: Person[] = [
      { id: 'x', name: 'Xi', dept: null, team: 'A', salary: 1 },
      { id: 'y', name: 'Yu', dept: undefined, team: 'A', salary: 2 },
      { id: 'z', name: 'Zo', dept: '', team: 'A', salary: 3 },
    ];
    await renderGrid({ data: [...people, ...blanks] });
    expect(rowWith('(Blank)').textContent).toContain('(3)');
    expect(groupLabels()).toHaveLength(3);
  });

  it('grouping by a hidden column still groups and uses its valueFormatter', async () => {
    const cols: GridColumnDef<Person>[] = [
      { accessorKey: 'name', header: 'Name' },
      { accessorKey: 'dept', header: 'Department', meta: { valueFormatter: (v) => `Dept ${String(v)}` } },
    ];
    await renderGrid({ columns: cols, initialConfig: { grouping: ['dept'], columnVisibility: { dept: false } } });
    expect(rowWith('Dept Sales').textContent).toContain('(3)');
  });

  it('grouping UI is hidden with treeData, and rows are not grouped', async () => {
    await render<Person>({
      columns,
      data: people,
      getRowId: (r) => r.id,
      height: 500,
      showGroupPanel: true,
      initialConfig: { grouping: ['dept'] },
      treeData: { getDataPath: (r) => [r.dept ?? '', r.name] },
    });
    expect(screen.queryByText('Drag a column header here to group by it')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Group by this column' })).not.toBeInTheDocument();
  });

  it('undo restores the previous grouping', async () => {
    const { ref } = await renderGrid({ initialConfig: {} });
    act(() => ref.current?.setConfig({ grouping: ['dept'] }));
    expect(ref.current?.getConfig().grouping).toEqual(['dept']);
    act(() => ref.current?.undo());
    expect(ref.current?.getConfig().grouping ?? []).toEqual([]);
  });
});

describe('row grouping: columns sidebar', () => {
  const lastGrouping = (fn: Mock) => (fn.mock.calls.at(-1)?.[0] as { grouping?: string[] } | undefined)?.grouping;
  const renderWithSidebar = async (grouping: string[]) => {
    const onConfigChange = vi.fn();
    const { settle } = await renderGrid({ initialConfig: { grouping, sidebarOpen: true }, onConfigChange });
    return { onConfigChange, settle };
  };

  it('with no grouping, the sidebar says how to group (it is not a drop zone)', async () => {
    await renderWithSidebar([]);
    const section = screen.getByRole('region', { name: 'Row groups' });
    expect(section).toHaveTextContent("Use a column's menu to group by it");
    expect(section).not.toHaveTextContent('Drag');
  });

  it('sidebar "Group by" adds a grouping', async () => {
    const { onConfigChange, settle } = await renderWithSidebar(['dept']);
    fireEvent.click(screen.getByRole('button', { name: 'Group by Team' }));
    await settle();
    expect(lastGrouping(onConfigChange)).toEqual(['dept', 'team']);
  });

  it('remove chip ungroups', async () => {
    const { onConfigChange, settle } = await renderWithSidebar(['dept', 'team']);
    const section = screen.getByRole('region', { name: 'Row groups' });
    fireEvent.click(within(section).getByRole('button', { name: 'Ungroup Department' }));
    await settle();
    expect(lastGrouping(onConfigChange)).toEqual(['team']);
  });

  it('move down swaps the order', async () => {
    const { onConfigChange, settle } = await renderWithSidebar(['dept', 'team']);
    const section = screen.getByRole('region', { name: 'Row groups' });
    fireEvent.click(within(section).getAllByRole('button', { name: 'Move group down' })[0]!);
    await settle();
    expect(lastGrouping(onConfigChange)).toEqual(['team', 'dept']);
  });
});

describe('row grouping: export', () => {
  /** Captures the CSV text the grid downloads. */
  function captureCsv() {
    const blobs: Blob[] = [];
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, writable: true, value: (b: Blob) => (blobs.push(b), 'blob:test') }); // Angular: writable, specs share a worker
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, writable: true, value: () => undefined }); // Angular: writable, specs share a worker
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    return async () => new TextDecoder().decode(new Uint8Array(await blobs.at(-1)!.arrayBuffer()).slice(3));
  }

  it('exports every row of collapsed groups, without group rows', async () => {
    const read = captureCsv();
    const { ref } = await renderGrid();
    await act(() => ref.current!.exportData({ format: 'csv' }));
    const lines = (await read()).split('\r\n');
    expect(lines).toHaveLength(7);
    const name = lines[0]!.split(',').indexOf('Name');
    expect(lines.slice(1).map((l) => l.split(',')[name])).toEqual(['Ada', 'Bob', 'Cy', 'Di', 'Ed', 'Flo']);
    vi.restoreAllMocks();
  });

  it('export "selected" and copy include selected rows inside collapsed groups', async () => {
    const read = captureCsv();
    const { ref, settle } = await renderGrid();
    fireEvent.click(checkboxIn(rowWith('Sales')));
    await settle();
    await act(() => ref.current!.exportData({ format: 'csv', scope: 'selected' }));
    const lines = (await read()).split('\r\n');
    const name = lines[0]!.split(',').indexOf('Name');
    expect(lines.slice(1).map((l) => l.split(',')[name])).toEqual(['Ada', 'Bob', 'Cy']);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => undefined } });
    const copied = await ref.current!.copySelection(); // Angular: act() returns nothing, so await the call itself
    expect(copied.split('\n').filter(Boolean).map((l) => l.split('\t').find((v) => ['Ada', 'Bob', 'Cy'].includes(v)))).toEqual(['Ada', 'Bob', 'Cy']);
    vi.restoreAllMocks();
  });
});

// Angular: React's JSX cell `<div tabIndex={0} data-testid onKeyDown>` is a small component.
@Component({
  selector: 'gw-test-enter-cell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div tabindex="0" [attr.data-testid]="'cell-' + rowId()" (keydown)="$event.key === 'Enter' && onEnter()()">{{ text() }}</div>`,
})
class EnterCell {
  readonly rowId = input('');
  readonly text = input('');
  readonly onEnter = input<() => void>(() => undefined);
}

describe('row grouping: Enter key', () => {
  it("Enter reaches a cell's own key handler when the grid is not grouped", async () => {
    const onEnter = vi.fn();
    const cols: GridColumnDef<Person>[] = [
      {
        accessorKey: 'name',
        header: 'Name',
        cell: (ctx) => flexRenderComponent(EnterCell, { inputs: { rowId: ctx.row.id, text: String(ctx.getValue()), onEnter } }),
      },
    ];
    await renderGrid({ columns: cols, initialConfig: {} });
    fireEvent.keyDown(screen.getByTestId('cell-a'), { key: 'Enter' });
    expect(onEnter).toHaveBeenCalledTimes(1);
  });
});

describe('group panel size and height', () => {
  const panel = () => screen.getByRole('region', { name: 'Group by this column' });
  const closeIcon = () => screen.getByRole('button', { name: 'Ungroup Department' }).querySelector('svg')!;

  it('the group panel is small by default, at least 40px tall, and starts with a group icon', async () => {
    await renderGrid();
    expect(panel()).toHaveAttribute('data-dg-size', 'small');
    expect(panel().style.minHeight).toBe('40px');
    const first = panel().firstElementChild!;
    expect(first.tagName.toLowerCase()).toBe('svg');
    expect(first).toHaveAttribute('aria-hidden');
    expect(closeIcon()).toHaveAttribute('width', '12');
  });

  it('groupPanelSize sets the size of the chips and their buttons', async () => {
    const { unmount } = await renderGrid({ groupPanelSize: 'large' });
    expect(panel()).toHaveAttribute('data-dg-size', 'large');
    expect(closeIcon()).toHaveAttribute('width', '16');
    unmount();
    await renderGrid({ groupPanelSize: 'medium' });
    expect(panel()).toHaveAttribute('data-dg-size', 'medium');
    expect(closeIcon()).toHaveAttribute('width', '14');
  });

  it('groupPanelHeight sets the minimum height', async () => {
    await renderGrid({ groupPanelHeight: 56 });
    expect(panel().style.minHeight).toBe('56px');
  });
});

describe('group panel chips', () => {
  const panel = () => screen.getByRole('region', { name: 'Group by this column' });

  it('each chip label is a draggable button named after its column', async () => {
    await renderGrid({ initialConfig: { grouping: ['dept', 'team'] } });
    const dept = within(panel()).getByRole('button', { name: 'Department' });
    expect(dept).toHaveAttribute('aria-roledescription', 'row group');
    expect(dept).toHaveAttribute('tabindex', '0');
    expect(dept.closest('[data-dg-group-chip]')).toHaveAttribute('data-dg-group-chip', 'dept');
    expect(within(panel()).getByRole('button', { name: 'Team' })).toBeInTheDocument();
  });

  it('the remove button sits beside the drag handle, not inside it, and still ungroups', async () => {
    const { ref, settle } = await renderGrid({ initialConfig: { grouping: ['dept', 'team'] } });
    const dept = within(panel()).getByRole('button', { name: 'Department' });
    const remove = within(panel()).getByRole('button', { name: 'Ungroup Department' });
    expect(dept.contains(remove)).toBe(false);
    fireEvent.click(remove);
    await settle(); // Angular
    expect(ref.current!.getConfig().grouping).toEqual(['team']);
  });
});
