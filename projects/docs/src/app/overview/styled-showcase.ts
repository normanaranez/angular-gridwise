import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { flexRenderComponent } from '@tanstack/angular-table';
import { DataGrid, type GridColumnDef, type ThemeOverrides } from '@gridwise/angular';
import { people, type Person } from '../examples/mock-api';
import { DocsSettings } from '../settings/docs-settings';

/* ------------------------------------------------------------------------ */
/* Team directory: soft, roomy, people-first                                */
/* ------------------------------------------------------------------------ */

// Avatar fills from the logo palette, each paired with a text colour that passes 4.5:1.
const AVATARS: [bg: string, fg: string][] = [
  ['#016BF8', '#FFFFFF'],
  ['#0C499A', '#FFFFFF'],
  ['#01D6B8', '#010A21'],
  ['#136CD7', '#FFFFFF'],
  ['#0A3574', '#FFFFFF'],
  ['#009AF9', '#010A21'],
  ['#30F5C4', '#010A21'],
  ['#01154C', '#FFFFFF'],
];
const STATUS_LABEL: Record<Person['status'], string> = { active: 'Active', 'on-leave': 'On leave', inactive: 'Inactive' };


@Component({
  selector: 'gw-ov-person',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="ov-person"
    ><span class="ov-avatar" [style.background]="colors()[0]" [style.color]="colors()[1]" aria-hidden="true">{{ p().firstName[0] }}{{ p().lastName[0] }}</span
    ><span class="ov-person-text"
      ><span class="ov-person-name">{{ p().firstName }} {{ p().lastName }}</span><span class="ov-person-sub">{{ p().email }}</span></span
    ></span
  >`,
})
export class PersonCell {
  readonly p = input.required<Person>();
  protected readonly colors = computed(() => AVATARS[(this.p().firstName.charCodeAt(0) + this.p().lastName.charCodeAt(0)) % AVATARS.length]!);
}

@Component({
  selector: 'gw-ov-role',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="ov-person-text"><span>{{ p().title }}</span><span class="ov-person-sub">{{ p().department }}</span></span>`,
})
export class RoleCell {
  readonly p = input.required<Person>();
}

@Component({
  selector: 'gw-ov-status',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="'ov-status ov-status-' + status()">{{ label[status()] }}</span>`,
})
export class StatusCell {
  readonly status = input.required<Person['status']>();
  protected readonly label = STATUS_LABEL;
}

@Component({
  selector: 'gw-ov-meter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="ov-meter"
    ><span class="ov-meter-track" aria-hidden="true"><span class="ov-meter-fill" [style.width.%]="(rating() / 5) * 100"></span></span
    ><span>{{ rating().toFixed(1) }}</span></span
  >`,
})
export class MeterCell {
  readonly rating = input.required<number>();
}

const teamColumns: GridColumnDef<Person>[] = [
  {
    id: 'person',
    header: 'Person',
    size: 250,
    accessorFn: (p) => `${p.firstName} ${p.lastName}`,
    cell: ({ row }) => flexRenderComponent(PersonCell, { inputs: { p: row.original } }),
  },
  {
    accessorKey: 'title',
    header: 'Role',
    size: 180,
    cell: ({ row }) => flexRenderComponent(RoleCell, { inputs: { p: row.original } }),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    size: 120,
    meta: { filterType: 'set', valueFormatter: (v) => STATUS_LABEL[v as Person['status']] },
    cell: ({ getValue }) => flexRenderComponent(StatusCell, { inputs: { status: getValue() as Person['status'] } }),
  },
  {
    accessorKey: 'rating',
    header: 'Rating',
    size: 150,
    meta: { dataType: 'number', filterType: 'number', align: 'left' },
    cell: ({ getValue }) => flexRenderComponent(MeterCell, { inputs: { rating: getValue() as number } }),
  },
  { accessorKey: 'city', header: 'Office', size: 120 },
];

const teamTheme: ThemeOverrides = {
  name: 'overview-team',
  light: {
    bg: '#ffffff',
    headerBg: '#ffffff',
    headerText: 'rgba(11, 27, 63, 0.7)',
    border: 'rgba(11, 27, 63, 0.08)',
    rowHover: 'rgba(1, 107, 248, 0.04)',
    rowStripe: '#ffffff',
    rowSelected: 'rgba(2, 124, 254, 0.10)',
    text: '#0b1b3f',
    textMuted: 'rgba(11, 27, 63, 0.7)',
    accent: '#016bf8',
    accentText: '#ffffff',
    focusRing: '#136cd7',
    radius: '18px',
    fontSize: '14px',
    headerFontWeight: '500',
  },
  dark: {
    bg: '#01154c',
    headerBg: '#01154c',
    headerText: 'rgba(255, 255, 255, 0.7)',
    border: 'rgba(255, 255, 255, 0.08)',
    rowHover: 'rgba(0, 154, 249, 0.08)',
    rowStripe: '#01154c',
    rowSelected: 'rgba(2, 124, 254, 0.18)',
    text: '#ffffff',
    textMuted: 'rgba(255, 255, 255, 0.65)',
    accent: '#009af9',
    accentText: '#010a21',
    focusRing: '#30f5c4',
    menuBg: '#01154c',
    inputBg: '#010a21',
    inputBorder: '#136cd7',
    radius: '18px',
    fontSize: '14px',
    headerFontWeight: '500',
  },
  density: { standard: { rowHeight: 60, headerHeight: 44, cellPaddingX: 16 } },
};

/* ------------------------------------------------------------------------ */
/* Expense ledger: ruled, dense, numbers first                              */
/* ------------------------------------------------------------------------ */

interface Entry {
  id: string;
  date: string;
  payee: string;
  category: string;
  debit: number;
  credit: number;
  balance: number;
}

const PAYEES = ['Northwind Cloud', 'Office Lease', 'Blue Bottle', 'Payroll', 'Client: Fabrikam', 'Client: Contoso', 'Rail Pass', 'Design Weekly', 'Hotel Lumen', 'Paperclip Supply'];
const CATEGORY: Record<string, string> = {
  'Northwind Cloud': 'Software',
  'Office Lease': 'Rent',
  'Blue Bottle': 'Meals',
  Payroll: 'Salaries',
  'Client: Fabrikam': 'Income',
  'Client: Contoso': 'Income',
  'Rail Pass': 'Travel',
  'Design Weekly': 'Software',
  'Hotel Lumen': 'Travel',
  'Paperclip Supply': 'Office',
};

function ledger(count: number): Entry[] {
  let seed = 11;
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  let balance = 48_000;
  const day = new Date('2026-01-02T00:00:00Z').getTime();
  return Array.from({ length: count }, (_, i) => {
    const payee = PAYEES[Math.floor(r() * PAYEES.length)]!;
    const income = CATEGORY[payee] === 'Income';
    const amount = Math.round((income ? 2_000 + r() * 9_000 : 15 + r() * (payee === 'Payroll' ? 9_000 : 900)) * 100) / 100;
    balance = Math.round((balance + (income ? amount : -amount)) * 100) / 100;
    return {
      id: String(i),
      date: new Date(day + i * 86_400_000 * 0.9).toISOString().slice(0, 10),
      payee,
      category: CATEGORY[payee]!,
      debit: income ? 0 : amount,
      credit: income ? amount : 0,
      balance,
    };
  });
}

const amount = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const blankZero = (v: unknown) => ((v as number) ? amount.format(v as number) : '');


/** A cell whose text gets a class: the category tag, the credit and the bold balance. */
@Component({
  selector: 'gw-ov-styled-text',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="cls()">{{ text() }}</span>`,
})
export class StyledText {
  readonly text = input.required<string>();
  readonly cls = input.required<string>();
}

const styled = (text: string, cls: string) => flexRenderComponent(StyledText, { inputs: { text, cls } });

const ledgerColumns: GridColumnDef<Entry>[] = [
  { accessorKey: 'date', header: 'Date', size: 110, meta: { filterType: 'date' } },
  { accessorKey: 'payee', header: 'Payee', size: 170 },
  {
    accessorKey: 'category',
    header: 'Category',
    size: 120,
    meta: { filterType: 'set' },
    cell: ({ getValue }) => styled(getValue() as string, 'ov-tag'),
  },
  { accessorKey: 'debit', header: 'Debit', size: 110, meta: { dataType: 'number', filterType: 'number', valueFormatter: blankZero } },
  {
    accessorKey: 'credit',
    header: 'Credit',
    size: 110,
    meta: { dataType: 'number', filterType: 'number', valueFormatter: blankZero },
    cell: ({ getValue }) => styled(blankZero(getValue()), 'ov-credit'),
  },
  {
    accessorKey: 'balance',
    header: 'Balance',
    size: 120,
    meta: { dataType: 'number', filterType: 'number', valueFormatter: (v) => amount.format(v as number) },
    cell: ({ getValue }) => styled(amount.format(getValue() as number), 'font-semibold'),
  },
];

const ledgerTheme: ThemeOverrides = {
  name: 'overview-ledger',
  light: {
    bg: '#ffffff',
    headerBg: '#01154c',
    headerText: '#ffffff',
    border: 'rgba(11, 27, 63, 0.14)',
    rowHover: 'rgba(2, 124, 254, 0.07)',
    rowStripe: '#f5f8ff',
    rowSelected: 'rgba(2, 124, 254, 0.14)',
    rangeBg: 'rgba(2, 124, 254, 0.12)',
    rangeBorder: '#136cd7',
    text: '#0b1b3f',
    textMuted: 'rgba(11, 27, 63, 0.7)',
    accent: '#016bf8',
    accentText: '#ffffff',
    focusRing: '#136cd7',
    radius: '4px',
    fontSize: '13px',
    headerFontWeight: '600',
  },
  dark: {
    bg: '#010a21',
    headerBg: '#0a3574',
    headerText: '#ffffff',
    border: '#002474',
    rowHover: 'rgba(0, 154, 249, 0.08)',
    rowStripe: '#01154c',
    rowSelected: 'rgba(2, 124, 254, 0.2)',
    rangeBg: 'rgba(0, 154, 249, 0.16)',
    rangeBorder: '#009af9',
    text: 'rgba(255, 255, 255, 0.88)',
    textMuted: 'rgba(255, 255, 255, 0.62)',
    accent: '#009af9',
    accentText: '#010a21',
    focusRing: '#30f5c4',
    menuBg: '#01154c',
    inputBg: '#010a21',
    inputBorder: '#136cd7',
    radius: '4px',
    fontSize: '13px',
    headerFontWeight: '600',
  },
  density: { standard: { rowHeight: 30, headerHeight: 36, cellPaddingX: 10 } },
};

@Component({
  selector: 'gw-styled-showcase',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  host: { class: 'ov-showcase' },
  template: `
    <figure>
      <gw-data-grid [columns]="teamColumns" [data]="team" [getRowId]="getId" [theme]="teamTheme" [colorMode]="settings.colorMode()"
        selectionMode="multiple" [checkboxSelection]="true" [showToolbar]="false" [height]="420" aria-label="Team directory" />
      <figcaption>
        <strong>Team directory.</strong> Theme tokens for the colours, an 18px radius and 60px rows; cell renderers for the avatar,
        status pill and rating bar.
      </figcaption>
    </figure>
    <figure>
      <gw-data-grid [columns]="ledgerColumns" [data]="entries" [getRowId]="getId" [theme]="ledgerTheme" [colorMode]="settings.colorMode()"
        [showToolbar]="false" [cellSelection]="true" [height]="420" aria-label="Expense ledger" />
      <figcaption>
        <strong>Expense ledger.</strong> A solid navy header, ruled lines and 30px rows; value formatters keep copy and export as plain
        numbers. Drag across cells and copy them into a spreadsheet.
      </figcaption>
    </figure>
  `,
})
export class StyledShowcase {
  protected readonly settings = inject(DocsSettings);
  protected readonly teamColumns = teamColumns;
  protected readonly ledgerColumns = ledgerColumns;
  protected readonly teamTheme = teamTheme;
  protected readonly ledgerTheme = ledgerTheme;
  protected readonly team = people(200);
  protected readonly entries = ledger(400);
  protected readonly getId = (r: { id: string }) => r.id;
}
