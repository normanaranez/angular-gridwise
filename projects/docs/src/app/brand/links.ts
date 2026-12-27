import pkg from '../../../../datagrid/package.json';

export const GITHUB_REPO = 'normanaranez/angular-gridwise';
export const NPM_PACKAGE = '@gridwise/angular';
export const GITHUB_URL = `https://github.com/${GITHUB_REPO}`;
export const NPM_URL = `https://www.npmjs.com/package/${NPM_PACKAGE}`;
export const SPONSOR_URL = 'https://github.com/sponsors/normanaranez';
export const BMC_URL = 'https://buymeacoffee.com/normanaranez';
/** Opens the visitor's mail app: priority support and custom features. */
export const CONTACT_URL = 'mailto:araneznorman12@gmail.com?subject=GridWise%20for%20Angular';
/** Source of a docs page, for "Edit this page on GitHub". */
export const EDIT_BASE = `${GITHUB_URL}/edit/master/projects/docs/src/pages/`;
/** The deployed docs root with a trailing slash: the package's homepage, as scripts/seo-pages.mjs uses it. */
export const SITE_URL: string = pkg.homepage.replace(/\/?$/, '/');
