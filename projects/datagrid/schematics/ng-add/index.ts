/**
 * `ng add @gridwise/angular`: adds the grid's stylesheet to an application's `angular.json` styles (spec §5.5). The
 * Angular CLI installs the package first (`"ng-add": { "save": "dependencies" }` in its package.json).
 */
import { type Rule, SchematicsException } from '@angular-devkit/schematics';
import { updateWorkspace } from '@schematics/angular/utility';
import type { Schema } from './schema';

const STYLES = '@gridwise/angular/styles.css';

type Workspace = Parameters<Parameters<typeof updateWorkspace>[0]>[0];

function applicationName(workspace: Workspace, requested: string | undefined): string {
  if (requested) return requested;
  const apps = [...workspace.projects].filter(([, p]) => p.extensions['projectType'] === 'application').map(([name]) => name);
  if (apps.length === 1) return apps[0]!;
  if (apps.length === 0) throw new SchematicsException('No application found in this workspace.');
  throw new SchematicsException(`Pass --project: this workspace has several applications (${apps.join(', ')}).`);
}

const lists = (styles: unknown[]) =>
  styles.some((s) => s === STYLES || (typeof s === 'object' && s !== null && (s as { input?: unknown }).input === STYLES));

export function ngAdd(options: Schema): Rule {
  return updateWorkspace((workspace) => {
    const name = applicationName(workspace, options.project);
    const project = workspace.projects.get(name);
    if (!project) throw new SchematicsException(`Project "${name}" not found.`);
    if (project.extensions['projectType'] !== 'application') {
      throw new SchematicsException(`Project "${name}" is a library. ng add @gridwise/angular sets up applications.`);
    }
    const build = project.targets.get('build');
    if (!build) throw new SchematicsException(`Project "${name}" has no build target.`);
    build.options ??= {};
    const styles = Array.isArray(build.options['styles']) ? build.options['styles'] : [];
    if (!lists(styles)) build.options['styles'] = [...styles, STYLES];
    // A test target that lists its own styles (Karma, or unit-test with `styles`) renders the grid unstyled without it.
    const test = project.targets.get('test')?.options;
    if (test && Array.isArray(test['styles']) && !lists(test['styles'])) test['styles'] = [...test['styles'], STYLES];
  });
}
