import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const pkg = JSON.parse(readFileSync(resolve('projects/datagrid/package.json'), 'utf8'));

// Released on request (2026-12-19): the first npm version is a 0.x partial release, before the Phase 6 sign-off.
it('is public on npm, with public access', () => {
  expect(pkg.private).toBeUndefined();
  expect(pkg.publishConfig.access).toBe('public');
});

// Changesets bumps the version in the Version Packages PR, so only the 0.x line is pinned here.
it('is @gridwise/angular 0.x, MIT, ESM', () => {
  expect([pkg.name, pkg.license, pkg.type]).toEqual(['@gridwise/angular', 'MIT', 'module']);
  expect(pkg.version).toMatch(/^0\.\d+\.\d+$/);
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

it('publishes from dist', () => {
  expect(pkg.publishConfig.directory).toBe('../../dist/datagrid');
});

it('marks CSS as the only side effect', () => {
  expect(pkg.sideEffects).toEqual(['**/*.css']);
});

it('declares the ng add schematic, saved as a dependency', () => {
  expect(pkg.schematics).toBe('./schematics/collection.json');
  expect(pkg['ng-add']).toEqual({ save: 'dependencies' });
});
