// `ng test` resolves imports left in shared chunks from the workspace root, so every library dependency must also be
// installed there (CLAUDE.md lessons, 2026-12-18). Run with `node --test scripts/`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));

test('every library dependency is also a root dependency with the same range', () => {
  const lib = read('projects/datagrid/package.json');
  const root = read('package.json');
  const rootDeps = { ...root.dependencies, ...root.devDependencies };
  const missing = Object.entries(lib.dependencies ?? {}).filter(([name, range]) => rootDeps[name] !== range);
  assert.deepEqual(missing, [], 'add these to the root devDependencies with the library range');
});
