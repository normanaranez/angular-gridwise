import { render, screen, within } from '@testing-library/angular';
import { PropsTable } from './props-table';

const API = {
  SidebarOptions: {
    description: 'The sidebar.',
    members: [
      { name: 'columns', type: 'boolean', optional: true, description: 'The column tree.', defaultValue: 'true' },
      { name: 'views', type: 'boolean', optional: true, description: '' },
      { name: 'position', type: "'left' | 'right'", optional: false, description: 'Which side.' },
    ],
  },
};

async function setup(inputs: { of: string; only?: string[]; exclude?: string[] }) {
  await render(PropsTable, { inputs: { ...inputs, api: API } });
}

describe('PropsTable', () => {
  it('lists a type\'s members with type, description, default and a required mark', async () => {
    await setup({ of: 'SidebarOptions' });
    const table = screen.getByRole('table', { name: 'SidebarOptions' });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.map((r) => within(r).getAllByRole('cell')[0]!.textContent!.trim())).toEqual(['columns', 'views', 'position *']);
    expect(rows[0]!.textContent).toContain('The column tree.');
    expect(rows[0]!.textContent).toContain('Default: true');
    expect(rows[1]!.textContent).toContain('—');
    expect(within(rows[2]!).getByTitle('required')).toBeTruthy();
  });

  it('keeps the order of only, and drops exclude', async () => {
    await setup({ of: 'SidebarOptions', only: ['position', 'columns'], exclude: ['columns'] });
    const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
    expect(rows.map((r) => within(r).getAllByRole('cell')[0]!.textContent!.trim())).toEqual(['position *']);
  });

  it('says so for an unknown type', async () => {
    await setup({ of: 'Nope' });
    expect(screen.getByText('Unknown type “Nope”.')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });
});
