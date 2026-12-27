# Getting Started

## Install

```bash
ng add @gridwise/angular
```

`ng add` installs the package, adds `@angular/cdk` (a peer dependency) when your app doesn't have it yet, and adds the stylesheet to your app's `angular.json`. With a package manager, install it and add the stylesheet yourself:

<gw-install-tabs></gw-install-tabs>

Angular 22 or newer is required. `@tanstack/angular-query` is an optional peer dependency, needed only for the Angular Query adapter.

<gw-other-frameworks></gw-other-frameworks>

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

<gw-example name="BasicGrid"></gw-example>

Every row needs a stable id: pass `getRowId`. The grid uses it for selection, persistence and virtualization.

`data` is compared by reference, as signals are. To change rows, pass a new array rather than mutating the old one.

## Size

The grid is 480px tall and as wide as its container. Set either with `height` and `width`: a number is pixels, a string is any CSS length.

<gw-example name="GridSize"></gw-example>

```html
<gw-data-grid [columns]="columns" [data]="rows" [getRowId]="getRowId" [width]="360" height="100%" />
```

- The default width is `'100%'`, so the grid fills its container even inside a flex row. Pass `width="auto"` to size it by its content there instead.
- `height="100%"` fills a container that has a height of its own, such as a flex column.
- A size you give the `<gw-data-grid>` element with a class wins over a percentage.
- With [`fitColumns`](/features/resizing), the columns fit whatever width the grid gets.

## Server data

Replace `data` with `fetchPage` to load pages as the user scrolls. See [Infinite Scroll](/features/infinite-scroll).

## Server-side rendering

The grid renders a skeleton on the server and measures itself after hydration. With `fetchPage`, nothing is fetched on the server: the first page loads in the browser. Storage adapters do nothing on the server.

With Angular SSR there is nothing to set up: the grid's browser-only work runs in `afterNextRender`.

## Entry points

| Import | What it gives you |
| --- | --- |
| `@gridwise/angular` | `DataGrid`, themes, storage adapters, types |
| `@gridwise/angular/headless` | `injectDataGrid` and the pure helpers, with no UI |
| `@gridwise/angular/angular-query` | `injectGridInfiniteQuery` |
| `@gridwise/angular/styles.css` | The stylesheet |
