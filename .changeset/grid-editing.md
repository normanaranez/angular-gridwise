---
'@gridwise/angular': minor
---

Add editing: cell editors (text, number, date, select, checkbox and custom editor components), row editing (`editMode="row"`), validation, async saves through `onCellEdit` / `onCellsEdit` with saving and error states, undo and redo (Mod+Z, the toolbar and the `undo`/`redo` methods), paste and clear (Delete, Backspace), the fill handle (`fillHandle`, Mod+D), and the cell menu (`cellContextMenu`, the ContextMenu key or Shift+F10). Also fixes four issues found in React: a nested grid with the same row ids no longer takes the outer grid's focus or drop targets, turning `rowDrag` off mid-drag releases the keys, a header dropped on the group panel is announced as "on the group-by panel", and a detail panel's row number counts pinned rows and earlier pages.
