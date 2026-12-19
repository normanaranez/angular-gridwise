/** Angular-only: the popover's portal, dismissal and teardown (React covers them through e2e and later twins). */
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fireEvent, screen, within } from '@testing-library/dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataGrid } from '../../src/lib/DataGrid';
import { flatColumns, makePeople, type Person } from '../fixtures';
import { renderGrid } from '../helpers/renderGrid';

const getRowId = (r: Person) => r.id;

async function openMenu(label = 'First name') {
  const r = await renderGrid<Person>({ columns: flatColumns, data: makePeople(3), getRowId, height: 300 });
  const button = screen.getByRole('button', { name: `${label} column menu` });
  fireEvent.click(button);
  await r.fixture.whenStable();
  return { ...r, button, menu: screen.getByRole('menu') };
}

describe('popover', () => {
  afterEach(() => vi.restoreAllMocks());

  it('Escape closes the menu and focuses its button', async () => {
    const { fixture, button, menu } = await openMenu();
    expect(menu.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await fixture.whenStable();
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('a pointerdown outside closes it', async () => {
    const { fixture } = await openMenu();
    fireEvent.pointerDown(document.body);
    await fixture.whenStable();
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it("a header menu opens in its own grid's portal", async () => {
    @Component({
      imports: [DataGrid],
      template: `
        <div data-testid="one"><gw-data-grid [columns]="cols" [data]="rows" [getRowId]="id" [height]="300" /></div>
        <div data-testid="two"><gw-data-grid [columns]="cols" [data]="rows" [getRowId]="id" [height]="300" /></div>
      `,
    })
    class TwoGrids {
      cols = flatColumns;
      rows = makePeople(3);
      id = getRowId;
    }
    const fixture = TestBed.createComponent(TwoGrids);
    await fixture.whenStable();
    const two = screen.getByTestId('two');
    fireEvent.click(within(two).getByRole('button', { name: 'Age column menu' }));
    await fixture.whenStable();
    const menu = screen.getByRole('menu');
    expect(two.contains(menu)).toBe(true);
    expect(menu.closest('.dg-root')).toBe(two.querySelector('.dg-root'));
    expect(screen.getByTestId('one').contains(menu)).toBe(false);
  });

  it('destroying the grid with a menu open removes it and its document listener', async () => {
    const remove = vi.spyOn(document, 'removeEventListener');
    const add = vi.spyOn(document, 'addEventListener');
    const { unmount } = await openMenu();
    const pointerdown = add.mock.calls.filter(([type]) => type === 'pointerdown').map(([, fn]) => fn);
    expect(pointerdown.length).toBeGreaterThan(0);
    unmount();
    expect(screen.queryByRole('menu')).toBeNull();
    for (const fn of pointerdown) expect(remove).toHaveBeenCalledWith('pointerdown', fn, true);
  });
});
