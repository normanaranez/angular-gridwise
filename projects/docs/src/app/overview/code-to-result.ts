import { ChangeDetectionStrategy, Component, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DataGridThemeProvider } from '@gridwise/angular';
import { CodeBlock } from '../examples/code-block';
import { QuickStart } from '../examples/quick-start';
import { EXAMPLES } from '../examples/registry';
import { Icon } from '../site/icon';
import { injectFrame } from './frame';
import { Reveal } from './reveal';

/** The code on the left is the exact file that renders the grid on the right. */
@Component({
  selector: 'gw-code-to-result',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DataGridThemeProvider, CodeBlock, QuickStart, Icon, Reveal],
  template: `
    <section class="ov-section" aria-labelledby="code">
      <div class="ov-container">
        <div gwReveal class="mx-auto max-w-2xl text-center">
          <p class="ov-eyebrow">From code to grid</p>
          <h2 id="code" class="ov-h2 mt-3">A few lines in, <span class="gw-gradient-text">a full grid out</span></h2>
          <p class="ov-lead mt-4">
            Columns and rows in, and you get sorting, filters, resizing, reordering, selection, export and keyboard navigation by default.
          </p>
        </div>
        <div class="mt-12 grid items-stretch gap-5 lg:grid-cols-2">
          <div gwReveal class="gw-card flex min-w-0 flex-col overflow-hidden">
            <div class="flex items-center gap-2 border-b border-line px-4 py-2.5">
              <span class="size-2.5 rounded-full bg-gw-blue-500" aria-hidden="true"></span>
              <span class="size-2.5 rounded-full bg-gw-blue-800" aria-hidden="true"></span>
              <span class="size-2.5 rounded-full bg-gw-mint-500" aria-hidden="true"></span>
              <span class="ms-2 font-mono text-xs text-fg-muted">quick-start.ts</span>
            </div>
            <div class="min-h-0 flex-1 px-3 [&>*]:my-3 [&>*]:border-0">
              <gw-code-block [code]="source.value() ?? ''" />
            </div>
          </div>
          <div gwReveal [revealDelay]="1" class="gw-card flex min-w-0 flex-col overflow-hidden">
            <div class="flex items-center justify-between border-b border-line px-4 py-2.5">
              <span class="font-mono text-xs text-fg-muted">Result</span>
              <a routerLink="/getting-started" class="flex items-center gap-1 text-xs font-semibold text-link">Full guide <gw-icon name="arrow-right" /></a>
            </div>
            <div class="flex-1 p-4">
              <div gwDataGridTheme [theme]="frame.theme()" [colorMode]="frame.colorMode()" [attr.dir]="frame.dir()"><gw-ex-quick-start /></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class CodeToResult {
  protected readonly frame = injectFrame();
  protected readonly source = resource({ loader: () => EXAMPLES['QuickStart']!.source().then((s) => s.trim()) });
}
