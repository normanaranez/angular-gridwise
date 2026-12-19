import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGrid, localStorageAdapter, type CellEditParams, type ContextMenuParams, type GridColumnDef } from '@gridwise/angular';
import { currency, people, savePerson, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const usd = currency();
const storage = localStorageAdapter('docs');
const DEPARTMENTS = ['Design', 'Engineering', 'Finance', 'Legal', 'Marketing', 'Operations', 'Sales', 'Support'];
const money = (v: unknown) => (v === null || v === undefined || v === '' ? '' : usd.format(Number(v)));

// Grouped headers; editable cells with validation; aggregations for group rows and the footer.
const columns: GridColumnDef<Person>[] = [
  {
    accessorKey: 'department',
    header: 'Department',
    size: 240,
    meta: { filterType: 'set', editable: true, editor: 'select', editorOptions: DEPARTMENTS.map((d) => ({ label: d, value: d })) },
  },
  {
    id: 'name',
    header: 'Name',
    columns: [
      {
        accessorKey: 'firstName',
        header: 'First name',
        meta: { editable: true, validate: (v) => (String(v ?? '').trim() ? null : 'First name is required') },
      },
      { accessorKey: 'lastName', header: 'Last name', meta: { editable: true } },
    ],
  },
  {
    id: 'work',
    header: 'Work',
    columns: [
      { accessorKey: 'title', header: 'Title', meta: { editable: true } },
      {
        accessorKey: 'salary',
        header: 'Salary',
        size: 140,
        meta: { dataType: 'number', editable: true, aggregation: 'sum', valueFormatter: money, exportValue: (v) => Number(v) },
      },
      {
        accessorKey: 'age',
        header: 'Age',
        size: 100,
        meta: {
          dataType: 'number',
          editable: true,
          aggregation: 'avg',
          valueFormatter: (v) => (typeof v === 'number' && !Number.isInteger(v) ? v.toFixed(1) : String(v ?? '')),
          validate: (v) => (typeof v === 'number' && v >= 18 && v <= 99 ? null : 'Age must be 18–99'),
        },
      },
    ],
  },
  {
    id: 'location',
    header: 'Location',
    columns: [
      { accessorKey: 'city', header: 'City', meta: { editable: true } },
      { accessorKey: 'country', header: 'Country', meta: { filterType: 'set' } },
    ],
  },
  { accessorKey: 'email', header: 'Email', size: 260, meta: { editable: true } },
  { accessorKey: 'status', header: 'Status', size: 120, meta: { filterType: 'set' } },
  { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date', editable: true } },
];

const initial = people(1000);
const you: Person = { ...initial[42]!, id: 'you', firstName: 'You', lastName: '(signed in)' };

// The cell menu, extended with one item of our own.
const menuItems = ({ kind, row, defaultItems }: ContextMenuParams<Person>) =>
  kind === 'cell' && row && !row.getIsGrouped()
    ? [...defaultItems, { id: 'email', label: `Email ${row.original.firstName}`, separatorBefore: true, onSelect: () => window.open(`mailto:${row.original.email}`) }]
    : defaultItems;

// Every feature at once, on 1,000 rows: grouped headers, row grouping with the group panel,
// group and footer totals, a pinned row, editing with an async save, the fill handle, cell
// ranges, checkbox selection, floating and set filters, the cell menu, column pinning, the
// toolbar, the sidebar and saved views (kept in localStorage). Drag a header into the bar
// above to group by it, or drag the chips to reorder the groups.
@Component({
  selector: 'gw-ex-kitchen-sink',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid
      [toolbarControls]="toolbarControls"
      [sidebar]="sidebar"
      aria-label="Employees"
      [columns]="columns"
      [data]="rows()"
      [getRowId]="getRowId"
      [height]="560"
      [showGroupPanel]="true"
      [showFooterTotals]="true"
      [pinnedTopRows]="pinnedTopRows"
      selectionMode="multiple"
      [checkboxSelection]="true"
      [cellSelection]="true"
      [fillHandle]="true"
      [floatingFilters]="true"
      [cellContextMenu]="true"
      [getContextMenuItems]="menuItems"
      [onCellEdit]="onCellEdit"
      [onCellsEdit]="apply"
      [storage]="storage"
      storageKey="overview-everything"
      [initialConfig]="initialConfig"
    />
  `,
})
export class KitchenSink {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = columns;
  protected readonly rows = signal(initial);
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly pinnedTopRows = [you];
  protected readonly menuItems = menuItems;
  protected readonly storage = storage;
  protected readonly initialConfig = { grouping: ['department'], columnPinning: { left: [], right: ['status'] } };
  // The newest edit per cell, so a slow older save never overwrites a newer value.
  private readonly latest = new Map<string, number>();

  protected readonly apply = (edits: CellEditParams<Person>[]) =>
    this.rows.update((prev) => {
      const byRow = new Map<string, CellEditParams<Person>[]>();
      for (const e of edits) byRow.set(e.rowId, [...(byRow.get(e.rowId) ?? []), e]);
      return prev.map((r) => byRow.get(r.id)?.reduce((acc, e) => ({ ...acc, [e.columnId]: e.newValue }), r) ?? r);
    });

  // Typed edits are saved on the fake server first (it rejects a salary over $250,000).
  protected readonly onCellEdit = async (edit: CellEditParams<Person>) => {
    const key = `${edit.rowId}:${edit.columnId}`;
    const n = (this.latest.get(key) ?? 0) + 1;
    this.latest.set(key, n);
    await savePerson(edit.rowId, edit.columnId, edit.newValue);
    if (this.latest.get(key) === n) this.apply([edit]);
  };
}
