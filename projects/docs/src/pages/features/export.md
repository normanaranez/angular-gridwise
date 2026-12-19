# Export

Export to CSV or Excel (`.xlsx`) from the toolbar or with the grid's `exportData()` method. Exports follow the current column order, visibility, sorting and filters. Grouped headers become merged cells in Excel.

<gw-example name="Export"></gw-example>

<gw-props-table of="ExportOptions"></gw-props-table>

Scopes:

- **selected**: the selected rows,
- **loaded**: all rows currently loaded,
- **all**: every row on the server, from `fetchAllForExport`. The grid shows progress and the export can be cancelled.

<gw-example name="ExportAll"></gw-example>

Use `meta.exportValue` to export raw numbers instead of formatted text, and `meta.exportable: false` to leave a column out. The Excel writer is loaded only when someone exports.
