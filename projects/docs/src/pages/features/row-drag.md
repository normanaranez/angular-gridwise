# Row Drag

`rowDrag` adds a grip to each row. Drag it to move the row: a label next to the pointer names the row you're holding and where it will go, and a line on the grid shows the spot. The grid doesn't reorder anything itself: it emits `rowDrop` with the row and where it was dropped, and you update `data`. That works the same for client data, server data and tree data.

<gw-example name="RowDrag"></gw-example>

```ts
@Component({
  imports: [DataGrid],
  template: `<gw-data-grid [columns]="columns" [data]="items()" [getRowId]="getRowId" [rowDrag]="true"
    (rowDrop)="move($event)" />`,
})
export class Backlog {
  readonly items = signal(initial);

  move({ rowId, targetRowId, position }: RowDropEvent<Item>): void {
    this.items.update((list) => {
      const row = list.find((r) => r.id === rowId)!;
      const rest = list.filter((r) => r.id !== rowId);
      const at = rest.findIndex((r) => r.id === targetRowId);
      rest.splice(position === 'before' ? at : at + 1, 0, row);
      return rest;
    });
  }
}
```

`rowDrop` emits `{ row, rowId, targetRow, targetRowId, position }`, where `position` is `'before'` or `'after'` the target row (or `'inside'`, with tree data).

## Keyboard

Focus a cell and press `Shift+Tab` to reach its row's grip. `Space` or `Enter` picks the row up, `↑` and `↓` move through the places it can go, `Space` or `Enter` drops it, and `Escape` cancels. Screen readers hear each step.

## Tree data

With [tree data](/features/tree-data), dropping on the middle of a row moves the dragged row inside it, as its last child. A row can never be dropped on itself or one of its descendants. `canDropRow` refuses other drops: here, files can't contain anything.

<gw-example name="TreeRowDrag"></gw-example>

```html
<gw-data-grid
  [treeData]="{ getParentId: byParent, getLabel: byName }"
  [rowDrag]="true"
  [canDropRow]="canDropRow"
  (rowDrop)="nodes.update((list) => moveNode(list, $event))"
/>
```

```ts
readonly canDropRow = (e: RowDropEvent<Node>) => e.position !== 'inside' || e.targetRow.folder;
```

## Rules

- Grips are disabled while the grid is sorted or grouped: the order on screen isn't your data's order then.
- With a filter, rows are dropped next to the visible rows. With [pagination](/features/pagination), rows move within the page.
- Group rows, auto-created tree parents (`getDataPath`) and [pinned rows](/features/pinned-rows) can't be dragged or dropped on.
- The grid scrolls when you drag near its top or bottom edge.
- One row moves at a time.
- Style the grip with `classNames.rowDragHandle`.
