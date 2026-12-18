import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, ElementRef, output, signal, untracked, viewChild } from '@angular/core';
import { injectGridUi } from '../GridContext';
import { Icon } from '../Icons';
import { inputClass } from '../../features/filter/filters/shared';

// The same small, muted icon buttons as the header cells' filter and menu buttons.
const iconBtn = 'rounded p-1 text-dg-muted hover:bg-dg-bg hover:text-dg-text';
// The same text buttons as the Columns panel's "Reset columns".
const textBtn = 'shrink-0 rounded-dg px-2 py-1 text-xs text-dg-accent hover:bg-dg-hover';

/** Saved views: switch, save, save as new, rename, duplicate, delete and set default. */
@Component({
  selector: 'gw-views-panel',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div class="flex flex-col gap-2 p-2">
      <ul class="flex flex-col" [attr.aria-label]="t().views">
        @if (views().state.views.length === 0) {
          <li class="px-2 py-3 text-center text-xs text-dg-muted">{{ t().noView }}</li>
        }
        @for (v of views().state.views; track v.id) {
          @let isActive = v.id === views().state.activeViewId;
          @let isDefault = v.id === views().state.defaultViewId;
          <li class="group/view flex items-center gap-1.5 rounded-dg px-1.5 py-1 hover:bg-dg-hover focus-within:bg-dg-hover">
            <span aria-hidden="true" class="flex w-4 shrink-0 justify-center text-dg-accent">
              @if (isActive) {
                <svg gwIcon="check"></svg>
              }
            </span>
            @if (renaming() === v.id) {
              <form class="min-w-0 flex-1" (submit)="$event.preventDefault(); submitRename(v.id)">
                <input
                  #renameInput
                  [class]="inputClass"
                  [attr.aria-label]="t().renameView + ' ' + v.name"
                  [value]="renameText()"
                  (input)="renameText.set($any($event.target).value)"
                  (keydown)="onRenameKey($event)"
                  (blur)="renameInput.form?.requestSubmit()"
                />
              </form>
            } @else {
              <button
                type="button"
                [attr.aria-current]="isActive || null"
                [class]="'flex min-w-0 flex-1 items-center gap-1.5 py-0.5 text-start ' + (isActive ? 'font-semibold' : '')"
                (click)="apply(v.id)"
              >
                <span class="truncate">{{ v.name }}</span>
                @if (isActive && views().modified) {
                  <span class="size-2 shrink-0 rounded-full bg-dg-accent" role="img" [attr.aria-label]="t().viewModified" [title]="t().viewModified"></span>
                }
                @if (isDefault) {
                  <span class="flex shrink-0 items-center gap-0.5 text-xs font-normal text-dg-muted">
                    <svg gwIcon="star" [width]="10" [height]="10" fill="currentColor"></svg>
                    {{ t().defaultView }}
                  </span>
                }
                @if (v.readOnly) {
                  <span class="shrink-0 text-xs font-normal text-dg-muted">{{ t().builtIn }}</span>
                }
              </button>
              <span
                [class]="
                  'flex shrink-0 items-center opacity-0 group-hover/view:opacity-100 group-focus-within/view:opacity-100 [@media(hover:none)]:opacity-100 ' +
                  (armed() === v.id ? 'opacity-100' : '')
                "
              >
                @if (!v.readOnly) {
                  <button type="button" [class]="iconBtn" [attr.aria-label]="t().renameView + ' ' + v.name" [title]="t().renameView" (click)="startRename(v.id, v.name)">
                    <svg gwIcon="pencil"></svg>
                  </button>
                }
                <button type="button" [class]="iconBtn" [attr.aria-label]="t().duplicateView + ' ' + v.name" [title]="t().duplicateView" (click)="duplicate(v.id)">
                  <svg gwIcon="copy"></svg>
                </button>
                <button
                  type="button"
                  [class]="iconBtn"
                  [attr.aria-label]="t().setDefaultView + ' ' + v.name"
                  [attr.aria-pressed]="isDefault"
                  [title]="t().setDefaultView"
                  (click)="setDefault(isDefault ? null : v.id)"
                >
                  <svg gwIcon="star" [attr.fill]="isDefault ? 'currentColor' : 'none'"></svg>
                </button>
                @if (!v.readOnly) {
                  <button
                    type="button"
                    [class]="armed() === v.id ? 'rounded px-1.5 py-0.5 text-xs font-medium text-dg-danger hover:bg-dg-bg' : iconBtn + ' hover:text-dg-danger'"
                    [attr.aria-label]="t().deleteView + ' ' + v.name"
                    [title]="t().deleteView"
                    (blur)="armed.set(null)"
                    (click)="remove(v.id)"
                  >
                    @if (armed() === v.id) {<ng-container>{{ t().deleteView }}</ng-container>} @else {
                      <svg gwIcon="trash"></svg>
                    }
                  </button>
                }
              </span>
            }
          </li>
        }
      </ul>
      @if (views().activeView; as active) {
        @if (!active.readOnly && views().modified) {
          <div class="flex items-center gap-2 border-t border-dg-border ps-2 pt-2">
            <span class="min-w-0 flex-1 truncate text-xs text-dg-muted">{{ t().viewModified }}</span>
            <button type="button" [class]="textBtn" (click)="saveActive()">{{ t().saveView }} “{{ active.name }}”</button>
          </div>
        }
      }
      <form class="flex gap-1 border-t border-dg-border pt-2" (submit)="$event.preventDefault(); saveAsNew(nameInput)">
        <input #nameInput [class]="inputClass" [attr.aria-label]="t().viewName" [placeholder]="t().newViewName" [value]="newName()" (input)="newName.set($any($event.target).value)" />
        <button type="submit" [class]="textBtn">{{ t().saveAsNewView }}</button>
      </form>
    </div>
  `,
})
export class ViewsPanel {
  private readonly ui = injectGridUi();
  /** After a view is applied (the toolbar's popover closes). */
  readonly applied = output<void>();
  protected readonly iconBtn = iconBtn;
  protected readonly textBtn = textBtn;
  protected readonly inputClass = inputClass;
  protected readonly t = computed(() => this.ui.grid.locale);
  protected readonly views = computed(() => this.ui.grid.views);
  protected readonly newName = signal('');
  protected readonly renaming = signal<string | null>(null);
  protected readonly renameText = signal('');
  // Delete takes a second click: the first one arms the button.
  protected readonly armed = signal<string | null>(null);
  private readonly renameInput = viewChild<ElementRef<HTMLInputElement>>('renameInput');

  constructor() {
    // React's autoFocus on the rename box.
    afterRenderEffect(() => this.renameInput()?.nativeElement.focus());
  }

  private get api() {
    return untracked(this.views);
  }

  protected apply(id: string): void {
    untracked(() => this.api.apply(id));
    this.applied.emit();
  }
  protected duplicate(id: string): void {
    untracked(() => this.api.duplicate(id));
  }
  protected setDefault(id: string | null): void {
    untracked(() => this.api.setDefault(id));
  }
  protected saveActive(): void {
    untracked(() => this.api.saveActive());
  }
  protected remove(id: string): void {
    if (this.armed() === id) {
      untracked(() => this.api.remove(id));
      this.armed.set(null);
    } else this.armed.set(id);
  }
  protected startRename(id: string, name: string): void {
    this.renaming.set(id);
    this.renameText.set(name);
  }
  protected submitRename(id: string): void {
    // A blur after Escape or Enter already closed the editor.
    if (this.renaming() !== id) return;
    const text = this.renameText().trim();
    if (text) untracked(() => this.api.rename(id, text));
    this.renaming.set(null);
  }
  protected onRenameKey(e: KeyboardEvent): void {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    this.renaming.set(null);
  }
  protected saveAsNew(input: HTMLInputElement): void {
    const name = this.newName().trim() || this.t().newViewName;
    untracked(() => this.api.saveAsNew(name));
    this.newName.set('');
    // Angular: the binding skips '' → '' when no render ran since typing (see CLAUDE.md); clear the box itself.
    input.value = '';
  }
}
