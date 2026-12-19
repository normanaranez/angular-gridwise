import { render, screen, fireEvent } from '@testing-library/angular';
import { Playground } from './playground';

const code = () => document.querySelector('pre code')!.textContent!;

beforeEach(() => {
  // jsdom lays nothing out; give rows a browser-like height for the virtualizer.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
    { height: 36, width: 800, top: 0, left: 0, right: 800, bottom: 36, x: 0, y: 0, toJSON: () => ({}) } as DOMRect,
  );
});
afterEach(() => vi.restoreAllMocks());

it('starts with grouped columns, multiple selection, checkboxes, cell ranges, the toolbar and the sidebar', async () => {
  await render(Playground);
  expect(await screen.findByRole('grid')).toBeTruthy();
  expect(code()).toBe(
    [
      '<gw-data-grid',
      '  [columns]="groupedColumns"',
      '  [data]="rows"',
      '  [getRowId]="getRowId"',
      '  selectionMode="multiple"',
      '  [checkboxSelection]="true"',
      '  [cellSelection]="true"',
      '  [toolbarControls]="{ undoRedo: true, density: true, export: true, shortcuts: true }"',
      '  [sidebar]="{ columns: true, filters: true, views: true }"',
      '/>',
    ].join('\n'),
  );
});

it('toggling options updates the generated code', async () => {
  const { fixture } = await render(Playground);
  fireEvent.click(screen.getByRole('checkbox', { name: 'Grouped columns' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Infinite (server)' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Sidebar' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Toolbar' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'RTL' }));
  fireEvent.change(screen.getByRole('combobox', { name: 'Theme' }), { target: { value: 'material' } });
  fireEvent.change(screen.getByRole('combobox', { name: 'Selection' }), { target: { value: 'none' } });
  await fixture.whenStable();
  const out = code();
  expect(out).toContain('[columns]="columns"');
  expect(out).toContain('[fetchPage]="fetchPeople"');
  expect(out).not.toContain('[data]');
  expect(out).not.toContain('selectionMode');
  expect(out).toContain('[showToolbar]="false"');
  expect(out).not.toContain('[toolbarControls]');
  expect(out).toContain('[sidebar]="{ enabled: false }"');
  expect(out).toContain('[theme]="themes.material"');
  expect(out).toContain('dir="rtl"');
  expect(await screen.findByRole('grid')).toBeTruthy();
});
