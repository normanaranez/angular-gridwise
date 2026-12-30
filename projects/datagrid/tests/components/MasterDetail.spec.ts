import { createEvent, fireEvent, screen, waitFor, within } from '@testing-library/dom'; // Angular
import { ChangeDetectionStrategy, Component, createComponent, Directive, ElementRef, EnvironmentInjector, inject, type OnDestroy, type OnInit, type TemplateRef, viewChild } from '@angular/core'; // Angular
import { TestBed } from '@angular/core/testing'; // Angular
import { describe, expect, test, vi } from 'vitest';
import { act } from '../helpers/renderHook'; // Angular
import { renderGrid as render } from '../helpers/renderGrid'; // Angular
import { DataGrid } from '../../src/lib/DataGrid'; // Angular
import type { DataGridProps, FetchPageParams, GridColumnDef, GridRow } from '../../src/lib/types'; // Angular

interface Customer {
  id: string;
  name: string;
  orders: number;
}

const customers: Customer[] = [
  { id: 'a', name: 'Ada', orders: 2 },
  { id: 'b', name: 'Bob', orders: 0 },
  { id: 'c', name: 'Cy', orders: 5 },
];

const columns: GridColumnDef<Customer>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'orders', header: 'Orders', meta: { dataType: 'number' } },
];

// Angular: React's createPortal(…, document.body) inside a panel.
@Directive({ selector: '[gwTestToBody]' })
class ToBody implements OnInit, OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  ngOnInit(): void {
    document.body.append(this.el);
  }
  ngOnDestroy(): void {
    this.el.remove();
  }
}

// Angular: React's `renderDetail` functions are templates with the row as `$implicit`.
@Component({
  selector: 'gw-test-detail-templates',
  imports: [DataGrid, ToBody],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-template #detail let-row><p>Orders of {{ row.original.name }}</p></ng-template>
    <ng-template #form let-row>
      <div>
        <input [attr.aria-label]="'Note for ' + row.original.name" />
        <input aria-label="Handles Escape" (keydown)="$event.key === 'Escape' && $event.preventDefault()" />
      </div>
    </ng-template>
    <ng-template #action><button type="button">Panel action</button></ng-template>
    <ng-template #nested>
      <gw-data-grid aria-label="Nested" [columns]="columns" [data]="customers" [getRowId]="nestedId" [height]="200" />
    </ng-template>
    <ng-template #nestedSameIds>
      <gw-data-grid aria-label="Nested" [columns]="columns" [data]="customers" [getRowId]="sameId" [height]="200" />
    </ng-template>
    <ng-template #popup><div><input aria-label="Popup search" gwTestToBody /></div></ng-template>
    <ng-template #combo><button type="button" aria-expanded="true" aria-haspopup="listbox">Pick</button></ng-template>
    <ng-template #note><input aria-label="Note" /></ng-template>
    <ng-template #innerNote><input aria-label="Inner note" /></ng-template>
    <ng-template #nestedDetail>
      <gw-data-grid aria-label="Nested" [columns]="columns" [data]="customers" [getRowId]="nestedId" [height]="300" [renderDetail]="innerNote" />
    </ng-template>
    <ng-template #broken><p>{{ explode() }}</p></ng-template>
    <ng-template #nestedEdit>
      <gw-data-grid aria-label="Nested" [columns]="editableColumns" [data]="customers" [getRowId]="nestedId" [height]="200" editMode="row" />
    </ng-template>
  `,
})
class DetailTemplates {
  readonly columns = columns;
  readonly customers = customers;
  readonly nestedId = (r: Customer) => `n-${r.id}`;
  readonly sameId = (r: Customer) => r.id;
  readonly detail = viewChild.required<TemplateRef<{ $implicit: GridRow<Customer> }>>('detail');
  readonly form = viewChild.required<TemplateRef<{ $implicit: GridRow<Customer> }>>('form');
  readonly action = viewChild.required<TemplateRef<{ $implicit: GridRow<Customer> }>>('action');
  readonly nested = viewChild.required<TemplateRef<{ $implicit: GridRow<Customer> }>>('nested');
  readonly nestedSameIds = viewChild.required<TemplateRef<{ $implicit: GridRow<Customer> }>>('nestedSameIds');
  readonly popup = viewChild.required<TemplateRef<{ $implicit: GridRow<Customer> }>>('popup');
  readonly combo = viewChild.required<TemplateRef<{ $implicit: GridRow<Customer> }>>('combo');
  readonly note = viewChild.required<TemplateRef<{ $implicit: GridRow<Customer> }>>('note');
  readonly nestedDetail = viewChild.required<TemplateRef<{ $implicit: GridRow<Customer> }>>('nestedDetail');
  readonly broken = viewChild.required<TemplateRef<{ $implicit: GridRow<Customer> }>>('broken');
  readonly nestedEdit = viewChild.required<TemplateRef<{ $implicit: GridRow<Customer> }>>('nestedEdit');
  readonly editableColumns: GridColumnDef<Customer>[] = [
    { accessorKey: 'name', header: 'Name', meta: { editable: true } },
    { accessorKey: 'orders', header: 'Orders', meta: { dataType: 'number', editable: true } },
  ];
  explode(): string {
    throw new Error('boom');
  }
}
function templates(): DetailTemplates {
  // Not TestBed.createComponent: that removes the other fixtures' root elements (CLAUDE.md lesson).
  const ref = createComponent(DetailTemplates, { environmentInjector: TestBed.inject(EnvironmentInjector) });
  ref.changeDetectorRef.detectChanges();
  return ref.instance;
}

async function renderGrid(props: Partial<DataGridProps<Customer>> = {}) {
  const ref = { current: null as DataGrid<Customer> | null }; // Angular
  const utils = await render<Customer>(
    { columns, data: customers, getRowId: (r) => r.id, height: 500, renderDetail: templates().detail(), ...props },
    { ref },
  );
  const settle = () => utils.fixture.whenStable(); // Angular: React's act() around each event
  return { ref, settle, ...utils };
}

const rowEl = (id: string) => document.querySelector<HTMLElement>(`[role="row"][data-row-id="${id}"]`)!;
const cellEl = (rowId: string, colId: string) => rowEl(rowId).querySelector<HTMLElement>(`[role="gridcell"][data-col-id="${colId}"]`)!;
const arrow = (id: string) => within(rowEl(id)).queryByRole('button', { name: /Expand row|Collapse row/ });
const panelText = () => screen.queryAllByText(/^Orders of /).map((p) => p.textContent);
const focusCell = (el: HTMLElement) => {
  fireEvent.mouseDown(el);
  fireEvent.mouseUp(el);
};
const altEnter = () => fireEvent.keyDown(screen.getByRole('grid'), { key: 'Enter', altKey: true });

describe('master-detail', () => {
  test('without renderDetail there is no expand column', async () => {
    await renderGrid({ renderDetail: undefined });
    expect(arrow('a')).toBeNull();
    expect(rowEl('a')).not.toHaveAttribute('aria-expanded');
  });

  test('the arrow opens and closes a panel and is aria-expanded', async () => {
    const { settle } = await renderGrid();
    expect(rowEl('a')).not.toHaveAttribute('aria-expanded');
    expect(arrow('a')).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(arrow('a')!);
    await settle();
    expect(panelText()).toEqual(['Orders of Ada']);
    expect(arrow('a')).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(arrow('a')!);
    await settle();
    expect(panelText()).toEqual([]);
  });

  test('rows without a detail get no arrow and ignore the toggle hotkey', async () => {
    const { ref, settle } = await renderGrid({ hasDetail: (c) => c.orders > 0 });
    expect(arrow('b')).toBeNull();
    expect(rowEl('b')).not.toHaveAttribute('aria-expanded');
    focusCell(cellEl('b', 'name'));
    await settle();
    altEnter();
    await settle();
    act(() => ref.current?.setDetailExpanded('b', true));
    act(() => ref.current?.expandAll());
    await settle();
    expect(panelText()).toEqual(['Orders of Ada', 'Orders of Cy']);
  });

  test('onDetailExpandedChange receives the source row and the new state', async () => {
    const onDetailExpandedChange = vi.fn();
    const { settle } = await renderGrid({ onDetailExpandedChange });
    fireEvent.click(arrow('a')!);
    await settle();
    expect(onDetailExpandedChange).toHaveBeenLastCalledWith(customers[0], true);
    fireEvent.click(arrow('a')!);
    await settle();
    expect(onDetailExpandedChange).toHaveBeenLastCalledWith(customers[0], false);
  });

  test('single mode closes the open panel from every entry point', async () => {
    const onDetailExpandedChange = vi.fn();
    const { ref, settle } = await renderGrid({ detailExpandMode: 'single', onDetailExpandedChange });
    fireEvent.click(arrow('a')!);
    await settle();
    expect(panelText()).toEqual(['Orders of Ada']);

    focusCell(cellEl('c', 'name'));
    await settle();
    onDetailExpandedChange.mockClear();
    altEnter();
    await settle();
    expect(panelText()).toEqual(['Orders of Cy']);
    expect(onDetailExpandedChange.mock.calls).toEqual([
      [customers[0], false],
      [customers[2], true],
    ]);

    act(() => ref.current?.setDetailExpanded('b', true));
    await settle();
    expect(panelText()).toEqual(['Orders of Bob']);
    act(() => ref.current?.expandAll());
    await settle();
    expect(panelText()).toEqual(['Orders of Bob']);
  });

  test('ref setDetailExpanded, expandAll and collapseAll open and close panels', async () => {
    const { ref, settle } = await renderGrid();
    act(() => ref.current?.setDetailExpanded('c', true));
    await settle();
    expect(panelText()).toEqual(['Orders of Cy']);
    act(() => ref.current?.expandAll());
    await settle();
    expect(panelText()).toEqual(['Orders of Ada', 'Orders of Bob', 'Orders of Cy']);
    act(() => ref.current?.collapseAll());
    await settle();
    expect(panelText()).toEqual([]);
    act(() => ref.current?.setDetailExpanded('zzz', true));
    await settle();
    expect(panelText()).toEqual([]);
  });

  test('panels stay open on the same rows when sorting and filtering', async () => {
    const { ref, settle } = await renderGrid();
    fireEvent.click(arrow('a')!);
    await settle();
    act(() => ref.current?.setConfig({ sorting: [{ id: 'name', desc: true }] }));
    await settle();
    expect(arrow('a')).toHaveAttribute('aria-expanded', 'true');
    expect(panelText()).toEqual(['Orders of Ada']);
    act(() => ref.current?.setConfig({ columnFilters: [{ id: 'name', value: { kind: 'text', op: 'equals', value: 'Bob' } }] }));
    await settle();
    expect(panelText()).toEqual([]);
    act(() => ref.current?.setConfig({ columnFilters: [] }));
    await settle();
    expect(panelText()).toEqual(['Orders of Ada']);
  });

  test('a removed row loses its panel', async () => {
    const { rerender, settle } = await renderGrid();
    fireEvent.click(arrow('a')!);
    await settle();
    const detail = templates().detail();
    await rerender({ columns, data: customers.slice(1), getRowId: (r) => r.id, height: 500, renderDetail: detail });
    expect(panelText()).toEqual([]);
    await rerender({ columns, data: customers, getRowId: (r) => r.id, height: 500, renderDetail: detail });
    expect(panelText()).toEqual([]);
  });

  test('fetchPage rows keep their panel across a refresh', async () => {
    const fetchPage = vi.fn(async (_p: FetchPageParams) => ({ rows: customers.map((c) => ({ ...c })), totalCount: 3 }));
    const { ref, settle } = await renderGrid({ data: undefined, fetchPage });
    await waitFor(() => expect(arrow('c')).toBeTruthy());
    fireEvent.click(arrow('c')!);
    await settle();
    expect(panelText()).toEqual(['Orders of Cy']);
    act(() => ref.current?.refresh());
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(panelText()).toEqual(['Orders of Cy']));
  });
});

describe('detail panel accessibility and keys', () => {
  const formDetail = () => templates().form();

  test('the panel is a region named "Details for row N"', async () => {
    const { settle } = await renderGrid();
    fireEvent.click(arrow('c')!);
    await settle();
    // The same number a screen reader announces for the row itself (aria-rowindex counts the header row).
    expect(rowEl('c')).toHaveAttribute('aria-rowindex', '4');
    expect(screen.getByRole('region', { name: 'Details for row 4' })).toHaveTextContent('Orders of Cy');
  });

  test('Escape in a panel returns focus to the row', async () => {
    const { settle } = await renderGrid({ renderDetail: formDetail() });
    focusCell(cellEl('a', 'orders'));
    await settle();
    altEnter();
    await settle();
    const note = screen.getByRole('textbox', { name: 'Note for Ada' });
    note.focus();
    fireEvent.keyDown(note, { key: 'Escape' });
    await waitFor(() => expect(cellEl('a', 'orders')).toHaveFocus());
  });

  test('Escape already handled inside the panel stays there', async () => {
    const { settle } = await renderGrid({ renderDetail: formDetail() });
    fireEvent.click(arrow('a')!);
    await settle();
    const input = screen.getByRole('textbox', { name: 'Handles Escape' });
    input.focus();
    fireEvent.keyDown(input, { key: 'Escape' });
    await new Promise((r) => setTimeout(r, 30));
    expect(input).toHaveFocus();
  });

  test('keys inside a panel never trigger grid shortcuts', async () => {
    const { settle } = await renderGrid({ renderDetail: formDetail() });
    focusCell(cellEl('a', 'name'));
    await settle();
    altEnter();
    await settle();
    const note = screen.getByRole('textbox', { name: 'Note for Ada' });
    note.focus();
    fireEvent.keyDown(note, { key: '?', shiftKey: true });
    fireEvent.keyDown(note, { key: 'ArrowDown' });
    fireEvent.keyDown(note, { key: 'Enter', altKey: true });
    await new Promise((r) => setTimeout(r, 30));
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(arrow('a')).toHaveAttribute('aria-expanded', 'true');
    expect(note).toHaveFocus();
  });

  test('typing and pasting in a panel input never edits the grid', async () => {
    const onCellsEdit = vi.fn();
    const onCellEdit = vi.fn();
    const { settle } = await renderGrid({
      renderDetail: formDetail(),
      columns: [{ accessorKey: 'name', header: 'Name', meta: { editable: true } }, columns[1] as GridColumnDef<Customer>],
      onCellEdit,
      onCellsEdit,
    });
    focusCell(cellEl('a', 'name'));
    await settle();
    altEnter();
    await settle();
    const note = screen.getByRole('textbox', { name: 'Note for Ada' });
    note.focus();
    fireEvent.keyDown(note, { key: 'x' });
    fireEvent.paste(note, { clipboardData: { getData: () => 'Pasted' } });
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.queryByRole('textbox', { name: 'Edit Name' })).toBeNull();
    expect(onCellEdit).not.toHaveBeenCalled();
    expect(onCellsEdit).not.toHaveBeenCalled();
  });

  test('clicking inside a panel does not select the row', async () => {
    const onSelectionChange = vi.fn();
    const { settle } = await renderGrid({ renderDetail: formDetail(), selectionMode: 'single', onSelectionChange });
    fireEvent.click(arrow('a')!);
    await settle();
    const note = screen.getByRole('textbox', { name: 'Note for Ada' });
    fireEvent.mouseDown(note);
    fireEvent.click(note);
    await settle();
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(rowEl('a')).not.toHaveAttribute('aria-selected', 'true');
  });
});

describe('expand column keyboard', () => {
  test('the expand buttons are not tab stops, so Tab from a cell goes into its open panel', async () => {
    await renderGrid();
    expect(arrow('a')).toHaveAttribute('tabindex', '-1');
    expect(arrow('b')).toHaveAttribute('tabindex', '-1');
  });
});

describe('panels own their keys', () => {
  test('a key on a button in a panel keeps its default action and leaves the outer grid alone', async () => {
    const onSelectionChange = vi.fn();
    const { settle } = await renderGrid({ selectionMode: 'multiple', onSelectionChange, renderDetail: templates().action() });
    focusCell(cellEl('a', 'name'));
    await settle();
    altEnter();
    await settle();
    const button = screen.getByRole('button', { name: 'Panel action' });
    button.focus();
    expect(fireEvent.keyDown(button, { key: ' ' })).toBe(true);
    expect(fireEvent.keyDown(button, { key: 'ArrowDown' })).toBe(true);
    await settle();
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  test('arrow keys in a nested grid move only the nested grid', async () => {
    const { settle } = await renderGrid({ renderDetail: templates().nested() });
    focusCell(cellEl('a', 'name'));
    await settle();
    altEnter();
    await settle();
    const nested = await screen.findByRole('grid', { name: 'Nested' });
    const nestedCell = await waitFor(() => nested.querySelector<HTMLElement>('[data-row-id="n-a"] [data-col-id="name"]')!);
    focusCell(nestedCell);
    await settle();
    fireEvent.keyDown(nested, { key: 'ArrowDown' });
    await waitFor(() => expect(nested.querySelector('[data-row-id="n-b"] [data-col-id="name"]')).toHaveFocus());
    // The outer grid still has row a focused.
    expect(cellEl('a', 'name')).toHaveAttribute('tabindex', '0');
  });
});

describe('review fixes', () => {
  test('a panel closes when its row stops having a detail', async () => {
    const detail = templates().detail();
    const { rerender, settle } = await renderGrid({ renderDetail: detail, hasDetail: (c) => c.orders > 0 });
    fireEvent.click(arrow('a')!);
    await settle();
    expect(panelText()).toEqual(['Orders of Ada']);
    const changed = customers.map((c) => (c.id === 'a' ? { ...c, orders: 0 } : c));
    await rerender({ columns, data: changed, getRowId: (r) => r.id, height: 500, renderDetail: detail, hasDetail: (c) => c.orders > 0 });
    expect(panelText()).toEqual([]);
    expect(arrow('a')).toBeNull();
  });

  test('Escape from a portaled popup inside a panel stays with the popup', async () => {
    const { settle } = await renderGrid({ renderDetail: templates().popup() });
    focusCell(cellEl('a', 'name'));
    await settle();
    altEnter();
    await settle();
    const popup = screen.getByRole('textbox', { name: 'Popup search' });
    popup.focus();
    const event = createEvent.keyDown(popup, { key: 'Escape' });
    fireEvent(popup, event);
    expect(event.defaultPrevented).toBe(false);
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    expect(popup).toHaveFocus();
  });

  test('Escape on an open combobox in a panel stays with the combobox', async () => {
    const { settle } = await renderGrid({ renderDetail: templates().combo() });
    focusCell(cellEl('a', 'name'));
    await settle();
    altEnter();
    await settle();
    const combo = screen.getByRole('button', { name: 'Pick' });
    const event = createEvent.keyDown(combo, { key: 'Escape' });
    fireEvent(combo, event);
    expect(event.defaultPrevented).toBe(false);
  });

  test('rebinding an action onto another shortcut key does not warn about a conflict', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await renderGrid({ hotkeys: { bindings: { help: 'Mod+E' } } });
    expect(warn.mock.calls.flat().join(' ')).not.toMatch(/already registered/);
    warn.mockRestore();
  });
});

describe('panels with server data, double-clicks and row editing', () => {
  test('a fetchPage panel stays open after a failed refresh', async () => {
    let fail = false;
    const fetchPage = vi.fn(async (_p: FetchPageParams) => {
      if (fail) throw new Error('offline');
      return { rows: customers.map((c) => ({ ...c })), totalCount: 3 };
    });
    const { ref, settle } = await renderGrid({ data: undefined, fetchPage });
    await waitFor(() => expect(arrow('c')).toBeTruthy());
    fireEvent.click(arrow('c')!);
    await settle();
    fail = true;
    act(() => ref.current?.refresh());
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    fail = false;
    act(() => ref.current?.refresh());
    await waitFor(() => expect(panelText()).toEqual(['Orders of Cy']));
  });

  test('double-clicking inside a panel does not reach onRowDoubleClick', async () => {
    const onRowDoubleClick = vi.fn();
    const { settle } = await renderGrid({ onRowDoubleClick, renderDetail: templates().note() });
    fireEvent.click(arrow('a')!);
    await settle();
    fireEvent.doubleClick(screen.getByRole('textbox', { name: 'Note' }));
    expect(onRowDoubleClick).not.toHaveBeenCalled();
    fireEvent.doubleClick(cellEl('a', 'name'));
    expect(onRowDoubleClick).toHaveBeenCalledTimes(1);
  });

  test("moving focus from a row edit into that row's panel saves the row edit", async () => {
    const editable: GridColumnDef<Customer>[] = [{ accessorKey: 'name', header: 'Name', meta: { editable: true } }, columns[1]!];
    const { settle } = await renderGrid({ columns: editable, editMode: 'row', renderDetail: templates().note() });
    fireEvent.click(arrow('a')!);
    await settle();
    focusCell(cellEl('a', 'name'));
    await settle();
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'F2' });
    await settle();
    const editor = await screen.findByRole('textbox', { name: 'Edit Name' });
    const note = screen.getByRole('textbox', { name: 'Note' });
    fireEvent.focusOut(editor, { relatedTarget: note }); // Angular: React's onBlur is the bubbling focusout
    await settle();
    await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Edit Name' })).toBeNull());
  });
});

describe('Angular: panels', () => {
  test('Escape in a panel of a nested grid returns focus to the nested row and leaves the outer panel open', async () => {
    const { settle } = await renderGrid({ renderDetail: templates().nestedDetail() });
    fireEvent.click(arrow('a')!);
    await settle();
    const nested = await screen.findByRole('grid', { name: 'Nested' });
    const nestedRow = (id: string) => nested.querySelector<HTMLElement>(`[role="row"][data-row-id="${id}"]`)!;
    const nestedCell = await waitFor(() => nestedRow('n-b').querySelector<HTMLElement>('[data-col-id="name"]')!);
    focusCell(nestedCell);
    await settle();
    fireEvent.click(within(nestedRow('n-b')).getByRole('button', { name: 'Expand row' }));
    await settle();
    const inner = await screen.findByRole('textbox', { name: 'Inner note' });
    inner.focus();
    fireEvent.keyDown(inner, { key: 'Escape' });
    await waitFor(() => expect(nestedCell).toHaveFocus());
    await settle();
    // The outer row holds the nested grid's arrows too: take its own expand cell's.
    expect(rowEl('a').querySelector('[data-col-id="__expand__"] button')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('grid', { name: 'Nested' })).toBeInTheDocument();
  });

  test('a detail template that throws shows the render error in the panel', async () => {
    const { settle } = await renderGrid({ renderDetail: templates().broken() });
    fireEvent.click(arrow('a')!);
    await settle();
    expect(screen.getByRole('region', { name: 'Details for row 2' })).toHaveTextContent('Error');
    expect(rowEl('b')).toBeInTheDocument();
  });
});

test('row editing in a grid nested in a panel keeps the row open when moving between its editors', async () => {
  const { settle } = await renderGrid({ renderDetail: templates().nestedEdit() });
  fireEvent.click(arrow('a')!);
  await settle();
  const nested = await screen.findByRole('grid', { name: 'Nested' });
  const start = await waitFor(() => nested.querySelector<HTMLElement>('[data-row-id="n-a"] [data-col-id="name"]')!);
  focusCell(start);
  await settle();
  fireEvent.keyDown(nested, { key: 'F2' });
  await settle();
  const name = await within(nested).findByRole('textbox', { name: 'Edit Name' });
  const orders = within(nested).getByRole('textbox', { name: 'Edit Orders' });
  fireEvent.focusOut(name, { relatedTarget: orders }); // Angular
  await new Promise((r) => setTimeout(r, 20));
  await settle();
  expect(within(nested).queryByRole('textbox', { name: 'Edit Name' })).not.toBeNull();
});

describe('a nested grid with the same row ids', () => {
  const outer = () => screen.getByRole('grid', { name: 'Data grid' });
  const outerCell = (id: string) =>
    [...outer().querySelectorAll<HTMLElement>(`[data-row-id="${id}"] [role="gridcell"][data-col-id="name"]`)].find(
      (c) => c.closest('[role="grid"]') === outer(),
    )!;

  test("never takes the outer grid's focus", async () => {
    const { settle } = await renderGrid({ renderDetail: templates().nestedSameIds() });
    fireEvent.click(arrow('a')!);
    await settle();
    await screen.findByRole('grid', { name: 'Nested' });
    focusCell(outerCell('a'));
    await settle();
    fireEvent.keyDown(outer(), { key: 'ArrowDown' });
    await waitFor(() => expect(outerCell('b')).toHaveFocus());
  });
});

test("a panel's row number matches its row with pinned rows and pages", async () => {
  const { settle } = await renderGrid({ pinnedTopRows: [{ id: 'p', name: 'Pinned', orders: 0 }], pagination: true, pageSize: 2 });
  fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
  await waitFor(() => expect(rowEl('c')).not.toBeNull());
  fireEvent.click(arrow('c')!);
  await settle();
  const index = rowEl('c').getAttribute('aria-rowindex');
  expect(screen.getByRole('region', { name: `Details for row ${index}` })).toBeInTheDocument();
});

// Angular-only (plan Review Focus 3): a paste bubbles from the nested grid to the outer one, which must ignore it.
test('paste into a nested grid edits only the nested grid', async () => {
  const t = templates();
  const onCellsEdit = vi.fn();
  const { settle } = await renderGrid({ columns: t.editableColumns, renderDetail: t.nestedEdit(), onCellsEdit });
  // The outer grid keeps a focused cell, so a paste it wrongly took would land there.
  focusCell(cellEl('b', 'name'));
  await settle();
  fireEvent.click(arrow('a')!);
  await settle();
  const nested = await screen.findByRole('grid', { name: 'Nested' });
  const start = await waitFor(() => nested.querySelector<HTMLElement>('[data-row-id="n-a"] [data-col-id="name"]')!);
  focusCell(start);
  await settle();
  fireEvent.paste(nested, { clipboardData: { getData: (type: string) => (type === 'text/plain' ? 'Ann' : '') } });
  await new Promise((r) => setTimeout(r, 0));
  await settle();
  await waitFor(() => expect(nested.querySelector('[data-row-id="n-a"] [data-col-id="name"]')).toHaveTextContent('Ann'));
  expect(onCellsEdit).not.toHaveBeenCalled();
  expect(cellEl('b', 'name')).toHaveTextContent('Bob');
});
