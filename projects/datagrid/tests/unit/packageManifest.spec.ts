import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const pkg = JSON.parse(readFileSync(resolve('projects/datagrid/package.json'), 'utf8'));

// Released on request (2026-12-19): the first npm version is a 0.x partial release, before the Phase 6 sign-off.
it('is public on npm, with public access', () => {
  expect(pkg.private).toBeUndefined();
  expect(pkg.publishConfig.access).toBe('public');
});

// Changesets owns the version (stable from 1.0.0, 2026-12-19), so only its shape is pinned: a release, no pre-release tag.
it('is @gridwise/angular, MIT, ESM, at a release version', () => {
  expect([pkg.name, pkg.license, pkg.type]).toEqual(['@gridwise/angular', 'MIT', 'module']);
  expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/);
});

it('peers on Angular 22+ and optionally angular-query', () => {
  expect(pkg.peerDependencies).toMatchObject({
    '@angular/core': '>=22.0.0',
    '@angular/common': '>=22.0.0',
    '@angular/cdk': '>=22.0.0',
    '@tanstack/angular-query': '>=5.0.0',
  });
  expect(pkg.peerDependenciesMeta['@tanstack/angular-query'].optional).toBe(true);
});

// pnpm 12 refuses a publish directory outside the package (ERR_PNPM_INVALID_PUBLISH_DIRECTORY, the 0.2.0 release run,
// 2026-12-19): `pnpm release` copies the build from dist/datagrid into projects/datagrid/dist (scripts/stage-publish.mjs).
it('publishes from dist inside the package', () => {
  expect(pkg.publishConfig.directory).toBe('dist');
});

it('marks CSS as the only side effect', () => {
  expect(pkg.sideEffects).toEqual(['**/*.css']);
});

it('declares the ng add schematic, saved as a dependency', () => {
  expect(pkg.schematics).toBe('./schematics/collection.json');
  expect(pkg['ng-add']).toEqual({ save: 'dependencies' });
});
