import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

// Tests run from the workspace root (ng test).
const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), 'utf8');

interface Step {
  uses?: string;
  run?: string;
  with?: Record<string, unknown>;
  env?: Record<string, string>;
}
interface Workflow {
  jobs: Record<string, { steps: Step[] }>;
}

const workflow = (name: string) => parse(read(`.github/workflows/${name}`)) as Workflow;
const steps = (wf: Workflow) => Object.values(wf.jobs).flatMap((j) => j.steps);
const runIndex = (list: Step[], cmd: string) => list.findIndex((s) => s.run?.trim() === cmd);

describe('GitHub workflows', () => {
  // The library tests read dist/datagrid (buildOutput.spec), so a test step before the build checks stale or no output.
  it('ci builds the library before running tests', () => {
    for (const name of ['ci.yml', 'release.yml']) {
      const list = steps(workflow(name));
      const build = runIndex(list, 'pnpm build');
      const test = runIndex(list, 'pnpm test');
      expect(build, `${name} runs pnpm build`).toBeGreaterThanOrEqual(0);
      expect(test, `${name} runs pnpm test`).toBeGreaterThan(build);
    }
  });

  it('ci runs the drift check against the pinned React commit', () => {
    const { react } = JSON.parse(read('scripts/core-drift.json')) as { react: string };
    const job = Object.values(workflow('ci.yml').jobs).find((j) => j.steps.some((s) => s.run?.trim() === 'pnpm check:drift'));
    expect(job, 'a job runs pnpm check:drift').toBeTruthy();
    const checkout = job!.steps.find((s) => s.with?.['repository'] === 'normanaranez/react-gridwise');
    expect(checkout?.uses).toMatch(/^actions\/checkout@/);
    expect(checkout?.with?.['ref']).toBe(react);
    const drift = job!.steps.find((s) => s.run?.trim() === 'pnpm check:drift')!;
    expect(drift.env?.['REACT_DIR']).toBe(checkout?.with?.['path']);
    expect(job!.steps.indexOf(drift)).toBeGreaterThan(job!.steps.indexOf(checkout!));
  });

  // `pnpm build` writes the per-route pages, sitemap and noindex 404.html (scripts/seo-pages.mjs); copying index.html
  // over 404.html would undo the noindex.
  it('docs deploy prerenders the per-route pages under the same base', () => {
    const list = steps(workflow('docs.yml'));
    const build = runIndex(list, 'pnpm build');
    const base = '/${{ github.event.repository.name }}/';
    expect(list[build]?.env?.['DOCS_BASE']).toBe(base);
    expect(read('package.json')).toContain('ng build docs --base-href \\"${DOCS_BASE:-/}\\" && node scripts/seo-pages.mjs');
    const chromium = runIndex(list, 'pnpm exec playwright install --with-deps chromium');
    const prerender = runIndex(list, 'pnpm prerender');
    expect(chromium).toBeGreaterThan(build);
    expect(prerender).toBeGreaterThan(chromium);
    expect(list[prerender]?.env?.['DOCS_BASE']).toBe(base);
    expect(list.some((s) => s.run?.includes('404.html'))).toBe(false);
    expect(list.find((s) => s.uses?.startsWith('actions/upload-pages-artifact@'))?.with?.['path']).toBe('dist/docs/browser');
  });

  // An unquoted colour like 0e8a16 parses as a number (or 1e3 as 1000) and label-sync rejects it.
  it('label colours are quoted strings', () => {
    const labels = parse(read('.github/labels.yml')) as { name: string; color: unknown }[];
    expect(labels.length).toBeGreaterThan(0);
    for (const label of labels) expect(typeof label.color, label.name).toBe('string');
    expect(read('.github/labels.yml')).not.toMatch(/color:\s*[0-9a-fA-F]{6}\s*$/m);
  });

  it('changesets writes the changelog against this repo', () => {
    const config = JSON.parse(read('.changeset/config.json')) as { changelog: [string, { repo: string }] };
    expect(config.changelog[1].repo).toBe('normanaranez/angular-gridwise');
  });
});
