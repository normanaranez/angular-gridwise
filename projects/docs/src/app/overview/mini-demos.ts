import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject, signal } from '@angular/core';
import { DataGrid, DataGridThemeProvider, themes, type GridColumnDef, type ThemeName } from '@gridwise/angular';
import { gridThemeFor } from '../brand/grid-theme';
import { allSidebarTabs, allToolbarControls } from '../examples/toolbar';
import { currency, people, type Person } from '../examples/mock-api';
import { DocsSettings, type DocsThemeName } from '../settings/docs-settings';
import { injectFrame } from './frame';

/* ---------------- 100,000 rows, virtualized ---------------- */

interface Order {
  id: number;
  customer: string;
  city: string;
  amount: number;
}
const CUSTOMERS = ['Arc Labs', 'Bolt & Co', 'Cedar Inc', 'Delta Works', 'Ember AG', 'Fjord Ltd', 'Grove Studio', 'Helix Corp'];
const CITIES = ['Lisbon', 'Osaka', 'Austin', 'Nairobi', 'Lyon', 'Seoul', 'Lima', 'Oslo'];
const ROWS = 100_000;
function makeOrders(): Order[] {
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  return Array.from({ length: ROWS }, (_, i) => ({
    id: i + 1,
    customer: CUSTOMERS[Math.floor(r() * CUSTOMERS.length)]!,
    city: CITIES[Math.floor(r() * CITIES.length)]!,
    amount: Math.round(r() * 1_000_000) / 100,
  }));
}
const usd = currency();
const orderColumns: GridColumnDef<Order>[] = [
  { accessorKey: 'id', header: 'Order', size: 110, meta: { dataType: 'number' } },
  { accessorKey: 'customer', header: 'Customer', size: 240 },
  { accessorKey: 'city', header: 'City', size: 200 },
  { accessorKey: 'amount', header: 'Amount', size: 200, meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
];
const whole = new Intl.NumberFormat('en-US');

@Component({
  selector: 'gw-ov-virtual-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid, DataGridThemeProvider],
  host: { class: 'block' },
  template: `
    <div gwDataGridTheme [theme]="frame.theme()" [colorMode]="frame.colorMode()" [attr.dir]="frame.dir()">
      <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="390" [showToolbar]="false" aria-label="100,000 orders" />
    </div>
    <p class="mt-3 flex flex-wrap items-baseline gap-x-2 text-sm text-fg-muted" aria-live="off">
      <span class="font-display text-lg font-extrabold text-heading tabular-nums">{{ whole.format(inDom()) }}</span>
      rows in the DOM out of
      <span class="font-semibold text-heading tabular-nums">{{ whole.format(total) }}</span>. Scroll the grid and watch it stay
      small.
    </p>
  `,
})
export class VirtualDemo {
  protected readonly frame = injectFrame();
  protected readonly columns = orderColumns;
  protected readonly data = makeOrders();
  protected readonly getRowId = (r: Order) => String(r.id);
  protected readonly whole = whole;
  protected readonly total = ROWS;
  protected readonly inDom = signal(0);

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    // Count the row elements actually in the DOM: that's what virtualization keeps small.
    afterNextRender(() => {
      let raf = 0;
      const count = () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => this.inDom.set(el.querySelectorAll('[role="row"][aria-rowindex]').length));
      };
      count();
      el.addEventListener('scroll', count, true);
      const mo = new MutationObserver(count);
      mo.observe(el, { childList: true, subtree: true });
      destroyRef.onDestroy(() => {
        el.removeEventListener('scroll', count, true);
        mo.disconnect();
        cancelAnimationFrame(raf);
      });
    });
  }
}

/* ---------------- Sorting & filtering ---------------- */

const team = people(300);
const filterColumns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'Name', size: 110 },
  { accessorKey: 'department', header: 'Department', size: 130, meta: { filterType: 'set' } },
  { accessorKey: 'age', header: 'Age', size: 80, meta: { dataType: 'number', filterType: 'number' } },
];
const sortedInit = { sorting: [{ id: 'age', desc: true }], density: 'compact' as const };
const getPersonId = (r: Person) => r.id;

@Component({
  selector: 'gw-ov-filter-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid, DataGridThemeProvider],
  template: `
    <div gwDataGridTheme [theme]="frame.theme()" [colorMode]="frame.colorMode()" [attr.dir]="frame.dir()">
      <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="240" [floatingFilters]="true" [showToolbar]="false"
        [initialConfig]="initialConfig" aria-label="Sortable, filterable team" />
    </div>
  `,
})
export class FilterDemo {
  protected readonly frame = injectFrame();
  protected readonly columns = filterColumns;
  protected readonly data = team;
  protected readonly getRowId = getPersonId;
  protected readonly initialConfig = sortedInit;
}

/* ---------------- Theming ---------------- */

const THEME_CHOICES: DocsThemeName[] = ['gridwise', ...(Object.keys(themes) as ThemeName[])];
const themeLabel = (t: DocsThemeName) =>
  t === 'gridwise' ? 'GridWise' : t === 'antd' ? 'Ant Design' : t === 'shadcn' ? 'shadcn/ui' : t[0]!.toUpperCase() + t.slice(1);
const themeColumns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'Name', size: 150 },
  { accessorKey: 'title', header: 'Title', size: 190 },
  { accessorKey: 'city', header: 'City', size: 170 },
];

@Component({
  selector: 'gw-ov-theme-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  host: { class: 'block' },
  template: `
    <div class="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Grid theme">
      @for (t of choices; track t) {
        <button type="button" class="ov-chip" [attr.aria-pressed]="theme() === t" (click)="theme.set(t)">{{ label(t) }}</button>
      }
    </div>
    <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [theme]="gridTheme(theme())" [colorMode]="settings.colorMode()"
      [height]="200" [showToolbar]="false" selectionMode="multiple" [checkboxSelection]="true"
      [aria-label]="'Grid with the ' + label(theme()) + ' theme'" />
  `,
})
export class ThemeDemo {
  protected readonly settings = inject(DocsSettings);
  protected readonly choices = THEME_CHOICES;
  protected readonly label = themeLabel;
  protected readonly gridTheme = gridThemeFor;
  protected readonly theme = signal<DocsThemeName>('gridwise');
  protected readonly columns = themeColumns;
  protected readonly data = team;
  protected readonly getRowId = getPersonId;
}

/* ---------------- Grouping & aggregation ---------------- */

const groupColumns: GridColumnDef<Person>[] = [
  { accessorKey: 'department', header: 'Department', size: 210 },
  { accessorKey: 'salary', header: 'Salary (sum)', size: 140, meta: { dataType: 'number', aggregation: 'sum', valueFormatter: (v) => usd.format(Number(v)) } },
];
const groupedInit = { grouping: ['department'], density: 'compact' as const };

@Component({
  selector: 'gw-ov-grouping-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid, DataGridThemeProvider],
  template: `
    <div gwDataGridTheme [theme]="frame.theme()" [colorMode]="frame.colorMode()" [attr.dir]="frame.dir()">
      <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="240" [showToolbar]="false"
        [initialConfig]="initialConfig" aria-label="Team grouped by department" />
    </div>
  `,
})
export class GroupingDemo {
  protected readonly frame = injectFrame();
  protected readonly columns = groupColumns;
  protected readonly data = team;
  protected readonly getRowId = getPersonId;
  protected readonly initialConfig = groupedInit;
}

/* ---------------- Cell ranges & export ---------------- */

const rangeColumns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'Name', size: 110 },
  { accessorKey: 'city', header: 'City', size: 100 },
  { accessorKey: 'salary', header: 'Salary', size: 120, meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
];

@Component({
  selector: 'gw-ov-range-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid, DataGridThemeProvider],
  template: `
    <div gwDataGridTheme [theme]="frame.theme()" [colorMode]="frame.colorMode()" [attr.dir]="frame.dir()">
      <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="data" [getRowId]="getRowId"
        [height]="240" [cellSelection]="true" [initialConfig]="initialConfig" aria-label="Select cells and copy them" />
    </div>
  `,
})
export class RangeDemo {
  protected readonly frame = injectFrame();
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = rangeColumns;
  protected readonly data = team;
  protected readonly getRowId = getPersonId;
  protected readonly initialConfig = { density: 'compact' as const };
}
