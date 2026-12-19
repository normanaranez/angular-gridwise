#!/usr/bin/env node
/**
 * Non-blocking visual-parity report (spec §5.4): compares each Angular visual baseline (e2e/visual.spec.ts-snapshots)
 * with React's at the commit pinned in scripts/core-drift.json, over the area both images share, and prints a
 * Markdown table (also appended to $GITHUB_STEP_SUMMARY in CI). Differences never fail it (Angular's own baselines are
 * the gate); it exits non-zero only when it can't run (no snapshots folder or drift manifest). CI runs it non-blocking.
 *
 * REACT_DIR: a react-gridwise clone that has the commit (default ../react-gridwise).
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

const SNAPSHOTS = 'e2e/visual.spec.ts-snapshots';

/** Compares the top-left area two PNGs share. `a` is Angular's, `b` React's. */
export function compareImages(a, b) {
  const pa = PNG.sync.read(a);
  const pb = PNG.sync.read(b);
  const width = Math.min(pa.width, pb.width);
  const height = Math.min(pa.height, pb.height);
  const crop = (img) => {
    const out = Buffer.alloc(width * height * 4);
    for (let y = 0; y < height; y++) img.data.copy(out, y * width * 4, y * img.width * 4, (y * img.width + width) * 4);
    return out;
  };
  // Same threshold as Playwright's toHaveScreenshot default.
  const diffPixels = width && height ? pixelmatch(crop(pa), crop(pb), null, width, height, { threshold: 0.2 }) : 0;
  return {
    a: { width: pa.width, height: pa.height },
    b: { width: pb.width, height: pb.height },
    width,
    height,
    diffPixels,
    diffRatio: width && height ? diffPixels / (width * height) : 0,
  };
}

/** Markdown table: one row per snapshot; `rows` are `{ name, result }` or `{ name, error }`. */
export function renderReport(rows) {
  const lines = [
    `## Visual parity with React`,
    '',
    'Angular baseline against React’s at the pinned commit, compared over the area both share. Informational only.',
    '',
    '| Snapshot | Angular | React | Pixels that differ |',
    '| --- | --- | --- | --- |',
  ];
  for (const { name, result, error } of rows) {
    if (error) lines.push(`| ${name} | – | – | error: ${error} |`);
    else
      lines.push(
        `| ${name} | ${result.a.width}×${result.a.height} | ${result.b.width}×${result.b.height} | ${(result.diffRatio * 100).toFixed(2)}% |`,
      );
  }
  return lines.join('\n') + '\n';
}

function main() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const reactDir = resolve(process.env.REACT_DIR ?? join(root, '..', 'react-gridwise'));
  const { react: commit } = JSON.parse(readFileSync(join(root, 'scripts/core-drift.json'), 'utf8'));
  const rows = readdirSync(join(root, SNAPSHOTS))
    .filter((f) => f.endsWith('.png'))
    .sort()
    .map((file) => {
      const name = file.replace(/-chromium-linux\.png$/, '');
      let react;
      try {
        react = execFileSync('git', ['-C', reactDir, 'show', `${commit}:${SNAPSHOTS}/${file}`], {
          maxBuffer: 64 * 1024 * 1024,
          stdio: ['ignore', 'pipe', 'ignore'],
        });
      } catch {
        return { name, error: 'no React baseline at the pin' };
      }
      try {
        return { name, result: compareImages(readFileSync(join(root, SNAPSHOTS, file)), react) };
      } catch (e) {
        return { name, error: e instanceof Error ? e.message : String(e) };
      }
    });
  const md = renderReport(rows);
  process.stdout.write(md);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
