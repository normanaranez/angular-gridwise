import { ViewportScroller } from '@angular/common';
import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { TitleStrategy, provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideTanStackQuery, QueryClient } from '@tanstack/angular-query';
import { routes } from './app.routes';
import { provideDocsMarkdown } from './markdown/provide-docs-markdown';
import { DocsTitleStrategy } from './page-title';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' }),
    ),
    { provide: TitleStrategy, useClass: DocsTitleStrategy },
    provideDocsMarkdown(),
    // One query cache for the whole site, as React's docs wrap the app in QueryClientProvider (InfiniteReactQuery).
    provideTanStackQuery(() => new QueryClient()),
    // The router scrolls to anchors with window.scrollTo, which ignores CSS scroll-padding-top; keep headings clear
    // of the sticky header (5rem, as React's html { scroll-padding-top }).
    provideAppInitializer(() => inject(ViewportScroller).setOffset([0, 80])),
  ],
};
