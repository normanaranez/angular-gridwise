// An open editor scrolled out of the virtual window (final review 4d). Chromium fires blur/focusout when it removes
// the focused editor, before Angular removes the listener; React ignores events during its commit. React's own twin,
// e2e/editing.spec.ts 'a draft survives scrolling the editing cell out of view and back', lands in Phase 5.
import { expect, test, type Page } from '@playwright/test';

const grid = (page: Page) => page.locator('[aria-label="Rows"][role="grid"]');
const cell = (page: Page, id: string) => grid(page).locator(`[role="row"][data-row-id="${id}"] [role="gridcell"][data-col-id="name"]`);

test('a draft survives scrolling the editing cell out of view and back', async ({ page }) => {
  await page.goto('__spike/rows?edit=1');
  await cell(page, 'r1').dblclick();
  const editor = grid(page).getByRole('textbox', { name: 'Edit Name' });
  await editor.fill('Draft');
  await grid(page).evaluate((el) => (el.scrollTop = 4000));
  await expect(cell(page, 'r1')).toHaveCount(0);
  await grid(page).evaluate((el) => (el.scrollTop = 0));
  await expect(grid(page).getByRole('textbox', { name: 'Edit Name' })).toHaveValue('Draft');
});
