import { Routes } from '@angular/router';
import { DocLayout } from './layout/doc-layout';
import { MarkdownPage } from './markdown/markdown-page';
import { NotFound } from './not-found';
import { PAGES } from './pages';

export const routes: Routes = [
  // Test pages for e2e (not in the navigation). The virtual spike stays until its own e2e lands.
  { path: '__spike/grid', loadComponent: () => import('./spike/spike-grid').then((m) => m.SpikeGrid) },
  { path: '__spike/rows', loadComponent: () => import('./spike/spike-rows').then((m) => m.SpikeRows) },
  { path: '__spike/virtual', loadComponent: () => import('./spike/spike-virtual').then((m) => m.SpikeVirtual) },
  {
    path: '',
    component: DocLayout,
    children: [
      // The home page is ported with the examples (Phase 4); until then the root opens Getting Started.
      { path: '', pathMatch: 'full', redirectTo: 'getting-started' },
      ...Object.entries(PAGES).map(([slug, source]) => ({ path: slug, component: MarkdownPage, data: { source } })),
      { path: '**', component: NotFound },
    ],
  },
];
