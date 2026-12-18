# Getting Started

## Install

```bash
ng add @gridwise/angular
```

`ng add` installs the package and adds its stylesheet to your app's `angular.json`. With another package manager, install it and add the stylesheet yourself:

```bash
pnpm add @gridwise/angular @angular/cdk
```

Angular 22 or newer is required. `@tanstack/angular-query` is an optional peer dependency, needed only for the Angular Query adapter.

## Import the styles

The grid ships one stylesheet. It contains only the classes the grid uses and no global reset, so it won't change the rest of your app. `ng add` registers it for you; to do it by hand, add it to the `styles` of your build target:

```json
"styles": ["@gridwise/angular/styles.css", "src/styles.css"]
```

If your app uses Tailwind v4 and you want to restyle the grid with utility classes, you can let your build scan the package as well:

```css
@import 'tailwindcss';
@source '../node_modules/@gridwise/angular';
```

## Your first grid

Define the columns as a field of the component (or a constant outside it) so they keep the same identity between change detection runs.

<gw-example name="Hello"></gw-example>

```ts
import { Component } from '@angular/core';
import { DataGrid, type ColumnDef } from '@gridwise/angular';

type Person = { id: number; name: string; age: number };

@Component({
  selector: 'app-people',
  imports: [DataGrid],
  template: `<gw-data-grid [columns]="columns" [data]="rows" [getRowId]="getRowId" />`,
})
export class People {
  columns: ColumnDef<Person>[] = [
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'age', header: 'Age' },
  ];
  rows: Person[] = [{ id: 1, name: 'Ada', age: 36 }];
  getRowId = (row: Person) => String(row.id);
}
```

Every row needs a stable id: pass `getRowId`. The grid uses it for selection, persistence and virtualization.

`data` is compared by reference, as signals are. To change rows, pass a new array rather than mutating the old one.

## Size

The grid is 480px tall and as wide as its container. Set either with `height` and `width`: a number is pixels, a string is any CSS length.

```html
<gw-data-grid [columns]="columns" [data]="rows" [getRowId]="getRowId" [width]="360" height="100%" />
```

- The default width is `'100%'`, so the grid fills its container even inside a flex row. Pass `width="auto"` to size it by its content there instead.
- `height="100%"` fills a container that has a height of its own, such as a flex column.

## Server data

Replace `data` with `fetchPage` to load pages as the user scrolls.

## SSR

The grid renders a skeleton on the server and measures itself after hydration. Browser-only work runs in `afterNextRender`, and storage adapters do nothing on the server.

## Entry points

| Import | What it gives you |
| --- | --- |
| `@gridwise/angular` | `DataGrid`, themes, storage adapters, types |
| `@gridwise/angular/headless` | `injectDataGrid` and the pure helpers, with no UI |
| `@gridwise/angular/angular-query` | `injectGridInfiniteQuery` |
| `@gridwise/angular/styles.css` | The stylesheet |
