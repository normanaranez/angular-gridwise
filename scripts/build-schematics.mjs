#!/usr/bin/env node
/**
 * Builds the `ng add` schematic into dist/datagrid/schematics (part of `pnpm build:lib`, after `ng build datagrid`):
 * compiles the TypeScript to CommonJS and copies the JSON files the Angular CLI reads, as Angular's "Schematics for
 * libraries" guide does.
 */
import { execFileSync } from 'node:child_process';
import { cpSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const src = join(root, 'projects/datagrid/schematics');
const out = join(root, 'dist/datagrid/schematics');

execFileSync(join(root, 'node_modules/.bin/tsc'), ['-p', join(root, 'projects/datagrid/tsconfig.schematics.json')], { stdio: 'inherit' });

const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
for (const file of walk(src).filter((f) => f.endsWith('.json'))) cpSync(file, join(out, relative(src, file)));
