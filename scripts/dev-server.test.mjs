// `pnpm dev` (ng serve docs) must serve every module the docs load. The production build bundles with esbuild, so a
// dependency that only breaks Vite's dev pre-bundling (ngx-markdown's optional `marked-katex-extension` import did)
// passes the build, the unit tests and e2e, and fails only here. Run with `pnpm test:scripts`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const port = 4300 + Math.floor(Math.random() * 600);
const base = `http://localhost:${port}`;

async function waitFor(url, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`${url} did not answer within ${ms} ms`);
}

/** Module URLs a dev-server module imports: static `from "/…"`, side-effect `import "/…"` and dynamic `import("/…")`. */
function imports(code) {
  const urls = new Set();
  for (const m of code.matchAll(/(?:from|import)\s*\(?\s*["'](\/[^"']+)["']/g)) urls.add(m[1]);
  return urls;
}

test('the dev server serves every module the docs load', { timeout: 240_000 }, async () => {
  const server = spawn(process.execPath, [join(root, 'node_modules/@angular/cli/bin/ng.js'), 'serve', 'docs', '--port', String(port)], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: true,
  });
  let log = '';
  server.stdout.on('data', (d) => (log += d));
  server.stderr.on('data', (d) => (log += d));
  try {
    await waitFor(base, 180_000);
    const html = await (await fetch(`${base}/getting-started`)).text();
    const queue = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => new URL(m[1], base).pathname);
    const seen = new Set();
    const failed = [];
    while (queue.length) {
      const path = queue.shift();
      if (seen.has(path) || path.startsWith('/@vite/')) continue;
      seen.add(path);
      const res = await fetch(base + path);
      if (!res.ok) {
        failed.push(`${res.status} ${path.replace(/\?.*/, '')}`);
        continue;
      }
      if (/javascript/.test(res.headers.get('content-type') ?? '')) for (const url of imports(await res.text())) queue.push(url);
    }
    assert.ok(seen.size > 5, `only reached ${[...seen].join(', ')}`);
    assert.deepEqual(failed, [], log.slice(-2000));
  } finally {
    process.kill(-server.pid, 'SIGTERM');
  }
});
