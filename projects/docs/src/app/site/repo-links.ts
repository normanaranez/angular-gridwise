import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, inject, signal } from '@angular/core';
import { GITHUB_REPO, GITHUB_URL, NPM_PACKAGE, NPM_URL } from '../brand/links';
import { Icon } from './icon';

interface Stats {
  downloads?: number;
  stars?: number;
}

const CACHE_KEY = 'docs:repo-stats';
const CACHE_MS = 60 * 60 * 1000;
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const full = new Intl.NumberFormat('en-US');

async function loadStats(signal: AbortSignal): Promise<Stats> {
  const [downloads, stars] = await Promise.all([
    fetch(`https://api.npmjs.org/downloads/point/last-week/${NPM_PACKAGE}`, { signal })
      .then((r) => (r.ok ? (r.json() as Promise<{ downloads?: unknown }>) : undefined)) // no stats yet for new packages
      .then((b) => (typeof b?.downloads === 'number' ? b.downloads : undefined))
      .catch(() => undefined),
    fetch(`https://api.github.com/repos/${GITHUB_REPO}`, { signal })
      .then((r) => (r.ok ? (r.json() as Promise<{ stargazers_count?: unknown }>) : undefined))
      .then((b) => (typeof b?.stargazers_count === 'number' ? b.stargazers_count : undefined))
      .catch(() => undefined),
  ]);
  return { downloads, stars };
}

function cached(): Stats {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? 'null') as { at: number; stats: Stats } | null;
    return c && Date.now() - c.at < CACHE_MS ? c.stats : {};
  } catch {
    return {};
  }
}

const linkClass =
  'flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-line px-2.5 text-heading transition-colors hover:bg-hover';
const countClass = 'tabular-nums text-xs text-fg-muted';

/** Header links to the npm package and the GitHub repo, with weekly downloads and stars (cached an hour per session). */
@Component({
  selector: 'gw-repo-links',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <div class="flex items-center gap-2">
      <!-- The accessible name is built from the visible text plus hidden words, so it always contains what's on screen. -->
      <a [href]="npmUrl" target="_blank" rel="noreferrer" [class]="linkClass" [title]="downloadsTitle()">
        <gw-icon name="npm" />
        <span class="sr-only">npm package{{ stats().downloads !== undefined ? ', ' : '' }}</span>
        @if (stats().downloads !== undefined) {
          <span [class]="countClass">{{ format(stats().downloads) }}<span class="sr-only"> downloads last week</span></span>
        }
      </a>
      <a [href]="githubUrl" target="_blank" rel="noreferrer" [class]="linkClass" [title]="starsTitle()">
        <gw-icon name="github" />
        <span class="sr-only">GitHub repository{{ stats().stars !== undefined ? ', ' : '' }}</span>
        @if (stats().stars !== undefined) {
          <span [class]="'flex items-center gap-0.5 ' + countClass"><gw-icon name="star" />{{ format(stats().stars) }}<span class="sr-only"> stars</span></span>
        }
      </a>
    </div>
  `,
})
export class RepoLinks {
  protected readonly npmUrl = NPM_URL;
  protected readonly githubUrl = GITHUB_URL;
  protected readonly linkClass = linkClass;
  protected readonly countClass = countClass;
  protected readonly stats = signal<Stats>({});

  constructor() {
    const controller = new AbortController();
    inject(DestroyRef).onDestroy(() => controller.abort());
    afterNextRender(() => {
      const fromCache = cached();
      this.stats.set(fromCache);
      if (fromCache.downloads !== undefined || fromCache.stars !== undefined) return;
      void loadStats(controller.signal).then((s) => {
        if (controller.signal.aborted) return;
        this.stats.set(s);
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), stats: s }));
        } catch {
          // storage unavailable: refetch next time
        }
      });
    });
  }

  protected format(n: number | undefined): string {
    return n === undefined ? '' : compact.format(n);
  }
  protected downloadsTitle(): string {
    const d = this.stats().downloads;
    return d === undefined ? 'npm package' : `${full.format(d)} downloads last week`;
  }
  protected starsTitle(): string {
    const s = this.stats().stars;
    return s === undefined ? 'GitHub repository' : `${full.format(s)} stars on GitHub`;
  }
}
