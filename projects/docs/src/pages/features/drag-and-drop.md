# Drag & Drop

Drag headers to reorder columns. The rules follow the column tree:

- A column moves only among its siblings (columns with the same parent).
- A group moves with all its children.
- `meta.lockPosition` columns stay put, and nothing can be dropped past them.
- `meta.movable: false` columns can't be dragged.

<gw-example name="DragAndDrop"></gw-example>

**Keyboard:** focus a header, press <kbd>Space</kbd> to pick it up, move it with the arrow keys, then <kbd>Space</kbd> to drop or <kbd>Escape</kbd> to cancel. Screen readers announce each step.

The columns sidebar uses the same rules for its drag-and-drop.
