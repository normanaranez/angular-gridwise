import { render, screen, fireEvent, within } from '@testing-library/angular';
import { TourCustom } from '../examples/tour-custom';
import { FeatureTour } from './feature-tour';

// jsdom lays nothing out: every row measures 0 px high while the scroll area keeps the virtualizer's 600 px fallback.
// Measured (detail-panel) rows then never settle and Angular stops with NG0103. Give elements a browser-like height.
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
    { height: 36, width: 800, top: 0, left: 0, right: 800, bottom: 36, x: 0, y: 0, toJSON: () => ({}) } as DOMRect,
  );
});
afterEach(() => vi.restoreAllMocks());

it('the feature tour opens on Everything and moves between tabs with the arrow keys, Home and End', async () => {
  const { fixture } = await render(FeatureTour);
  const tabs = screen.getByRole('tablist', { name: 'Feature tour' });
  expect(within(tabs).getAllByRole('tab').map((t) => t.textContent?.trim())).toEqual(['Everything', 'Custom', 'Tree data', 'Master-detail', 'Server data']);
  expect(screen.getByRole('tab', { name: 'Everything' }).getAttribute('aria-selected')).toBe('true');
  expect(screen.getByRole('tabpanel', { name: 'Everything' })).toBeTruthy();
  expect(within(screen.getByRole('list', { name: 'Features in this grid' })).getAllByRole('listitem')).toHaveLength(15);

  fireEvent.keyDown(screen.getByRole('tab', { name: 'Everything' }), { key: 'ArrowRight' });
  await fixture.whenStable();
  expect(screen.getByRole('tab', { name: 'Custom' })).toHaveFocus();
  expect(screen.getByRole('tab', { name: 'Custom' }).getAttribute('aria-selected')).toBe('true');
  expect(screen.getAllByRole('tabpanel')).toHaveLength(1);

  fireEvent.keyDown(screen.getByRole('tab', { name: 'Custom' }), { key: 'End' });
  await fixture.whenStable();
  expect(screen.getByRole('tab', { name: 'Server data' }).getAttribute('aria-selected')).toBe('true');
  fireEvent.keyDown(screen.getByRole('tab', { name: 'Server data' }), { key: 'ArrowLeft' });
  await fixture.whenStable();
  expect(screen.getByRole('tabpanel', { name: 'Master-detail' })).toBeTruthy();
  fireEvent.keyDown(screen.getByRole('tab', { name: 'Master-detail' }), { key: 'Home' });
  await fixture.whenStable();
  expect(screen.getByRole('tab', { name: 'Everything' })).toHaveFocus();
});

it('the Custom tab drives the grid from its own toolbar, with no built-in toolbar or sidebar buttons', async () => {
  const { fixture } = await render(TourCustom);
  const grid = await screen.findByRole('grid', { name: 'Employees' });
  expect(screen.getAllByRole('toolbar')).toHaveLength(1);
  expect(document.querySelector('[data-dg-sidebar-strip]')).toBeNull();
  const controls = screen.getByRole('toolbar', { name: 'Employee controls' });
  const filters = within(controls).getByRole('button', { name: 'Filters' });
  fireEvent.click(filters);
  await fixture.whenStable();
  expect(filters.getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByRole('complementary')).toBeTruthy();
  fireEvent.click(filters);
  await fixture.whenStable();
  expect(filters.getAttribute('aria-pressed')).toBe('false');
  expect(screen.queryByRole('complementary')).toBeNull();
  expect(grid).toBeTruthy();
});
