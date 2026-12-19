# Master-Detail <span class="ms-2 inline-block rounded bg-amber-100 px-2 py-0.5 align-middle text-xs font-semibold uppercase text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">Advanced · Phase 2</span>

Open a panel under any row to show more about it: a few extra fields, a form, or a whole grid of related records, such as a customer's orders. Put an `<ng-template gwDetail let-row>` inside the grid (or pass a template to the `renderDetail` input) and the grid adds an expand column. Clicking the arrow, or pressing <kbd>Alt</kbd>+<kbd>Enter</kbd> on any cell of the row, opens the panel.

<gw-example name="MasterDetail"></gw-example>

```html
<gw-data-grid [columns]="customerColumns" [data]="customers" [getRowId]="getId">
  <ng-template gwDetail let-row>
    <app-customer-detail [customer]="row.original" />
  </ng-template>
</gw-data-grid>
```

The template gets the grid row; `row.original` is your object. The panel stays the width of the visible grid while the rows scroll sideways, and its height fits its content.

## Loading the panel's data

Fetch inside the panel's own component, when it's created (a `resource` keyed on the row id does it). The grid only renders panels whose row is on screen, so opening many panels, or scrolling past them, never loads more than the user can see. The example above loads each customer's orders this way.

To start loading before the panel draws, or to track what people open, listen to `(detailExpandedChange)`, which emits `{ row, expanded }`. It fires for every open and close, by the user or from code.

## Only some rows

`hasDetail(row)` decides which rows have a panel. Other rows get no arrow, and the keyboard shortcut and the grid's methods ignore them.

<gw-example name="MasterDetailSingle"></gw-example>

## Options

| Input or output | What it does |
| --- | --- |
| `gwDetail` template or `renderDetail` | The panel's content. Adds the expand column |
| `hasDetail(row)` | Which rows can open. Default: all |
| `detailHeight` | `'auto'` (default) fits the content; a number fixes the height and the panel scrolls inside |
| `detailExpandMode` | `'multiple'` (default), or `'single'` to keep one panel open at a time |
| `(detailExpandedChange)` | Emits `{ row, expanded }` when a panel opens or closes |

## Keyboard and screen readers

| To | Press |
| --- | --- |
| Open or close the focused row's panel | <kbd>Alt</kbd>+<kbd>Enter</kbd> (the `toggleExpand` hotkey) |
| Move into the open panel | <kbd>Tab</kbd> from a cell of that row |
| Go back to the row | <kbd>Escape</kbd> inside the panel |

- Grid shortcuts never fire while focus is inside a panel, so typing in a form or moving around a nested grid works as it would anywhere else. If something in the panel uses <kbd>Escape</kbd> itself (and calls `preventDefault`), the panel leaves it alone.
- The expand button has `aria-expanded`, and the panel is a region named "Details for row 4" (the `detailPanel` locale string), using the same row number a screen reader announces for the row.

<gw-example name="MasterDetailForm"></gw-example>

## From code

```ts
grid.setDetailExpanded('c42', true); // open one panel (respects hasDetail and detailExpandMode)
grid.expandAll();                    // open every panel ('multiple' mode)
grid.collapseAll();                  // close them all
```

## Good to know

- Open panels are kept by row id. Sorting, filtering and reloading server data keep them open on the same rows; a row that's removed from the data loses its panel.
- Panels work with `data`, `fetchPage` and `dataSource`, and with selection, pinning, cell editing and right-to-left layouts. Clicks inside a panel never select the row.
- Row grouping is turned off while a detail template is set, and `treeData` takes precedence over it.
- Exports and copies contain the rows only, never panel content.

