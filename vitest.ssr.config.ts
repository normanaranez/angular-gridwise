/**
 * Server rendering tests (`pnpm test:ssr`, part of `pnpm test`). They can't run under `ng test`: its unit-test builder
 * always initializes TestBed's browser platform, and Angular keeps the first DOM adapter it is given
 * (`setRootDomAdapter` is `??=`), so platform-server's Domino adapter never takes over.
 *
 * Here they run in plain Node against the built library (`dist/datagrid`, from `pnpm build`): its partial-compiled
 * components are linked at runtime by `@angular/compiler`, which each test file imports first.
 */
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const dist = (file: string) => fileURLToPath(new URL(`./dist/datagrid/fesm2022/${file}`, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [{ find: /^@gridwise\/angular$/, replacement: dist('gridwise-angular.mjs') }],
  },
  test: {
    include: ['projects/datagrid/tests/ssr/**/*.test.ts'],
    environment: 'node',
    globals: false,
  },
});
