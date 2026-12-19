import { fireEvent, screen, waitFor, within } from '@testing-library/dom';
import { By } from '@angular/platform-browser';
import { CdkDrag } from '@angular/cdk/drag-drop';
import { describe, expect, it, vi } from 'vitest';
import { renderGrid } from '../helpers/renderGrid';
import type { DataGridProps } from '../../src/lib/types';
import { flatColumns, groupedColumns, makePeople, type Person } from '../fixtures';

// CDK has no keyboard dragging: the grid bridges React's dnd-kit KeyboardSensor (Space picks up, arrows move among
// siblings, Space or Enter drops, Escape cancels) and its announcements.

let current: { whenStable: () => Promise<unknown> } | null = null;
const render = async (props: Partial<DataGridProps<Person>> = {}) => {
  const onColumnOrderChange = vi.fn();
  const r = await renderGrid<Person>({ columns: flatColumns, data: makePeople(3), getRowId: (p) => p.id, onColumnOrderChange, ...props });
  current = r.fixture;
  return { ...r, onColumnOrderChange };
};
const key = async (el: Element, k: string) => {
  fireEvent.keyDown(el, { key: k, code: k === ' ' ? 'Space' : k });
  await current!.whenStable();
};
const header = (id: string) => document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`)!;
const leafOrder = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="columnheader"]:not([data-header-group])')).map((h) => h.getAttribute('data-col-id'));

describe('column drag (keyboard)', () => {
  it('Space, ArrowRight, Space moves a column right and announces it', async () => {
    const { onColumnOrderChange } = await render();
    const first = header('firstName');
    expect(first).toHaveAttribute('aria-roledescription', 'sortable column header');
    expect(first).toHaveAccessibleDescription(/To pick up a column, press Space/);
    first.focus();
    await key(first, ' ');
    await waitFor(() => expect(screen.getByText('Picked up column First name.')).toBeInTheDocument());
    await key(first, 'ArrowRight');
    await waitFor(() => expect(screen.getByText('Column First name is over Last name.')).toBeInTheDocument());
    await key(first, ' ');
    expect(onColumnOrderChange).toHaveBeenCalledWith(['lastName', 'firstName', 'age', 'city'], { columnId: 'firstName' });
    expect(leafOrder()).toEqual(['lastName', 'firstName', 'age', 'city']);
    await waitFor(() => expect(screen.getByText('Dropped column First name at Last name.')).toBeInTheDocument());
    expect(header('firstName')).toHaveFocus();
  });

  it('Escape cancels a keyboard drag', async () => {
    const { onColumnOrderChange } = await render();
    const first = header('firstName');
    await key(first, ' ');
    await key(first, 'ArrowRight');
    await key(first, 'Escape');
    await waitFor(() => expect(screen.getByText('Moving column First name was cancelled.')).toBeInTheDocument());
    // The drag is over: an arrow key no longer moves the column.
    await key(first, 'ArrowRight');
    expect(onColumnOrderChange).not.toHaveBeenCalled();
    expect(leafOrder()).toEqual(['firstName', 'lastName', 'age', 'city']);
  });

  it('a column cannot leave its group', async () => {
    const { onColumnOrderChange } = await render({ columns: groupedColumns });
    const last = header('lastName');
    await key(last, ' ');
    await key(last, 'ArrowRight');
    await key(last, 'ArrowRight');
    await key(last, ' ');
    // Only siblings are targets (React's siblingCollision): past the group's end the column stays where it is.
    await waitFor(() => expect(screen.getByText('Dropped column Last name at Last name.')).toBeInTheDocument());
    expect(onColumnOrderChange).not.toHaveBeenCalled();
    expect(leafOrder()).toEqual(['firstName', 'lastName', 'age', 'city', 'joined']);
  });

  it('a root column moves past a column group with the keyboard', async () => {
    // Its root siblings sit in another header row; React's collision finds them by position, so the keyboard does too.
    const { onColumnOrderChange } = await render({ columns: groupedColumns });
    const joined = header('joined');
    await key(joined, ' ');
    await key(joined, 'ArrowLeft');
    await waitFor(() => expect(screen.getByText('Column Joined is over Details.')).toBeInTheDocument());
    await key(joined, ' ');
    expect(onColumnOrderChange).toHaveBeenCalled();
    expect(leafOrder()).toEqual(['firstName', 'lastName', 'joined', 'age', 'city']);
  });

  // Review fix: dnd-kit ends a keyboard drag wherever focus goes; ours only heard keys on the picked-up header.
  it('moving focus away cancels a keyboard drag', async () => {
    const { onColumnOrderChange } = await render();
    const first = header('firstName');
    const last = header('lastName');
    first.focus();
    await key(first, ' ');
    last.focus();
    fireEvent.focusOut(first, { relatedTarget: last });
    await current!.whenStable();
    await waitFor(() => expect(screen.getByText('Moving column First name was cancelled.')).toBeInTheDocument());
    expect(header('firstName').style.opacity).toBe('1');
    // Space on another header picks that one up.
    await key(last, ' ');
    await waitFor(() => expect(screen.getByText('Picked up column Last name.')).toBeInTheDocument());
    expect(onColumnOrderChange).not.toHaveBeenCalled();
  });

  // Review fix: arrows follow the screen (pinned start | center | end), as dnd-kit's coordinates do.
  it('arrows follow the screen order with a pinned column, and focus stays on the dropped header', async () => {
    await render({ initialConfig: { columnPinning: { left: ['city'], right: [] } } });
    const first = header('firstName');
    first.focus();
    await key(first, ' ');
    await key(first, 'ArrowLeft');
    await waitFor(() => expect(screen.getByText('Column First name is over City.')).toBeInTheDocument());
    await key(first, ' ');
    await waitFor(() => expect(header('firstName')).toHaveFocus());
  });

  it('the sidebar tree reorders with the keyboard', async () => {
    const { onColumnOrderChange } = await render({ initialConfig: { sidebarOpen: true } });
    const tree = within(screen.getByRole('tabpanel', { name: 'Columns' }));
    const grip = tree.getByRole('button', { name: 'Move First name' });
    await key(grip, ' ');
    await key(grip, 'ArrowDown');
    await key(grip, ' ');
    expect(onColumnOrderChange).toHaveBeenCalledWith(['lastName', 'firstName', 'age', 'city'], { columnId: 'firstName' });
    expect(tree.getAllByRole('listitem').map((li) => li.getAttribute('aria-label'))).toEqual(['Last name', 'First name', 'Age', 'City']);
  });

  it('moving focus away from the sidebar grip cancels its keyboard drag', async () => {
    const { onColumnOrderChange } = await render({ initialConfig: { sidebarOpen: true } });
    const tree = within(screen.getByRole('tabpanel', { name: 'Columns' }));
    const grip = tree.getByRole('button', { name: 'Move First name' });
    grip.focus();
    await key(grip, ' ');
    fireEvent.blur(grip);
    await current!.whenStable();
    await waitFor(() => expect(screen.getByText('Moving column First name was cancelled.')).toBeInTheDocument());
    expect(grip).not.toHaveAttribute('aria-pressed');
    await key(grip, 'ArrowDown');
    await key(grip, ' ');
    expect(onColumnOrderChange).not.toHaveBeenCalled();
  });

  // A cdkDrag finds its cdkDropList through DI, which follows where a template is declared: a header rendered from a
  // template declared outside its list drags freely (no placeholder, no drop). Only a browser shows that; pin it here.
  it('every draggable header belongs to its siblings\' drop list', async () => {
    const { fixture } = await render({ columns: groupedColumns });
    const drags = fixture.debugElement.queryAll(By.directive(CdkDrag)).map((d) => d.injector.get(CdkDrag));
    const lists = Object.fromEntries(
      drags.filter((d) => !d.disabled).map((d) => [String(d.data), (d.dropContainer?.data as string[] | undefined)?.join(',')]),
    );
    // TanStack renders a root leaf (joined) in the last header row and the root groups in the first: one list per row.
    expect(lists).toMatchObject({ firstName: 'firstName,lastName', lastName: 'firstName,lastName', age: 'age,city', name: 'name,details', joined: 'joined' });
  });
});
