// Test page for row drag in a real browser (e2e/row-drag-pointer.spec.ts): a flat grid with `rowDrag`, or a tree with
// `?tree=1`. Each drop is written to the `drop` output as "row position target". With `?edit=1` the name column is
// editable and the fill handle is on instead (e2e/fill-handle.spec.ts). Not linked from the docs navigation.
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DataGrid, type GridColumnDef, type RowDropEvent, type TreeDataOptions } from '@gridwise/angular';

interface Item {
  id: string;
  name: string;
  parentId: string | null;
}

const flat: Item[] = Array.from({ length: 100 }, (_, i) => ({ id: `r${i + 1}`, name: `Item ${i + 1}`, parentId: null }));
const tree: Item[] = [
  { id: 'docs', name: 'Docs', parentId: null },
  { id: 'a', name: 'Ada', parentId: 'docs' },
  { id: 'b', name: 'Bob', parentId: null },
  { id: 'c', name: 'Cy', parentId: null },
];

@Component({
  selector: 'gw-spike-rows',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <div style="padding: 24px">
      <gw-data-grid
        aria-label="Rows"
        [columns]="columns"
        [data]="data"
        [getRowId]="getRowId"
        [treeData]="treeData"
        [rowDrag]="!isEdit"
        [fillHandle]="isEdit"
        height="420px"
        (rowDrop)="onDrop($event)"
      />
      <output data-testid="drop">{{ drop() }}</output>
    </div>
  `,
})
export class SpikeRows {
  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;
  private readonly isTree = this.params.get('tree') === '1';
  protected readonly isEdit = this.params.get('edit') === '1';
  readonly columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name', size: 240, meta: { editable: this.isEdit } }];
  readonly data = this.isTree ? tree : flat;
  readonly treeData: TreeDataOptions<Item> | undefined = this.isTree
    ? { getParentId: (r) => r.parentId, getLabel: (r) => r.name, defaultExpanded: -1 }
    : undefined;
  readonly getRowId = (r: Item) => r.id;
  readonly drop = signal('');

  onDrop(e: RowDropEvent<Item>): void {
    this.drop.set(`${e.rowId} ${e.position} ${e.targetRowId}`);
  }
}
