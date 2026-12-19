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
  'features/header-menu': () => import('../pages/features/header-menu.md').then((m) => m.default),
  'features/drag-and-drop': () => import('../pages/features/drag-and-drop.md').then((m) => m.default),
  'features/resizing': () => import('../pages/features/resizing.md').then((m) => m.default),
  'features/pinning': () => import('../pages/features/pinning.md').then((m) => m.default),
  'features/pinned-rows': () => import('../pages/features/pinned-rows.md').then((m) => m.default),
  'features/row-drag': () => import('../pages/features/row-drag.md').then((m) => m.default),
  'features/alignment': () => import('../pages/features/alignment.md').then((m) => m.default),
  'features/column-colors': () => import('../pages/features/column-colors.md').then((m) => m.default),
  'features/sidebar': () => import('../pages/features/sidebar.md').then((m) => m.default),
  'features/toolbar': () => import('../pages/features/toolbar.md').then((m) => m.default),
  'features/external-controls': () => import('../pages/features/external-controls.md').then((m) => m.default),
  'features/persistence': () => import('../pages/features/persistence.md').then((m) => m.default),
  'features/saved-views': () => import('../pages/features/saved-views.md').then((m) => m.default),
  'features/error-handling': () => import('../pages/features/error-handling.md').then((m) => m.default),
  'api/column-def': () => import('../pages/api/column-def.md').then((m) => m.default),
  'api/config': () => import('../pages/api/config.md').then((m) => m.default),
  'api/events': () => import('../pages/api/events.md').then((m) => m.default),
  'api/props': () => import('../pages/api/props.md').then((m) => m.default),
  'api/ref': () => import('../pages/api/ref.md').then((m) => m.default),
  'api/storage': () => import('../pages/api/storage.md').then((m) => m.default),
  'advanced/cell-editing': () => import('../pages/advanced/cell-editing.md').then((m) => m.default),
  'advanced/fill-handle': () => import('../pages/advanced/fill-handle.md').then((m) => m.default),
  'advanced/master-detail': () => import('../pages/advanced/master-detail.md').then((m) => m.default),
  'advanced/row-grouping': () => import('../pages/advanced/row-grouping.md').then((m) => m.default),
};

export const hasPage = (slug: string): boolean => slug in PAGES;
