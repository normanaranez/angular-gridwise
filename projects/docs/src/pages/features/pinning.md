# Pinning

Pin columns to the left or right edge from the header menu, the sidebar, or with <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> (left → right → none). Pinned columns stay in place while the middle scrolls sideways.

<gw-example name="Pinning"></gw-example>

Pinning a column in a group pins the whole top-level group. In RTL layouts, "left" means the start edge, which is on the right.

```html
<gw-data-grid [initialConfig]="{ columnPinning: { left: ['name'], right: ['joined'] } }" … />
```
