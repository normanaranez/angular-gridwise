<p align="center">
  <a href="https://normanaranez.github.io/angular-gridwise/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/angular-gridwise/master/projects/docs/public/logo_with_name_dark.png">
      <img alt="GridWise" src="https://raw.githubusercontent.com/normanaranez/angular-gridwise/master/projects/docs/public/logo_with_name.png" width="420">
    </picture>
  </a>
</p>

# @gridwise/angular

[![npm version](https://img.shields.io/npm/v/@gridwise/angular)](https://www.npmjs.com/package/@gridwise/angular)
[![license: MIT](https://img.shields.io/npm/l/@gridwise/angular)](https://github.com/normanaranez/angular-gridwise/blob/master/LICENSE)
[![docs](https://img.shields.io/badge/docs-live%20demo-3355ff)](https://normanaranez.github.io/angular-gridwise/)
[![Sponsor](https://img.shields.io/badge/Sponsor-♥-ea4aaa?logo=github)](https://github.com/sponsors/normanaranez)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-☕-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/normanaranez)
[![Contact me](https://img.shields.io/badge/Priority%20support-contact%20me-10b981?logo=maildotru&logoColor=white)](mailto:araneznorman12@gmail.com?subject=GridWise%20for%20Angular)

An AG Grid-style data grid for Angular, built on [TanStack Table](https://tanstack.com/table),
[TanStack Virtual](https://tanstack.com/virtual), Angular CDK and Tailwind CSS. Ships a batteries-included
`<gw-data-grid>` component and a headless entry point for fully custom UIs. Standalone, signal-based
and `OnPush`; works with and without Zone.js, and with server-side rendering.

It is the Angular member of the GridWise family, next to
[`@gridwise/react`](https://github.com/normanaranez/react-gridwise),
[`@gridwise/vue`](https://github.com/normanaranez/vue-gridwise) and
[`@gridwise/svelte`](https://github.com/normanaranez/svelte-gridwise).

**Documentation and live demos: <https://normanaranez.github.io/angular-gridwise/>**

[Getting started](https://normanaranez.github.io/angular-gridwise/getting-started) ·
[Inputs](https://normanaranez.github.io/angular-gridwise/api/props) ·
[Tree data](https://normanaranez.github.io/angular-gridwise/features/tree-data) ·
[Theming](https://normanaranez.github.io/angular-gridwise/theming) ·
[Playground](https://normanaranez.github.io/angular-gridwise/playground)

> **Status:** stable. Follows semantic versioning: only a major release breaks the API. See [Versioning & Upgrading](https://normanaranez.github.io/angular-gridwise/versioning) and the [changelog](https://normanaranez.github.io/angular-gridwise/changelog).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/angular-gridwise/master/.github/assets/live-dark.gif">
  <img alt="GridWise showing 10,000 rows of live market prices, updating about 12,000 cells a second at 60 frames per second" src="https://raw.githubusercontent.com/normanaranez/angular-gridwise/master/.github/assets/live-light.gif" width="100%">
</picture>

<sub>The live demo from the <a href="https://normanaranez.github.io/angular-gridwise/">documentation home page</a>: 10,000 rows of mock prices, about 12,000 cell updates a second at 60 fps.</sub>

### A quick tour

Sort, search, then open the sidebar's Columns, Filters and Views panels one at a time.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/angular-gridwise/master/.github/assets/tour-dark.gif">
  <img alt="A GridWise grid sorted by last name and searched for &quot;love&quot;, then the Email column hidden from the Columns panel and the Filters and Views panels opened from the sidebar" src="https://raw.githubusercontent.com/normanaranez/angular-gridwise/master/.github/assets/tour-light.gif" width="100%">
</picture>

## Features

- **Fast with big data** — row and column virtualization, optional dynamic row heights.
- **Three data modes** — client-side `data`, server-side infinite loading via `fetchPage`, or an
  external loader (e.g. Angular Query) via `dataSource`.
- **Sorting & filtering** — multi-column sort; text, number, date and set filters; floating
  filters and a global quick filter; client- or server-side.
- **Columns** — grouped headers, drag-to-reorder, resize, pin left/right, show/hide, per-column
  alignment, a header menu and a sidebar with Columns, Filters and Views panels.
- **Selection** — single/multiple row selection with checkboxes, select-all across pages,
  cell range selection and clipboard copy.
- **Tree data** — hierarchical rows from paths (`getDataPath`), nested `getChildren` or
  `getParentId`, with automatic parent rows, parent aggregates, tree-aware filtering and selection,
  and `treegrid` keyboard navigation.
- **Export** — CSV and Excel (`.xlsx`) export of selected, loaded or all rows.
- **Persistence & views** — save column layout, sort and filters to `localStorage`,
  `sessionStorage` or your own backend through a storage adapter; saved views; undo/redo;
  versioned config with migrations.
- **Theming** — CSS-variable based tokens, light/dark mode, three densities, and presets
  matching Material, Ant Design, Bootstrap, Chakra and shadcn/ui.
- **Accessible & international** — keyboard navigation and configurable hotkeys, ARIA grid
  semantics, localizable strings and RTL support.
- **Row grouping & aggregation** — group by any columns from the group bar, header menu or
  sidebar; sum/avg/min/max/count per group and in footer totals; tri-state group selection;
  lazy, paged server-side grouping with `fetchGroups`.
- **Cell editing** — text, number, date, select, checkbox and custom editors; validation;
  async saves with saving and error states; paste from Excel or Sheets, clear a range, and
  undo/redo; a row editing mode.
- **Master-detail** — expand a row into a panel with anything in it (a form, a chart, a nested
  grid) through a `gwDetail` template; one or many open at once, per-row `hasDetail`, and keyboard
  access in and out of the panel.
- **Templates** — `gwToolbar`, `gwEmptyState`, `gwLoadingState`, `gwErrorState` and `gwDetail`
  replace parts of the grid with your own markup.
- **Angular Query adapter** — `@gridwise/angular/angular-query` for cached infinite loading.
- **Headless** — `@gridwise/angular/headless` exposes `injectDataGrid` and the virtualization,
  filter, selection, clipboard, export and persistence helpers without any markup.
- **`ng add`** — one command installs the package, `@angular/cdk` and the stylesheet.

## How it compares

The features other grids charge for, compared with the free tiers of AG Grid and TanStack Table.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/angular-gridwise/master/.github/assets/compare-dark.png">
  <img alt="Feature comparison of GridWise with the free tiers of AG Grid Community and TanStack Table. AG Grid Community needs Enterprise for set filters, row grouping, tree data, Excel export and cell range selection; TanStack Table is headless and ships no UI for them. GridWise includes all of these free, along with cell editing and master-detail rows." src="https://raw.githubusercontent.com/normanaranez/angular-gridwise/master/.github/assets/compare-light.png" width="100%">
</picture>

<sub>Free tiers only, checked 11 December 2026. The <a href="https://normanaranez.github.io/angular-gridwise/">documentation home page</a> links the source for every row.</sub>

## What it looks like

Every grid below is the same `<gw-data-grid>` component. The look comes from theme tokens and cell renderers in the app's own code;
nothing is built into the library.

**Team directory:** custom colours, an 18px radius, 60px rows, and cell renderers for the avatar, status pill and rating bar.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/angular-gridwise/master/.github/assets/team-dark.png">
  <img alt="GridWise styled as a team directory with avatars, status pills and rating bars" src="https://raw.githubusercontent.com/normanaranez/angular-gridwise/master/.github/assets/team-light.png" width="100%">
</picture>

**Expense ledger:** a solid navy header, ruled lines and compact 30px rows. Values are formatted for display but copy and export as plain numbers.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/angular-gridwise/master/.github/assets/ledger-dark.png">
  <img alt="GridWise styled as an expense ledger with debit, credit and running balance columns" src="https://raw.githubusercontent.com/normanaranez/angular-gridwise/master/.github/assets/ledger-light.png" width="100%">
</picture>

**Tree data:** folders are created from each file's path, and folder sizes are the sum of the files inside them.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/angular-gridwise/master/.github/assets/tree-dark.png">
  <img alt="GridWise showing a file tree with expandable folders and summed folder sizes" src="https://raw.githubusercontent.com/normanaranez/angular-gridwise/master/.github/assets/tree-light.png" width="100%">
</picture>

## Install

The quickest way is the Angular CLI:

```sh
ng add @gridwise/angular
```

`ng add` installs the package, adds `@angular/cdk` (a peer dependency) when your app doesn't have it yet,
and adds the stylesheet to your app's `angular.json`.

Or install it with your package manager:

```sh
npm install @gridwise/angular @angular/cdk
# or
pnpm add @gridwise/angular @angular/cdk
# or
yarn add @gridwise/angular @angular/cdk
# or
bun add @gridwise/angular @angular/cdk
```

and add the stylesheet to the `styles` of your build target in `angular.json`:

```json
"styles": ["@gridwise/angular/styles.css", "src/styles.css"]
```

The stylesheet is precompiled — you don't need Tailwind in your app — and it has no global reset.

Peer dependencies: `@angular/core`, `@angular/common` and `@angular/cdk` 22 or newer.
`@tanstack/angular-query` 5 is optional and only needed for the Angular Query adapter.

## Quick start

```ts
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, localStorageAdapter, type GridColumnDef } from '@gridwise/angular';

interface Person {
  id: string;
  name: string;
  age: number;
  department: string;
  joined: string;
}

// Define columns outside the component (or as a field) so they stay stable.
const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'age', header: 'Age', size: 90, meta: { dataType: 'number' } },
  { accessorKey: 'department', header: 'Department', meta: { filterType: 'set' } },
  { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } },
];

@Component({
  selector: 'app-people-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid
      [columns]="columns"
      [data]="people"
      [getRowId]="getRowId"
      [height]="420"
      selectionMode="multiple"
      [checkboxSelection]="true"
      [storage]="storage"
      storageKey="people-grid"
    />
  `,
})
export class PeopleGrid {
  protected readonly columns = columns;
  protected readonly people: Person[] = [
    { id: '1', name: 'Ada Lovelace', age: 36, department: 'Engineering', joined: '2019-03-14' },
    { id: '2', name: 'Alan Turing', age: 41, department: 'Research', joined: '2020-11-23' },
  ];
  protected readonly getRowId = (row: Person) => row.id;
  // Persists column layout, sort and filters between visits. Omit `storage` to disable.
  protected readonly storage = localStorageAdapter();
}
```

`columns` are TanStack Table column definitions; grid-specific options live in `meta`
(`align`, `filterType`, `dataType`, `valueFormatter`, `pinnable`, `editable`, ...).
See [ColumnDef & meta](https://normanaranez.github.io/angular-gridwise/api/column-def).
`data` is compared by reference: to change rows, pass a new array.

### Server-side infinite loading

```ts
import type { FetchPage } from '@gridwise/angular';

protected readonly fetchPage: FetchPage<Person> = async ({ pageParam, pageSize, sorting, columnFilters, globalFilter, signal }) => {
  const res = await fetch('/api/people', {
    method: 'POST',
    body: JSON.stringify({ cursor: pageParam, pageSize, sorting, columnFilters, globalFilter }),
    signal,
  });
  const { rows, nextCursor, totalCount } = await res.json();
  return { rows, nextCursor, totalCount }; // nextCursor null/undefined = last page
};
```

```html
<gw-data-grid [columns]="columns" [getRowId]="getRowId" [pageSize]="100" [fetchPage]="fetchPage" />
```

Sorting and filtering default to server-side (`manualSorting` / `manualFiltering`) in this mode.

With Angular Query, `injectGridInfiniteQuery` from `@gridwise/angular/angular-query` wraps the same
`fetchPage` in an infinite query so pages are cached (provide the client with `provideTanStackQuery`):

```ts
import { injectGridInfiniteQuery } from '@gridwise/angular/angular-query';

@Component({
  imports: [DataGrid],
  template: `
    <gw-data-grid
      [columns]="columns"
      [getRowId]="getRowId"
      [dataSource]="people.dataSource()"
      (sortChange)="people.gridHandlers.sortChange($event)"
      (filterChange)="people.gridHandlers.filterChange($event)"
    />
  `,
})
export class PeopleGrid {
  protected readonly people = injectGridInfiniteQuery<Person>(() => ({
    queryKey: ['people'],
    fetchPage,
    pageSize: 100,
  }));
  // ...
}
```

### Imperative API

Query the grid with `viewChild` to call `getConfig`, `setConfig`, `resetConfig`, `undo`, `redo`,
`getSelectedRows`, `selectAll`, `clearSelection`, `exportData`, `copySelection`, `autosizeColumns`,
`scrollToRow`, `refresh` and more:

```ts
protected readonly grid = viewChild.required<DataGrid<Person>>(DataGrid);

exportAll() {
  this.grid().exportData({ format: 'xlsx', scope: 'all', fileName: 'people' });
}
```

## Theming

Pick a preset, override individual tokens, or both. Tokens map to `--dg-*` CSS variables.

```html
<!-- One grid -->
<gw-data-grid [theme]="themes.material" colorMode="dark" … />

<!-- Every grid inside the element (a grid's own [theme] wins) -->
<gw-data-grid-theme [theme]="themes.material" colorMode="light" density="compact">
  <gw-data-grid … />
</gw-data-grid-theme>
```

```ts
import { provideDataGridTheme, themes, type ThemeOverrides } from '@gridwise/angular';

// Overrides on top of a base theme
const brand: ThemeOverrides = { base: themes.material, light: { accent: '#7c3aed', radius: '10px' } };

// app.config.ts: every grid in the app
providers: [provideDataGridTheme({ theme: themes.material, colorMode: 'dark' })];
```

Presets: `defaultTheme`, `materialTheme`, `antdTheme`, `bootstrapTheme`, `chakraTheme`,
`shadcnTheme` (also available as `themes.<name>`). For finer control, the `classNames` input
lets you add classes to slots such as `root`, `header`, `row`, `cell` and `toolbar`.
See [Theming](https://normanaranez.github.io/angular-gridwise/theming).

## Documentation

The full documentation, with a live example on every page, is at **<https://normanaranez.github.io/angular-gridwise/>**.

- [Getting started](https://normanaranez.github.io/angular-gridwise/getting-started)
- [Inputs](https://normanaranez.github.io/angular-gridwise/api/props) · [Outputs](https://normanaranez.github.io/angular-gridwise/api/events) · [Ref methods](https://normanaranez.github.io/angular-gridwise/api/ref) · [GridConfig](https://normanaranez.github.io/angular-gridwise/api/config)
- [Features](https://normanaranez.github.io/angular-gridwise/features/infinite-scroll) · [Tree data](https://normanaranez.github.io/angular-gridwise/features/tree-data) · [Theming](https://normanaranez.github.io/angular-gridwise/theming) · [Hotkeys](https://normanaranez.github.io/angular-gridwise/hotkeys) · [Headless](https://normanaranez.github.io/angular-gridwise/headless) · [Performance](https://normanaranez.github.io/angular-gridwise/performance)

The docs site lives in [`projects/docs`](https://github.com/normanaranez/angular-gridwise/tree/master/projects/docs) and runs locally with `pnpm dev`.

## Developing this project

Requirements: Node 24 and pnpm 12 (`corepack enable` picks up the version pinned in `package.json`).

```sh
pnpm install
pnpm dev          # docs site with every example, at http://localhost:4200
```

### Layout

| Path | What it is |
| --- | --- |
| [`projects/datagrid`](https://github.com/normanaranez/angular-gridwise/tree/master/projects/datagrid) | The library: `src/` (components, core, features, theme), `headless/`, `angular-query/`, `schematics/` (`ng add`), `tests/` |
| [`projects/docs`](https://github.com/normanaranez/angular-gridwise/tree/master/projects/docs) | Docs site (Angular, Router, Markdown); examples live in `src/app/examples` |
| [`projects/repro-template`](https://github.com/normanaranez/angular-gridwise/tree/master/projects/repro-template) | Minimal app to fork for bug reports |
| [`e2e`](https://github.com/normanaranez/angular-gridwise/tree/master/e2e) | Playwright tests: interactions, accessibility (axe) and visual snapshots |
| [`.github`](https://github.com/normanaranez/angular-gridwise/tree/master/.github) | CI, release and docs workflows; issue and PR templates |

### Scripts

| Command | Does |
| --- | --- |
| `pnpm build` | Builds the library (with `styles.css` and the `ng add` schematic), then the docs |
| `pnpm typecheck` | Type-checks the library, its tests and the docs |
| `pnpm lint` | Lints with angular-eslint |
| `pnpm test` | Library, docs, SSR and schematic tests (Vitest) |
| `pnpm test:e2e` | Playwright tests against a production build of the docs |
| `pnpm test:e2e:docker` | The same tests inside Playwright's Docker image, exactly as CI runs them |
| `pnpm size` | Checks bundle sizes against their budgets |
| `pnpm check:pack` | Packs the library and checks every entry point resolves |
| `pnpm changeset` | Records a change for the next release |

Visual snapshots are recorded in Playwright's Docker image so fonts match CI; update them with
`pnpm test:e2e:docker e2e/visual.spec.ts --update-snapshots` (needs Docker).
CI runs all of the above on every push and pull request.

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](https://github.com/normanaranez/angular-gridwise/blob/master/CONTRIBUTING.md) and our
[Code of Conduct](https://github.com/normanaranez/angular-gridwise/blob/master/CODE_OF_CONDUCT.md).

- Found a bug? Open an [issue](https://github.com/normanaranez/angular-gridwise/issues) with a minimal reproduction — start from
  [`projects/repro-template`](https://github.com/normanaranez/angular-gridwise/tree/master/projects/repro-template).
- Security issue? See [SECURITY.md](https://github.com/normanaranez/angular-gridwise/blob/master/SECURITY.md) — please don't open a public issue.

## Priority support and custom features

**Need priority support or a custom feature? [Contact me](mailto:araneznorman12@gmail.com?subject=GridWise%20for%20Angular)** and say what you need and by when.
Bug reports and questions are always welcome in [Issues](https://github.com/normanaranez/angular-gridwise/issues)
and [Discussions](https://github.com/normanaranez/angular-gridwise/discussions).

## Support this project

GridWise is free and open source, built and maintained in my spare time. If it saves you time or
powers something you ship, your support helps keep it maintained, fixed and growing with new features.
Thank you!

- ❤️ [Sponsor on GitHub](https://github.com/sponsors/normanaranez)
- ☕ [Buy me a coffee](https://buymeacoffee.com/normanaranez)

<a href="https://buymeacoffee.com/normanaranez"><img alt="Scan to buy me a coffee" src="https://raw.githubusercontent.com/normanaranez/angular-gridwise/master/projects/docs/public/bmc_qr.png" width="160"></a>

## License

[MIT](https://github.com/normanaranez/angular-gridwise/blob/master/LICENSE) © 2026 Norman Aranez
