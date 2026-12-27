import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import type { ExportFormat, ExportScope } from '../../types';
import { injectGridUi } from '../../components/GridContext';
import { Popover } from '../../components/Menu/Popover';

/** Export options: format and row scope, with a progress bar and cancel for server-wide exports. */
@Component({
  selector: 'gw-export-menu',
  imports: [Popover],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <gw-popover [open]="open()" [anchor]="anchor()" [container]="ui.portal() ?? null" (closed)="closed.emit()" [label]="t().export" placement="bottom-end">
      <div class="flex w-64 flex-col gap-3 p-2">
        <fieldset class="flex flex-col gap-1">
          <legend class="mb-1 text-xs text-dg-muted">{{ t().export }}</legend>
          @for (f of formats; track f) {
            <label class="flex items-center gap-2">
              <input type="radio" name="dg-export-format" [checked]="format() === f" (change)="pickedFormat.set(f)" />
              {{ f === 'csv' ? t().exportCsv : t().exportExcel }}
            </label>
          }
        </fieldset>
        <fieldset class="flex flex-col gap-1">
          <legend class="mb-1 text-xs text-dg-muted">{{ t().exportScope }}</legend>
          @for (s of scopes(); track s[0]) {
            <label class="flex items-center gap-2">
              <input type="radio" name="dg-export-scope" [checked]="scope() === s[0]" (change)="pickedScope.set(s[0])" />
              {{ s[1] }}
            </label>
          }
        </fieldset>
        @if (ui.exportProgress(); as progress) {
          <div class="flex flex-col gap-1" role="status" aria-live="polite">
            <span class="text-xs">{{ t().exportProgress(progress.loaded, progress.total) }}</span>
            <progress
              class="w-full accent-[var(--dg-accent)]"
              [attr.max]="progress.total ?? null"
              [attr.value]="progress.total ? progress.loaded : null"
            ></progress>
            <button type="button" class="self-end rounded-dg px-2 py-1 text-xs hover:bg-dg-hover" (click)="ui.cancelExport()">
              {{ t().cancel }}
            </button>
          </div>
        } @else {
          <button type="button" class="rounded-dg bg-dg-accent px-3 py-1.5 text-dg-accent-text" (click)="run()">
            {{ t().export }}
          </button>
        }
      </div>
    </gw-popover>
  `,
})
export class ExportMenu {
  protected readonly ui = injectGridUi();
  readonly anchor = input.required<HTMLElement | null | undefined>();
  readonly open = input.required<boolean>();
  readonly closed = output<void>();
  protected readonly t = computed(() => this.ui.grid.locale);
  protected readonly formats = ['csv', 'xlsx'] as const;
  private readonly defaults = computed(() => this.ui.props().exportDefaults);
  protected readonly pickedFormat = signal<ExportFormat | undefined>(undefined);
  protected readonly format = computed(() => this.pickedFormat() ?? this.defaults()?.format ?? 'csv');
  protected readonly scopes = computed(() => {
    const { grid } = this.ui;
    const sel = grid.selection.state;
    const hasSelection = sel.mode === 'all' || sel.selectedIds.length > 0;
    const canAll = !grid.data.isServer || !!grid.options.fetchAllForExport;
    const t = this.t();
    return (
      [
        ['selected', t.exportScopeSelected, hasSelection],
        ['loaded', t.exportScopeLoaded, grid.data.isServer],
        ['all', t.exportScopeAll, canAll],
      ] as const
    ).filter(([, , show]) => show);
  });
  protected readonly pickedScope = signal<ExportScope | undefined>(undefined);
  // What the user picked, else `exportDefaults`, else the usual rows, as long as the menu offers it.
  protected readonly scope = computed<ExportScope>(() => {
    const offered = this.scopes();
    const chosen = [this.pickedScope(), this.defaults()?.scope].find((s) => offered.some(([id]) => id === s));
    return chosen ?? (this.ui.grid.data.isServer ? 'loaded' : 'all');
  });

  protected run(): void {
    const close = () => this.closed.emit();
    void this.ui.exportData({ format: this.format(), scope: this.scope() }).then(close, close);
  }
}
