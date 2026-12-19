import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { DataGrid } from '@gridwise/angular';
import { personColumns } from './columns';
import { allPeople, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = allPeople();

interface Result {
  mountMs: number;
  fps: number;
  worstFrameMs: number;
}

// Mounts a 100k-row grid, then scrolls it programmatically for two seconds and
// measures frames. Numbers depend on your machine; compare runs, not absolutes.
@Component({
  selector: 'gw-ex-perf-bench',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <div>
      <div class="mb-2 flex items-center gap-2">
        <button type="button" [class]="button" (click)="mount()" [disabled]="mounted()">1. Mount 100k rows</button>
        <button type="button" [class]="button" (click)="scroll()" [disabled]="!mounted() || running()">2. Scroll for 2 s</button>
        @if (result(); as r) {
          <output class="text-sm">Mount {{ r.mountMs }} ms · {{ r.fps }} fps · worst frame {{ r.worstFrameMs }} ms</output>
        }
      </div>
      @if (mounted()) {
        <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="420" [toolbarControls]="toolbarControls"
          [sidebar]="sidebar" />
      }
    </div>
  `,
})
export class PerfBench {
  protected readonly button = 'rounded-md border border-zinc-300 px-3 py-1.5 text-sm disabled:opacity-50 dark:border-zinc-700';
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly mounted = signal(false);
  protected readonly running = signal(false);
  protected readonly result = signal<Result | null>(null);
  private readonly grid = viewChild(DataGrid);
  private mountMs = 0;

  protected mount(): void {
    this.result.set(null);
    const start = performance.now();
    this.mounted.set(true);
    requestAnimationFrame(() => requestAnimationFrame(() => (this.mountMs = performance.now() - start)));
  }

  protected scroll(): void {
    this.running.set(true);
    const frames: number[] = [];
    const start = performance.now();
    let last = start;
    let row = 0;
    const tick = (now: number) => {
      frames.push(now - last);
      last = now;
      row += 400;
      this.grid()?.scrollToRow(row % data.length);
      if (now - start < 2000) requestAnimationFrame(tick);
      else {
        this.running.set(false);
        this.result.set({
          mountMs: Math.round(this.mountMs),
          fps: Math.round((frames.length / (now - start)) * 1000),
          worstFrameMs: Math.round(Math.max(...frames.slice(1))),
        });
      }
    };
    requestAnimationFrame(tick);
  }
}
