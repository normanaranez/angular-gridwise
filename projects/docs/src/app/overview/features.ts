import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Reveal } from './reveal';

const FEATURES: { title: string; items: { to: string; name: string; text: string }[] }[] = [
  {
    title: 'Data',
    items: [
      { to: '/features/virtualization', name: 'Virtualization', text: 'Only visible rows and columns are rendered.' },
      { to: '/features/infinite-scroll', name: 'Infinite scroll', text: 'Load pages from any API, with Angular Query support.' },
      { to: '/features/pagination', name: 'Pagination', text: 'Page buttons and page sizes, for client or server data.' },
      { to: '/features/tree-data', name: 'Tree data', text: 'Folders, org charts and other nested rows.' },
      { to: '/features/export', name: 'Export', text: 'CSV and Excel, with grouped headers.' },
    ],
  },
  {
    title: 'Columns',
    items: [
      { to: '/features/grouped-columns', name: 'Grouped columns', text: 'Nested headers that move as a unit.' },
      { to: '/features/drag-and-drop', name: 'Drag and drop', text: 'Reorder columns; groups stay together.' },
      { to: '/features/pinning', name: 'Pinning', text: 'Freeze columns to either side.' },
      { to: '/features/sidebar', name: 'Columns sidebar', text: 'Show, hide and find columns.' },
    ],
  },
  {
    title: 'Finding rows',
    items: [
      { to: '/features/sorting', name: 'Sorting', text: 'Multi-column, on the client or the server.' },
      { to: '/features/filtering', name: 'Filtering', text: 'Text, number, date and set filters, plus quick search.' },
      { to: '/features/row-selection', name: 'Row selection', text: 'Checkboxes and select-all across pages.' },
      { to: '/features/cell-range', name: 'Cell ranges', text: 'Select cells and copy them like a spreadsheet.' },
    ],
  },
  {
    title: 'Fitting in',
    items: [
      { to: '/theming', name: 'Theming', text: 'Tokens, dark mode, densities and five presets.' },
      { to: '/features/persistence', name: 'Persistence', text: 'Save layouts, with undo and redo.' },
      { to: '/features/i18n-rtl', name: 'i18n and RTL', text: 'Every string translatable; right-to-left layouts.' },
      { to: '/hotkeys', name: 'Keyboard', text: 'Full keyboard use and configurable hotkeys.' },
    ],
  },
];

/** The overview's "What's included" section: every feature page, grouped. */
@Component({
  selector: 'gw-features',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Reveal],
  template: `
    <section class="ov-section" aria-labelledby="included">
      <div class="ov-container">
        <div gwReveal class="max-w-2xl">
          <p class="ov-eyebrow">Features</p>
          <h2 id="included" class="ov-h2 mt-3">What's included</h2>
        </div>
        <div class="ov-features mt-10">
          @for (group of features; track group.title; let n = $index) {
            <div gwReveal [revealDelay]="n">
              <h3>{{ group.title }}</h3>
              <ul>
                @for (item of group.items; track item.to) {
                  <li><a [routerLink]="item.to">{{ item.name }}</a><span>{{ item.text }}</span></li>
                }
              </ul>
            </div>
          }
        </div>
      </div>
    </section>
  `,
})
export class Features {
  protected readonly features = FEATURES;
}
