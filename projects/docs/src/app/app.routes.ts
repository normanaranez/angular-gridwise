import { Routes } from '@angular/router';

export const routes: Routes = [
  // Phase 1 spike pages (removed in Phase 4).
  { path: '__spike/drag', loadComponent: () => import('./spike/spike-drag').then((m) => m.SpikeDrag) },
  { path: '__spike/virtual', loadComponent: () => import('./spike/spike-virtual').then((m) => m.SpikeVirtual) },
];
