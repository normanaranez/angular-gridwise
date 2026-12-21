// Captures the README's screenshots and GIFs from the docs (not part of `pnpm test:e2e`, whose files are *.spec.ts).
// Run inside the Playwright image, so fonts match CI:
//   pnpm test:e2e:docker --config e2e/readme-assets.config.ts
// The files go to .github/assets; the README links them by absolute URL, so npm shows them too.
import { defineConfig } from '@playwright/test';
import base from '../playwright.config';

export default defineConfig({
  ...base,
  // Paths resolve from this file's folder (e2e/), not the repo root as in playwright.config.ts.
  testDir: '.',
  webServer: { ...(base.webServer as object), cwd: '..' } as typeof base.webServer,
  testMatch: /\.capture\.ts$/,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120_000,
});
