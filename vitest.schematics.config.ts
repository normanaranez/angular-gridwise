/**
 * `ng add` schematic tests (`pnpm test:schematics`, part of `pnpm test`): plain Node against the compiled collection in
 * `dist/datagrid/schematics` (run `pnpm build:lib` first), so they test the files the published package ships.
 */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['projects/datagrid/tests/schematics/**/*.test.ts'],
    environment: 'node',
    globals: false,
    testTimeout: 30_000,
  },
});
