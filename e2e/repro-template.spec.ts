import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

// The repro template imports the *built* package (dist/datagrid), the way a user's app does, so a missing export or a
// broken package.json fails here even though the docs (which use the library source) still build.
test('the repro template builds against the packaged library', () => {
  execFileSync('pnpm', ['ng', 'build', 'repro-template'], { stdio: 'pipe' });
  const out = 'dist/repro-template/browser';
  expect(readFileSync(join(out, 'index.html'), 'utf8')).toContain('<app-root');
  const js = readdirSync(out).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(out, f), 'utf8')).join('\n');
  expect(js.includes('GridWise for Angular'), 'the app bundle renders the template text').toBe(true);
});
