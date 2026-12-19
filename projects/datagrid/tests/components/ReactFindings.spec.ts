import { fireEvent, screen, waitFor, within } from '@testing-library/dom';
import { ChangeDetectionStrategy, Component, createComponent, EnvironmentInjector, type TemplateRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, test, vi } from 'vitest';
import { act } from '../helpers/renderHook';
import { renderGrid as render } from '../helpers/renderGrid';
import { DataGrid } from '../../src/lib/DataGrid';
import type { DataGridProps, GridColumnDef, GridRow } from '../../src/lib/types';

// Angular-only: bugs found in React while porting (docs/FEATURE_PARITY.md "Findings in React"), fixed in Angular
// with the user's approval (2026-12-19). React keeps the old behaviour.

interface Item {
  id: string;
  name: string;
}
const items: Item[] = [
  { id: '1', name: 'Ada' },
  { id: '2', name: 'Bob' },
  { id: '3', name: 'Cy' },
  { id: '4', name: 'Di' },
];
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];

// A nested grid whose row ids are the outer grid's ids (two tables keyed 1, 2, 3).
@Component({
  selector: 'gw-test-same-ids',
  imports: [DataGrid],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-template #nested><gw-data-grid aria-label="Nested" [columns]="columns" [data]="items" [getRowId]="id" [height]="200" /></ng-template>`,
})
class SameIds {
  readonly columns = columns;
  readonly items = items;
  readonly id = (r: Item) => r.id;
  readonly nested = viewChild.required<TemplateRef<{ $implicit: GridRow<Item> }>>('nested');
}

let settle: () => Promise<void> = async () => undefined;
async function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const base = { columns, data: items, getRowId: (r: Item) => r.id, height: 600 };
  const utils = await render<Item>({ ...base, ...props });
  settle = () => utils.fixture.whenStable();
  return { ...utils, rerender: (next: Partial<DataGridProps<Item>>) => utils.rerender({ ...base, ...props, ...next }) };
}
const outer = () => screen.getByRole('grid', { name: 'Data grid' });
const outerRow = (id: string) =>
  [...outer().querySelectorAll<HTMLElement>(`[role="row"][data-row-id="${id}"]`)].find((r) => r.closest('[role="grid"]') === outer())!;
const outerCell = (id: string) => outerRow(id).querySelector<HTMLElement>('[role="gridcell"][data-col-id="name"]')!;

describe('React findings fixed in Angular', () => {
  test("a nested grid with the same row ids never takes the outer grid's focus", async () => {
    const ref = createComponent(SameIds, { environmentInjector: TestBed.inject(EnvironmentInjector) });
    ref.changeDetectorRef.detectChanges();
    await renderGrid({ renderDetail: ref.instance.nested(), 'aria-label': 'Data grid' } as Partial<DataGridProps<Item>>);
    fireEvent.click(within(outerRow('1')).getByRole('button', { name: 'Expand row' }));
    await settle();
    await screen.findByRole('grid', { name: 'Nested' });
    fireEvent.mouseDown(outerCell('1'));
    fireEvent.mouseUp(outerCell('1'));
    await settle();
    fireEvent.keyDown(outer(), { key: 'ArrowDown' });
    await settle();
    await waitFor(() => expect(document.activeElement).toBe(outerCell('2')));
  });

  test("a pointer over a nested grid's row with an outer row's id is no drop target", async () => {
    const ref = createComponent(SameIds, { environmentInjector: TestBed.inject(EnvironmentInjector) });
    ref.changeDetectorRef.detectChanges();
    const onRowDrop = vi.fn();
    await renderGrid({ renderDetail: ref.instance.nested(), rowDrag: true, onRowDrop, 'aria-label': 'Data grid' } as Partial<DataGridProps<Item>>);
    fireEvent.click(within(outerRow('2')).getByRole('button', { name: 'Expand row' }));
    await settle();
    const nested = await screen.findByRole('grid', { name: 'Nested' });
    const inner = await waitFor(() => nested.querySelector<HTMLElement>('[role="row"][data-row-id="3"]')!);
    inner.getBoundingClientRect = () => ({ top: 100, bottom: 140, height: 40, left: 0, right: 300, width: 300, x: 0, y: 100, toJSON: () => ({}) });
    const original = document.elementFromPoint;
    document.elementFromPoint = () => inner;
    try {
      fireEvent.mouseDown(outerRow('1').querySelector('[data-dg-drag-handle]')!, { button: 0, clientX: 10, clientY: 20 });
      fireEvent.mouseMove(document, { clientX: 10, clientY: 135 });
      await settle();
      expect(outerRow('3')).not.toHaveAttribute('data-drop');
      fireEvent.mouseUp(document, { clientX: 10, clientY: 135 });
      await settle();
    } finally {
      document.elementFromPoint = original;
    }
    expect(onRowDrop).not.toHaveBeenCalled();
  });

  test('turning rowDrag off mid keyboard drag releases the keys', async () => {
    const { rerender } = await renderGrid({ rowDrag: true });
    const grip = outerRow('1').querySelector<HTMLButtonElement>('[data-dg-drag-handle]')!;
    act(() => grip.focus());
    fireEvent.keyDown(grip, { key: ' ' });
    await settle();
    await rerender({ rowDrag: false });
    await settle();
    // Not prevented: the key reaches the page again.
    expect(fireEvent.keyDown(document.body, { key: 'ArrowDown' })).toBe(true);
    expect(fireEvent.keyDown(document.body, { key: ' ' })).toBe(true);
  });

  test("a detail panel's row number matches its row with pinned rows and pages", async () => {
    const ref = createComponent(SameIds, { environmentInjector: TestBed.inject(EnvironmentInjector) });
    ref.changeDetectorRef.detectChanges();
    await renderGrid({
      renderDetail: ref.instance.nested(),
      pinnedTopRows: [{ id: 'p', name: 'Pinned' }],
      pagination: true,
      pageSize: 2,
      'aria-label': 'Data grid',
    } as Partial<DataGridProps<Item>>);
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await settle();
    await waitFor(() => expect(outerRow('3')).toBeTruthy());
    fireEvent.click(within(outerRow('3')).getByRole('button', { name: 'Expand row' }));
    await settle();
    const index = outerRow('3').getAttribute('aria-rowindex');
    expect(await screen.findByRole('region', { name: `Details for row ${index}` })).toBeInTheDocument();
  });
});
