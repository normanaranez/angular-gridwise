import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const pkg = JSON.parse(readFileSync(resolve('projects/datagrid/package.json'), 'utf8'));

it('stays private until 0.1.0 is released on request', () => {
  expect(pkg.private).toBe(true);
});

it('is @gridwise/angular 0.1.0, MIT, ESM', () => {
  expect([pkg.name, pkg.version, pkg.license, pkg.type]).toEqual(['@gridwise/angular', '0.1.0', 'MIT', 'module']);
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
