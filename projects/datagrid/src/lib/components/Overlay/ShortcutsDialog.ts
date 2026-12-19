import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  output,
  PLATFORM_ID,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { injectFormatForDisplay } from '@tanstack/angular-hotkeys';
import type { RowData } from '@tanstack/angular-table';
import type { GridHotkeyAction } from '../../types';
import type { EditingInternal } from '../../features/editing/useCellEditing';
import { resolveHotkeys } from '../../features/hotkeys/useGridHotkeys';
import { injectGridUi } from '../GridContext';
import { Icon } from '../Icons';

/**
 * The "?" dialog listing every keyboard shortcut. Traps focus and restores it on close. The grid renders it while
 * open (React's `open` prop); its host moves into the grid's portal.
 */
@Component({
  selector: 'gw-shortcuts-dialog',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-dg-overlay" (mousedown)="closed.emit()">
      <div
        #dialog
        role="dialog"
        aria-modal="true"
        aria-labelledby="dg-shortcuts-title"
        class="max-h-[80vh] w-[28rem] max-w-[90vw] overflow-auto rounded-dg bg-dg-menu p-4 text-dg-text shadow-dg-menu"
        (mousedown)="$event.stopPropagation()"
        (keydown)="onKeyDown($event)"
      >
        <div class="mb-3 flex items-center justify-between">
          <h2 id="dg-shortcuts-title" class="text-base font-semibold">{{ t().shortcutsTitle }}</h2>
          <button type="button" [attr.aria-label]="t().close" (click)="closed.emit()" class="rounded p-1 hover:bg-dg-hover">
            <svg gwIcon="close"></svg>
          </button>
        </div>
        <table class="w-full text-sm">
          <tbody>
            @for (row of rows(); track row[0]) {
              <tr class="border-b border-dg-border last:border-0">
                <td class="py-1.5 pe-4">{{ row[0] }}</td>
                <td class="py-1.5 text-end">
                  <kbd class="rounded border border-dg-border bg-dg-header px-1.5 py-0.5 font-dg text-xs">{{ row[1] }}</kbd>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class ShortcutsDialog<TData extends RowData = RowData> {
  private readonly ui = injectGridUi<TData>();
  readonly closed = output<void>();
  private readonly format = injectFormatForDisplay();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly dialog = viewChild<ElementRef<HTMLElement>>('dialog');
  protected readonly t = computed(() => this.ui.grid.locale);

  protected readonly rows = computed(() => {
    const { grid } = this.ui;
    const props = this.ui.props();
    const t = this.t();
    const format = (k: string) => this.format(k as Parameters<typeof this.format>[0]);
    const bindings = resolveHotkeys(props.hotkeys);
    const rows: [string, string][] = [
      [t.shortcutLabels.navigate ?? '', '↑ ↓ ← → · Home · End · PgUp · PgDn'],
      [t.shortcutLabels.extend ?? '', `${format('Shift')} + ↑ ↓ ← →`],
      [t.shortcutLabels.sortHeader ?? '', format('Enter')],
      [t.shortcutLabels.multiSort ?? '', format('Shift+Enter')],
    ];
    const editable = (grid.editing as EditingInternal<TData>).hasEditableColumns;
    if (editable) {
      rows.push(
        [t.shortcutLabels.edit ?? '', `${format('Enter')} · F2`],
        [t.shortcutLabels.cancelEdit ?? '', format('Escape')],
        [t.shortcutLabels.nextCell ?? '', format('Tab')],
      );
    }
    for (const [action, hotkey] of Object.entries(bindings)) {
      // Paste and clear only do something when a column is editable.
      if (!editable && (action === 'paste' || action === 'clearCells')) continue;
      if (action === 'fillDown' && !(editable && props.fillHandle)) continue;
      if (hotkey) rows.push([t.shortcutLabels[action as GridHotkeyAction] ?? action, format(hotkey)]);
    }
    return rows;
  });

  constructor() {
    // The portal: render inside the grid root so theme variables apply.
    effect(() => {
      const portal = this.ui.portal();
      if (portal && this.host.parentElement !== portal) portal.appendChild(this.host);
    });
    const destroyRef = inject(DestroyRef);
    // Angular detaches only a destroyed view's root nodes; once moved, the host is no longer under them.
    destroyRef.onDestroy(() => this.host.remove());
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const previous = document.activeElement as HTMLElement | null;
    afterNextRender(() => this.firstButton()?.focus());
    destroyRef.onDestroy(() => previous?.focus());
  }

  private firstButton(): HTMLElement | null | undefined {
    return this.dialog()?.nativeElement.querySelector<HTMLElement>('button');
  }

  protected onKeyDown(e: KeyboardEvent): void {
    e.stopPropagation();
    if (e.key === 'Escape') this.closed.emit();
    if (e.key === 'Tab') {
      e.preventDefault();
      this.firstButton()?.focus();
    }
  }
}
