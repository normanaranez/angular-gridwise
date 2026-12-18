import pkg from '../../../datagrid/package.json';

/** Shown in the header and footer; always the library's package.json version. */
export const LIB_VERSION: string = pkg.version;

/** True until the package is released (`"private": true` in its package.json); the docs then say it isn't on npm. */
export const LIB_UNRELEASED: boolean = (pkg as { private?: boolean }).private === true;
