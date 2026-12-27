import { isPlatformBrowser } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import { GRID_UI } from '../GridContext';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * A positioned popover that traps Tab focus, closes on Escape or outside
 * click, and returns focus to its anchor when it closes.
 *
 * Angular: React's `createPortal(…, container)` is this component's host element moving into `container` (the grid's
 * portal, by default) while it is open; Angular removes it from there when the popover is destroyed. Its content is
 * projected.
 */
@Component({
  selector: 'gw-popover',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    @if (open() && target()) {
      <div
        #panel
        [attr.role]="role()"
        [attr.aria-label]="label()"
        [attr.aria-modal]="role() === 'dialog' ? false : null"
        tabindex="-1"
        (keydown)="onKeyDown($event)"
        (click)="$event.stopPropagation()"
        (pointerdown)="$event.stopPropagation()"
        (mousedown)="$event.stopPropagation()"
        (dblclick)="$event.stopPropagation()"
        [class]="'fixed z-50 min-w-48 rounded-dg bg-dg-menu p-1 text-dg-text shadow-dg-menu outline-none ' + menuClass() + ' ' + (className() ?? '')"
        [style.top.px]="pos()?.top ?? -9999"
        [style.left.px]="pos()?.left ?? -9999"
      >
        <ng-content />
      </div>
    }
  `,
})
export class Popover {
  readonly open = input.required<boolean>();
  readonly anchor = input.required<HTMLElement | null | undefined>();
  /** Element to render into; must be inside the grid root so theme variables apply. Defaults to the grid's portal. */
  readonly container = input<HTMLElement | null>();
  readonly className = input<string>();
  readonly role = input<'dialog' | 'menu'>('dialog');
  readonly label = input.required<string>();
  readonly placement = input<'bottom-start' | 'bottom-end'>('bottom-start');
  /** Focus the first focusable child on open (default true). */
  readonly autoFocus = input(true);
  readonly closed = output<void>();

  private readonly ui = inject(GRID_UI, { optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly panel = viewChild<ElementRef<HTMLDivElement>>('panel');
  // Every grid menu goes through here, so `classNames.menu` applies to all of them.
  protected readonly menuClass = computed(() => this.ui?.classNames().menu ?? '');
  protected readonly target = computed(() => this.container() ?? this.ui?.portal() ?? null);
  protected readonly pos = signal<{ top: number; left: number } | null>(null);

  constructor() {
    // The portal: the host follows its target while open.
    effect(() => {
      const target = this.target();
      if (this.open() && target && this.host.parentElement !== target) target.appendChild(this.host);
    });
    // Angular detaches only a destroyed view's root nodes; once moved, the host is no longer under them.
    inject(DestroyRef).onDestroy(() => this.host.remove());
    if (!this.browser) return;

    afterRenderEffect((onCleanup) => {
      const anchor = this.anchor();
      const placement = this.placement();
      if (!this.open() || !anchor) return;
      let above = false;
      const place = () => {
        const r = anchor.getBoundingClientRect();
        const el = this.panel()?.nativeElement;
        const w = el?.offsetWidth ?? 220;
        const h = el?.offsetHeight ?? 200;
        const rtl = getComputedStyle(anchor).direction === 'rtl';
        const alignEnd = placement === 'bottom-end' ? !rtl : rtl;
        let left = alignEnd ? r.right - w : r.left;
        let top = r.bottom + 4;
        left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
        // Keep the side while the popover fits there, so it doesn't jump when its content changes.
        if (above ? r.top - h - 4 < 8 : top + h > window.innerHeight - 8) above = top + h > window.innerHeight - 8;
        if (above) top = Math.max(8, r.top - h - 4);
        this.pos.set({ top, left });
      };
      place();
      const raf = requestAnimationFrame(() => {
        // Its real size is known now: choose the side again.
        above = false;
        place();
      });
      // The content can grow while it is open (a second filter condition).
      const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(place);
      const panel = this.panel()?.nativeElement;
      if (panel) resize?.observe(panel);
      window.addEventListener('resize', place);
      window.addEventListener('scroll', place, true);
      onCleanup(() => {
        cancelAnimationFrame(raf);
        resize?.disconnect();
        window.removeEventListener('resize', place);
        window.removeEventListener('scroll', place, true);
      });
    });

    // Focus in on open, back to the anchor on close (or when the popover is destroyed).
    afterRenderEffect((onCleanup) => {
      const anchor = this.anchor();
      if (!this.open()) return;
      const previous = (document.activeElement as HTMLElement | null) ?? anchor;
      const restore = () => (anchor ?? previous)?.focus?.();
      if (this.autoFocus()) {
        const focusIn = () => {
          const el = this.panel()?.nativeElement;
          (el?.querySelector<HTMLElement>(FOCUSABLE) ?? el)?.focus();
        };
        // Focus now, so a key pressed straight after opening (Escape) reaches the
        // popover, and again next frame to win over the grid's own rAF cell focus.
        focusIn();
        const id = requestAnimationFrame(focusIn);
        onCleanup(() => {
          cancelAnimationFrame(id);
          restore();
        });
        return;
      }
      onCleanup(restore);
    });

    effect((onCleanup) => {
      const anchor = this.anchor();
      if (!this.open()) return;
      const onDown = (e: PointerEvent) => {
        const t = e.target as Node;
        if (this.panel()?.nativeElement.contains(t) || anchor?.contains(t)) return;
        this.closed.emit();
      };
      document.addEventListener('pointerdown', onDown, true);
      onCleanup(() => document.removeEventListener('pointerdown', onDown, true));
    });
  }

  protected onKeyDown(e: KeyboardEvent): void {
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      this.closed.emit();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = Array.from(this.panel()?.nativeElement.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    if (items.length === 0) return;
    const first = items[0] as HTMLElement;
    const last = items[items.length - 1] as HTMLElement;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
}
