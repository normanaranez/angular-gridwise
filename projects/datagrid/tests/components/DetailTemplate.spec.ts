// Angular-only: the `gwDetail` template (approved 2026-12-19), the directive form of the `renderDetail` input.
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fireEvent, screen, within } from '@testing-library/dom';
import { describe, expect, it } from 'vitest';
import { DataGrid } from '../../src/lib/DataGrid';
import { DataGridDetail } from '../../src/lib/components/templates';
import { flatColumns, makePeople, type Person } from '../fixtures';

@Component({
  imports: [DataGrid, DataGridDetail],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="400" [renderDetail]="useInput() ? own : undefined">
      <ng-template gwDetail let-row><p data-testid="detail">Detail of {{ row.original.firstName }}</p></ng-template>
    </gw-data-grid>
    <ng-template #own let-row><p data-testid="own">Own {{ row.original.firstName }}</p></ng-template>
  `,
})
class Host {
  readonly columns = flatColumns;
  readonly data = makePeople(3);
  readonly getRowId = (r: Person) => r.id;
  readonly useInput = signal(false);
}

const mount = async (useInput = false) => {
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.useInput.set(useInput);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture;
};
const openFirst = async (fixture: Awaited<ReturnType<typeof mount>>) => {
  const row = document.querySelector<HTMLElement>('[role="row"][data-row-id="1"]')!;
  fireEvent.click(within(row).getByRole('button', { name: 'Expand row' }));
  await fixture.whenStable();
};

describe('detail template', () => {
  it('gwDetail renders the panel with the row', async () => {
    const fixture = await mount();
    await openFirst(fixture);
    expect(screen.getByTestId('detail')).toHaveTextContent('Detail of First1');
  });

  it('the renderDetail input wins over gwDetail', async () => {
    const fixture = await mount(true);
    await openFirst(fixture);
    expect(screen.getByTestId('own')).toHaveTextContent('Own First1');
    expect(screen.queryByTestId('detail')).toBeNull();
  });
});
