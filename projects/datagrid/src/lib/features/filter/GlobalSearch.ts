import { ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, input, linkedSignal, untracked, viewChild } from '@angular/core';
import { injectDebouncer } from '@tanstack/angular-pacer';
import { injectGridUi } from '../../components/GridContext';
import { Icon } from '../../components/Icons';

/** Quick search across all columns, debounced so typing doesn't refilter on every key. */
@Component({
  selector: 'gw-global-search',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative flex items-center' },
  template: `
    <svg gwIcon="search" class="pointer-events-none absolute start-2 text-dg-muted"></svg>
    <input
      #input
      type="search"
      role="searchbox"
      [attr.aria-label]="ui.grid.locale.search"
      [placeholder]="ui.grid.locale.searchPlaceholder"
      [value]="text()"
      (input)="onInput($any($event.target).value)"
      (keydown)="onKeyDown($event)"
      class="h-8 w-56 rounded-dg border border-dg-input-border bg-dg-input ps-7 pe-7 text-dg-text outline-none placeholder:text-dg-muted focus-visible:border-dg-accent [&::-webkit-search-cancel-button]:hidden"
    />
    @if (text()) {
      <button
        type="button"
        [attr.aria-label]="ui.grid.locale.clearSearch"
        (click)="clear(); inputEl()?.nativeElement?.focus()"
        class="absolute end-1.5 rounded p-0.5 text-dg-muted hover:bg-dg-hover"
      >
        <svg gwIcon="close"></svg>
      </button>
    }
  `,
})
export class GlobalSearch {
  protected readonly ui = injectGridUi();
  readonly wait = input(250);
  protected readonly inputEl = viewChild<ElementRef<HTMLInputElement>>('input');
  // Follows the committed search (ref.setSearch, a reset, a view) and the user's typing.
  protected readonly text = linkedSignal(() => this.ui.grid.config.globalFilter ?? '');
  // The latest text the user wants; a debounced commit for older text is dropped,
  // so clearing with Escape isn't undone by a commit still waiting from typing.
  private latest = '';

  private readonly commit = injectDebouncer(
    (v: string) => {
      if (v === this.latest) untracked(() => this.ui.grid.actions.setGlobalFilter(v));
    },
    // The wait is read once, like React's first render.
    { wait: untracked(this.wait) },
  );

  constructor() {
    effect(() => {
      this.latest = this.ui.grid.config.globalFilter ?? '';
    });
    // The grid's focusSearch shortcut focuses this box.
    effect(() => {
      const el = this.inputEl()?.nativeElement;
      untracked(() => this.ui.searchEl.set(el));
    });
    inject(DestroyRef).onDestroy(() => this.ui.searchEl.set(undefined));
  }

  protected onInput(v: string): void {
    this.latest = v;
    this.text.set(v);
    this.commit.maybeExecute(v);
  }

  protected onKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape' && this.text()) {
      e.stopPropagation();
      this.clear();
    }
  }

  protected clear(): void {
    this.latest = '';
    this.text.set('');
    // Angular: typing and clearing before a render leaves the binding's last value ('') unchanged, so it would not
    // write the DOM; clear the box itself.
    const el = this.inputEl()?.nativeElement;
    if (el) el.value = '';
    untracked(() => this.ui.grid.actions.setGlobalFilter(''));
  }
}
