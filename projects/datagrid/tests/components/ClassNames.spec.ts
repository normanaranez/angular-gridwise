import { screen } from '@testing-library/dom'; // Angular
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { renderGrid as render } from '../helpers/renderGrid'; // Angular
import type { GridColumnDef } from '../../src/lib/types'; // Angular

interface Item {
  id: string;
  name: string;
}
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];

test('classNames.menu styles the grid menus', async () => {
  const { fixture } = await render<Item>({ columns, data: [{ id: 'a', name: 'Ada' }], getRowId: (r) => r.id, height: 300, classNames: { menu: 'my-menu' } });
  await userEvent.click(screen.getByRole('button', { name: 'Name column menu' }));
  await fixture.whenStable(); // Angular
  const menu = await screen.findByRole('menu');
  expect(menu.closest('.my-menu')).not.toBeNull();
});

// TASK3: 'classNames.filterCell styles each floating filter cell (filterRow still works until 1.0)'.
