import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import Prism from 'prismjs';
import '../markdown/prism';

/** Highlighted code with a copy button (React's `CodeBlock`; Prism here, as for the pages). */
@Component({
  selector: 'gw-code-block',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="group relative my-4 overflow-hidden rounded-2xl border border-line text-sm">
      <button
        type="button"
        (click)="copy()"
        class="gw-glass absolute end-2 top-2 z-10 rounded-md border border-line px-2 py-1 text-xs font-medium text-heading opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100"
      >{{ copied() ? 'Copied' : 'Copy' }}</button>
      <pre class="language-{{ lang() }} overflow-auto bg-surface p-4"><code [innerHTML]="html()"></code></pre>
    </div>
  `,
})
export class CodeBlock {
  readonly code = input.required<string>();
  readonly lang = input<'typescript' | 'bash' | 'json' | 'css' | 'html'>('typescript');
  protected readonly copied = signal(false);
  private readonly sanitizer = inject(DomSanitizer);
  // Prism escapes the source; the HTML is its own token spans, so it is marked trusted rather than sanitized away.
  protected readonly html = computed(() => {
    const grammar = Prism.languages[this.lang()];
    const out = grammar ? Prism.highlight(this.code(), grammar, this.lang()) : escape(this.code());
    return this.sanitizer.bypassSecurityTrustHtml(out);
  });

  protected copy(): void {
    void navigator.clipboard.writeText(this.code());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1500);
  }
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
