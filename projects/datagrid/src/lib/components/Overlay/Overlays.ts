import { ChangeDetectionStrategy, Component, computed, input, type TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { injectGridUi } from '../GridContext';
import type { DataGridErrorStateContext } from '../templates';

// Angular: React's `Center` wrapper is inlined in Loading and Empty (same element and classes).
const CENTER = 'pointer-events-none sticky start-0 flex w-full items-center justify-center p-8 text-dg-muted ';

@Component({
  selector: '[gw-loading]',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'status',
    'aria-live': 'polite',
    'aria-busy': 'true',
    '[attr.aria-label]': 'ui.grid.locale.loading',
    '[class]': 'cls()',
  },
  template: `
    <div class="pointer-events-auto flex flex-col items-center gap-2 text-center">
      @if (content(); as t) {
        <ng-container [ngTemplateOutlet]="t" />
      } @else {
        {{ ui.grid.locale.loading }}
      }
    </div>
  `,
})
export class Loading {
  protected readonly ui = injectGridUi();
  readonly content = input<TemplateRef<unknown> | undefined>();
  protected readonly cls = computed(() => CENTER + (this.ui.classNames().overlay ?? ''));
}

@Component({
  selector: '[gw-empty]',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'status',
    'aria-live': 'polite',
    '[attr.aria-label]': 'text()',
    '[class]': 'cls()',
  },
  template: `
    <div class="pointer-events-auto flex flex-col items-center gap-2 text-center">
      @if (content(); as t) {
        <ng-container [ngTemplateOutlet]="t" />
      } @else {
        <span>{{ text() }}</span>
        @if (filtered()) {
          <button type="button" class="rounded-dg px-2 py-1 text-dg-accent hover:bg-dg-hover" (click)="ui.grid.actions.clearFilters()">
            {{ ui.grid.locale.clearAllFilters }}
          </button>
        }
      }
    </div>
  `,
})
export class Empty {
  protected readonly ui = injectGridUi();
  readonly content = input<TemplateRef<unknown> | undefined>();
  protected readonly filtered = computed(() => this.ui.grid.config.columnFilters.length > 0 || !!this.ui.grid.config.globalFilter);
  protected readonly text = computed(() => (this.filtered() ? this.ui.grid.locale.noRowsFiltered : this.ui.grid.locale.noRows));
  protected readonly cls = computed(() => CENTER + (this.ui.classNames().overlay ?? ''));
}

@Component({
  selector: '[gw-error-state]',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'alert',
    class: 'sticky start-0 flex w-full flex-col items-center justify-center gap-2 p-8 text-center',
  },
  template: `
    @if (render(); as t) {
      <ng-container [ngTemplateOutlet]="t" [ngTemplateOutletContext]="{ $implicit: error(), retry: retry() }" />
    } @else {
      <span class="font-semibold text-dg-danger">{{ ui.grid.locale.error }}</span>
      @if (message(); as m) {
        <span class="text-xs text-dg-muted">{{ m }}</span>
      }
      <button type="button" class="rounded-dg bg-dg-accent px-3 py-1 text-dg-accent-text" (click)="retry()()">{{ ui.grid.locale.retry }}</button>
    }
  `,
})
export class ErrorState {
  protected readonly ui = injectGridUi();
  readonly error = input.required<unknown>();
  readonly retry = input.required<() => void>();
  readonly render = input<TemplateRef<DataGridErrorStateContext> | undefined>();
  protected readonly message = computed(() => {
    const e = this.error();
    return e instanceof Error ? e.message : null;
  });
}
