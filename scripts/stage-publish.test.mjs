// `pnpm release` publishes projects/datagrid/dist, a copy of the build in dist/datagrid: pnpm 12 refuses a
// publishConfig.directory outside the package (the 0.2.0 release run failed with ERR_PNPM_INVALID_PUBLISH_DIRECTORY).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stagePublish } from './stage-publish.mjs';

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'stage-'));
  const from = join(dir, 'build');
  const to = join(dir, 'pkg', 'dist');
  mkdirSync(join(from, 'fesm2022'), { recursive: true });
  writeFileSync(join(from, 'fesm2022', 'x.mjs'), 'export {}');
  writeFileSync(
    join(from, 'package.json'),
    JSON.stringify({ name: '@gridwise/angular', version: '0.2.0', publishConfig: { directory: '../../dist/datagrid', access: 'public' } }),
  );
  return { from, to };
}

test('copies the build into the package', () => {
  const { from, to } = fixture();
  stagePublish(from, to);
  assert.equal(readFileSync(join(to, 'fesm2022', 'x.mjs'), 'utf8'), 'export {}');
});

test("drops the copied manifest's publish directory and keeps its access", () => {
  const { from, to } = fixture();
  stagePublish(from, to);
  const pkg = JSON.parse(readFileSync(join(to, 'package.json'), 'utf8'));
  assert.deepEqual([pkg.version, pkg.publishConfig], ['0.2.0', { access: 'public' }]);
});

test('removes files left from an earlier copy', () => {
  const { from, to } = fixture();
  mkdirSync(to, { recursive: true });
  writeFileSync(join(to, 'stale.js'), '');
  stagePublish(from, to);
  assert.equal(existsSync(join(to, 'stale.js')), false);
});

test('fails when there is no build to copy', () => {
  const { to } = fixture();
  assert.throws(() => stagePublish(join(to, 'missing'), to), /pnpm build:lib/);
});
