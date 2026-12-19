/**
 * `ng add @gridwise/angular` (`pnpm test:schematics`, part of `pnpm test`). Runs in plain Node against the built
 * collection in `dist/datagrid/schematics` (from `pnpm build:lib`), the files `ng add` loads from the installed package.
 */
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { SchematicTestRunner, type UnitTestTree } from '@angular-devkit/schematics/testing';
import { beforeEach, describe, expect, it } from 'vitest';

const fromRoot = (path: string) => fileURLToPath(new URL(`../../../../${path}`, import.meta.url));
const collection = fromRoot('dist/datagrid/schematics/collection.json');
const runner = new SchematicTestRunner('@gridwise/angular', collection);
const angular = new SchematicTestRunner(
  '@schematics/angular',
  fromRoot('node_modules/@schematics/angular/collection.json'),
);
const STYLES = '@gridwise/angular/styles.css';

type Targets = Record<string, { options?: { styles?: unknown[] } }>;
const targets = (tree: UnitTestTree, project: string): Targets =>
  (
    JSON.parse(tree.readContent('/angular.json')) as {
      projects: Record<string, { architect: Targets }>;
    }
  ).projects[project]!.architect;

async function workspace(...apps: string[]): Promise<UnitTestTree> {
  let tree = await angular.runSchematic('workspace', {
    name: 'ws',
    newProjectRoot: 'projects',
    version: '22.3.0',
  });
  for (const name of apps)
    tree = await angular.runSchematic(
      'application',
      { name, style: 'css', skipInstall: true },
      tree,
    );
  return tree;
}

describe('ng add', () => {
  let tree: UnitTestTree;
  beforeEach(async () => {
    tree = await workspace('app');
  });

  it('adds the stylesheet to the app build styles, after the app stylesheet', async () => {
    const out = await runner.runSchematic('ng-add', {}, tree);
    expect(targets(out, 'app').build!.options!.styles).toEqual([
      'projects/app/src/styles.css',
      STYLES,
    ]);
  });

  it('adds it to the test target styles too, when that target lists styles', async () => {
    const json = JSON.parse(tree.readContent('/angular.json'));
    json.projects.app.architect.test.options = {
      ...json.projects.app.architect.test.options,
      styles: ['projects/app/src/styles.css'],
    };
    tree.overwrite('/angular.json', JSON.stringify(json));
    const out = await runner.runSchematic('ng-add', {}, tree);
    expect(targets(out, 'app').test!.options!.styles).toEqual([
      'projects/app/src/styles.css',
      STYLES,
    ]);
  });

  it('leaves a test target without a styles list alone', async () => {
    const before = targets(tree, 'app').test;
    const out = await runner.runSchematic('ng-add', {}, tree);
    expect(targets(out, 'app').test).toEqual(before);
  });

  it('running it twice adds the stylesheet once', async () => {
    const once = await runner.runSchematic('ng-add', {}, tree);
    const twice = await runner.runSchematic('ng-add', {}, once);
    expect(targets(twice, 'app').build!.options!.styles).toEqual([
      'projects/app/src/styles.css',
      STYLES,
    ]);
  });

  it('keeps an entry already written as an object', async () => {
    const json = JSON.parse(tree.readContent('/angular.json'));
    json.projects.app.architect.build.options.styles = [{ input: STYLES, inject: true }];
    tree.overwrite('/angular.json', JSON.stringify(json));
    const out = await runner.runSchematic('ng-add', {}, tree);
    expect(targets(out, 'app').build!.options!.styles).toEqual([{ input: STYLES, inject: true }]);
  });

  it('picks the named --project', async () => {
    tree = await workspace('one', 'two');
    const out = await runner.runSchematic('ng-add', { project: 'two' }, tree);
    expect(targets(out, 'two').build!.options!.styles).toContain(STYLES);
    expect(targets(out, 'one').build!.options!.styles).not.toContain(STYLES);
  });

  it('asks for --project when the workspace has several applications', async () => {
    tree = await workspace('one', 'two');
    await expect(runner.runSchematic('ng-add', {}, tree)).rejects.toThrow(
      'Pass --project: this workspace has several applications (one, two).',
    );
  });

  it('fails clearly for an unknown project', async () => {
    await expect(runner.runSchematic('ng-add', { project: 'nope' }, tree)).rejects.toThrow(
      'Project "nope" not found.',
    );
  });

  it('fails clearly for a library project', async () => {
    tree = await angular.runSchematic('library', { name: 'lib', skipInstall: true }, tree);
    await expect(runner.runSchematic('ng-add', { project: 'lib' }, tree)).rejects.toThrow(
      'Project "lib" is a library. ng add @gridwise/angular sets up applications.',
    );
  });

  // The Angular CLI redirects @angular-devkit/* requires only for first-party packages; ours get plain Node resolution,
  // which fails under pnpm `hoist=false` or Yarn PnP, where the app doesn't depend on the devkit itself.
  it('the built factory requires no packages, only its own files', () => {
    const js = readFileSync(fromRoot('dist/datagrid/schematics/ng-add/index.js'), 'utf8');
    const required = [...js.matchAll(/require\(["']([^"']+)["']\)/g)].map((m) => m[1]);
    expect(required.filter((id) => !id!.startsWith('.'))).toEqual([]);
  });

  // Yarn classic doesn't install peer dependencies, and the grid needs @angular/cdk (drag and drop, overlays).
  it('adds @angular/cdk at the app\'s Angular range and installs it when the app lacks it', async () => {
    const pkg = JSON.parse(tree.readContent('/package.json'));
    expect(pkg.dependencies['@angular/cdk']).toBeUndefined();
    const out = await runner.runSchematic('ng-add', {}, tree);
    const after = JSON.parse(out.readContent('/package.json'));
    const major = /\d+/.exec(pkg.dependencies['@angular/core'])![0];
    expect(after.dependencies['@angular/cdk']).toBe(`^${major}.0.0`);
    expect(runner.tasks.map((t) => [t.name, (t.options as { command?: string }).command])).toEqual([['node-package', 'install']]);
  });

  // Core and CDK patch versions aren't in lockstep (core 22.0.8 has no CDK 22.0.8): take the major only.
  it('adds @angular/cdk at the major of an exactly pinned @angular/core', async () => {
    const pkg = JSON.parse(tree.readContent('/package.json'));
    pkg.dependencies['@angular/core'] = '22.0.8';
    tree.overwrite('/package.json', JSON.stringify(pkg, null, 2) + '\n');
    const out = await runner.runSchematic('ng-add', {}, tree);
    expect(JSON.parse(out.readContent('/package.json')).dependencies['@angular/cdk']).toBe('^22.0.0');
  });

  it('keeps the order of an unsorted dependencies list, adding @angular/cdk at the end', async () => {
    const pkg = JSON.parse(tree.readContent('/package.json'));
    const names = Object.keys(pkg.dependencies).reverse();
    pkg.dependencies = Object.fromEntries(names.map((n) => [n, pkg.dependencies[n]]));
    tree.overwrite('/package.json', JSON.stringify(pkg, null, 2) + '\n');
    const out = await runner.runSchematic('ng-add', {}, tree);
    expect(Object.keys(JSON.parse(out.readContent('/package.json')).dependencies)).toEqual([...names, '@angular/cdk']);
  });

  it('leaves package.json alone and installs nothing when the app already has @angular/cdk', async () => {
    const pkg = JSON.parse(tree.readContent('/package.json'));
    pkg.dependencies['@angular/cdk'] = '^22.0.0';
    tree.overwrite('/package.json', JSON.stringify(pkg, null, 2) + '\n');
    const before = tree.readContent('/package.json');
    const out = await runner.runSchematic('ng-add', {}, tree);
    expect(out.readContent('/package.json')).toBe(before);
    expect(runner.tasks).toEqual([]);
  });

  it('keeps the rest of angular.json and its two-space format', async () => {
    const before = JSON.parse(tree.readContent('/angular.json'));
    const out = await runner.runSchematic('ng-add', {}, tree);
    before.projects.app.architect.build.options.styles.push(STYLES);
    expect(out.readContent('/angular.json')).toBe(JSON.stringify(before, null, 2) + '\n');
  });
});
