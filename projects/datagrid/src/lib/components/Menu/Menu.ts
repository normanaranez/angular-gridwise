import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Icon, type IconName } from '../Icons';
import { Popover } from './Popover';

export interface MenuEntry {
  id: string;
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  /** Display string for the shortcut, e.g. `⌘⇧L`. */
  shortcut?: string;
  separatorBefore?: boolean;
  /** Angular: one of the grid's icons by name (React takes an element). */
  icon?: IconName;
  checked?: boolean;
}

/** Moves focus between menu items with the arrow, Home and End keys. */
export function onMenuKeyDown(e: KeyboardEvent): void {
  const items = Array.from((e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])'));
  const i = items.indexOf(document.activeElement as HTMLElement);
  let next: HTMLElement | undefined;
  if (e.key === 'ArrowDown') next = items[(i + 1) % items.length];
  else if (e.key === 'ArrowUp') next = items[(i - 1 + items.length) % items.length];
  else if (e.key === 'Home') next = items[0];
  else if (e.key === 'End') next = items[items.length - 1];
  if (next) {
    e.preventDefault();
    next.focus();
  }
}

@Component({
  selector: 'gw-menu-list',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div role="none" (keydown)="onKeyDown($event)" [attr.aria-label]="label()" class="flex flex-col">
      @for (item of items(); track item.id) {
        <div role="none">
          @if (item.separatorBefore) {
            <div role="separator" class="my-1 h-px bg-dg-border"></div>
          }
          <button
            type="button"
            [attr.role]="item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'"
            [attr.aria-checked]="item.checked ?? null"
            [attr.aria-disabled]="item.disabled || null"
            [disabled]="!!item.disabled"
            (click)="select(item)"
            class="flex w-full items-center gap-2 rounded-dg px-2 py-1.5 text-start hover:bg-dg-hover focus-visible:bg-dg-hover disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span class="flex w-4 justify-center text-dg-muted">@if (item.icon) {<svg [gwIcon]="item.icon"></svg>}</span>
            <span class="flex-1 whitespace-nowrap">{{ item.label }}</span>
            @if (item.shortcut) {
              <kbd class="ms-4 font-dg text-xs text-dg-muted">{{ item.shortcut }}</kbd>
            }
          </button>
        </div>
      }
    </div>
  `,
})
export class MenuList {
  readonly items = input.required<MenuEntry[]>();
  readonly label = input.required<string>();
  readonly closed = output<void>();
  protected readonly onKeyDown = onMenuKeyDown;

  protected select(item: MenuEntry): void {
    item.onSelect();
    this.closed.emit();
  }
}

@Component({
  selector: 'gw-menu',
  imports: [Popover, MenuList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <gw-popover [open]="open()" [anchor]="anchor()" [container]="container()" (closed)="closed.emit()" [role]="'menu'" [label]="label()" [placement]="placement()">
      <gw-menu-list [items]="items()" [label]="label()" (closed)="closed.emit()" />
    </gw-popover>
  `,
})
export class Menu {
  readonly open = input.required<boolean>();
  readonly anchor = input.required<HTMLElement | null | undefined>();
  readonly container = input<HTMLElement | null>();
  readonly items = input.required<MenuEntry[]>();
  readonly label = input.required<string>();
  readonly placement = input<'bottom-start' | 'bottom-end'>('bottom-start');
  readonly closed = output<void>();
}
