/** Angular-only: React covers these through e2e (header.spec) and the filter twins; they pin the 4b filter UI. */
import { fireEvent, screen, waitFor, within } from '@testing-library/dom';
import { describe, expect, it } from 'vitest';
import { flatColumns, makePeople, type Person } from '../fixtures';
import { renderGrid } from '../helpers/renderGrid';

const getRowId = (r: Person) => r.id;
const shown = () => [...document.querySelectorAll('[role="row"][data-row-id]')].map((r) => r.getAttribute('data-row-id'));

describe('column filter', () => {
  it('a text filter filters as you type and its chip clears it', async () => {
    const { fixture } = await renderGrid<Person>({ columns: flatColumns, data: makePeople(5), getRowId, height: 400 });
    fireEvent.click(screen.getByRole('button', { name: 'Filter First name' }));
    await fixture.whenStable();
    fireEvent.input(screen.getByRole('textbox', { name: 'First name Value' }), { target: { value: 'First3' } });
    await fixture.whenStable();
    expect(shown()).toEqual(['3']);
    const chips = screen.getByRole('region', { name: 'Active filters' });
    fireEvent.click(within(chips).getByRole('button', { name: 'Clear filter First name' }));
    await fixture.whenStable();
    expect(shown()).toHaveLength(5);
    expect(screen.queryByRole('region', { name: 'Active filters' })).toBeNull();
  });

  it('the set filter lists distinct values and Select all toggles them', async () => {
    const { fixture } = await renderGrid<Person>({ columns: flatColumns, data: makePeople(5), getRowId, height: 400 });
    fireEvent.click(screen.getByRole('button', { name: 'Filter City' }));
    await fixture.whenStable();
    const group = screen.getByRole('group', { name: 'City' });
    const boxes = within(group).getAllByRole('checkbox');
    const cities = [...new Set(makePeople(5).map((p) => p.city))].sort();
    expect(boxes).toHaveLength(cities.length + 1);
    // Unticking Select all hides every row.
    fireEvent.click(boxes[0]!);
    await fixture.whenStable();
    expect(shown()).toEqual([]);
    fireEvent.click(within(group).getByRole('checkbox', { name: cities[0]! }));
    await fixture.whenStable();
    expect(shown().length).toBeGreaterThan(0);
  });

  it('a floating filter and the column filter show the same value', async () => {
    const { fixture } = await renderGrid<Person>({ columns: flatColumns, data: makePeople(5), getRowId, height: 400, floatingFilters: true });
    const floating = screen.getByRole('textbox', { name: 'Filter Last name' }) as HTMLInputElement;
    fireEvent.input(floating, { target: { value: 'Last2' } });
    // The floating filter commits after its 250 ms debounce.
    await waitFor(() => expect(shown()).toEqual(['2']));
    fireEvent.click(screen.getByRole('button', { name: 'Filter Last name' }));
    await fixture.whenStable();
    expect(screen.getByRole('textbox', { name: 'Last name Value' })).toHaveValue('Last2');
  });
});
