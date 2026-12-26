import { afterNextRender, ChangeDetectionStrategy, Component, type ElementRef, input, output, untracked, viewChild } from '@angular/core';
import type { OnInit } from '@angular/core';
import { injectGridUi } from '../GridContext';

/** Text box in place of a header's title. Enter or leaving it saves, Escape cancels, an empty name restores the original. */
@Component({
  selector: 'gw-rename-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  // The header sorts on click, drags on press and has its own context menu.
  template: `
    <input
      #el
      type="text"
      [value]="label"
      [attr.aria-label]="ui.grid.locale.columnName(label)"
      class="w-full min-w-0 cursor-text rounded border border-dg-accent bg-dg-bg px-1 py-0.5 text-dg-text outline-none select-text"
      style="font: inherit"
      (click)="$event.stopPropagation()"
      (pointerdown)="$event.stopPropagation()"
      (mousedown)="$event.stopPropagation()"
      (touchstart)="$event.stopPropagation()"
      (contextmenu)="$event.stopPropagation()"
      (keydown)="onKeyDown($event)"
      (blur)="finish(true, false)"
    />
  `,
})
export class RenameInput implements OnInit {
  protected readonly ui = injectGridUi();
  readonly columnId = input.required<string>();
  readonly closed = output<void>();
  protected label = '';
  private readonly el = viewChild.required<ElementRef<HTMLInputElement>>('el');
  private done = false;

  constructor() {
    // After the render: a closing menu gives focus back to its button first, which would blur the text box.
    afterNextRender(() => {
      const el = this.el().nativeElement;
      el.focus();
      el.select();
    });
  }

  ngOnInit(): void {
    this.label = this.ui.grid.getLabel(this.columnId());
  }

  protected onKeyDown(e: KeyboardEvent): void {
    e.stopPropagation();
    // Enter that picks an IME suggestion belongs to the text.
    if (e.isComposing) return;
    if (e.key !== 'Enter' && e.key !== 'Escape') return;
    e.preventDefault();
    this.finish(e.key === 'Enter', true);
  }

  protected finish(save: boolean, refocus: boolean): void {
    if (this.done) return;
    this.done = true;
    // Untracked: a header scrolled out of view blurs the box while its view is being removed.
    untracked(() => {
      const el = this.el().nativeElement;
      if (save) this.ui.grid.actions.renameColumn(this.columnId(), el.value);
      if (refocus) el.closest<HTMLElement>('[role="columnheader"]')?.focus();
      this.closed.emit();
    });
  }
}
