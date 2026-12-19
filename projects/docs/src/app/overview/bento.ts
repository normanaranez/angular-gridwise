import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CodeBlock } from '../examples/code-block';
import { LazyMount } from './lazy-mount';
import { FilterDemo, GroupingDemo, RangeDemo, ThemeDemo, VirtualDemo } from './mini-demos';
import { Reveal } from './reveal';

type IconName = 'rows' | 'filter' | 'palette' | 'ts' | 'bolt' | 'a11y' | 'group' | 'copy';

/** A bento card: icon, title (a link when `to` is set), text, and an optional `[demo]` below. */
@Component({
  // An <article>, as React's card is; the selector rule expects element selectors.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'article[gwBentoCard]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  hostDirectives: [{ directive: Reveal, inputs: ['revealDelay: delay'] }],
  host: { class: 'ov-card' },
  template: `
    <div class="ov-card-body">
      <span class="ov-icon">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          @switch (icon()) {
            @case ('rows') {<svg:path d="M4 6h16M4 12h16M4 18h10" />}
            @case ('filter') {<svg:path d="M4 5h16l-6 7v6l-4 2v-8z" />}
            @case ('palette') {
              <svg:path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.6 0-1.2-1-1.4-1-2.4s.8-1.5 1.8-1.5H17a4 4 0 0 0 4-4c0-4.7-4-8.5-9-8.5z" />
              <svg:circle cx="7.5" cy="11" r="1" /><svg:circle cx="10.5" cy="7" r="1" /><svg:circle cx="15" cy="7.5" r="1" />
            }
            @case ('ts') {
              <svg:rect x="3" y="3" width="18" height="18" rx="3" />
              <svg:path d="M8 11h5M10.5 11v6M18 11.5c-.5-.6-1.2-.8-2-.6-1 .3-1.2 1.6-.3 2l1.4.6c.9.4.7 1.8-.4 2-.8.2-1.6-.1-2.1-.7" />
            }
            @case ('bolt') {<svg:path d="M13 3 5 14h6l-1 7 8-11h-6z" />}
            @case ('a11y') {<svg:circle cx="12" cy="4.5" r="1.5" /><svg:path d="M5 8.5 12 10l7-1.5M12 10v4m0 0-3 6m3-6 3 6" />}
            @case ('group') {<svg:path d="M4 5h6M4 5v14M4 12h6M4 19h6M14 5h6M14 12h6M14 19h6" />}
            @case ('copy') {
              <svg:rect x="8" y="8" width="12" height="12" rx="2" /><svg:path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
            }
          }
        </svg>
      </span>
      <h3>
        @if (to(); as to) {
          <a [routerLink]="to" class="hover:text-link">{{ title() }}</a>
        } @else {
          {{ title() }}
        }
      </h3>
      <div class="mt-1.5 text-[0.925rem] leading-relaxed text-fg-muted"><ng-content /></div>
    </div>
    <ng-content select="[demo]" />
  `,
})
export class BentoCard {
  readonly icon = input.required<IconName>();
  readonly title = input.required<string>();
  readonly to = input<string>();
}

const KEYS = ['↑', '↓', '←', '→', 'Enter', 'Space', 'Ctrl C'];

@Component({
  selector: 'gw-key-caps',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-wrap gap-1.5', 'aria-hidden': 'true' },
  template: `
    @for (k of keys; track k; let n = $index) {
      <kbd [class]="'ov-kbd transition-all' + (n === active() ? ' is-active' : '')">{{ k }}</kbd>
    }
  `,
})
export class KeyCaps {
  protected readonly keys = KEYS;
  protected readonly active = signal(0);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      const id = setInterval(() => this.active.update((a) => (a + 1) % KEYS.length), 900);
      destroyRef.onDestroy(() => clearInterval(id));
    });
  }
}

const TS_SNIPPET = `const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'Name' },
  { accessorKey: 'salary', header: 'Salary',
    meta: { dataType: 'number', aggregation: 'sum' } },
];

readonly grid = viewChild.required<DataGrid<Person>>(DataGrid);
const picked = this.grid().getSelectedRows(); // Person[]`;

// Measured by \`pnpm size\` (size-limit, minified and brotli-compressed) on 2026-12-19.
const TOTAL_KB = 138;
const SIZES = [
  { label: 'Every feature', kb: 138.1 },
  { label: 'Headless core', kb: 49.3 },
  { label: 'Stylesheet', kb: 4.0 },
];

@Component({
  selector: 'gw-bento',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BentoCard, KeyCaps, CodeBlock, LazyMount, Reveal, FilterDemo, GroupingDemo, RangeDemo, ThemeDemo, VirtualDemo],
  template: `
    <section class="ov-section" aria-labelledby="why">
      <div class="ov-container">
        <div gwReveal class="mx-auto max-w-2xl text-center">
          <p class="ov-eyebrow">Why GridWise</p>
          <h2 id="why" class="ov-h2 mt-3">Everything a data-heavy app needs, <span class="gw-gradient-text">already wired up</span></h2>
          <p class="ov-lead mt-4">Each card below is a live grid. Click, sort, filter and scroll them.</p>
        </div>

        <div class="ov-bento mt-14">
          <article gwBentoCard icon="rows" title="100,000 rows, smooth" to="/features/virtualization" [delay]="0" class="lg:col-span-4 lg:row-span-2">
            Rows and columns are virtualized with TanStack Virtual, so only what's on screen is in the DOM, however much data you load.
            <div demo class="ov-card-demo">
              <gw-lazy-mount [height]="430" label="virtualized grid"><ng-template><gw-ov-virtual-demo /></ng-template></gw-lazy-mount>
            </div>
          </article>

          <article gwBentoCard icon="bolt" title="Small for what it does" [delay]="1" class="lg:col-span-2">
            <p class="ov-stat mt-3">{{ total }}<span class="text-2xl"> kB</span></p>
            <ul class="mt-5 space-y-3">
              @for (s of sizes; track s.label) {
                <li>
                  <div class="mb-1 flex justify-between text-xs">
                    <span>{{ s.label }}</span>
                    <span class="font-semibold text-heading tabular-nums">{{ s.kb.toFixed(1) }} kB</span>
                  </div>
                  <div class="ov-bar"><span [style.width.%]="bar(s.kb)"></span></div>
                </li>
              }
            </ul>
            <p class="mt-4 text-xs">Minified and brotli-compressed, Angular excluded. Checked by size-limit on every push.</p>
          </article>

          <article gwBentoCard icon="a11y" title="Keyboard and screen reader first" to="/hotkeys" [delay]="2" class="lg:col-span-2">
            <p>
              ARIA <code class="font-mono text-xs">grid</code> and <code class="font-mono text-xs">treegrid</code> roles, full keyboard
              navigation, configurable hotkeys, right-to-left layouts and axe checks in CI.
            </p>
            <gw-key-caps class="mt-4" />
          </article>

          <article gwBentoCard icon="filter" title="Sort and filter anything" to="/features/filtering" [delay]="0" class="lg:col-span-2">
            Multi-column sort, text, number, date and set filters, floating filters and quick search.
            <div demo class="ov-card-demo">
              <gw-lazy-mount [height]="240" label="filterable grid"><ng-template><gw-ov-filter-demo /></ng-template></gw-lazy-mount>
            </div>
          </article>

          <article gwBentoCard icon="group" title="Group and total" to="/advanced/row-grouping" [delay]="1" class="lg:col-span-2">
            Group rows by any column, on the client or the server, with sums, averages and counts.
            <div demo class="ov-card-demo">
              <gw-lazy-mount [height]="240" label="grouped grid"><ng-template><gw-ov-grouping-demo /></ng-template></gw-lazy-mount>
            </div>
          </article>

          <article gwBentoCard icon="copy" title="Copy like a spreadsheet" to="/features/cell-range" [delay]="2" class="lg:col-span-2">
            Drag across cells and press <kbd class="font-mono text-xs">Ctrl C</kbd>. Export CSV or Excel from the toolbar.
            <div demo class="ov-card-demo">
              <gw-lazy-mount [height]="240" label="cell range grid"><ng-template><gw-ov-range-demo /></ng-template></gw-lazy-mount>
            </div>
          </article>

          <article gwBentoCard icon="palette" title="Make it yours" to="/theming" [delay]="0" class="lg:col-span-3">
            Design tokens, dark mode, three densities and presets for Material, Ant Design, Bootstrap, Chakra and shadcn/ui.
            <div demo class="ov-card-demo">
              <gw-lazy-mount [height]="250" label="themed grid"><ng-template><gw-ov-theme-demo /></ng-template></gw-lazy-mount>
            </div>
          </article>

          <article gwBentoCard icon="ts" title="Typed end to end" to="/api/props" [delay]="1" class="lg:col-span-3">
            Columns, rows, outputs and the grid's methods all carry your row type, from the first column to the last selected row.
            <div demo class="ov-card-demo"><gw-code-block [code]="snippet" /></div>
          </article>
        </div>
      </div>
    </section>
  `,
})
export class Bento {
  protected readonly snippet = TS_SNIPPET;
  protected readonly total = TOTAL_KB;
  protected readonly sizes = SIZES;
  protected bar(kb: number): number {
    return Math.max(3, (kb / TOTAL_KB) * 100);
  }
}
