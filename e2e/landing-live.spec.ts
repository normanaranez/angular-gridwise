import { expect, test } from '@playwright/test';

// Angular-only: the hero's prices tick while it is on screen (React's specs don't check it). The ticking stops when
// the market's IntersectionObserver says it is out of view, so a host the observer misreads would freeze the hero.
test('the hero market ticks while it is on screen', async ({ page }) => {
  await page.route('https://api.npmjs.org/**', (r) => r.fulfill({ json: { downloads: 617 } }));
  await page.route('https://api.github.com/**', (r) => r.fulfill({ json: { stargazers_count: 12 } }));
  await page.goto('');
  const live = page.getByRole('region', { name: 'Live demo' });
  await expect(live.getByRole('grid', { name: 'Live market prices (mock data)' })).toBeVisible();
  const cells = live.locator('dt', { hasText: 'Cell updates / sec' }).locator('xpath=following-sibling::dd');
  await expect(cells).not.toHaveText('0', { timeout: 5000 });
  await expect(cells).toHaveText(/^[\d,]+$/);
});
