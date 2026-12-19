# GridConfig schema

`GridConfig` is the grid's whole layout as plain JSON: column order, sizes, visibility, pinning, sorting, filters, alignment and density. It is what gets persisted, what saved views store, and what `(configChange)` emits.

<gw-props-table of="GridConfig"></gw-props-table>

## Versions and migration

Each saved config has two version numbers. `schemaVersion` is the grid's own: when a GridWise update changes the stored format, old configs are upgraded automatically and you do nothing. `version` is yours: when you change your columns in a way old configs can't follow, raise `configVersion` and pass `migrate`:

```ts
@Component({
  imports: [DataGrid],
  template: `<gw-data-grid [columns]="columns" [data]="rows" [getRowId]="getRowId" [configVersion]="2" [migrate]="migrate" />`,
})
export class People {
  // …
  readonly migrate = (old: Record<string, unknown>, fromVersion: number) => {
    if (fromVersion < 2) {
      // "name" was split into firstName/lastName
      const order = (old['columnOrder'] as string[]).flatMap((id) => (id === 'name' ? ['firstName', 'lastName'] : [id]));
      return { columnOrder: order };
    }
    return old as Partial<GridConfig>;
  };
}
```

Whatever you return is then checked: unknown column ids are dropped, new columns are added in their default position, and invalid values fall back to the defaults. A broken or hand-edited config can't break the grid.

<gw-example name="ControlledConfig" title="A controlled config"></gw-example>
