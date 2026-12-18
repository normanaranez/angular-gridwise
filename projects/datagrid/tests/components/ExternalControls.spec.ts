import { fireEvent, screen, waitFor, within } from '@testing-library/dom'; // Angular
import { describe, expect, it } from 'vitest';
import { renderGrid as render } from '../helpers/renderGrid'; // Angular
import type { DataGrid } from '../../src/lib/DataGrid'; // Angular
import type { DataGridProps } from '../../src/lib/types'; // Angular
import { flatColumns, makePeople, type Person } from '../fixtures';

const people = makePeople(5);
// Angular: the ref is the component instance; `fixture` stands in for act().
const renderGrid = async (props: Partial<DataGridProps<Person>> = {}) => {
  const ref: { current: DataGrid<Person> | null } = { current: null };
  const utils = await render<Person>({ columns: flatColumns, data: people, getRowId: (r) => r.id, ...props }, { ref });
  return { ref, ...utils };
};
const dataRows = () => screen.getAllByRole('row').filter((r) => r.hasAttribute('data-row-id'));
const panelTitle = () => document.querySelector('[data-dg-sidebar-title]')?.textContent;

describe('external controls', () => {
  it('ref.setSearch filters the rows, and the toolbar search box shows the text', async () => {
    const { ref, fixture } = await renderGrid();
    const name = people[2]!.firstName;
    ref.current!.setSearch(name);
    await fixture.whenStable(); // Angular
    await waitFor(() => expect(dataRows().every((r) => r.textContent?.includes(name))).toBe(true));
    expect(dataRows().length).toBeLessThan(people.length);
    expect(within(screen.getByRole('toolbar')).getByRole('searchbox')).toHaveValue(name);
  });

  it('ref.openSidebar opens the given panel, and ref.closeSidebar closes it', async () => {
    const { ref, fixture } = await renderGrid({ sidebar: { tabs: ['columns', 'filters', 'views'] } });
    const act = async (fn: () => void) => { fn(); await fixture.whenStable(); }; // Angular
    await act(() => ref.current!.openSidebar('filters'));
    expect(screen.getByRole('complementary')).toBeInTheDocument();
    expect(panelTitle()).toBe('Filters');
    await act(() => ref.current!.openSidebar('views'));
    expect(panelTitle()).toBe('Views');
    await act(() => ref.current!.closeSidebar());
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });

  it('openSidebar() without a tab opens the last panel shown, and a tab the sidebar does not show opens the first', async () => {
    const { ref, fixture } = await renderGrid({ sidebar: { tabs: ['columns', 'filters'] } });
    const act = async (fn: () => void) => { fn(); await fixture.whenStable(); }; // Angular
    await act(() => ref.current!.openSidebar('filters'));
    await act(() => ref.current!.closeSidebar());
    await act(() => ref.current!.openSidebar());
    expect(panelTitle()).toBe('Filters');
    await act(() => ref.current!.openSidebar('views'));
    expect(panelTitle()).toBe('Columns');
  });

  it('openSidebar does nothing when the sidebar is turned off', async () => {
    const { ref, fixture } = await renderGrid({ sidebar: { enabled: false } });
    ref.current!.openSidebar('columns');
    await fixture.whenStable(); // Angular
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });

  it('sidebar.buttons false hides the button strip; the panel still opens and its close button returns focus', async () => {
    const { ref, fixture } = await renderGrid({
      sidebar: { buttons: false, tabs: ['columns', 'filters'] },
    });
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    outside.focus();
    ref.current!.openSidebar('filters');
    await fixture.whenStable(); // Angular
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    const panel = screen.getByRole('complementary');
    expect(panelTitle()).toBe('Filters');
    fireEvent.click(within(panel).getByRole('button', { name: 'Close' }));
    await fixture.whenStable(); // Angular
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });

  it('ref.openShortcuts opens the keyboard shortcuts dialog without a toolbar', async () => {
    const { ref, fixture } = await renderGrid({ showToolbar: false });
    ref.current!.openShortcuts();
    await fixture.whenStable(); // Angular
    expect(screen.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeInTheDocument();
  });

  it('ref.views saves the layout as a view, lists it and applies it', async () => {
    const { ref } = await renderGrid({ showToolbar: false });
    ref.current!.setConfig({ sorting: [{ id: 'age', desc: true }] });
    ref.current!.views.saveAsNew('Oldest first');
    const view = ref.current!.views.state.views.find((v) => v.name === 'Oldest first');
    expect(view).toBeDefined();
    expect(ref.current!.views.activeView?.name).toBe('Oldest first');
    ref.current!.setConfig({ sorting: [] });
    expect(ref.current!.views.modified).toBe(true);
    ref.current!.views.apply(view!.id);
    expect(ref.current!.getConfig().sorting).toEqual([{ id: 'age', desc: true }]);
  });

  it('ref.views is live: a held views object shows a change as soon as the action returns', async () => {
    const { ref } = await renderGrid({ showToolbar: false });
    const views = ref.current!.views;
    views.saveAsNew('Mine');
    expect(views.state.views.map((v) => v.name)).toEqual(['Mine']);
    expect(views.activeView?.name).toBe('Mine');
  });
});
