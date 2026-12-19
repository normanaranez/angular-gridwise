import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { flexRenderComponent } from '@tanstack/angular-table';
import { DataGrid, type GridColumnDef, type ThemeOverrides } from '@gridwise/angular';
import { gridwiseTheme } from '../brand/grid-theme';
import { allSidebarTabs, allToolbarControls } from '../examples/toolbar';
import { DocsSettings } from '../settings/docs-settings';
import { CELLS_PER_CHANGE, createQuotes, tick, type Quote } from './market';

const ROW_OPTIONS = [1_000, 10_000, 100_000] as const;
/** Row changes per second. Each changed row updates 6 cells. */
const SPEED_OPTIONS = [200, 1_000, 2_000, 5_000, 10_000] as const;
const TICK_MS = 100;
const FLASH_MS = 700;

const money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero' });
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat('en-US');

const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** A number that flashes mint (up) or blue (down) for a moment when its row ticks. */
@Component({
  selector: 'gw-ov-flash',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span #el class="ov-flash">{{ text() }}</span>`,
})
export class FlashCell {
  readonly text = input.required<string>();
  readonly at = input(0);
  readonly dir = input<-1 | 0 | 1>(0);
  private readonly el = viewChild.required<ElementRef<HTMLElement>>('el');

  constructor() {
    // No flash on first render, so rows scrolling into view stay calm.
    let first = true;
    afterRenderEffect(() => {
      this.at();
      const dir = this.dir();
      if (first) {
        first = false;
        return;
      }
      if (dir === 0 || reducedMotion()) return;
      const tone = dir > 0 ? 'up' : 'down';
      untracked(this.el).nativeElement.animate?.(
        [{ backgroundColor: `var(--ov-${tone}-wash)`, color: `var(--ov-${tone})` }, {}],
        { duration: FLASH_MS, easing: 'ease-out' },
      );
    });
  }
}

@Component({
  selector: 'gw-ov-symbol',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="font-semibold">{{ symbol() }}</span>`,
})
export class SymbolCell {
  readonly symbol = input.required<string>();
}

@Component({
  selector: 'gw-ov-change',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="up() ? 'ov-up' : 'ov-down'"
    ><span aria-hidden="true">{{ up() ? '▲ ' : '▼ ' }}</span>{{ text() }}<span class="sr-only">{{ up() ? ' up' : ' down' }}</span></span
  >`,
})
export class ChangeCell {
  readonly change = input.required<number>();
  protected readonly up = computed(() => this.change() >= 0);
  protected readonly text = computed(() => money.format(Math.abs(this.change())));
}

@Component({
  selector: 'gw-ov-pct',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="'ov-pill ' + (pct() >= 0 ? 'ov-pill-up' : 'ov-pill-down')">{{ text() }}</span>`,
})
export class PctCell {
  readonly pct = input.required<number>();
  protected readonly text = computed(() => pct.format(this.pct()));
}

@Component({
  selector: 'gw-ov-sparkline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (points(); as points) {
      <svg [attr.width]="w" [attr.height]="h" [attr.viewBox]="'0 0 ' + w + ' ' + h" aria-hidden="true" [attr.class]="up() ? 'ov-up' : 'ov-down'">
        <polyline [attr.points]="points" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" />
      </svg>
    }
  `,
})
export class SparklineCell {
  readonly values = input.required<number[]>();
  readonly up = input.required<boolean>();
  protected readonly w = 96;
  protected readonly h = 22;
  protected readonly points = computed(() => {
    const values = this.values();
    if (values.length < 2) return null;
    let min = Infinity;
    let max = -Infinity;
    for (const v of values) {
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const span = max - min || 1;
    const { w, h } = this;
    return values.map((v, i) => `${((i / (values.length - 1)) * w).toFixed(1)},${(h - 2 - ((v - min) / span) * (h - 4)).toFixed(1)}`).join(' ');
  });
}

const flash = (q: Quote, value: number) => flexRenderComponent(FlashCell, { inputs: { text: money.format(value), at: q.at, dir: q.dir } });

const columns: GridColumnDef<Quote>[] = [
  {
    accessorKey: 'symbol',
    header: 'Symbol',
    size: 96,
    cell: ({ getValue }) => flexRenderComponent(SymbolCell, { inputs: { symbol: getValue() as string } }),
  },
  { accessorKey: 'name', header: 'Company', size: 150 },
  { accessorKey: 'sector', header: 'Sector', size: 110, meta: { filterType: 'set' } },
  {
    accessorKey: 'price',
    header: 'Price',
    size: 104,
    meta: { dataType: 'number', filterType: 'number' },
    cell: ({ row }) => flash(row.original, row.original.price),
  },
  {
    accessorKey: 'change',
    header: 'Change',
    size: 100,
    meta: { dataType: 'number', filterType: 'number' },
    cell: ({ row }) => flexRenderComponent(ChangeCell, { inputs: { change: row.original.change } }),
  },
  {
    accessorKey: 'changePct',
    header: 'Change %',
    size: 104,
    meta: { dataType: 'number', filterType: 'number', valueFormatter: (v) => pct.format(v as number) },
    cell: ({ row }) => flexRenderComponent(PctCell, { inputs: { pct: row.original.changePct } }),
  },
  {
    id: 'trend',
    header: 'Trend',
    size: 110,
    accessorFn: (q) => q.history,
    meta: { sortable: false, filterable: false, exportable: false, align: 'center' },
    cell: ({ row }) => flexRenderComponent(SparklineCell, { inputs: { values: row.original.history, up: row.original.change >= 0 } }),
  },
  {
    accessorKey: 'bid',
    header: 'Bid',
    size: 88,
    meta: { dataType: 'number', filterType: 'number' },
    cell: ({ row }) => flash(row.original, row.original.bid),
  },
  {
    accessorKey: 'ask',
    header: 'Ask',
    size: 88,
    meta: { dataType: 'number', filterType: 'number' },
    cell: ({ row }) => flash(row.original, row.original.ask),
  },
  {
    accessorKey: 'volume',
    header: 'Volume',
    size: 92,
    meta: { dataType: 'number', filterType: 'number', valueFormatter: (v) => compact.format(v as number) },
  },
];

/** The brand grid theme with a softer radius for the hero frame. */
const marketTheme: ThemeOverrides = {
  ...gridwiseTheme,
  name: 'overview-market',
  light: { ...gridwiseTheme.light, radius: '14px' },
  dark: { ...gridwiseTheme.dark, radius: '14px' },
};

interface Stats {
  cellsPerSec: number;
  fps: number;
  renderMs: number;
}

/** The hero's live demo: mock prices ticking at a chosen rate, with the cost measured on the visitor's machine. */
@Component({
  selector: 'gw-live-market',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <section aria-label="Live demo" class="ov-live">
      <div class="ov-live-bar">
        <div class="ov-controls">
          <fieldset class="ov-segmented">
            <legend class="ov-control-label">Rows</legend>
            @for (n of rowOptions; track n) {
              <label
                ><input type="radio" name="ov-rows" [value]="n" [checked]="rowCount() === n" (change)="setRows(n)" /><span>{{
                  compact.format(n)
                }}</span></label
              >
            }
          </fieldset>
          <label class="ov-select">
            <span class="ov-control-label">Row updates</span>
            <select (change)="speed.set(+$any($event.target).value)">
              @for (s of speedOptions; track s) {
                <option [value]="s" [selected]="speed() === s">{{ whole.format(s) }} / sec</option>
              }
            </select>
          </label>
          <button type="button" class="ov-button" [attr.aria-pressed]="paused()" (click)="paused.set(!paused())">
            {{ paused() ? 'Resume' : 'Pause' }}
          </button>
        </div>
        <dl class="ov-stats" aria-live="off">
          <div>
            <dt>Cell updates / sec</dt>
            <dd>{{ running() ? whole.format(stats().cellsPerSec) : '0' }}</dd>
          </div>
          <div>
            <dt>Frames / sec</dt>
            <dd>{{ stats().fps }}</dd>
          </div>
          <div>
            <dt>Render per update</dt>
            <dd>{{ running() && stats().renderMs ? stats().renderMs.toFixed(1) + ' ms' : '–' }}</dd>
          </div>
        </dl>
      </div>
      <gw-data-grid
        [toolbarControls]="toolbarControls"
        [sidebar]="sidebar"
        [columns]="columns"
        [data]="quotes()"
        [getRowId]="getRowId"
        [theme]="theme"
        [colorMode]="settings.colorMode()"
        [initialConfig]="initialConfig"
        [classNames]="classNames"
        [height]="520"
        aria-label="Live market prices (mock data)"
      />
      <p class="ov-footnote">
        Mock prices, generated in your browser. Sort, filter, resize or scroll while it runs: the numbers above are measured live on your
        machine.
      </p>
    </section>
  `,
})
export class LiveMarket {
  protected readonly settings = inject(DocsSettings);
  protected readonly rowOptions = ROW_OPTIONS;
  protected readonly speedOptions = SPEED_OPTIONS;
  protected readonly compact = compact;
  protected readonly whole = whole;
  protected readonly columns = columns;
  protected readonly theme = marketTheme;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly classNames = { root: 'ov-live-grid tabular-nums' };
  protected readonly initialConfig = { columnPinning: { left: ['symbol'], right: [] } };
  protected readonly getRowId = (q: Quote) => q.id;

  protected readonly rowCount = signal<(typeof ROW_OPTIONS)[number]>(10_000);
  protected readonly speed = signal<number>(2_000);
  protected readonly paused = signal(false);
  private readonly visible = signal(true);
  protected readonly quotes = signal(createQuotes(10_000));
  protected readonly stats = signal<Stats>({ cellsPerSec: 0, fps: 0, renderMs: 0 });
  protected readonly running = computed(() => !this.paused() && this.visible());

  // Measurements, kept outside signals so measuring doesn't cause extra renders.
  private tickStart = 0;
  private renderTimes: number[] = [];
  private cellsThisSecond = 0;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);

    effect((onCleanup) => {
      if (!this.running()) return;
      const changes = Math.max(1, Math.round((this.speed() * TICK_MS) / 1000));
      const id = setInterval(() => {
        if (document.hidden) return;
        const now = performance.now();
        this.tickStart = now;
        this.cellsThisSecond += changes * CELLS_PER_CHANGE;
        this.quotes.update((q) => tick(q, changes, now));
      }, TICK_MS);
      onCleanup(() => clearInterval(id));
    });

    // Runs after the grid has rendered the new rows: that's the render cost of one tick.
    afterRenderEffect(() => {
      this.quotes();
      if (!this.tickStart) return;
      this.renderTimes.push(performance.now() - this.tickStart);
      this.tickStart = 0;
    });

    afterNextRender(() => {
      // Don't burn CPU while the demo is scrolled away or the tab is hidden.
      if (typeof IntersectionObserver !== 'undefined') {
        const io = new IntersectionObserver(([entry]) => this.visible.set(!!entry?.isIntersecting));
        io.observe(host);
        destroyRef.onDestroy(() => io.disconnect());
      }
      // Frames per second, measured with requestAnimationFrame; stats refresh once a second.
      let frames = 0;
      let last = performance.now();
      const loop = (now: number) => {
        frames++;
        if (now - last >= 1000) {
          const times = this.renderTimes;
          const renderMs = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0;
          const secs = (now - last) / 1000;
          this.stats.set({ cellsPerSec: Math.round(this.cellsThisSecond / secs), fps: Math.round(frames / secs), renderMs });
          frames = 0;
          last = now;
          this.renderTimes = [];
          this.cellsThisSecond = 0;
        }
        raf = requestAnimationFrame(loop);
      };
      let raf = requestAnimationFrame(loop);
      destroyRef.onDestroy(() => cancelAnimationFrame(raf));
    });
  }

  protected setRows(n: (typeof ROW_OPTIONS)[number]): void {
    this.rowCount.set(n);
    this.quotes.set(createQuotes(n));
  }
}
