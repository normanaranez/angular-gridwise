import { expect, test } from '@playwright/test';

// GridWise ships for React, Vue, Angular, Svelte and Solid, each with its own docs site and the same pages.

test('the header switches to the same page in another framework', async ({ page }) => {
  await page.goto('features/sorting');
  const switcher = page.getByRole('banner').getByRole('navigation', { name: 'Framework' });
  const button = switcher.getByRole('button', { name: /Angular/ });
  // One compact button, so the header stays the same however many frameworks there are.
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(switcher.getByRole('link')).toHaveCount(0);

  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(switcher.getByRole('link', { name: /Angular/ })).toHaveAttribute('aria-current', 'page');
  await expect(switcher.getByRole('link', { name: /React/ })).toHaveAttribute('href', 'https://normanaranez.github.io/react-gridwise/features/sorting');
  await expect(switcher.getByRole('link', { name: /Vue/ })).toHaveAttribute('href', 'https://normanaranez.github.io/vue-gridwise/features/sorting');
  await expect(switcher.getByRole('link', { name: /Svelte/ })).toHaveAttribute('href', 'https://normanaranez.github.io/svelte-gridwise/features/sorting');
  await expect(switcher.getByRole('link', { name: /Solid/ })).toHaveAttribute('href', 'https://normanaranez.github.io/solid-gridwise/features/sorting');

  // Escape closes the list and gives focus back to the button.
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toBeFocused();

  // Client-side navigation keeps the links pointing at the page you're on.
  await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Tree Data' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tree Data' })).toBeVisible();
  await button.click();
  await expect(switcher.getByRole('link', { name: /Vue/ })).toHaveAttribute('href', 'https://normanaranez.github.io/vue-gridwise/features/tree-data');

  // A click outside closes it.
  await page.getByRole('heading', { level: 1 }).click();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
});

test('the switcher is in the menu on small screens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('getting-started');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  const drawer = page.getByRole('dialog', { name: 'Navigation' });
  const switcher = drawer.getByRole('navigation', { name: 'Framework' });
  await switcher.getByRole('button', { name: /Angular/ }).click();
  await expect(switcher.getByRole('link', { name: /React/ })).toHaveAttribute('href', 'https://normanaranez.github.io/react-gridwise/getting-started');
  // Escape closes the list only, not the drawer around it.
  await page.keyboard.press('Escape');
  await expect(switcher.getByRole('link')).toHaveCount(0);
  await expect(drawer).toBeVisible();
});

test('the overview lists every supported framework with its package and docs', async ({ page }) => {
  await page.goto('');
  const section = page.getByRole('region', { name: 'One grid, five frameworks' });
  await section.scrollIntoViewIfNeeded();
  for (const [name, pkg, docs] of [
    ['React', '@gridwise/react', 'https://normanaranez.github.io/react-gridwise/getting-started'],
    ['Vue', '@gridwise/vue', 'https://normanaranez.github.io/vue-gridwise/getting-started'],
    ['Angular', '@gridwise/angular', '/angular-gridwise/getting-started'],
    ['Svelte', '@gridwise/svelte', 'https://normanaranez.github.io/svelte-gridwise/getting-started'],
    ['Solid', '@gridwise/solid', 'https://normanaranez.github.io/solid-gridwise/getting-started'],
  ]) {
    const card = section.getByRole('listitem').filter({ hasText: pkg });
    await expect(card.getByRole('heading', { name })).toBeVisible();
    await expect(card.getByText(`npm install ${pkg}`)).toBeVisible();
    await expect(card.getByRole('link', { name: `${name} docs` })).toHaveAttribute('href', new RegExp(`${docs.replace(/[/.]/g, '\\$&')}$`));
  }
});

test('getting started points React, Vue, Svelte and Solid users to their docs', async ({ page }) => {
  await page.goto('getting-started');
  const main = page.getByRole('main');
  await expect(main.getByRole('link', { name: '@gridwise/react' }).first()).toHaveAttribute('href', 'https://normanaranez.github.io/react-gridwise/getting-started');
  await expect(main.getByRole('link', { name: '@gridwise/vue' }).first()).toHaveAttribute('href', 'https://normanaranez.github.io/vue-gridwise/getting-started');
  await expect(main.getByRole('link', { name: '@gridwise/svelte' }).first()).toHaveAttribute('href', 'https://normanaranez.github.io/svelte-gridwise/getting-started');
  await expect(main.getByRole('link', { name: '@gridwise/solid' }).first()).toHaveAttribute('href', 'https://normanaranez.github.io/solid-gridwise/getting-started');
});
