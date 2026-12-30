// Tests for check-test-twins.mjs. Run with `node --test scripts/`.
import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./check-test-twins.mjs', import.meta.url));

let base;
let react;
let ours;

const git = (...args) => spawnSync('git', ['-C', react, ...args], { encoding: 'utf8' }).stdout.trim();

function put(root, path, text) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

/** React with these test files, pinned here; `lists` go into test-twins.json. */
function setup(files, lists = {}) {
  for (const [path, text] of Object.entries(files)) put(react, path, text);
  git('add', '-A');
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'react');
  put(ours, 'scripts/core-drift.json', JSON.stringify({ react: git('rev-parse', 'HEAD') }));
  put(ours, 'scripts/test-twins.json', JSON.stringify({ library: 'lib', ...lists }));
}

function run() {
  const r = spawnSync(process.execPath, [script], { env: { ...process.env, REACT_DIR: react, TWINS_ROOT: ours }, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
}

function expectRun(code, text) {
  const r = run();
  assert.equal(r.code, code, r.out);
  assert.ok(r.out.includes(text), r.out);
}

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'twins-'));
  react = join(base, 'react');
  ours = join(base, 'ours');
  spawnSync('git', ['init', '-q', react]);
});
afterEach(() => rmSync(base, { recursive: true, force: true }));

const unit = 'packages/datagrid/tests/unit/a.test.tsx';

test('unit and browser tests with the same path and title pass', () => {
  setup({ [unit]: "describe('group', () => { it('works', () => {}); });", 'e2e/b.spec.ts': "test('opens', async () => {});" });
  put(ours, 'lib/tests/unit/a.test.ts', "describe('group', () => { it('works', () => {}); });");
  put(ours, 'e2e/b.spec.ts', "test('opens', async () => {});");
  expectRun(0, '2 of 2');
});

test('a missing test, file or describe fails and names the test', () => {
  setup({ [unit]: "describe('group', () => { it('works', () => {}); it('fails', () => {}); });", 'e2e/b.spec.ts': "test('opens', async () => {});" });
  put(ours, 'lib/tests/unit/a.test.ts', "it('works', () => {}); describe('group', () => { it('fails', () => {}); });");
  const r = run();
  assert.equal(r.code, 1, r.out);
  assert.ok(r.out.includes('tests/unit/a.test.tsx > group > works\n    has no twin'), r.out);
  assert.ok(r.out.includes('e2e/b.spec.ts > opens\n    has no twin'), r.out);
  assert.ok(!r.out.includes('group > fails'), r.out);
});

test('a skipped test is no twin', () => {
  setup({ [unit]: "it('works', () => {});" });
  put(ours, 'lib/tests/unit/a.test.ts', "it.skip('works', () => {});");
  expectRun(1, 'has no twin');
});

test('two tests with one title need two twins', () => {
  setup({ [unit]: "it('works', () => {}); it('works', () => {});" });
  put(ours, 'lib/tests/unit/a.test.ts', "it('works', () => {});");
  assert.equal(run().code, 1);
});

test('generated titles and test.each are compared as written', () => {
  const text = "for (const p of pages) test(`no violations on ${p}`, async () => {}); test.each([1])('takes %s', () => {});";
  setup({ [unit]: text });
  put(ours, 'lib/tests/unit/a.test.ts', text);
  expectRun(0, '2 of 2');
});

test('a renamed title and a written reason pass', () => {
  setup(
    { [unit]: "it('useDataGrid works', () => {}); it('hooks', () => {});" },
    { titles: { 'tests/unit/a.test.tsx > useDataGrid works': 'ours works' }, notPorted: { 'tests/unit/a.test.tsx > hooks': 'no hooks here' } },
  );
  put(ours, 'lib/tests/unit/a.test.ts', "it('ours works', () => {});");
  expectRun(0, '1 have a written reason');
});

test('stale entries fail', () => {
  setup({ [unit]: "it('works', () => {});" }, { titles: { 'tests/unit/a.test.tsx > gone': 'x' }, notPorted: { 'tests/unit/a.test.tsx > works': 'why' } });
  put(ours, 'lib/tests/unit/a.test.ts', "it('works', () => {});");
  const r = run();
  assert.equal(r.code, 1, r.out);
  assert.ok(r.out.includes('gone\n    is in test-twins.json but not in React'), r.out);
  assert.ok(r.out.includes('has a twin: remove it from "notPorted"'), r.out);
});

test('a pin with no tests, or one React does not have, fails', () => {
  setup({ 'README.md': 'x' });
  expectRun(1, 'React has no tests');
  put(ours, 'scripts/core-drift.json', JSON.stringify({ react: '0000000' }));
  expectRun(1, 'Cannot read React');
});
