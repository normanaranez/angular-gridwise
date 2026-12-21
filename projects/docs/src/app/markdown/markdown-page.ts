import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, computed, inject, input, resource } from '@angular/core';
import { LocationStrategy } from '@angular/common';
import { Router } from '@angular/router';
import { MarkdownComponent } from 'ngx-markdown';
import { Example } from '../examples/example';
import { PageHeadings } from '../layout/page-headings';
import { PropsTable } from './props-table';
import { InstallTabs } from '../site/install-tabs';
import { OtherFrameworks } from '../site/other-frameworks';
import { splitExamples } from './split-examples';
import { loadedPage } from '../pages';

/** Renders one Markdown page: its text through ngx-markdown, its `<gw-example>` markers as live examples. */
@Component({
  selector: 'gw-markdown-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MarkdownComponent, Example, PropsTable, InstallTabs, OtherFrameworks],
  host: { class: 'block', '(click)': 'onClick($event)' },
  template: `
    @for (chunk of chunks(); track $index) {
      @if (chunk.kind === 'md') {
        <!-- Pages are this repo's own bundled files, not user input; Angular's sanitizer would strip heading ids. -->
        <markdown class="prose-docs block" [disableSanitizer]="true" [data]="chunk.text" (ready)="chunkReady()" />
      } @else if (chunk.kind === 'example') {
        <gw-example [name]="chunk.name" [title]="chunk.title" />
      } @else if (chunk.kind === 'install') {
        <gw-install-tabs class="my-4" />
      } @else if (chunk.kind === 'other-frameworks') {
        <gw-other-frameworks />
      } @else if (chunk.kind === 'props') {
        <gw-props-table [of]="chunk.of" [only]="chunk.only" [exclude]="chunk.exclude" />
      } @else {
        <p class="text-rose-600">Unreadable marker: <code>{{ chunk.text }}</code></p>
      }
    }
  `,
})
export class MarkdownPage implements OnDestroy {
  /** Loads the page's Markdown (an entry of `PAGES`). */
  readonly source = input.required<() => Promise<string>>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly headings = inject(PageHeadings);
  private readonly router = inject(Router);
  private readonly location = inject(LocationStrategy);
  private readonly page = resource({ params: () => this.source(), loader: ({ params }) => params() });
  protected readonly chunks = computed(() => {
    // An already-loaded page renders at once (the first page, preloaded by main.ts); the resource only catches up.
    const text = loadedPage(this.source()) ?? (this.page.hasValue() ? this.page.value() : undefined);
    return text === undefined ? [] : splitExamples(text);
  });
  private ready = 0;

  protected chunkReady(): void {
    // Pages link with root paths ('/features/x'). Write them under the deploy base so a new tab or a copied link
    // stays on the site; the original path stays in data-route for the router (React's <Link to> does the same).
    for (const a of this.host.nativeElement.querySelectorAll<HTMLAnchorElement>('a[href^="/"]:not([href^="//"]):not([data-route])')) {
      const route = a.getAttribute('href')!;
      a.dataset['route'] = route;
      a.setAttribute('href', this.location.prepareExternalUrl(route));
    }
    // Scan once every chunk is in the DOM, so the table of contents sees the whole page.
    if (++this.ready >= this.chunks().filter((c) => c.kind === 'md').length) this.headings.scan(this.host.nativeElement);
  }

  protected onClick(event: MouseEvent): void {
    const a = (event.target as HTMLElement).closest('a');
    const href = a?.dataset['route'] ?? a?.getAttribute('href');
    if (!href || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // Internal links go through the router, and so do in-page anchors: under <base href> a bare '#id' would leave
    // the page.
    const url = href.startsWith('#') ? this.router.url.split('#')[0] + href : href;
    if (!url.startsWith('/') || url.startsWith('//')) return;
    event.preventDefault();
    void this.router.navigateByUrl(url);
  }

  ngOnDestroy(): void {
    this.headings.clear();
  }
}
