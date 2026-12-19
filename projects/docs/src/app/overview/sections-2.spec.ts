import { render, screen, within } from '@testing-library/angular';
import { Community } from './community';
import { Comparison } from './comparison';
import { Features } from './features';
import { Sponsors } from './sponsors';
import { StyledShowcase } from './styled-showcase';

const rowOf = (name: string) => screen.getByRole('rowheader', { name }).closest('tr')!;

it('the comparison table marks master-detail and cell editing as included', async () => {
  await render(Comparison);
  const table = screen.getByRole('table', { name: /Feature comparison/ });
  expect(within(table).getByRole('columnheader', { name: 'AG Grid Community' })).toBeTruthy();
  expect(within(rowOf('Master-detail rows')).getAllByRole('cell')[0]!.textContent?.trim()).toBe('Yes');
  expect(within(rowOf('Cell editing')).getAllByRole('cell')[0]!.textContent?.trim()).toBe('Yes');
});

it('the comparison table compares Angular grids only', async () => {
  await render(Comparison);
  const headers = screen.getAllByRole('columnheader').map((h) => h.textContent?.trim());
  expect(headers).toEqual(['Feature', 'GridWise', 'AG Grid Community', 'TanStack Table']);
  expect(screen.getByRole('table', { name: /Angular data grids/ })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Open an issue' }).getAttribute('href')).toBe('https://github.com/normanaranez/angular-gridwise/issues/new');
});

it('the sponsors section lists three empty tiers that invite sponsors', async () => {
  await render(Sponsors);
  const section = screen.getByRole('region', { name: 'Sponsors' });
  for (const tier of ['Champions', 'Partners', 'Backers']) {
    const group = within(section).getByRole('group', { name: tier });
    expect(within(group).getByRole('link', { name: new RegExp(`Become a ${tier.slice(0, -1)}`) }).getAttribute('href')).toBe(
      'https://github.com/sponsors/normanaranez',
    );
  }
});

it('the community section links to the Angular repo and the contributing guide', async () => {
  await render(Community);
  expect(screen.getByRole('link', { name: /Star on GitHub/ }).getAttribute('href')).toBe('https://github.com/normanaranez/angular-gridwise');
  expect(screen.getByRole('link', { name: 'Contribute' }).getAttribute('href')).toBe('/contributing');
  expect(screen.getByRole('link', { name: 'Buy me a coffee (QR code)' })).toBeTruthy();
});

it('the feature list links every feature page, with Angular Query for infinite scroll', async () => {
  await render(Features);
  expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent?.trim())).toEqual(['Data', 'Columns', 'Finding rows', 'Fitting in']);
  const item = screen.getByRole('link', { name: 'Infinite scroll' }).closest('li')!;
  expect(item.textContent).toContain('Load pages from any API, with Angular Query support.');
  expect(screen.getByRole('link', { name: 'Infinite scroll' }).getAttribute('href')).toBe('/features/infinite-scroll');
});

it('the styled showcase renders the team directory and the expense ledger', async () => {
  await render(StyledShowcase);
  expect(await screen.findByRole('grid', { name: 'Team directory' })).toBeTruthy();
  expect(await screen.findByRole('grid', { name: 'Expense ledger' })).toBeTruthy();
  expect(screen.getByText(/A solid navy header, ruled lines and 30px rows/)).toBeTruthy();
});
