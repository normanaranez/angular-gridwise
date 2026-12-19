import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { Example } from '../examples/example';

const TABS = [
  {
    id: 'everything',
    label: 'Everything',
    example: 'KitchenSink',
    title: 'Everything on',
    features: [
      'Row grouping',
      'Group panel',
      'Grouped columns',
      'Group and footer totals',
      'Pinned rows',
      'Cell editing',
      'Fill handle',
      'Cell ranges',
      'Row selection',
      'Set and floating filters',
      'Cell menu',
      'Column pinning',
      'Toolbar',
      'Sidebar',
      'Saved views',
    ],
  },
  {
    id: 'custom',
    label: 'Custom',
    example: 'TourCustom',
    title: 'Custom controls',
    features: ['Your own toolbar', 'No built-in toolbar', 'Sidebar without buttons', 'Grid methods', 'Undo and redo', 'Export'],
  },
  { id: 'tree', label: 'Tree data', example: 'TourTree', title: 'Tree data', features: ['Tree data', 'Row drag', 'Folder totals', 'Row selection'] },
  { id: 'detail', label: 'Master-detail', example: 'MasterDetail', title: 'Master-detail', features: ['Detail panels', 'Nested grids', 'Keyboard into panels'] },
  {
    id: 'server',
    label: 'Server data',
    example: 'KitchenSinkServer',
    title: 'Server data',
    features: ['Infinite scroll', 'Server sorting and filtering', 'Server set-filter options', 'Export all rows'],
  },
] as const;

type TabId = (typeof TABS)[number]['id'];
let nextId = 0;

/** The overview's live demo: one tab per grid, so every feature is a click away. Only the open tab is mounted. */
@Component({
  selector: 'gw-feature-tour',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Example],
  host: { 'data-feature-tour': '', class: 'mt-10 block' },
  template: `
    <div role="tablist" aria-label="Feature tour" class="flex flex-wrap gap-1 rounded-[var(--radius-control)] border border-line bg-surface p-1 sm:inline-flex">
      @for (t of tabs; track t.id; let i = $index) {
        <button
          role="tab"
          type="button"
          [id]="uid + '-tab-' + t.id"
          [attr.aria-selected]="active() === t.id"
          [attr.aria-controls]="uid + '-panel'"
          [tabIndex]="active() === t.id ? 0 : -1"
          (click)="active.set(t.id)"
          (keydown)="onKeyDown($event, i)"
          [class]="'rounded-md px-4 py-1.5 text-sm font-medium transition-colors ' + (active() === t.id ? 'bg-gw-blue-600 text-white' : 'text-fg-muted hover:text-heading')"
        >{{ t.label }}</button>
      }
    </div>
    <!-- Keyed by the tab, so switching tabs mounts a fresh grid instead of reusing the last one's state. -->
    @for (t of [current()]; track t.id) {
      <div role="tabpanel" [id]="uid + '-panel'" [attr.aria-labelledby]="uid + '-tab-' + t.id">
        <ul aria-label="Features in this grid" class="mt-4 flex flex-wrap gap-1.5">
          @for (f of t.features; track f) {
            <li class="rounded-full border border-line px-2.5 py-0.5 text-xs text-fg-muted">{{ f }}</li>
          }
        </ul>
        <gw-example [name]="t.example" [title]="t.title" />
      </div>
    }
  `,
})
export class FeatureTour {
  protected readonly tabs = TABS;
  protected readonly uid = `gw-tour-${nextId++}`;
  protected readonly active = signal<TabId>('everything');
  protected readonly current = computed(() => TABS.find((t) => t.id === this.active())!);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected onKeyDown(e: KeyboardEvent, i: number): void {
    const last = TABS.length - 1;
    const to =
      e.key === 'ArrowRight' ? (i + 1) % TABS.length : e.key === 'ArrowLeft' ? (i + last) % TABS.length : e.key === 'Home' ? 0 : e.key === 'End' ? last : -1;
    if (to < 0) return;
    e.preventDefault();
    this.active.set(TABS[to]!.id);
    this.host.nativeElement.querySelectorAll<HTMLButtonElement>('[role="tab"]')[to]?.focus();
  }
}
