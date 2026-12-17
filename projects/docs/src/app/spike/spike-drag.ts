// Throwaway page for the Phase 1 CDK drag-drop spike (e2e/spike-cdk-drag.spec.ts). Removed in Phase 4, when the
// grid's own header and group-panel e2e specs replace it.
import { CDK_DRAG_CONFIG, CdkDrag, CdkDragDrop, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

@Component({
  selector: 'gw-spike-drag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkDropList, CdkDrag],
  providers: [{ provide: CDK_DRAG_CONFIG, useValue: { dragStartThreshold: 6 } }],
  template: `
    <div style="display:flex;flex-direction:column;gap:24px;padding:24px">
      <!-- React drags headers freely while the group panel is shown, and locks them to x otherwise. -->
      <label><input type="checkbox" data-testid="lock-axis" (change)="lockX.set($any($event.target).checked)" /> no group panel (lock to x)</label>
      <div
        cdkDropList
        id="group-panel"
        data-testid="group-panel"
        cdkDropListOrientation="horizontal"
        [cdkDropListData]="grouped()"
        (cdkDropListDropped)="dropOnPanel($event)"
        style="display:flex;min-height:48px;gap:8px;border:1px dashed #888;padding:8px"
      >
        @for (id of grouped(); track id) {
          <span style="border:1px solid #888;padding:4px 12px" data-chip>{{ id }}</span>
        }
      </div>
      <div style="display:flex;gap:32px">
        @for (group of groups(); track group.id) {
          <div
            cdkDropList
            [id]="group.id"
            cdkDropListOrientation="horizontal"
            [cdkDropListData]="group.columns"
            [cdkDropListConnectedTo]="lockX() ? [] : ['group-panel']"
            [cdkDropListLockAxis]="lockX() ? 'x' : null"
            (cdkDropListDropped)="dropInGroup($event, group.id)"
            style="display:flex"
            [attr.data-testid]="group.id"
          >
            @for (id of group.columns; track id) {
              <div cdkDrag (cdkDragStarted)="note('started ' + id)" [cdkDragData]="id" style="width:128px;border:1px solid #888;background:#fff;padding:8px 12px;box-sizing:border-box" role="columnheader" [attr.data-col-id]="id">
                {{ id }}
              </div>
            }
          </div>
        }
      </div>
      <pre data-testid="log">{{ log().join('\\n') }}</pre>
    </div>
  `,
})
export class SpikeDrag {
  readonly groups = signal([
    { id: 'group-a', columns: ['a1', 'a2', 'a3'] },
    { id: 'group-b', columns: ['b1', 'b2'] },
  ]);
  readonly grouped = signal<string[]>(['g1', 'g2']);
  readonly log = signal<string[]>([]);
  readonly lockX = signal(false);

  note(text: string) {
    this.log.update((l) => [...l, text]);
  }

  dropInGroup(event: CdkDragDrop<string[]>, groupId: string) {
    // CDK reports the last sorted index even when the pointer left the list; React (dnd-kit) snaps back instead.
    if (event.container !== event.previousContainer || !event.isPointerOverContainer) return;
    this.groups.update((groups) =>
      groups.map((g) => {
        if (g.id !== groupId) return g;
        const columns = [...g.columns];
        moveItemInArray(columns, event.previousIndex, event.currentIndex);
        return { ...g, columns };
      }),
    );
    this.log.update((l) => [...l, `order ${groupId}: ${this.groups().find((g) => g.id === groupId)?.columns.join(',')}`]);
  }

  dropOnPanel(event: CdkDragDrop<string[]>) {
    if (event.container === event.previousContainer) return;
    const id = event.item.data as string;
    this.grouped.update((g) => [...g.slice(0, event.currentIndex), id, ...g.slice(event.currentIndex)]);
    this.log.update((l) => [...l, `grouped ${id} at ${event.currentIndex}`]);
  }
}
