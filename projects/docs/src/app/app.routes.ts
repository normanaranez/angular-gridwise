import { Routes } from '@angular/router';
import { DocLayout } from './layout/doc-layout';
import { MarkdownPage } from './markdown/markdown-page';
import { NotFound } from './not-found';
import { PAGES } from './pages';

export const routes: Routes = [
  // Phase 1 spike pages (removed in Phase 4).
  { path: '__spike/drag', loadComponent: () => import('./spike/spike-drag').then((m) => m.SpikeDrag) },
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
