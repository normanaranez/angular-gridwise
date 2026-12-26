import { screen, within } from '@testing-library/dom';
import { describe, expect, it } from 'vitest';
import { renderGrid } from '../helpers/renderGrid'; // Angular
import { flatColumns, groupedColumns, makePeople } from '../fixtures';

describe('DataGrid', () => {
  it('renders headers and rows from client data', async () => {
    await renderGrid({ columns: flatColumns, data: makePeople(50), getRowId: (r) => r.id }); // Angular
    const grid = screen.getByRole('grid');
    expect(within(grid).getByRole('columnheader', { name: /First name/ })).toBeInTheDocument();
    expect(within(grid).getByText('First1')).toBeInTheDocument();
    expect(grid).toHaveAttribute('aria-colcount', '4');
  });

  it('renders grouped headers on two rows', async () => {
    await renderGrid({ columns: groupedColumns, data: makePeople(5), getRowId: (r) => r.id }); // Angular
    expect(screen.getByRole('columnheader', { name: /^Name/ })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Details/ })).toBeInTheDocument();
    expect(screen.getAllByRole('row').filter((r) => r.getAttribute('aria-rowindex') === '1')).toHaveLength(1);
  });

  it('a column outside any header group spans every header row, so its label is centred', async () => {
    await renderGrid({ columns: groupedColumns, data: makePeople(5), getRowId: (r) => r.id }); // Angular
    const rowHeight = parseFloat(screen.getAllByRole('row')[0]!.style.height);
    const joined = screen.getByRole('columnheader', { name: /^Joined/ });
    expect(joined.style.height).toBe(`${rowHeight * 2}px`);
    expect(joined.style.marginTop).toBe(`${-rowHeight}px`);
    // A grouped column keeps its own row.
    const age = screen.getByRole('columnheader', { name: /^Age/ });
    expect(age.style.height).toBe('');
    expect(age.style.marginTop).toBe('');
  });

  describe('width', () => {
    const root = () => screen.getByRole('grid').closest('.dg-root') as HTMLElement;
    const people = makePeople(3); // Angular
    const base = { columns: flatColumns, data: people, getRowId: (r: (typeof people)[number]) => r.id }; // Angular

    it('fills its container by default, border included', async () => {
      await renderGrid(base); // Angular
      expect(root().style.width).toBe('100%');
      // The root has a border: with content-box sizing, 100% would be 2px wider than its container.
      expect(root().style.boxSizing).toBe('border-box');
    });

    it('takes a number as pixels and a string as any CSS length', async () => {
      const { rerender } = await renderGrid({ ...base, width: 640 }); // Angular
      expect(root().style.width).toBe('640px');
      await rerender({ ...base, width: '60rem' }); // Angular
      expect(root().style.width).toBe('60rem');
    });

    // Angular: the element around the grid takes a percentage, which is relative to the app's container, and the grid
    // fills that element. The stylesheet applies these variables, below any class of the app's.
    it('the host element passes percentages on and leaves other sizes to the grid', async () => {
      const { rerender, container } = await renderGrid(base);
      const host = () => [container.style.getPropertyValue('--dg-host-width'), container.style.getPropertyValue('--dg-host-height')];
      expect(host()).toEqual(['var(--dg-host-fill)', 'auto']);
      expect(root().style.width).toBe('100%');
      await rerender({ ...base, width: '50%', height: 'calc(100% - 20px)' });
      expect(host()).toEqual(['50%', 'calc(100% - 20px)']);
      expect([root().style.width, root().style.height]).toEqual(['100%', '100%']);
      await rerender({ ...base, width: 'auto', height: 300 });
      expect(host()).toEqual(['auto', 'auto']);
      expect([root().style.width, root().style.height]).toEqual(['auto', '300px']);
    });
  });
});
