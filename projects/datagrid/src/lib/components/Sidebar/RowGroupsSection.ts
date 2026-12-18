import { ChangeDetectionStrategy, Component, computed, untracked } from '@angular/core';
import { injectGridUi } from '../GridContext';
import { Icon } from '../Icons';

const iconButton = 'rounded p-0.5 text-dg-muted hover:bg-dg-hover hover:text-dg-text disabled:opacity-30 disabled:hover:bg-transparent';

/** Grouped columns in order, with keyboard-friendly reorder and remove buttons. */
@Component({
  selector: 'gw-row-groups-section',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <section role="region" [attr.aria-label]="t().rowGroups" class="rounded-dg border border-dg-border p-2 text-xs">
      <h3 class="mb-1.5 font-semibold">{{ t().rowGroups }}</h3>
      @if (grouping().length === 0) {
        <p class="text-dg-muted">{{ t().rowGroupsEmpty }}</p>
      } @else {
        <ol class="flex flex-col gap-1">
          @for (id of grouping(); track id; let i = $index, last = $last) {
            <li class="flex items-center gap-1 rounded-dg border border-dg-border bg-dg-header px-2 py-1">
              <span class="text-dg-muted tabular-nums">{{ i + 1 }}.</span>
              <span class="flex-1 truncate">{{ ui.grid.getLabel(id) }}</span>
              <button type="button" [attr.aria-label]="t().moveGroupUp" [class]="iconButton" [disabled]="i === 0" (click)="move(i, -1)">
                <svg gwIcon="arrowUp" [width]="12" [height]="12"></svg>
              </button>
              <button type="button" [attr.aria-label]="t().moveGroupDown" [class]="iconButton" [disabled]="last" (click)="move(i, 1)">
                <svg gwIcon="arrowDown" [width]="12" [height]="12"></svg>
              </button>
              <button
                type="button"
                [attr.aria-label]="t().ungroup + ' ' + ui.grid.getLabel(id)"
                [class]="iconButton + ' hover:text-dg-danger'"
                (click)="remove(id)"
              >
                <svg gwIcon="close" [width]="12" [height]="12"></svg>
              </button>
            </li>
          }
        </ol>
      }
    </section>
  `,
})
export class RowGroupsSection {
  protected readonly ui = injectGridUi();
  protected readonly iconButton = iconButton;
  protected readonly t = computed(() => this.ui.grid.locale);
  protected readonly grouping = computed(() => this.ui.grid.config.grouping ?? []);

  protected move(i: number, delta: -1 | 1): void {
    const next = [...untracked(this.grouping)];
    const j = i + delta;
    [next[i], next[j]] = [next[j]!, next[i]!];
    untracked(() => this.ui.grid.actions.setGrouping(next));
  }

  protected remove(id: string): void {
    untracked(() => this.ui.grid.actions.setGrouping(this.grouping().filter((g) => g !== id)));
  }
}
