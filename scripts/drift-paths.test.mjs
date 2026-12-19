// Tests for drift-paths.mjs. Run with `node --test scripts/`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { angularPath, copiedFiles } from './drift-paths.mjs';

const map = { 'src/styles.css': 'projects/datagrid/src/styles.css', 'src/': 'projects/datagrid/src/lib/', 'tests/': 'projects/datagrid/tests/' };

test('angularPath takes the longest prefix and renames tests and .tsx', () => {
  assert.equal(angularPath(map, 'src/styles.css'), 'projects/datagrid/src/styles.css');
  assert.equal(angularPath(map, 'src/core/a.tsx'), 'projects/datagrid/src/lib/core/a.ts');
  assert.equal(angularPath(map, 'tests/unit/a.test.tsx'), 'projects/datagrid/tests/unit/a.spec.ts');
  assert.equal(angularPath(map, 'other/a.ts'), null);
});

test('copiedFiles lists the Angular paths of same and patch entries, skipping non-TypeScript', () => {
  const manifest = { map, same: ['src/styles.css', 'src/a.ts', 'tests/unit/b.test.ts'], patch: ['src/c.tsx'], exempt: { 'src/d.ts': 'x' } };
  assert.deepEqual(copiedFiles(manifest), [
    'projects/datagrid/src/lib/a.ts',
    'projects/datagrid/tests/unit/b.spec.ts',
    'projects/datagrid/src/lib/c.ts',
  ]);
});
