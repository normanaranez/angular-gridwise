// What the grid relies on from @tanstack/angular-table (React: useTable in core/useDataGrid.ts, features in core/features.ts).
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  columnGroupingFeature,
  createExpandedRowModel,
  createGroupedRowModel,
  injectTable,
  rowExpandingFeature,
  tableFeatures,
  type ColumnDef,
  type ExpandedState,
  type GroupingState,
  type RowData,
  type TableFeature,
} from '@tanstack/angular-table';

interface Person {
  id: string;
  team: string | null;
}

const toggles: string[] = [];

// React's serverGroupExpandingFeature pattern: a feature after rowExpandingFeature that wraps a row prototype method.
const wrapToggleFeature: TableFeature = {
  assignRowPrototype: (prototype) => {
    const p = prototype as { toggleExpanded: (this: { id: string }, expanded?: boolean) => void };
    const base = p.toggleExpanded;
    p.toggleExpanded = function (expanded) {
      toggles.push(this.id);
      base.call(this, expanded);
    };
  },
};

const features = {
  ...tableFeatures({
    columnGroupingFeature,
    rowExpandingFeature,
    groupedRowModel: createGroupedRowModel(),
    expandedRowModel: createExpandedRowModel(),
  }),
  wrapToggleFeature,
};

const columns: ColumnDef<typeof features, Person>[] = [
  { id: 'id', accessorKey: 'id' },
  { id: 'team', accessorKey: 'team' },
];

@Component({ selector: 'gw-table-host', changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
class TableHost {
  readonly data = signal<Person[]>([
    { id: '1', team: 'a' },
    { id: '2', team: 'b' },
  ]);
  readonly grouping = signal<GroupingState>([]);
  readonly expanded = signal<ExpandedState>({});
  readonly table = injectTable<typeof features, Person>(() => ({
    features,
    columns,
    data: this.data(),
    getRowId: (row: RowData & Person) => row.id,
    autoResetExpanded: false,
    state: { grouping: this.grouping(), expanded: this.expanded() },
    onGroupingChange: (u) => this.grouping.update((old) => (typeof u === 'function' ? u(old) : u)),
    onExpandedChange: (u) => this.expanded.update((old) => (typeof u === 'function' ? u(old) : u)),
  }));
}

async function setup() {
  toggles.length = 0;
  const fixture = TestBed.createComponent(TableHost);
  await fixture.whenStable();
  return fixture;
}

describe('angular-table contract', () => {
  it('follows a data signal', async () => {
    const fixture = await setup();
    const host = fixture.componentInstance;
    expect(host.table.getRowModel().rows.length).toBe(2);
    host.data.set([...host.data(), { id: '3', team: 'a' }]);
    await fixture.whenStable();
    expect(host.table.getRowModel().rows.length).toBe(3);
  });

  it('keys a null group as the text "null" (the grid normalises it in getGroupingValue)', async () => {
    const fixture = await setup();
    const host = fixture.componentInstance;
    host.data.set([{ id: '1', team: null }]);
    host.grouping.set(['team']);
    await fixture.whenStable();
    expect(host.table.getRowModel().rows[0]!.id).toBe('team:null');
  });

  it('keeps opened groups open when data changes (autoResetExpanded: false)', async () => {
    const fixture = await setup();
    const host = fixture.componentInstance;
    host.grouping.set(['team']);
    await fixture.whenStable();
    host.table.getRowModel().rows[0]!.toggleExpanded(true);
    await fixture.whenStable();
    host.data.set([...host.data(), { id: '3', team: 'a' }]);
    // Settle like a rendering grid: reading the row model schedules TanStack's auto resets in a microtask.
    for (let i = 0; i < 3; i++) {
      host.table.getRowModel();
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
    }
    expect(host.expanded()).toEqual({ 'team:a': true });
    expect(host.table.getRowModel().rows[0]!.getIsExpanded()).toBe(true);
    expect(host.table.getRowModel().rows.length).toBe(4); // group a (open) + 1, 3 + group b
  });

  it('lets a feature added after rowExpandingFeature wrap row.toggleExpanded', async () => {
    const fixture = await setup();
    const host = fixture.componentInstance;
    host.grouping.set(['team']);
    await fixture.whenStable();
    const group = host.table.getRowModel().rows[0]!;
    group.toggleExpanded(true);
    expect(toggles).toEqual([group.id]);
  });
});
