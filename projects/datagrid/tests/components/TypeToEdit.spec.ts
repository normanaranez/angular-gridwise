// Angular-only: the editor renders a frame after the key that opens it (React renders in the same event), so fast
// typing or a barcode scanner sends the next keys to the cell. Keys that follow a typed first character belong in the
// draft; anything else keeps the old behaviour (the key does nothing).
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { fireEvent, screen } from '@testing-library/dom';
import { describe, expect, test } from 'vitest';
import { renderGrid } from '../helpers/renderGrid';
import type { GridColumnDef } from '../../src/lib/types';

@Component({
  selector: 'gw-test-score',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<input type="number" [attr.aria-label]="ariaLabel()" [value]="value()" />`,
})
class ScoreEditor {
  readonly value = input<unknown>();
  readonly ariaLabel = input.required<string>();
}

interface Item {
  id: string;
  name: string;
  score: number;
}

const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', meta: { editable: true } },
  { accessorKey: 'score', header: 'Score', meta: { dataType: 'number', editable: true, editor: ScoreEditor } },
];
const data: Item[] = [
  { id: 'a', name: 'Ada', score: 3.5 },
  { id: 'b', name: 'Bob', score: 2 },
];

const cellEl = (rowId: string, colId: string) =>
  document.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [role="gridcell"][data-col-id="${colId}"]`)!;

async function setup(colId: string) {
  const { fixture } = await renderGrid<Item>({ columns, data, getRowId: (r) => r.id, height: 400 });
  const el = cellEl('a', colId);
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

  test('a space typed before the editor renders is kept too', async () => {
    const { el, settle } = await setup('name');
    for (const key of ['A', 'n', ' ', 'L']) fireEvent.keyDown(el, { key });
    await settle();
    expect(await screen.findByRole('textbox', { name: 'Edit Name' })).toHaveValue('An L');
  });

  test('an editor opened with Enter keeps its value when keys arrive before it renders', async () => {
    const { el, settle } = await setup('name');
    fireEvent.keyDown(el, { key: 'Enter' });
    fireEvent.keyDown(el, { key: 'x' });
    await settle();
    expect(await screen.findByRole('textbox', { name: 'Edit Name' })).toHaveValue('Ada');
  });

  test('a custom editor never gets text appended to its value', async () => {
    const { el, settle } = await setup('score');
    fireEvent.keyDown(el, { key: 'Enter' });
    fireEvent.keyDown(el, { key: '5' });
    await settle();
    expect(await screen.findByRole('spinbutton', { name: 'Edit Score' })).toHaveValue(3.5);
  });

  test('keys on another cell never reach the active editor', async () => {
    const { el, settle } = await setup('name');
    fireEvent.keyDown(el, { key: 'Z' });
    fireEvent.keyDown(cellEl('b', 'name'), { key: 'q' });
    await settle();
    expect(await screen.findByRole('textbox', { name: 'Edit Name' })).toHaveValue('Z');
  });
});
