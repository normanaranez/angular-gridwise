/** Angular-only: React covers these through e2e (grid.spec) and later twins; they pin keyboard navigation for 4b. */
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataGrid } from '../../src/lib/DataGrid';
import { flatColumns, makePeople, type Person } from '../fixtures';
import { renderGrid } from '../helpers/renderGrid';

const getRowId = (r: Person) => r.id;
const cell = (rowId: string, colId: string, root: ParentNode = document) =>
  root.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [role="gridcell"][data-col-id="${colId}"]`)!;
const focused = (root: ParentNode = document) => {
  const el = root.querySelector<HTMLElement>('[role="gridcell"][data-focused]');
  return el ? `${el.closest('[data-row-id]')!.getAttribute('data-row-id')}:${el.getAttribute('data-col-id')}` : null;
};
const selected = (root: ParentNode = document) =>
  Array.from(root.querySelectorAll<HTMLElement>('[role="gridcell"][aria-selected="true"]')).map(
    (el) => `${el.closest('[data-row-id]')!.getAttribute('data-row-id')}:${el.getAttribute('data-col-id')}`,
  );

async function setup(rows = 5) {
  const r = await renderGrid<Person>({ columns: flatColumns, data: makePeople(rows), getRowId, height: 400 });
  const grid = screen.getByRole('grid');
  const key = async (key: string, init: Partial<KeyboardEventInit> = {}) => {
    fireEvent.keyDown(document.querySelector('[role="gridcell"][data-focused]') ?? grid, { key, ...init });
    await r.fixture.whenStable();
  };
  const click = async (rowId: string, colId: string) => {
    fireEvent.mouseDown(cell(rowId, colId));
    fireEvent.mouseUp(cell(rowId, colId));
    await r.fixture.whenStable();
  };
  return { ...r, grid, key, click };
}

describe('keyboard navigation', () => {
  afterEach(() => vi.restoreAllMocks());

  it('arrow keys move the focused cell and Shift+arrow extends the range', async () => {
    const { key, click } = await setup();
    await click('1', 'firstName');
    expect(focused()).toBe('1:firstName');
    await key('ArrowDown');
    expect(focused()).toBe('2:firstName');
    await key('ArrowRight');
    expect(focused()).toBe('2:lastName');
    await key('ArrowDown', { shiftKey: true });
    expect(selected()).toEqual(['2:lastName', '3:lastName']);
  });

  it('Home, End, PageUp and PageDown move as React does', async () => {
    // Six rows all render in jsdom (the virtualizer has no height to window them).
    const { key, click } = await setup(6);
    await click('3', 'lastName');
    await key('End');
    expect(focused()).toBe('3:city');
    await key('Home');
    expect(focused()).toBe('3:firstName');
    // The test setup gives the grid a tall clientHeight: a page is more than six rows, so both clamp.
    await key('PageDown');
    expect(focused()).toBe('6:firstName');
    await key('PageUp');
    expect(focused()).toBe('1:firstName');
    await key('End', { ctrlKey: true });
    expect(focused()).toBe('6:city');
    await key('Home', { ctrlKey: true });
    expect(focused()).toBe('1:firstName');
  });

  it('Mod+C copies the selected range as tab-separated text', async () => {
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const { key, click } = await setup();
    await click('1', 'firstName');
    await key('ArrowRight', { shiftKey: true });
    await key('ArrowDown', { shiftKey: true });
    await key('c', { code: 'KeyC', ctrlKey: true });
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('First1\tLast1\nFirst2\tLast2'));
  });

  it('Ctrl+Shift+L/C/R align the focused column', async () => {
    const { key, click } = await setup();
    await click('1', 'firstName');
    await key('R', { code: 'KeyR', ctrlKey: true, shiftKey: true });
    expect(cell('1', 'firstName').className).toMatch(/justify-end/);
    await key('C', { code: 'KeyC', ctrlKey: true, shiftKey: true });
    expect(cell('1', 'firstName').className).toMatch(/justify-center/);
    await key('L', { code: 'KeyL', ctrlKey: true, shiftKey: true });
    expect(cell('1', 'firstName').className).toMatch(/justify-start/);
  });

  it('a hotkey in one grid leaves a second grid alone', async () => {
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
    const one = screen.getByTestId('one');
    const two = screen.getByTestId('two');
    fireEvent.mouseDown(cell('1', 'firstName', one));
    fireEvent.mouseUp(cell('1', 'firstName', one));
    await fixture.whenStable();
    fireEvent.keyDown(cell('1', 'firstName', one), { key: 'R', code: 'KeyR', ctrlKey: true, shiftKey: true });
    fireEvent.keyDown(cell('1', 'firstName', one), { key: 'ArrowDown' });
    await fixture.whenStable();
    expect(focused(one)).toBe('2:firstName');
    expect(cell('1', 'firstName', one).className).toMatch(/justify-end/);
    expect(focused(two)).toBeNull();
    expect(within(two).getAllByRole('gridcell')[0]!.className).not.toMatch(/justify-end/);
  });
});
