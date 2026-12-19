import { Component } from '@angular/core';
import { render, screen, fireEvent } from '@testing-library/angular';
import { InstallTabs } from './install-tabs';

const PKG = '@gridwise/angular @angular/cdk';

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

it('shows npm, pnpm, yarn and bun with the npm command first', async () => {
  await render(InstallTabs);
  expect(screen.getAllByRole('tab').map((t) => t.textContent?.trim())).toEqual(['npm', 'pnpm', 'yarn', 'bun']);
  expect(screen.getByRole('tab', { name: 'npm' }).getAttribute('aria-selected')).toBe('true');
  expect(screen.getByRole('tabpanel').textContent).toContain(`npm install ${PKG}`);
});

it('clicking a tab shows its command and remembers the choice', async () => {
  const { fixture } = await render(InstallTabs);
  fireEvent.click(screen.getByRole('tab', { name: 'bun' }));
  await fixture.whenStable();
  expect(screen.getByRole('tabpanel').textContent).toContain(`bun add ${PKG}`);
  expect(localStorage.getItem('docs:pm')).toBe('bun');
});

it('arrow keys, Home and End move between tabs and focus them', async () => {
  const { fixture } = await render(InstallTabs);
  const npm = screen.getByRole('tab', { name: 'npm' });
  fireEvent.keyDown(npm, { key: 'ArrowLeft' });
  await fixture.whenStable();
  expect(screen.getByRole('tab', { name: 'bun' })).toHaveFocus();
  expect(screen.getByRole('tab', { name: 'bun' }).getAttribute('aria-selected')).toBe('true');
  fireEvent.keyDown(screen.getByRole('tab', { name: 'bun' }), { key: 'Home' });
  await fixture.whenStable();
  expect(npm).toHaveFocus();
  fireEvent.keyDown(npm, { key: 'End' });
  await fixture.whenStable();
  expect(screen.getByRole('tabpanel').textContent).toContain(`bun add ${PKG}`);
  expect(screen.getByRole('tab', { name: 'npm' }).tabIndex).toBe(-1);
});

@Component({ imports: [InstallTabs], template: `<gw-install-tabs /><gw-install-tabs />` })
class Two {}

it('two instances on one page stay in step', async () => {
  const { fixture } = await render(Two);
  fireEvent.click(screen.getAllByRole('tab', { name: 'pnpm' })[0]!);
  await fixture.whenStable();
  expect(screen.getAllByRole('tabpanel').map((p) => p.textContent)).toEqual([
    expect.stringContaining(`pnpm add ${PKG}`),
    expect.stringContaining(`pnpm add ${PKG}`),
  ]);
});

it('falls back to npm when localStorage throws', async () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('private mode');
  });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('private mode');
  });
  const { fixture } = await render(InstallTabs);
  expect(screen.getByRole('tabpanel').textContent).toContain(`npm install ${PKG}`);
  fireEvent.click(screen.getByRole('tab', { name: 'yarn' }));
  await fixture.whenStable();
  expect(screen.getByRole('tabpanel').textContent).toContain(`yarn add ${PKG}`);
});
