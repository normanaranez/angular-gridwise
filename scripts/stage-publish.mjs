#!/usr/bin/env node
/**
 * Copies the library build (dist/datagrid) into projects/datagrid/dist, the package's publishConfig.directory.
 * pnpm 12 refuses a publish directory outside the package (ERR_PNPM_INVALID_PUBLISH_DIRECTORY), and the build stays in
 * dist/datagrid because the SSR, schematics, pack and repro checks read it there. Run by `pnpm release`.
 */
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function stagePublish(from, to) {
  if (!existsSync(join(from, 'package.json'))) throw new Error(`no build in ${from}: run pnpm build:lib first`);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
  // The copied manifest is the one pnpm publishes: its own publish directory would point pnpm somewhere else again.
  const manifest = join(to, 'package.json');
  const pkg = JSON.parse(readFileSync(manifest, 'utf8'));
  if (pkg.publishConfig) delete pkg.publishConfig.directory;
  writeFileSync(manifest, JSON.stringify(pkg, null, 2) + '\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  stagePublish(join(root, 'dist/datagrid'), join(root, 'projects/datagrid/dist'));
}
