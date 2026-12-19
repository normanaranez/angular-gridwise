import { ChangeDetectionStrategy, Component, signal, viewChild, type AfterViewInit } from '@angular/core';
import { DataGrid, type Density, type GridColumnDef, type GridConfig, type SidebarOptions, type SidebarTab } from '@gridwise/angular';
import { currency, people, type Person } from './mock-api';

const usd = currency();
const data = people(500);

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'department', header: 'Department', size: 150, meta: { filterType: 'set' } },
  { accessorKey: 'title', header: 'Title', size: 180 },
  { accessorKey: 'salary', header: 'Salary', size: 130, meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
  { accessorKey: 'country', header: 'Country', meta: { filterType: 'set' } },
  { accessorKey: 'status', header: 'Status', size: 120, meta: { filterType: 'set' } },
  { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } },
];

const panels: { tab: SidebarTab; label: string }[] = [
  { tab: 'columns', label: 'Columns' },
  { tab: 'filters', label: 'Filters' },
  { tab: 'views', label: 'Views' },
];
const densities: Density[] = ['compact', 'standard', 'comfortable'];

const field = 'h-8 rounded-md border border-line bg-transparent px-2.5 text-sm text-heading';
const button =
  'h-8 rounded-md px-3 text-sm font-medium text-fg-muted transition-colors hover:bg-gw-blue-600/10 hover:text-heading disabled:pointer-events-none disabled:opacity-40';

// The grid's own toolbar and sidebar buttons are hidden: everything above the grid is the app's own design,
// and each control calls the grid's methods (setSearch, openSidebar, undo, setConfig, exportData, openShortcuts).
@Component({
  selector: 'gw-ex-tour-custom',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <div>
      <div role="toolbar" aria-label="Employee controls" class="mb-3 flex flex-wrap items-center gap-2 rounded-[var(--radius-control)] border border-line bg-surface p-2">
        <input type="search" aria-label="Search employees" placeholder="Search employees…" [class]="field + ' w-full sm:w-56'"
          (input)="grid().setSearch($any($event.target).value)" />
        <span class="hidden h-6 w-px bg-line sm:block"></span>
        <div class="flex items-center gap-0.5 rounded-md border border-line p-0.5">
          @for (p of panels; track p.tab) {
            <button type="button" [attr.aria-pressed]="isOpen(p.tab)"
              [class]="isOpen(p.tab) ? button + ' bg-gw-blue-600 text-white hover:bg-gw-blue-600 hover:text-white' : button"
              (click)="togglePanel(p.tab)">{{ p.label }}</button>
          }
        </div>
        <div class="flex items-center gap-0.5 rounded-md border border-line p-0.5">
          <button type="button" [class]="button" [disabled]="!state().canUndo" (click)="grid().undo()">Undo</button>
          <button type="button" [class]="button" [disabled]="!state().canRedo" (click)="grid().redo()">Redo</button>
        </div>
        <select aria-label="Row density" [class]="field" (change)="grid().setConfig({ density: $any($event.target).value })">
          @for (d of densities; track d) {
            <option [value]="d" [selected]="state().density === d">{{ d[0]!.toUpperCase() + d.slice(1) }}</option>
          }
        </select>
        <div class="ml-auto flex items-center gap-2">
          <span aria-live="polite" class="text-xs text-fg-muted">{{ selected() ? selected() + ' selected' : '' }}</span>
          <button type="button" [class]="button" (click)="grid().exportData({ format: 'csv', fileName: 'employees' })">Export CSV</button>
          <button type="button" [class]="button" (click)="grid().openShortcuts()">Shortcuts</button>
        </div>
      </div>
      <gw-data-grid
        aria-label="Employees"
        [columns]="columns"
        [data]="data"
        [getRowId]="getRowId"
        [height]="520"
        [showToolbar]="false"
        [sidebar]="sidebar"
        selectionMode="multiple"
        [checkboxSelection]="true"
        [floatingFilters]="true"
        (configChange)="sync($event)"
        (selectionChange)="selected.set($event.selectedRows.length)"
      />
    </div>
  `,
})
export class TourCustom implements AfterViewInit {
  protected readonly grid = viewChild.required<DataGrid<Person>>(DataGrid);
  protected readonly field = field;
  protected readonly button = button;
  protected readonly panels = panels;
  protected readonly densities = densities;
  protected readonly columns = columns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly sidebar: SidebarOptions = { buttons: false, tabs: ['columns', 'filters', 'views'] };
  protected readonly state = signal({ canUndo: false, canRedo: false, sidebarOpen: false, density: 'standard' as Density });
  // The panel last opened from here, so its button shows as pressed while the sidebar is open.
  protected readonly panel = signal<SidebarTab>('columns');
  protected readonly selected = signal(0);

  ngAfterViewInit(): void {
    this.sync();
  }

  // Copies what the controls show from the grid whenever its layout changes. configChange hands over the new
  // config, because it is emitted before the grid renders with it.
  protected sync(next?: GridConfig): void {
    const api = this.grid();
    const config = next ?? api.getConfig();
    this.state.set({ canUndo: api.canUndo(), canRedo: api.canRedo(), sidebarOpen: config.sidebarOpen, density: config.density });
  }

  protected isOpen(tab: SidebarTab): boolean {
    return this.state().sidebarOpen && this.panel() === tab;
  }

  protected togglePanel(tab: SidebarTab): void {
    if (this.isOpen(tab)) this.grid().closeSidebar();
    else this.grid().openSidebar(tab);
    this.panel.set(tab);
  }
}
