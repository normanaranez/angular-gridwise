// Angular-only: the group panel's keyboard bridge (React: dnd-kit's KeyboardSensor on the chips) and its CDK drop
// target. Pointer drags are in e2e/group-panel.spec.ts.
import { fireEvent, screen, waitFor, within } from '@testing-library/dom';
import { CdkDrag, CdkDropList, type CdkDragDrop, type CdkDragMove } from '@angular/cdk/drag-drop';
import { By } from '@angular/platform-browser';
import { describe, expect, it, vi } from 'vitest';
import { renderGrid } from '../helpers/renderGrid';
import { ColumnDndContext } from '../../src/lib/features/dnd/HeaderDndContext';
import type { DataGridProps, GridColumnDef } from '../../src/lib/types';

interface Person {
  id: string;
  name: string;
  dept: string;
  team: string;
}
const people: Person[] = [
  { id: 'a', name: 'Ada', dept: 'Sales', team: 'A' },
  { id: 'b', name: 'Bob', dept: 'Tech', team: 'B' },
];
const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'dept', header: 'Department' },
  { accessorKey: 'team', header: 'Team' },
];

async function render(extra: Partial<DataGridProps<Person>> = {}) {
  const onConfigChange = vi.fn();
  const view = await renderGrid<Person>({
    columns,
    data: people,
    getRowId: (r) => r.id,
    height: 400,
    showGroupPanel: true,
    initialConfig: { grouping: ['dept', 'team'] },
    onConfigChange,
    ...extra,
  });
  const key = async (el: HTMLElement, k: string) => {
    fireEvent.keyDown(el, { key: k, code: k === ' ' ? 'Space' : k });
    await view.fixture.whenStable();
  };
  return { ...view, onConfigChange, key };
}
const lastGrouping = (fn: ReturnType<typeof vi.fn>) => (fn.mock.calls.at(-1)?.[0] as { grouping?: string[] } | undefined)?.grouping;
const chip = (name: string) => within(screen.getByRole('region', { name: 'Group by this column' })).getByRole('button', { name });

describe('group panel (keyboard)', () => {
  it('Space, ArrowRight, Space moves a chip and announces it', async () => {
    const { onConfigChange, key } = await render();
    const dept = chip('Department');
    dept.focus();
    await key(dept, ' ');
    await waitFor(() => expect(screen.getByText('Picked up row group Department.')).toBeInTheDocument());
    await key(dept, 'ArrowRight');
    await waitFor(() => expect(screen.getByText('Row group Department moved to position 2 of 2.')).toBeInTheDocument());
    await key(dept, ' ');
    await waitFor(() => expect(screen.getByText('Row group Department dropped at position 2 of 2.')).toBeInTheDocument());
    expect(lastGrouping(onConfigChange)).toEqual(['team', 'dept']);
  });

  it('Escape cancels a chip drag', async () => {
    const { onConfigChange, key } = await render();
    const dept = chip('Department');
    dept.focus();
    await key(dept, ' ');
    await key(dept, 'ArrowRight');
    await key(dept, 'Escape');
    await waitFor(() => expect(screen.getByText('Moving row group Department was cancelled.')).toBeInTheDocument());
    expect(onConfigChange).not.toHaveBeenCalled();
    expect(chip('Department')).not.toHaveAttribute('aria-pressed');
  });

  // Review Focus 1: each grid's panel drop runs that grid's onHeaderDrop.
  it("a header dropped on one grid's group panel never groups another grid", async () => {
    const first = await render({ initialConfig: { grouping: [] } });
    const second = await render({ 'aria-label': 'Second', initialConfig: { grouping: [] } });
    // A header let go outside its list with the pointer over the panel (jsdom lays everything out at 0,0, so the
    // point is inside the second grid's panel box; the first grid's panel is never consulted).
    const headerList = second.fixture.debugElement
      .queryAll(By.directive(CdkDropList))
      .map((d) => d.injector.get(CdkDropList))
      .find((l) => (l.data as string[] | undefined)?.includes('team'))!;
    headerList.dropped.emit({
      item: { data: 'team' },
      container: headerList,
      previousContainer: headerList,
      currentIndex: 2,
      previousIndex: 2,
      isPointerOverContainer: false,
      dropPoint: { x: 0, y: 0 },
      distance: { x: 0, y: 0 },
      event: new MouseEvent('mouseup'),
    } as unknown as CdkDragDrop<string[]>);
    await second.fixture.whenStable();
    expect(lastGrouping(second.onConfigChange)).toEqual(['team']);
    expect(first.onConfigChange).not.toHaveBeenCalled();
  });

  // Final review: React's HeaderDndContext announces a header over the panel and its drop there (dnd-kit's
  // onDragOver/onDragEnd); the drop names the panel by id, as React's getLabel does (flagged in FEATURE_PARITY).
  it('a header dragged over and dropped on the group panel is announced', async () => {
    const view = await render({ initialConfig: { grouping: [] } });
    const region = () => view.fixture.nativeElement.querySelector('[id^="DndLiveRegion-"]') as HTMLElement;
    const drag = view.fixture.debugElement
      .queryAll(By.directive(CdkDrag))
      .map((d) => d.injector.get(CdkDrag))
      .find((d) => d.data === 'team')!;
    // CDK's `moved` is an Observable: call the handler HeaderGroupRow binds to (cdkDragMoved).
    const dnd = view.fixture.debugElement.queryAllNodes(By.directive(ColumnDndContext))[0]!.injector.get(ColumnDndContext);
    dnd.moved({ source: drag, pointerPosition: { x: 0, y: 0 }, event: new MouseEvent('mousemove'), distance: { x: 0, y: 0 }, delta: { x: 0, y: 0 } } as CdkDragMove);
    await view.fixture.whenStable();
    expect(region()).toHaveTextContent('Column Team is over the group-by panel.');
    const headerList = view.fixture.debugElement
      .queryAll(By.directive(CdkDropList))
      .map((d) => d.injector.get(CdkDropList))
      .find((l) => (l.data as string[] | undefined)?.includes('team'))!;
    headerList.dropped.emit({
      item: { data: 'team' },
      container: headerList,
      previousContainer: headerList,
      currentIndex: 2,
      previousIndex: 2,
      isPointerOverContainer: false,
      dropPoint: { x: 0, y: 0 },
      distance: { x: 0, y: 0 },
      event: new MouseEvent('mouseup'),
    } as unknown as CdkDragDrop<string[]>);
    await view.fixture.whenStable();
    expect(region()).toHaveTextContent('Dropped column Team on the group-by panel.');
  });
});
