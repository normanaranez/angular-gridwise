/**
 * Markdown pages, by nav slug. A page is linked and routed only once its file exists, so the nav never shows a page
 * that hasn't been ported yet. Files are bundled as text (`loader: { ".md": "text" }` in angular.json).
 */
export const PAGES: Record<string, () => Promise<string>> = {
  'getting-started': () => import('../pages/getting-started.md').then((m) => m.default),
};

export const hasPage = (slug: string): boolean => slug in PAGES;
