---
'@gridwise/angular': patch
---

Dragging a column header with the mouse now works across header rows and pinned regions, as in `@gridwise/react`: let go outside its own run of siblings, a column lands at the nearest column with the same parent (a top-level column can pass a column group, and dropping it on a pinned column pins it to that side, unless the column is `pinnable: false`). The checkbox, expand and drag columns and columns that can't move are never targets. Before, such a drop snapped back.
