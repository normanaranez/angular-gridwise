# Hotkeys

Shortcuts work while the grid has focus. Press <kbd>?</kbd> inside the grid to see them all. `Mod` is <kbd>⌘</kbd> on macOS and <kbd>Ctrl</kbd> elsewhere.

| Action | Default |
| --- | --- |
| Move focus | arrow keys, Home, End, Page Up, Page Down |
| Extend range | Shift + arrows |
| Copy | Mod+C |
| Paste (editable columns) | Mod+V |
| Clear cells (editable columns) | Delete (Backspace with a range) |
| Fill down (`fillHandle`) | Mod+D |
| Select all | Mod+A |
| Toggle row selection | Space |
| Search | Mod+F |
| Open column filter | Alt+↓ |
| Sort | Enter (Shift+Enter adds) |
| Header menu | Shift+F10 |
| Align left / center / right | Mod+Shift+L / C / R |
| Cycle pinning | Mod+Shift+P |
| Toggle sidebar | Mod+B |
| Undo / redo | Mod+Z / Mod+Shift+Z |
| Export | Mod+E |
| Shortcuts help | ? |

With `[rowDrag]="true"`, a row's grip (reach it with <kbd>Shift+Tab</kbd> from a cell) takes <kbd>Space</kbd> to pick the row up, <kbd>↑</kbd> <kbd>↓</kbd> to move it, <kbd>Space</kbd> to drop and <kbd>Escape</kbd> to cancel. See [Row Drag](/features/row-drag).

On editable cells, a few keys are fixed: <kbd>Enter</kbd> or <kbd>F2</kbd> starts editing (or just start typing), <kbd>Enter</kbd> saves and moves down, <kbd>Tab</kbd> saves and edits the next cell, and <kbd>Escape</kbd> cancels. See [Cell Editing](/advanced/cell-editing).

`paste` can only be turned off (`paste: null`): pasting uses the browser's own paste event, so it follows the browser's shortcut.

Rebind any action, or pass `null` to turn it off:

<gw-example name="Hotkeys"></gw-example>

<gw-props-table of="HotkeysOptions"></gw-props-table>
