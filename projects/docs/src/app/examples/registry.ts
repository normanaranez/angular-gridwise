import { Type } from '@angular/core';

export interface ExampleEntry {
  /** The example component, loaded on demand. */
  load: () => Promise<Type<unknown>>;
  /** Its source file as text, for the Code tab. */
  source: () => Promise<string>;
}

/** `BasicGrid` → `basic-grid.ts`: the Angular file of a React example name. */
export const fileOf = (name: string): string => `${name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}.ts`;

// The application builder's `loader: 'text'` import attribute bundles the file's source; TypeScript still types the
// import as the module, so it is read as `{ default: string }`.
const text = (m: Promise<unknown>): Promise<string> => m.then((x) => (x as { default: string }).default);

/** Live examples by React's example name, as used in pages: `<gw-example name="BasicGrid"></gw-example>`. */
export const EXAMPLES: Record<string, ExampleEntry> = {
  BasicGrid: {
    load: () => import('./basic-grid').then((m) => m.BasicGrid),
    source: () => text(import('./basic-grid', { with: { loader: 'text' } })),
  },
};
