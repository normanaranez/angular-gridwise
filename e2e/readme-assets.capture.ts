// The README's images, light and dark (see readme-assets.config.ts for how to run it).
import { writeFileSync, mkdirSync } from 'node:fs';
import { test, expect, type Locator, type Page } from '@playwright/test';
import gifenc from 'gifenc';
import { PNG } from 'pngjs';
import { exampleSection } from './helpers';

const { GIFEncoder, quantize, applyPalette } = gifenc;

const OUT = '.github/assets';
mkdirSync(OUT, { recursive: true });

const modes = ['light', 'dark'] as const;
type Mode = (typeof modes)[number];

/** Opens a docs page in a colour mode (the docs keep it in localStorage under `docs:mode`). */
async function open(page: Page, path: string, mode: Mode) {
  await page.addInitScript((m) => localStorage.setItem('docs:mode', m), mode);
  await page.goto(path);
}

/** Records `frames` screenshots of `target`, `everyMs` apart, while `act` runs, into an animated GIF. */
async function recordGif(page: Page, target: Locator, file: string, frames: number, everyMs: number, act?: () => Promise<void>) {
  await target.scrollIntoViewIfNeeded();
  const shots: Buffer[] = [];
  let done = false;
  const action = (async () => {
    await act?.();
    done = true;
  })();
  for (let i = 0; i < frames || !done; i++) {
    const t = Date.now();
    shots.push(await target.screenshot({ animations: 'allow' }));
    await page.waitForTimeout(Math.max(0, everyMs - (Date.now() - t)));
    if (i > frames * 4) break;
  }
  await action;
  const gif = GIFEncoder();
  for (const shot of shots) {
    const { width, height, data } = PNG.sync.read(shot);
    const palette = quantize(data, 256);
    gif.writeFrame(applyPalette(data, palette), width, height, { palette, delay: everyMs });
  }
  gif.finish();
  writeFileSync(`${OUT}/${file}`, gif.bytes());
}

for (const mode of modes) {
  test.describe(mode, () => {
    test.describe('GIFs at 1x', () => {
      test.use({ viewport: { width: 940, height: 900 }, deviceScaleFactor: 1 });

      test(`live-${mode}.gif`, async ({ page }) => {
        await open(page, '', mode);
        const live = page.getByRole('region', { name: 'Live demo' });
        await expect(live.getByRole('grid').getByRole('row').nth(3)).toBeVisible();
        await page.waitForTimeout(1500);
        await recordGif(page, live, `live-${mode}.gif`, 30, 100);
      });

      test(`tour-${mode}.gif`, async ({ page }) => {
        await open(page, 'features/saved-views', mode);
        // The host holds the toolbar and the sidebar, which sit outside the role="grid" element.
        const host = exampleSection(page, 'SavedViews').locator('gw-data-grid');
        const grid = host.getByRole('grid');
        await expect(grid.getByRole('row').nth(3)).toBeVisible();
        const pause = (ms: number) => page.waitForTimeout(ms);
        await recordGif(page, host, `tour-${mode}.gif`, 10, 150, async () => {
          await pause(800);
          await grid.locator('[role="columnheader"][data-col-id="lastName"]').click();
          await pause(900);
          await host.getByRole('searchbox').pressSequentially('love', { delay: 140 });
          await pause(1000);
          await host.getByRole('tab', { name: 'Columns' }).click();
          await pause(900);
          await host.getByRole('tabpanel', { name: 'Columns' }).getByRole('checkbox', { name: 'Email' }).click();
          await pause(1000);
          await host.getByRole('tab', { name: 'Filters' }).click();
          await pause(1200);
          await host.getByRole('tab', { name: 'Views' }).click();
          await pause(1500);
        });
      });
    });

    test.describe('screenshots at 2x', () => {
      test.use({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 2 });

      test(`team-${mode}.png and ledger-${mode}.png`, async ({ page }) => {
        // Narrow enough that the showcase stacks its two grids at full width (about 900 px, as React's images).
        await page.setViewportSize({ width: 980, height: 1000 });
        await open(page, '', mode);
        // The showcase mounts when it nears the viewport (LazyMount).
        await page.locator('#style-it').scrollIntoViewIfNeeded();
        for (const [name, file] of [['Team directory', 'team'], ['Expense ledger', 'ledger']] as const) {
          const grid = page.getByRole('grid', { name });
          await expect(grid).toBeAttached({ timeout: 15_000 });
          await grid.scrollIntoViewIfNeeded();
          await expect(grid.getByRole('row').nth(3)).toBeVisible();
          await page.waitForTimeout(800);
          await grid.locator('xpath=ancestor::gw-data-grid').screenshot({ path: `${OUT}/${file}-${mode}.png` });
        }
      });

      test(`compare-${mode}.png`, async ({ page }) => {
        await open(page, '', mode);
        const table = page.locator('section[aria-labelledby="compare"] table');
        await table.scrollIntoViewIfNeeded();
        await page.waitForTimeout(1200);
        await table.screenshot({ path: `${OUT}/compare-${mode}.png` });
      });

      test(`tree-${mode}.png`, async ({ page }) => {
        await open(page, 'features/tree-data', mode);
        // Tree data renders a treegrid.
        const host = exampleSection(page, 'TreeData').locator('gw-data-grid');
        await expect(host.getByRole('treegrid').getByRole('row').nth(3)).toBeVisible();
        await host.scrollIntoViewIfNeeded();
        await page.waitForTimeout(500);
        await host.screenshot({ path: `${OUT}/tree-${mode}.png` });
      });
    });
  });
}
