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
    // Same steps as docs.yml: build with DOCS_BASE, then the 404.html SPA fallback.
    command: `DOCS_BASE=${base} pnpm build && cp dist/docs/browser/index.html dist/docs/browser/404.html && node e2e/pages-server.mjs dist/docs/browser ${base} ${port}`,
    url: `http://localhost:${port}${base}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
