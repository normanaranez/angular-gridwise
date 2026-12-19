import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// CI builds before testing; locally, run `pnpm build:lib` first or these are skipped.
const dist = resolve('dist/datagrid');
const built = existsSync(resolve(dist, 'package.json'));
if (!built) console.warn('[buildOutput] dist/datagrid not built; run `pnpm build:lib` to check the build output');

describe.runIf(built)('build output', () => {
  const read = (file: string) => readFileSync(resolve(dist, file), 'utf8');

  it('exports ., ./headless, ./angular-query and ./styles.css', () => {
    const exports = JSON.parse(read('package.json')).exports;
    expect(Object.keys(exports)).toEqual(
      expect.arrayContaining(['.', './headless', './angular-query', './styles.css', './package.json']),
    );
  });

  it('ships the compiled styles', () => {
    expect(read('styles.css')).toContain('--dg-');
  });

  // Tailwind v4 also scans the directory it runs in: built from the repo root, the styles picked up the docs app's
  // classes (React builds inside its package). Classes only the docs use must not ship.
  it('the styles carry only the library\'s classes', () => {
    const css = read('styles.css');
    // Joined at run time: written whole here, Tailwind would find them in this (scanned) file.
    const docsOnly = [['--gw', 'gradient-primary'], ['.row', '500'], ['.text-red', '600'], ['.lg\\:', 'block']].map((p) => p.join(p[0]!.endsWith(':') ? '' : '-'));
    for (const cls of docsOnly) expect(css).not.toContain(cls);
  });

  it('ships the ng add schematic as CommonJS next to its collection', () => {
    expect(JSON.parse(read('package.json')).schematics).toBe('./schematics/collection.json');
    expect(JSON.parse(read('schematics/package.json')).type).toBe('commonjs');
    expect(read('schematics/ng-add/index.js')).toContain('exports.ngAdd');
    expect(JSON.parse(read('schematics/ng-add/schema.json')).properties.project.type).toBe('string');
  });

  it('main bundle does not import the angular-query adapter', () => {
    expect(read('fesm2022/gridwise-angular.mjs')).not.toContain('@tanstack/angular-query');
  });

  it('headless bundle does not import the angular-query adapter', () => {
    expect(read('fesm2022/gridwise-angular-headless.mjs')).not.toContain('@tanstack/angular-query');
  });

  // The repro template reaches dist through tsconfig `paths`, which never reads `exports`; only a real install does.
  it('the packed library resolves every entry through its exports map', () => {
    const run = spawnSync('node', ['scripts/check-pack.mjs'], { encoding: 'utf8' });
    expect(run.status, run.stdout + run.stderr).toBe(0);
  }, 120_000);
});
