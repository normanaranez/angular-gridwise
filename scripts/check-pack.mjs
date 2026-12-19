#!/usr/bin/env node
/**
 * Installs the packed library (`npm pack dist/datagrid`) the way an app does, with no tsconfig `paths`, and resolves
 * every entry through its `exports` map: types with tsc (moduleResolution "bundler"), code and styles with esbuild.
 * A missing export or an export pointing at a missing file fails here.
 *
 * Run after `pnpm build:lib`. The install goes in .pack-check/ (git-ignored) at the repo root, never under
 * projects/datagrid: that folder's package.json is also named @gridwise/angular, and bundlers would resolve the name to
 * it (package self-reference) instead of the installed copy. The package's dependencies and peers are linked into
 * .pack-check/node_modules from the workspace, as an app's install would place them.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist/datagrid');
const work = join(root, '.pack-check');

function run(cmd, args, cwd = root) {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8' });
  if (r.status !== 0) {
    console.error(`✘ ${cmd} ${args.join(' ')}\n${r.stdout}${r.stderr}`);
    process.exit(1);
  }
  return r.stdout;
}

if (!existsSync(join(dist, 'package.json'))) {
  console.error('dist/datagrid is not built; run `pnpm build:lib` first.');
  process.exit(1);
}
const { name, exports, dependencies = {}, peerDependencies = {} } = JSON.parse(readFileSync(join(dist, 'package.json'), 'utf8'));

rmSync(work, { recursive: true, force: true });
const pkgDir = join(work, 'node_modules', name);
mkdirSync(pkgDir, { recursive: true });
const [{ filename }] = JSON.parse(run('npm', ['pack', dist, '--pack-destination', work, '--json', '--silent']));
run('tar', ['-xzf', join(work, filename), '-C', pkgDir, '--strip-components=1']);
writeFileSync(join(work, 'package.json'), JSON.stringify({ name: 'pack-check', private: true, type: 'module' }));
for (const dep of Object.keys({ ...dependencies, ...peerDependencies })) {
  const from = [join(root, 'projects/datagrid/node_modules', dep), join(root, 'node_modules', dep)].find((p) => existsSync(p));
  if (!from) continue; // an optional peer that isn't installed
  mkdirSync(dirname(join(work, 'node_modules', dep)), { recursive: true });
  symlinkSync(realpathSync(from), join(work, 'node_modules', dep), 'dir');
}

// The entries the library declares (projects/datagrid/package.json, pinned by packageManifest.spec), each imported by its
// public specifier. Taken from the source manifest, not dist's, so an entry the build drops fails instead of vanishing.
const declared = Object.keys(JSON.parse(readFileSync(join(root, 'projects/datagrid/package.json'), 'utf8')).exports);
const missing = declared.filter((k) => !(k in exports));
if (missing.length) {
  console.error(`✘ dist/datagrid/package.json doesn't export ${missing.join(', ')}`);
  process.exit(1);
}
const entries = declared.filter((k) => k !== './package.json' && !k.endsWith('.css'));
const css = declared.filter((k) => k.endsWith('.css'));
const spec = (k) => (k === '.' ? name : `${name}/${k.slice(2)}`);
writeFileSync(
  join(work, 'main.ts'),
  entries.map((k, i) => `import * as e${i} from '${spec(k)}';`).join('\n') + `\nexport const all = [${entries.map((_, i) => `e${i}`).join(', ')}];\n`,
);
writeFileSync(join(work, 'entry.js'), `import { all } from './main.ts';\nconsole.log(all);\n${css.map((k) => `import '${spec(k)}';`).join('\n')}\n`);
writeFileSync(
  join(work, 'tsconfig.json'),
  JSON.stringify({
    compilerOptions: { strict: true, noEmit: true, target: 'ES2022', module: 'ESNext', moduleResolution: 'bundler', types: [], skipLibCheck: true },
    files: ['main.ts'],
  }),
);

run(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', join(work, 'tsconfig.json')]);

// esbuild ships with @angular/build; resolve it from there rather than adding a dependency.
const require = createRequire(import.meta.url);
const esbuild = require(require.resolve('esbuild', { paths: [dirname(require.resolve('@angular/build/package.json'))] }));
try {
  await esbuild.build({ entryPoints: [join(work, 'entry.js')], bundle: true, write: false, format: 'esm', platform: 'browser', logLevel: 'silent', outdir: join(work, 'out') });
} catch (e) {
  console.error(`✘ esbuild could not bundle the installed package:\n${e.errors?.map((x) => x.text).join('\n') ?? e}`);
  process.exit(1);
}
// `ng add` reads the installed package's `schematics` field and loads the factory the collection names.
const installed = join(work, 'node_modules', ...name.split('/'));
const { schematics } = JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8'));
const collection = join(installed, schematics);
const [file, exported] = JSON.parse(readFileSync(collection, 'utf8')).schematics['ng-add'].factory.split('#');
if (typeof createRequire(collection)(join(dirname(collection), file))[exported] !== 'function') {
  console.error(`✘ ng add: ${schematics} names ${file}#${exported}, which the installed package does not export`);
  process.exit(1);
}
console.log(`Packed ${name} resolves: ${[...entries, ...css].join(', ')}, and its ng add schematic loads`);
