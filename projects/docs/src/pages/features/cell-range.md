# Cell Range & Clipboard

With `cellSelection`, drag across cells, or use <kbd>Shift</kbd>+arrow keys, to select a range. <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>C</kbd> copies it as tab-separated text, which pastes into Excel and Google Sheets with the columns intact. `copyHeaders` includes the header row.

<gw-example name="CellRange"></gw-example>

Copied values use `meta.exportValue` if it's set, otherwise the formatted value. Dates without a formatter are copied as `2026-03-15`.
