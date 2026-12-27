import { ChangeDetectionStrategy, Component, computed, input, untracked } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import type { Align, PinSide } from '../../types';
import { injectGridUi } from '../GridContext';
import { Icon, type IconName } from '../Icons';
import { getLeafIds, toSearchText, type ColumnNode } from '@gridwise/core';
import { ColumnDndContext } from '../../features/dnd/HeaderDndContext';
import { CdkDrag, CdkDragHandle, CdkDragPreview, CdkDropList } from '@angular/cdk/drag-drop';

const alignIcons: Record<Align, IconName> = { left: 'alignLeft', center: 'alignCenter', right: 'alignRight' };

function filterTree(nodes: ColumnNode[], match: (id: string) => boolean): ColumnNode[] {
  return nodes.flatMap((n) => {
    const children = filterTree(n.children, match);
    return match(n.id) || children.length ? [{ ...n, children: match(n.id) ? n.children : children }] : [];
  });
}

/**
 * Column tree with visibility, pinning, alignment and drag-to-reorder (same rules as the header). React's
 * `TreeLevel` / `TreeItem` components are one recursive template here.
 */
@Component({
  selector: 'gw-sidebar-tree',
  imports: [Icon, NgTemplateOutlet, ColumnDndContext, CdkDropList, CdkDrag, CdkDragHandle, CdkDragPreview],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <ng-container #dnd="gwColumnDnd" [gwColumnDnd]="move" gwColumnDndAxis="vertical">
    <ng-template #level let-nodes let-parentId="parentId">
      <ul
        [class]="parentId ? 'ms-5 border-s border-dg-border ps-1' : ''"
        role="group"
        cdkDropList
        cdkDropListOrientation="vertical"
        cdkDropListLockAxis="y"
        [cdkDropListData]="ids(nodes)"
        (cdkDropListDropped)="dnd.drop($event)"
      >
        @for (node of nodes; track node.id) {
          @let info = item(node);
          @let dragging = dnd.keyboard()?.id === node.id;
          @let over = dnd.keyboard()?.over === node.id && !dragging;
          <li
            class="flex flex-col"
            [attr.aria-label]="info.label"
            cdkDrag
            [cdkDragData]="node.id"
            [attr.data-dg-dnd]="dnd.token"
            [attr.data-dg-dnd-id]="node.id"
            [cdkDragDisabled]="info.dragDisabled"
            (cdkDragStarted)="dnd.started($event)"
            [style.opacity]="dragging ? 0.5 : 1"
          >
            <!-- CDK resets background, border and padding on the preview root (@layer cdk-resets), so the pill is a child; matchSize keeps it at the item's top-left, as React's DragOverlay. -->
            <ng-template cdkDragPreview [matchSize]="true">
              <div><div class="rounded-dg bg-dg-menu px-3 py-1.5 font-semibold text-dg-text shadow-dg-menu">{{ info.label }}</div></div>
            </ng-template>
            <div [class]="'flex items-center gap-1.5 rounded-dg px-1 py-1 hover:bg-dg-hover ' + (over ? 'ring-1 ring-dg-accent' : '')">
              <button
                type="button"
                cdkDragHandle
                class="cursor-grab rounded p-0.5 text-dg-muted disabled:cursor-default disabled:opacity-30"
                [attr.aria-label]="t().dragColumn(info.label)"
                [disabled]="info.dragDisabled"
                [attr.aria-roledescription]="t().columnItemRoleDescription"
                [attr.aria-describedby]="dnd.describedById"
                [attr.aria-disabled]="info.dragDisabled"
                [attr.aria-pressed]="dragging || null"
                (keydown)="dnd.keydown($event, node.id, ids(nodes), info.dragDisabled)"
                (blur)="dnd.cancel(node.id)"
              >
                <svg gwIcon="grip"></svg>
              </button>
              <input
                type="checkbox"
                class="size-4 accent-[var(--dg-accent)]"
                [attr.aria-label]="t().showColumn(info.label)"
                [checked]="info.checked"
                [indeterminate]="info.indeterminate"
                [disabled]="info.hideDisabled"
                [attr.aria-checked]="info.indeterminate ? 'mixed' : info.checked"
                (change)="setVisible(node.id, !info.checked)"
              />
              <span [class]="'flex-1 truncate ' + (info.isGroup ? 'font-semibold' : '')">{{ info.label }}</span>
              @if (node.parentId === null && info.pinnable) {
                <!-- Longer texts in other languages would squeeze the column's name out. -->
                <select
                  [attr.aria-label]="t().pin + ' ' + info.label"
                  class="h-6 rounded-dg border border-dg-input-border bg-dg-input px-1 text-xs"
                  style="max-width: 96px"
                  (change)="pin(node.id, $any($event.target).value)"
                >
                  <option value="" [selected]="!info.pinSide">{{ t().unpin }}</option>
                  <option value="left" [selected]="info.pinSide === 'left'">{{ t().pinLeft }}</option>
                  <option value="right" [selected]="info.pinSide === 'right'">{{ t().pinRight }}</option>
                </select>
              }
              @if (!info.isGroup && ui.grid.groupingEnabled && ui.props().showGroupPanel) {
                <button
                  type="button"
                  [attr.aria-label]="info.groupLabel"
                  [attr.aria-pressed]="info.grouped"
                  [title]="info.groupLabel"
                  (click)="toggleGroup(node.id)"
                  [class]="'rounded p-0.5 ' + (info.grouped ? 'text-dg-accent' : 'text-dg-muted')"
                >
                  <svg gwIcon="group"></svg>
                </button>
              }
              <div role="radiogroup" [attr.aria-label]="(info.isGroup ? t().headerAlignment : t().cellAlignment) + ' ' + info.label" class="flex">
                @for (a of aligns; track a) {
                  <button
                    type="button"
                    role="radio"
                    [attr.aria-checked]="info.align === a"
                    [attr.aria-label]="a === 'left' ? t().alignLeft : a === 'center' ? t().alignCenter : t().alignRight"
                    (click)="setAlign(node.id, info.isGroup, a)"
                    [class]="'rounded p-0.5 ' + (info.align === a ? 'text-dg-accent' : 'text-dg-muted')"
                  >
                    <svg [gwIcon]="alignIcons[a]"></svg>
                  </button>
                }
              </div>
            </div>
            @if (info.isGroup) {
              <ng-container [ngTemplateOutlet]="level" [ngTemplateOutletContext]="{ $implicit: node.children, parentId: node.id }" />
            }
          </li>
        }
      </ul>
    </ng-template>
    <ng-container [ngTemplateOutlet]="level" [ngTemplateOutletContext]="{ $implicit: nodes(), parentId: null }" />
    </ng-container>
  `,
})
export class SidebarTree {
  protected readonly ui = injectGridUi();
  readonly search = input('');
  protected readonly t = computed(() => this.ui.grid.locale);
  protected readonly aligns = ['left', 'center', 'right'] as const;
  protected readonly alignIcons = alignIcons;
  private readonly query = computed(() => toSearchText(this.search().trim()));
  protected readonly nodes = computed(() => {
    const { grid } = this.ui;
    const q = this.query();
    return q ? filterTree(grid.columnTree, (id) => toSearchText(grid.getLabel(id)).includes(q)) : grid.columnTree;
  });

  /** One row's state (React's TreeItem render). Read in the template, so it tracks the grid like a React render. */
  protected item(node: ColumnNode) {
    const { grid } = this.ui;
    const t = this.t();
    const meta = grid.getColumnInfo(node.id)?.meta ?? {};
    const label = grid.getLabel(node.id);
    const leaves = getLeafIds(node);
    const visibleCount = leaves.filter((id) => grid.config.columnVisibility[id] !== false).length;
    const isGroup = node.children.length > 0;
    const align = grid.actions.getAlign(node.id);
    const grouped = (grid.config.grouping ?? []).includes(node.id);
    return {
      label,
      isGroup,
      checked: visibleCount === leaves.length,
      indeterminate: visibleCount > 0 && visibleCount < leaves.length,
      hideDisabled: meta.hideable === false,
      pinnable: meta.pinnable !== false,
      pinSide: grid.actions.getPinSide(node.id),
      align: isGroup ? align.headerAlign : align.align,
      grouped,
      groupLabel: grouped ? `${t.ungroup} ${label}` : t.groupByColumn(label),
      dragDisabled: !!this.query() || !grid.actions.canMoveColumn(node.id),
    };
  }

  protected readonly move = (activeId: string, overId: string): boolean => untracked(() => this.ui.grid.actions.moveColumn(activeId, overId));

  protected ids(nodes: readonly ColumnNode[]): string[] {
    return nodes.map((n) => n.id);
  }

  protected setVisible(id: string, visible: boolean): void {
    untracked(() => this.ui.grid.actions.setVisibility([id], visible));
  }
  protected pin(id: string, side: string): void {
    untracked(() => this.ui.grid.actions.pinColumn(id, (side || false) as PinSide | false));
  }
  protected toggleGroup(id: string): void {
    untracked(() => {
      const grouping = this.ui.grid.config.grouping ?? [];
      this.ui.grid.actions.setGrouping(grouping.includes(id) ? grouping.filter((g) => g !== id) : [...grouping, id]);
    });
  }
  protected setAlign(id: string, isGroup: boolean, a: Align): void {
    untracked(() => this.ui.grid.actions.setAlign(id, isGroup ? 'header' : 'cell', a));
  }
}
