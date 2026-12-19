# Virtualization

Rows and columns are both virtualized: only what is visible (plus a small `overscan`) is in the DOM. Pinned columns are always rendered.

<gw-example name="Virtualization" title="100,000 rows × 49 columns"></gw-example>

Tips:

- Keep `columns` and `data` stable (fields of the component or constants outside it, not arrays rebuilt in a getter).
- Cell renderers should be cheap; avoid creating components inside them.
- `rowHeight` is fixed by default. Set `dynamicRowHeight` when rows wrap text: rows are then measured, which costs some speed.
