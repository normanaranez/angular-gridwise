# Grid methods

Get the grid component to control it from outside: `viewChild(DataGrid)` in your component, or a template variable.

```ts
@Component({
  imports: [DataGrid],
  template: `
    <gw-data-grid #grid [columns]="columns" [data]="rows" [getRowId]="getRowId" />
    <button (click)="grid.exportData({ format: 'xlsx' })">Export</button>
  `,
})
export class People {
  // Or in code:
  readonly grid = viewChild.required<DataGrid<Person>>(DataGrid);
}
```

<gw-props-table of="DataGridRef"></gw-props-table>

<gw-example name="Export" title="Calling the grid's methods"></gw-example>
