# Sorting

Click a header (or press <kbd>Enter</kbd> on it) to sort ascending, then descending, then off. Hold <kbd>Shift</kbd> to add the column as a secondary sort.

<gw-example name="MultiSort"></gw-example>

Dates sort chronologically and numbers numerically. With `fetchPage`, sorting is sent to the server (`manualSorting`), and the grid reloads from the first page.

Turn sorting off for a column with `meta.sortable: false`.
