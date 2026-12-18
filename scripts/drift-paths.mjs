/**
 * Where files copied from @gridwise/react live in this repo, from scripts/core-drift.json.
 * Shared by check-core-drift.mjs and eslint.config.js.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The Angular path of a React path (under packages/datagrid), or null when no `map` prefix matches. */
export function angularPath(map, reactPath) {
  // The longest matching prefix, so `src/styles.css` beats `src/` whatever the manifest order.
  const prefix = Object.keys(map)
    .filter((p) => reactPath.startsWith(p))
    .sort((a, b) => b.length - a.length)[0];
  if (!prefix) return null;
  return map[prefix] + reactPath.slice(prefix.length).replace(/\.test\.tsx?$/, '.spec.ts').replace(/\.tsx$/, '.ts');
}

/** Angular paths of the TypeScript files kept in step with React (`same` and `patch` entries). */
export function copiedFiles(manifest = readManifest()) {
  return [...(manifest.same ?? []), ...(manifest.patch ?? [])]
    .map((p) => angularPath(manifest.map, p))
    .filter((p) => p?.endsWith('.ts'));
}

function readManifest() {
  return JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'core-drift.json'), 'utf8'));
}
