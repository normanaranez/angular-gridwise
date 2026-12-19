// Angular-only: the editor renders a frame after the key that opens it (React renders in the same event), so fast
// typing or a barcode scanner sends the next keys to the cell. They belong in the draft.
import { fireEvent, screen } from '@testing-library/dom';
import { describe, expect, test } from 'vitest';
import { renderGrid } from '../helpers/renderGrid';
import type { GridColumnDef } from '../../src/lib/types';

interface Item {
  id: string;
  name: string;
}

const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', meta: { editable: true } },
];
const data: Item[] = [{ id: 'a', name: 'Ada' }];

async function setup(colId: string) {
  const { fixture } = await renderGrid<Item>({ columns, data, getRowId: (r) => r.id, height: 400 });
  const el = document.querySelector<HTMLElement>(`[data-row-id="a"] [role="gridcell"][data-col-id="${colId}"]`)!;
  fireEvent.mouseDown(el);
  fireEvent.mouseUp(el);
  await fixture.whenStable();
  return { el, settle: () => fixture.whenStable() };
}

describe('type to edit', () => {
  test('keys typed before the editor renders are kept in the draft', async () => {
    const { el, settle } = await setup('name');
    for (const key of ['Z', 'o', 'e']) fireEvent.keyDown(el, { key });
    await settle();
    expect(await screen.findByRole('textbox', { name: 'Edit Name' })).toHaveValue('Zoe');
  });

});
