# Error Handling

- **Loading errors:** if the first page fails, the grid shows your `gwErrorState` template (or a default message with a retry button). If a later page fails, a retry row appears at the bottom.
- **Render errors:** each cell catches its own errors. A cell that throws shows a small error marker; the rest of the grid keeps working. The `(renderError)` output tells you about it.
- **Bad configs:** stored configs are checked when loaded, so a corrupted or outdated config falls back to the defaults instead of breaking the grid.

<gw-example name="ErrorHandling" title="Flaky server and a broken cell"></gw-example>

<gw-example name="EmptyLoading" title="Empty and loading states"></gw-example>
