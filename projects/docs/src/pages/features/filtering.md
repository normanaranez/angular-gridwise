# Filtering

Each column gets a filter based on `meta.filterType` or, failing that, `meta.dataType`:

| Type | Operators |
| --- | --- |
| text | contains, does not contain, equals, starts with, ends with, blank, not blank |
| number | `=`, `≠`, `<`, `≤`, `>`, `≥`, between, blank, not blank |
| date | on, before, after, between, today, last 7 days, this month, blank, not blank |
| set | pick values from a list (searchable, with select all) |

Active filters show as chips above the grid. The search box in the toolbar searches every column and ignores accents: `jose` finds `José`. The searches in set filters and the column list do too.

<gw-example name="Filtering"></gw-example>

## On the server

With `fetchPage`, filters are sent to the server. Set filter options can come from `meta.filterOptions` or from `getFilterOptions(columnId, { signal, columnFilters, globalFilter })`, which may be async. `columnFilters` holds the other columns' filters, so the list can narrow to what they allow, and `signal` aborts when the filter closes.

<gw-example name="ServerFilters"></gw-example>

The server receives each filter's `op` by name. Number ops are `equals`, `notEquals`, `lessThan`, `lessThanOrEqual`, `greaterThan`, `greaterThanOrEqual`, `between`, `blank` and `notBlank`. Before 0.6 they were `eq`, `ne`, `lt`, `lte`, `gt` and `gte`; saved configs (storage, views, imports) are upgraded automatically.

Filter values are plain JSON, so they persist and travel in the URL:

<gw-props-table of="NumberFilterValue"></gw-props-table>
