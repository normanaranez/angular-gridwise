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
      { path: '', pathMatch: 'full', loadComponent: () => import('./overview/overview').then((m) => m.Overview) },
      ...Object.entries(PAGES).filter(([slug]) => slug !== '').map(([slug, source]) => ({ path: slug, component: MarkdownPage, data: { source } })),
      { path: '**', component: NotFound },
    ],
  },
];
