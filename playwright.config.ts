import { defineConfig, devices } from '@playwright/test';

const port = 5199;
// The docs deploy under GitHub Pages' project path; e2e runs there too, so a root-absolute URL fails here first.
// Specs navigate with relative paths: page.goto('getting-started'), never '/getting-started'.
const base = '/angular-gridwise/';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01 } },
  use: {
    baseURL: `http://localhost:${port}${base}`,
    trace: 'on-first-retry',
    viewport: { width: 1400, height: 900 },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1400, height: 900 } } }],
  webServer: {
    // Same build as docs.yml (DOCS_BASE; `pnpm build` also writes the per-route pages, sitemap and 404.html). The
    // deploy's prerender step is left out: e2e tests the app, and the prerender script checks its own output.
    command: `DOCS_BASE=${base} pnpm build && node e2e/pages-server.mjs dist/docs/browser ${base} ${port}`,
    url: `http://localhost:${port}${base}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
