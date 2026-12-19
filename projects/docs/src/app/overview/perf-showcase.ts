import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { DataGrid, DataGridThemeProvider, type GridColumnDef } from '@gridwise/angular';
import { allSidebarTabs, allToolbarControls } from '../examples/toolbar';
import { injectFrame } from './frame';
import { Reveal } from './reveal';

interface Tick {
  id: number;
  symbol: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

const SIZES = [10_000, 100_000, 1_000_000] as const;
type Size = (typeof SIZES)[number];
const SYMBOLS = ['ARC', 'BLT', 'CDR', 'DLT', 'EMB', 'FJD', 'GRV', 'HLX', 'IRS', 'JNO'];

function generate(n: number): Tick[] {
  let seed = 42;
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const out = new Array<Tick>(n);
  for (let i = 0; i < n; i++) {
    const open = 20 + r() * 480;
    const close = open * (0.95 + r() * 0.1);
    out[i] = {
      id: i + 1,
      symbol: SYMBOLS[i % SYMBOLS.length]!,
      open,
      high: Math.max(open, close) * (1 + r() * 0.02),
      low: Math.min(open, close) * (1 - r() * 0.02),
      close,
      volume: Math.round(r() * 5_000_000),
    };
  }
  return out;
}

const price = (v: unknown) => (v as number).toFixed(2);
const columns: GridColumnDef<Tick>[] = [
  { accessorKey: 'id', header: '#', size: 100, meta: { dataType: 'number' } },
  { accessorKey: 'symbol', header: 'Symbol', size: 100 },
  { accessorKey: 'open', header: 'Open', size: 100, meta: { dataType: 'number', valueFormatter: price } },
  { accessorKey: 'high', header: 'High', size: 100, meta: { dataType: 'number', valueFormatter: price } },
  { accessorKey: 'low', header: 'Low', size: 100, meta: { dataType: 'number', valueFormatter: price } },
  { accessorKey: 'close', header: 'Close', size: 100, meta: { dataType: 'number', valueFormatter: price } },
  { accessorKey: 'volume', header: 'Volume', size: 120, meta: { dataType: 'number' } },
];

const whole = new Intl.NumberFormat('en-US');
const compact = new Intl.NumberFormat('en-US', { notation: 'compact' });

interface Result {
  size: Size;
  generateMs: number;
  renderMs: number;
  fps?: number;
  worstMs?: number;
}

const nextFrame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));

@Component({
  selector: 'gw-perf-showcase',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid, DataGridThemeProvider, Reveal],
  template: `
    <section class="ov-section" aria-labelledby="perf">
      <div class="ov-container grid items-start gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div gwReveal>
          <p class="ov-eyebrow">Performance</p>
          <h2 id="perf" class="ov-h2 mt-3">Load a million rows. <span class="gw-gradient-text">Then scroll.</span></h2>
          <p class="ov-lead mt-4">
            Pick a size, then run the scroll test. Everything happens in your browser and is timed on your machine, so compare runs
            rather than absolute numbers.
          </p>
          <div class="mt-7 flex flex-wrap gap-2" role="group" aria-label="Rows to load">
            @for (s of sizes; track s) {
              <button
                type="button"
                [disabled]="!!busy()"
                [attr.aria-pressed]="result()?.size === s"
                (click)="load(s)"
                class="ov-btn ov-btn-secondary h-11 aria-pressed:border-gw-blue-500 aria-pressed:text-link disabled:opacity-60"
              >Load {{ compact.format(s) }} rows</button>
            }
            <button type="button" [disabled]="!data() || !!busy()" (click)="scrollTest()" class="ov-btn gw-btn-primary h-11 disabled:opacity-50">
              Run scroll test
            </button>
          </div>
          <dl class="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4" aria-live="polite">
            @for (s of stats(); track s[0]) {
              <div class="gw-card px-4 py-3">
                <dt class="text-xs text-fg-muted">{{ s[0] }}</dt>
                <dd
                  [class]="
                    'font-display text-2xl font-extrabold tabular-nums ' +
                    (s[0] === 'Scroll FPS' && result()?.fps ? 'text-gw-blue-700 dark:text-gw-mint-400' : 'text-heading')
                  "
                >{{ s[1] }}</dd>
              </div>
            }
          </dl>
          @if (result(); as r) {
            <p class="mt-3 text-xs text-fg-muted">Generating the data took {{ round(r.generateMs) }} ms (not part of the grid).</p>
          }
        </div>
        <div gwReveal [revealDelay]="1" class="relative">
          @if (data(); as rows) {
            <div gwDataGridTheme [theme]="frame.theme()" [colorMode]="frame.colorMode()" [attr.dir]="frame.dir()">
              <gw-data-grid [columns]="columns" [data]="rows" [getRowId]="getRowId" [height]="460" aria-label="Performance test grid"
                [toolbarControls]="toolbarControls" [sidebar]="sidebar" />
            </div>
          } @else {
            <div class="gw-card flex h-[460px] flex-col items-center justify-center gap-2 p-6 text-center">
              <p class="font-display text-lg font-bold text-heading">No rows yet</p>
              <p class="text-sm text-fg-muted">Choose how many rows to load.</p>
            </div>
          }
          @if (busy()) {
            <div role="status" class="gw-glass absolute inset-0 flex items-center justify-center rounded-2xl text-sm font-semibold text-heading">
              {{ busy() }}
            </div>
          }
        </div>
      </div>
    </section>
  `,
})
export class PerfShowcase {
  protected readonly frame = injectFrame();
  protected readonly sizes = SIZES;
  protected readonly compact = compact;
  protected readonly columns = columns;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly getRowId = (r: Tick) => String(r.id);
  protected readonly round = Math.round;
  private readonly grid = viewChild(DataGrid<Tick>);
  protected readonly data = signal<Tick[] | null>(null);
  protected readonly busy = signal<string | null>(null);
  protected readonly result = signal<Result | null>(null);

  protected stats(): [string, string][] {
    const r = this.result();
    return [
      ['Rows', r ? whole.format(r.size) : '–'],
      ['First render', r ? `${Math.round(r.renderMs)} ms` : '–'],
      ['Scroll FPS', r?.fps ? String(r.fps) : '–'],
      ['Slowest frame', r?.worstMs ? `${r.worstMs} ms` : '–'],
    ];
  }

  protected async load(size: Size): Promise<void> {
    this.busy.set(`Generating ${whole.format(size)} rows…`);
    this.result.set(null);
    await nextFrame();
    await nextFrame();
    const t0 = performance.now();
    const rows = generate(size);
    const generateMs = performance.now() - t0;
    const t1 = performance.now();
    this.data.set(rows);
    // Two frames after the change: Angular has rendered and the browser has painted.
    await nextFrame();
    await nextFrame();
    this.result.set({ size, generateMs, renderMs: performance.now() - t1 });
    this.busy.set(null);
  }

  protected async scrollTest(): Promise<void> {
    const data = this.data();
    if (!data) return;
    this.busy.set('Scrolling for 2 seconds…');
    const frames: number[] = [];
    const start = await nextFrame();
    let last = start;
    let row = 0;
    const step = Math.max(50, Math.round(data.length / 120));
    for (;;) {
      row = (row + step) % data.length;
      this.grid()?.scrollToRow(row);
      const now = await nextFrame();
      frames.push(now - last);
      last = now;
      if (now - start >= 2000) break;
    }
    this.result.update((r) => r && { ...r, fps: Math.round((frames.length / (last - start)) * 1000), worstMs: Math.round(Math.max(...frames)) });
    this.busy.set(null);
  }
}
