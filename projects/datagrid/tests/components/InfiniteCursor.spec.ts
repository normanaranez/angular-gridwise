import { screen, waitFor } from '@testing-library/dom';
import { describe, expect, it, vi } from 'vitest';
import { renderGrid } from '../helpers/renderGrid'; // Angular
import type { FetchPageParams, GridColumnDef } from '../../src/lib/types'; // Angular

interface Item {
  id: string;
  name: string;
}
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];

describe('infinite scroll: a cursor that never moves', () => {
  for (const [kind, cursor] of [
    ['a string', () => 'same'],
    ['an object rebuilt on every response', () => ({ page: 1 })],
  ] as const) {
    it(`an empty page whose nextCursor is ${kind} equal to the last one stops paging with an error`, async () => {
      const fetchPage = vi.fn();
      fetchPage.mockImplementation(async (p: FetchPageParams) => {
        if (fetchPage.mock.calls.length > 20) throw new Error('runaway');
        return p.pageParam === undefined ? { rows: [{ id: 'a', name: 'Ada' }], nextCursor: cursor() } : { rows: [], nextCursor: cursor() };
      });
      await renderGrid<Item>({ columns, fetchPage, getRowId: (r) => r.id, height: 400 }); // Angular
      await waitFor(() => expect(screen.getByText('The server returned the same page again.')).toBeInTheDocument());
      await new Promise((r) => setTimeout(r, 300));
      expect(fetchPage).toHaveBeenCalledTimes(2);
    });
  }
});
