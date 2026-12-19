/**
 * `ng add @gridwise/angular`: adds the grid's stylesheet to an application's `angular.json` styles (spec §5.5). The
 * Angular CLI installs the package first (`"ng-add": { "save": "dependencies" }` in its package.json).
 *
 * It also adds the peer `@angular/cdk` when the app lacks it (Yarn classic doesn't install peers), at `^<major>.0.0` of
 * the app's `@angular/core` (core and CDK patch versions aren't in lockstep), and schedules the CLI's install.
 *
 * It imports only types: the CLI hands `@angular-devkit/*` to first-party schematics only, so a third-party package
 * gets plain Node resolution, which fails under pnpm `hoist=false` or Yarn PnP when the app doesn't depend on the
 * devkit itself. The factory edits files through the `Tree` it is given, and schedules the install as the plain task
 * configuration `NodePackageInstallTask` produces (`node-package`, run by the CLI's own executor).
 */
import type { Rule, Tree, SchematicContext } from '@angular-devkit/schematics';
import type { Schema } from './schema';

const STYLES = '@gridwise/angular/styles.css';

interface TargetJson {
  options?: Record<string, unknown>;
}
interface ProjectJson {
  projectType?: string;
  architect?: Record<string, TargetJson>;
  targets?: Record<string, TargetJson>;
}
interface WorkspaceJson {
  projects?: Record<string, ProjectJson>;
}

function applicationName(
  projects: Record<string, ProjectJson>,
  requested: string | undefined,
): string {
  if (requested) return requested;
  const apps = Object.keys(projects).filter(
    (name) => projects[name]!.projectType === 'application',
  );
  if (apps.length === 1) return apps[0]!;
  if (apps.length === 0) throw new Error('No application found in this workspace.');
  throw new Error(`Pass --project: this workspace has several applications (${apps.join(', ')}).`);
}

const lists = (styles: unknown[]) =>
  styles.some(
    (s) =>
      s === STYLES ||
      (typeof s === 'object' && s !== null && (s as { input?: unknown }).input === STYLES),
  );

interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

/** Adds `@angular/cdk` at the app's Angular major and schedules an install, when the app doesn't list it yet. */
function addCdk(tree: Tree, context: SchematicContext): void {
  if (!tree.exists('/package.json')) return;
  const text = tree.readText('/package.json');
  const pkg = JSON.parse(text) as PackageJson;
  const has = (name: string) => !!(pkg.dependencies?.[name] ?? pkg.devDependencies?.[name] ?? pkg.peerDependencies?.[name]);
  if (has('@angular/cdk')) return;
  const core = pkg.dependencies?.['@angular/core'] ?? pkg.devDependencies?.['@angular/core'];
  const major = core ? /\d+/.exec(core)?.[0] : undefined;
  if (!major) {
    context.logger.warn('Install @angular/cdk, a peer dependency of @gridwise/angular, at your Angular version.');
    return;
  }
  // Keep the app's order: a sorted list stays sorted, any other order gets the new entry at the end.
  const deps = Object.entries(pkg.dependencies ?? {});
  const sorted = deps.every(([name], i) => i === 0 || deps[i - 1]![0].localeCompare(name) <= 0);
  deps.push(['@angular/cdk', `^${major}.0.0`]);
  if (sorted) deps.sort(([a], [b]) => a.localeCompare(b));
  pkg.dependencies = Object.fromEntries(deps);
  const indent = /^( +|\t)"/m.exec(text)?.[1] ?? '  ';
  tree.overwrite('/package.json', JSON.stringify(pkg, null, indent) + '\n');
  context.addTask({
    toConfiguration: () => ({
      name: 'node-package',
      options: { command: 'install', quiet: true, hideOutput: true, allowScripts: false },
    }),
  });
}

export function ngAdd(options: Schema): Rule {
  return (tree, context) => {
    const path = ['/angular.json', '/.angular.json'].find((p) => tree.exists(p));
    if (!path) throw new Error('No angular.json found. Run ng add inside an Angular workspace.');
    const workspace = JSON.parse(tree.readText(path)) as WorkspaceJson;
    const projects = workspace.projects ?? {};
    const name = applicationName(projects, options.project);
    const project = projects[name];
    if (!project) throw new Error(`Project "${name}" not found.`);
    if (project.projectType !== 'application') {
      throw new Error(
        `Project "${name}" is a library. ng add @gridwise/angular sets up applications.`,
      );
    }
    const targets = project.architect ?? project.targets ?? {};
    const build = targets['build'];
    if (!build) throw new Error(`Project "${name}" has no build target.`);
    build.options ??= {};
    const styles = Array.isArray(build.options['styles']) ? build.options['styles'] : [];
    if (!lists(styles)) build.options['styles'] = [...styles, STYLES];
    // A test target that lists its own styles (Karma, or unit-test with `styles`) renders the grid unstyled without it.
    const test = targets['test']?.options;
    if (test && Array.isArray(test['styles']) && !lists(test['styles']))
      test['styles'] = [...test['styles'], STYLES];
    tree.overwrite(path, JSON.stringify(workspace, null, 2) + '\n');
    addCdk(tree, context);
    return tree;
  };
}
