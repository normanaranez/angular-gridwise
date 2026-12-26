import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, linkedSignal, output, PLATFORM_ID, signal, untracked } from '@angular/core';
import { injectGridUi } from '../../../components/GridContext';
import type { SetFilterValue } from '@gridwise/core';
import { inputClass } from './shared';
import { toSearchText } from '@gridwise/core';

/** Distinct values: an array (client data) or a loader (server data). */
export type SetFilterOptions = string[] | ((signal: AbortSignal) => Promise<string[]> | string[]);

@Component({
  selector: 'gw-set-filter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-2' },
  template: `
    <input
      [class]="inputClass"
      [placeholder]="t().filterSearchValues"
      [attr.aria-label]="label() + ' ' + t().filterSearchValues"
      [value]="search()"
      (input)="search.set($any($event.target).value)"
    />
    <div class="max-h-56 overflow-auto" role="group" [attr.aria-label]="label()" [attr.aria-busy]="loading()">
      @if (loading()) {
        <div class="p-2 text-dg-muted">{{ t().loading }}</div>
      } @else {
        <label class="flex items-center gap-2 rounded-dg px-1 py-1 hover:bg-dg-hover">
          <input type="checkbox" [checked]="allShownSelected()" (change)="toggleShown()" />
          <span>{{ t().filterSelectAll }}</span>
        </label>
        @for (v of shown(); track v) {
          <label class="flex items-center gap-2 rounded-dg px-1 py-1 hover:bg-dg-hover">
            <input type="checkbox" [checked]="selected().has(v)" (change)="toggle(v)" />
            <span class="truncate">{{ v === '' ? '(' + t().filterBlank + ')' : v }}</span>
          </label>
        }
      }
    </div>
  `,
})
export class SetFilter {
  private readonly ui = injectGridUi();
  readonly value = input<SetFilterValue | undefined>();
  readonly label = input.required<string>();
  readonly options = input.required<SetFilterOptions>();
  readonly changed = output<SetFilterValue | undefined>();
  protected readonly inputClass = inputClass;
  protected readonly t = computed(() => this.ui.grid.locale);

  protected readonly all = linkedSignal<string[]>(() => {
    const options = this.options();
    return Array.isArray(options) ? options : [];
  });
  protected readonly loading = linkedSignal(() => !Array.isArray(this.options()));
  protected readonly search = signal('');

  constructor() {
    // Angular: requests start only in the browser (effects also run during server rendering).
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    effect((onCleanup) => {
      const options = this.options();
      if (Array.isArray(options)) return;
      let cancelled = false;
      const controller = new AbortController();
      untracked(() => {
        this.loading.set(true);
        Promise.resolve(options(controller.signal)).then(
          (v) => {
            if (!cancelled) {
              this.all.set(v);
              this.loading.set(false);
            }
          },
          () => !cancelled && this.loading.set(false),
        );
      });
      onCleanup(() => {
        cancelled = true;
        controller.abort();
      });
    });
  }

  protected readonly shown = computed(() => {
    const q = toSearchText(this.search().trim());
    const all = this.all();
    return q ? all.filter((v) => toSearchText(v).includes(q)) : all;
  });

  // No filter value means everything is selected.
  protected readonly selected = computed(() => new Set(this.value()?.values ?? this.all()));
  protected readonly allShownSelected = computed(() => {
    const shown = this.shown();
    const selected = this.selected();
    return shown.length > 0 && shown.every((v) => selected.has(v));
  });

  private commit(next: Set<string>): void {
    const all = this.all();
    this.changed.emit(next.size === all.length ? undefined : { kind: 'set', values: all.filter((v) => next.has(v)) });
  }

  protected toggleShown(): void {
    const next = new Set(this.selected());
    const allShown = this.allShownSelected();
    for (const v of this.shown()) {
      if (allShown) next.delete(v);
      else next.add(v);
    }
    this.commit(next);
  }

  protected toggle(v: string): void {
    const next = new Set(this.selected());
    if (next.has(v)) next.delete(v);
    else next.add(v);
    this.commit(next);
  }
}
