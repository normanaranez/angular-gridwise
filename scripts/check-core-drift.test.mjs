// Tests for check-core-drift.mjs. Run with `node --test scripts/`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = join(dirname(fileURLToPath(import.meta.url)), 'check-core-drift.mjs');
const gitEnv = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

function write(root, path, text) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

function git(cwd, ...args) {
  const r = spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8', env: gitEnv });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
}

/** A React repo with one commit holding `files` (paths under packages/datagrid). */
function reactRepo(files) {
  const dir = mkdtempSync(join(tmpdir(), 'drift-react-'));
  git(dir, 'init', '-q');
  for (const [path, text] of Object.entries(files)) write(dir, `packages/datagrid/${path}`, text);
  git(dir, 'add', '-A');
  git(dir, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'react');
  return { dir, commit: git(dir, 'rev-parse', 'HEAD') };
}

/** An Angular repo with a manifest and `files` (paths from the repo root). */
function angularRepo(manifest, files = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'drift-angular-'));
  write(dir, 'scripts/core-drift.json', JSON.stringify(manifest));
  for (const [path, text] of Object.entries(files)) write(dir, path, text);
  return dir;
}

function manifestFor(commit, lists) {
  return {
    react: commit,
    map: { 'src/': 'projects/datagrid/src/lib/', 'tests/': 'projects/datagrid/tests/' },
    same: [],
    patch: [],
    exempt: {},
    ...lists,
  };
}

function run(root, react, ...args) {
  return spawnSync('node', [script, ...args], {
    encoding: 'utf8',
    env: { ...process.env, DRIFT_ROOT: root, REACT_DIR: react },
  });
}

test('identical copied file passes', () => {
  const react = reactRepo({ 'src/core/format.ts': "import { x } from '@tanstack/react-table';\nexport const a = 1;\n" });
  const root = angularRepo(manifestFor(react.commit, { same: ['src/core/format.ts'] }), {
    'projects/datagrid/src/lib/core/format.ts': "import { x } from '@tanstack/angular-table';\nexport const a = 1;\n",
  });
  const r = run(root, react.dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('test files map .test.ts(x) to .spec.ts', () => {
  const react = reactRepo({ 'tests/unit/format.test.ts': 'it("a", () => {});\n' });
  const root = angularRepo(manifestFor(react.commit, { same: ['tests/unit/format.test.ts'] }), {
    'projects/datagrid/tests/unit/format.spec.ts': 'it("a", () => {});\n',
  });
  const r = run(root, react.dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('changed copied file fails and names the file', () => {
  const react = reactRepo({ 'src/core/format.ts': 'export const a = 1;\n' });
  const root = angularRepo(manifestFor(react.commit, { same: ['src/core/format.ts'] }), {
    'projects/datagrid/src/lib/core/format.ts': 'export const a = 2;\n',
  });
  const r = run(root, react.dir);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /src\/core\/format\.ts/);
});

test('missing copied file fails', () => {
  const react = reactRepo({ 'src/core/format.ts': 'export const a = 1;\n' });
  const root = angularRepo(manifestFor(react.commit, { same: ['src/core/format.ts'] }));
  const r = run(root, react.dir);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /format\.ts/);
});

test('patched file passes when the patch reproduces it', () => {
  const react = reactRepo({ 'src/core/format.ts': 'export const a = 1;\nexport const b = 2;\n' });
  const root = angularRepo(manifestFor(react.commit, { patch: ['src/core/format.ts'] }), {
    'projects/datagrid/src/lib/core/format.ts': 'export const a = 1;\nexport const b = 3;\n',
  });
  assert.equal(run(root, react.dir, '--write').status, 0);
  const r = run(root, react.dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  write(root, 'projects/datagrid/src/lib/core/format.ts', 'export const a = 9;\nexport const b = 3;\n');
  const changed = run(root, react.dir);
  assert.notEqual(changed.status, 0);
  assert.match(changed.stdout + changed.stderr, /src\/core\/format\.ts/);
});

test('missing react commit fails', () => {
  const react = reactRepo({ 'src/a.ts': '' });
  const missing = 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef';
  const root = angularRepo(manifestFor(missing, { exempt: { 'src/a.ts': 'x' } }));
  const r = run(root, react.dir);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, new RegExp(missing));
});

test('unlisted shared file fails', () => {
  const react = reactRepo({ 'src/a.ts': '', 'src/b.ts': '' });
  const root = angularRepo(manifestFor(react.commit, { exempt: { 'src/a.ts': 'x' } }));
  const r = run(root, react.dir);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /src\/b\.ts/);
});

test('a file listed twice fails', () => {
  const react = reactRepo({ 'src/a.ts': '' });
  const root = angularRepo(manifestFor(react.commit, { same: ['src/a.ts'], exempt: { 'src/a.ts': 'x' } }), {
    'projects/datagrid/src/lib/a.ts': '',
  });
  const r = run(root, react.dir);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /src\/a\.ts/);
});

test('a listed file react does not have fails', () => {
  const react = reactRepo({ 'src/a.ts': '' });
  const root = angularRepo(manifestFor(react.commit, { exempt: { 'src/a.ts': 'x', 'src/gone.ts': 'x' } }));
  const r = run(root, react.dir);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /src\/gone\.ts/);
});

test('react working-tree edits are ignored', () => {
  const react = reactRepo({ 'src/core/format.ts': 'export const a = 1;\n' });
  write(react.dir, 'packages/datagrid/src/core/format.ts', 'export const a = 2;\n');
  const root = angularRepo(manifestFor(react.commit, { same: ['src/core/format.ts'] }), {
    'projects/datagrid/src/lib/core/format.ts': 'export const a = 1;\n',
  });
  const r = run(root, react.dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('a React commit without library files fails instead of passing with nothing checked', () => {
  const dir = mkdtempSync(join(tmpdir(), 'drift-react-'));
  git(dir, 'init', '-q');
  write(dir, 'README.md', 'not the library');
  git(dir, 'add', '-A');
  git(dir, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'react');
  const root = angularRepo(manifestFor(git(dir, 'rev-parse', 'HEAD'), {}));
  const r = run(root, dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /no files under packages\/datagrid/);
});

test('the most specific "map" prefix wins, whatever the manifest order', () => {
  const react = reactRepo({ 'src/styles.css': 'a {}\n' });
  const manifest = manifestFor(react.commit, { same: ['src/styles.css'] });
  // The broad prefix first: first-match would look for projects/datagrid/src/lib/styles.css.
  manifest.map = { 'src/': 'projects/datagrid/src/lib/', 'src/styles.css': 'projects/datagrid/src/styles.css' };
  const root = angularRepo(manifest, { 'projects/datagrid/src/styles.css': 'a {}\n' });
  const r = run(root, react.dir);
  assert.equal(r.status, 0, r.stderr);
});

test('test imports of ../../src and ../src map to src/lib', () => {
  const react = reactRepo({
    'tests/unit/a.test.ts': "import { x } from '../../src/core/a';\nimport { y } from '../../src';\nconst s = '../../src/not-an-import';\n",
    'tests/fixtures.ts': "import type { T } from '../src';\n",
  });
  const manifest = manifestFor(react.commit, { same: ['tests/unit/a.test.ts', 'tests/fixtures.ts'] });
  const ok = angularRepo(manifest, {
    'projects/datagrid/tests/unit/a.spec.ts': "import { x } from '../../src/lib/core/a';\nimport { y } from '../../src/lib';\nconst s = '../../src/not-an-import';\n",
    'projects/datagrid/tests/fixtures.ts': "import type { T } from '../src/lib';\n",
  });
  const r = run(ok, react.dir);
  assert.equal(r.status, 0, r.stderr);

  // Only import specifiers are rewritten: a string that merely looks like the path must stay as React has it.
  const rewroteString = angularRepo(manifest, {
    'projects/datagrid/tests/unit/a.spec.ts': "import { x } from '../../src/lib/core/a';\nimport { y } from '../../src/lib';\nconst s = '../../src/lib/not-an-import';\n",
    'projects/datagrid/tests/fixtures.ts': "import type { T } from '../src/lib';\n",
  });
  assert.equal(run(rewroteString, react.dir).status, 1);
});
