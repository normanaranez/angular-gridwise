/**
 * Markdown pages, by nav slug. A page is linked and routed only once its file exists, so the nav never shows a page
 * that hasn't been ported yet. Files are bundled as text (`loader: { ".md": "text" }` in angular.json).
 */
export const PAGES: Record<string, () => Promise<string>> = {
  'getting-started': () => import('../pages/getting-started.md').then((m) => m.default),
  'features/sorting': () => import('../pages/features/sorting.md').then((m) => m.default),
  'features/filtering': () => import('../pages/features/filtering.md').then((m) => m.default),
  'features/row-selection': () => import('../pages/features/row-selection.md').then((m) => m.default),
  'features/virtualization': () => import('../pages/features/virtualization.md').then((m) => m.default),
  'features/infinite-scroll': () => import('../pages/features/infinite-scroll.md').then((m) => m.default),
  'features/pagination': () => import('../pages/features/pagination.md').then((m) => m.default),
  'features/tree-data': () => import('../pages/features/tree-data.md').then((m) => m.default),
  'features/grouped-columns': () => import('../pages/features/grouped-columns.md').then((m) => m.default),
  'features/cell-range': () => import('../pages/features/cell-range.md').then((m) => m.default),
  'features/export': () => import('../pages/features/export.md').then((m) => m.default),
};

export const hasPage = (slug: string): boolean => slug in PAGES;
