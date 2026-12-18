import { EnvironmentProviders, Provider } from '@angular/core';
import { gfmHeadingId } from 'marked-gfm-heading-id';
import { MARKED_EXTENSIONS, provideMarkdown } from 'ngx-markdown';
import './prism';

/** ngx-markdown with GitHub-style heading ids (`## Your first grid` → `#your-first-grid`), as React's MDX pages get. */
export function provideDocsMarkdown(): (Provider | EnvironmentProviders)[] {
  return provideMarkdown({
    markedExtensions: [{ provide: MARKED_EXTENSIONS, useFactory: () => gfmHeadingId(), multi: true }],
  });
}
