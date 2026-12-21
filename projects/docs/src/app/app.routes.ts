import { Type } from '@angular/core';
import { Routes } from '@angular/router';
import { DocLayout } from './layout/doc-layout';
import { MarkdownPage } from './markdown/markdown-page';
import { allPages, pageTitle, siteTitle } from './nav';
import { NotFound } from './not-found';
import { PAGES } from './pages';

let overview: Type<unknown> | undefined;
/**
 * The home page's lazy chunk; main.ts loads it before bootstrapping when the site opens on it. Once loaded, the class
 * is returned as is: Chromium resolves even a repeated `import()` in a later task, which painted an empty page.
 */
export const loadOverview = (): Type<unknown> | Promise<Type<unknown>> =>
  overview ?? import('./overview/overview').then((m) => (overview = m.Overview));

export const routes: Routes = [
  // Test pages for e2e (not in the navigation). The virtual spike stays until its own e2e lands.
  { path: '__spike/grid', loadComponent: () => import('./spike/spike-grid').then((m) => m.SpikeGrid) },
  { path: '__spike/rows', loadComponent: () => import('./spike/spike-rows').then((m) => m.SpikeRows) },
  { path: '__spike/virtual', loadComponent: () => import('./spike/spike-virtual').then((m) => m.SpikeVirtual) },
  {
    path: '',
    component: DocLayout,
    children: [
      { path: '', pathMatch: 'full', title: siteTitle, loadComponent: loadOverview },
      ...Object.entries(PAGES).map(([slug, source]) => ({
        path: slug,
        title: pageTitle(allPages.find((p) => p.slug === slug)),
        component: MarkdownPage,
        data: { source },
      })),
      { path: '**', title: siteTitle, component: NotFound },
    ],
  },
];
