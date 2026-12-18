#!/usr/bin/env node
/**
 * Checks that files copied from @gridwise/react still match React's at the pinned commit.
 *
 *   node scripts/check-core-drift.mjs [--write]
 *
 * scripts/core-drift.json:
 *   react   – the react-gridwise commit the port follows;
 *   map     – React path prefix (under packages/datagrid) → Angular path prefix (from the repo root);
 *   same    – React paths whose Angular copy is identical after the substitutions below;
 *   patch   – React paths whose Angular copy differs only by scripts/drift/<react path>.patch;
 *   exempt  – React path → reason, for files rewritten for Angular or not ported yet.
 * Every file under packages/datagrid/{src,tests} at that commit must be in exactly one list.
 *
 * React is read with `git show <commit>:<path>`, never from its working tree.
 * --write regenerates the patches of `patch` entries; review their diff before committing.
 *
 * REACT_DIR: a react-gridwise clone that has the commit (default ../react-gridwise).
 * DRIFT_ROOT: the angular-gridwise root (default this script's parent).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const write = process.argv.includes('--write');
const root = resolve(process.env.DRIFT_ROOT ?? join(dirname(fileURLToPath(import.meta.url)), '..'));
const reactDir = resolve(process.env.REACT_DIR ?? join(root, '..', 'react-gridwise'));
const manifest = JSON.parse(readFileSync(join(root, 'scripts', 'core-drift.json'), 'utf8'));
const { react: commit, map, same = [], patch = [], exempt = {} } = manifest;
const patchDir = join(root, 'scripts', 'drift');
const pkg = 'packages/datagrid';
const problems = [];

/** Import and name substitutions applied to React's text before comparing. */
const SUBSTITUTIONS = [
  [/@tanstack\/react-/g, '@tanstack/angular-'],
  [/@gridwise\/react/g, '@gridwise/angular'],
  [/react-gridwise/g, 'angular-gridwise'],
  // React's tests import the library from `src/`; the Angular library sources sit in `src/lib/`. Only import and export
  // specifiers are rewritten, never strings that happen to look like the path.
  [/(from\s+['"])\.\.\/\.\.\/src(?=['"/])/g, '$1../../src/lib'],
  [/(from\s+['"])\.\.\/src(?=['"/])/g, '$1../src/lib'],
];

// A clean git environment, so the user's diff or colour settings can't change what is compared.
const gitEnv = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_COUNT: '0' };
function git(cwd, args) {
  return spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8', env: gitEnv, maxBuffer: 64 * 1024 * 1024 });
}

function angularPath(reactPath) {
  // The longest matching prefix, so `src/styles.css` beats `src/` whatever the manifest order.
  const prefix = Object.keys(map)
    .filter((p) => reactPath.startsWith(p))
    .sort((a, b) => b.length - a.length)[0];
  if (!prefix) return null;
  return map[prefix] + reactPath.slice(prefix.length).replace(/\.test\.tsx?$/, '.spec.ts').replace(/\.tsx$/, '.ts');
}

function reactText(reactPath) {
  const r = git(reactDir, ['show', `${commit}:${pkg}/${reactPath}`]);
  if (r.status !== 0) throw new Error(`cannot read ${reactPath} at ${commit}: ${r.stderr.trim()}`);
  return SUBSTITUTIONS.reduce((text, [from, to]) => text.replace(from, to), r.stdout);
}

/** Unified diff from React's (substituted) text to the Angular file, with stable headers. */
function diff(reactPath, angularText) {
  const dir = mkdtempSync(join(tmpdir(), 'drift-'));
  try {
    writeFileSync(join(dir, 'react'), reactText(reactPath));
    writeFileSync(join(dir, 'angular'), angularText);
    const r = git(dir, ['diff', '--no-index', '--no-color', '--diff-algorithm=myers', 'react', 'angular']);
    // 0 = same, 1 = different; anything else is a git error, whose empty stdout would read as "same".
    if (r.status !== 0 && r.status !== 1) throw new Error(`git diff failed for ${reactPath}: ${r.stderr.trim()}`);
    return r.stdout;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const commitCheck = git(reactDir, ['cat-file', '-e', `${commit}^{commit}`]);
if (commitCheck.status !== 0) {
  console.error(`React commit ${commit} not found in ${reactDir}. Fetch it, or set REACT_DIR.`);
  process.exit(1);
}

const listing = git(reactDir, ['ls-tree', '-r', '--name-only', commit, `${pkg}/src`, `${pkg}/tests`]);
if (listing.status !== 0) {
  console.error(`Cannot list ${pkg} at ${commit}: ${listing.stderr.trim()}`);
  process.exit(1);
}
const reactFiles = new Set(listing.stdout.split('\n').filter(Boolean).map((p) => p.slice(pkg.length + 1)));
// A wrong commit or package path would otherwise check nothing and report "in sync".
if (reactFiles.size === 0) {
  console.error(`React has no files under ${pkg}/src or ${pkg}/tests at ${commit}; check "react" in scripts/core-drift.json.`);
  process.exit(1);
}

const listed = new Map();
for (const [list, paths] of [['same', same], ['patch', patch], ['exempt', Object.keys(exempt)]]) {
  for (const p of paths) {
    if (listed.has(p)) problems.push(`${p}: listed in both "${listed.get(p)}" and "${list}"`);
    else listed.set(p, list);
  }
}
for (const p of reactFiles) if (!listed.has(p)) problems.push(`${p}: in React but not in scripts/core-drift.json`);
for (const p of listed.keys()) if (!reactFiles.has(p)) problems.push(`${p}: listed but React has no such file at ${commit}`);

for (const p of [...same, ...patch]) {
  if (!reactFiles.has(p)) continue;
  const target = angularPath(p);
  if (!target) {
    problems.push(`${p}: no "map" prefix matches`);
    continue;
  }
  const file = join(root, target);
  if (!existsSync(file)) {
    problems.push(`${p}: Angular copy ${target} is missing`);
    continue;
  }
  const changes = diff(p, readFileSync(file, 'utf8'));
  const patchFile = join(patchDir, `${p}.patch`);
  if (same.includes(p)) {
    if (changes) problems.push(`${p}: ${target} differs from React (move it to "patch", or sync it)\n${changes}`);
  } else if (write) {
    mkdirSync(dirname(patchFile), { recursive: true });
    writeFileSync(patchFile, changes);
  } else if (!existsSync(patchFile)) {
    problems.push(`${p}: scripts/drift/${p}.patch is missing (run with --write)`);
  } else if (readFileSync(patchFile, 'utf8') !== changes) {
    problems.push(`${p}: ${target} no longer matches React + scripts/drift/${p}.patch`);
  }
}

if (problems.length) {
  console.error(`Drift from react-gridwise@${commit.slice(0, 7)}:\n\n${problems.join('\n')}`);
  process.exit(1);
}
console.log(`In sync with react-gridwise@${commit.slice(0, 7)}: ${same.length} same, ${patch.length} patched, ${Object.keys(exempt).length} exempt.`);
