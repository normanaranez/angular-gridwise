import { bootstrapApplication } from '@angular/platform-browser';
import { NavigationStart, Router } from '@angular/router';
import { filter, take } from 'rxjs';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { loadOverview } from './app/app.routes';
import { PAGES } from './app/pages';

// Each route is also a static file (`features/sorting.html`, scripts/seo-pages.mjs); a link to that name opens the
// route. Runs before bootstrap, because the router reads the URL for its initial navigation.
if (window.location.pathname.endsWith('.html')) {
  const clean = window.location.pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
  window.history.replaceState(window.history.state, '', clean + window.location.search + window.location.hash);
}

// Load the first page before bootstrapping. Angular clears the prerendered HTML in <gw-root> when it creates the root
// component; with the page's Markdown (or the home page's chunk) already loaded, the initial navigation and the
// page's render finish before the browser paints again, so the page is never replaced by an empty one
// (MarkdownPage renders a loaded page at once).
const base = new URL(document.baseURI).pathname;
const { pathname } = window.location;
const firstSlug = pathname.startsWith(base) ? pathname.slice(base.length).replace(/\/$/, '') : '';
const firstPage = (firstSlug === '' ? Promise.resolve(loadOverview()) : PAGES[firstSlug]?.())?.catch(() => undefined);

// Angular renders the page again over its snapshot; the page's fade-in would make it blink. Navigations after the
// first one fade in as usual.
const prerendered = !!document.querySelector('gw-root')?.firstElementChild;
if (prerendered) document.documentElement.classList.add('gw-prerendered');

Promise.resolve(firstPage)
  .then(() => bootstrapApplication(App, appConfig))
  .then((app) => {
    if (!prerendered) return;
    app.injector
      .get(Router)
      .events.pipe(
        // Navigation 1 is the initial one, which may have ended before bootstrapApplication resolves.
        filter((e) => e instanceof NavigationStart && e.id > 1),
        take(1),
      )
      .subscribe(() => document.documentElement.classList.remove('gw-prerendered'));
  })
  .catch((err) => console.error(err));
