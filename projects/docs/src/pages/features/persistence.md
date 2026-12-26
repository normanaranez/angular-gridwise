# Config Persistence

Give the grid a `storageKey` and its layout (order, sizes, visibility, pinning, sorting, filters, alignment, density, renamed titles) is saved and restored. Writes are debounced, and a change still waiting is saved when the grid is destroyed.

<gw-example name="Persistence"></gw-example>

## Undo and redo

Layout changes are kept in a history of up to 50 steps. Use <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Z</kbd> and <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd>, the toolbar buttons, or the grid's `undo()` and `redo()` methods. A drag that resizes a column counts as one step.

## Controlled

Pass `config` and handle `(configChange)` to keep the config in your own state, a URL, or a store. See [GridConfig schema](/api/config) and the [URL recipe](/recipes).

## Import and export

The grid's `exportConfig()` returns the config as JSON; `importConfig(json)` checks it and applies it.
