import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGrid, type GridColumnDef, type RowDropEvent, type TreeDataOptions } from '@gridwise/angular';
import { allSidebarTabs, allToolbarControls } from './toolbar';

interface Node {
  id: string;
  parentId: string | null;
  name: string;
  folder: boolean;
}

const columns: GridColumnDef<Node>[] = [{ id: 'kind', header: 'Kind', accessorFn: (r) => (r.folder ? 'Folder' : 'File') }];

const initial: Node[] = [
  { id: 'docs', parentId: null, name: 'Documents', folder: true },
  { id: 'cv', parentId: 'docs', name: 'resume.pdf', folder: false },
  { id: 'work', parentId: 'docs', name: 'Work', folder: true },
  { id: 'q3', parentId: 'work', name: 'q3-report.xlsx', folder: false },
  { id: 'pics', parentId: null, name: 'Pictures', folder: true },
  { id: 'cat', parentId: 'pics', name: 'cat.jpg', folder: false },
  { id: 'notes', parentId: null, name: 'notes.txt', folder: false },
];

function moveNode(list: Node[], { rowId, targetRowId, targetRow, position }: RowDropEvent<Node>): Node[] {
  const row = list.find((n) => n.id === rowId);
  if (!row) return list;
  const rest = list.filter((n) => n.id !== rowId);
  if (position === 'inside') return [...rest, { ...row, parentId: targetRowId }];
  const at = rest.findIndex((n) => n.id === targetRowId);
  rest.splice(position === 'before' ? at : at + 1, 0, { ...row, parentId: targetRow.parentId });
  return rest;
}

// Drop on the middle of a folder to move a row inside it. Files can't contain anything.
@Component({
  selector: 'gw-ex-tree-row-drag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="nodes()"
      [getRowId]="getRowId" [height]="400" [treeData]="treeData" [rowDrag]="true" [canDropRow]="canDropRow"
      (rowDrop)="nodes.update((list) => moveNode(list, $event))" />
  `,
})
export class TreeRowDrag {
  protected readonly nodes = signal(initial);
  protected readonly moveNode = moveNode;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = columns;
  protected readonly getRowId = (r: Node) => r.id;
  protected readonly treeData: TreeDataOptions<Node> = { getParentId: (r) => r.parentId, getLabel: (r) => r.name, defaultExpanded: -1 };
  protected readonly canDropRow = (e: RowDropEvent<Node>) => e.position !== 'inside' || e.targetRow.folder;
}
