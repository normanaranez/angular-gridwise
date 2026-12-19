import { Component, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { fireEvent, screen, within } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DataGrid } from '../../src/lib/DataGrid';
import { DataGridToolbar } from '../../src/lib/components/templates';
import { renderGrid } from '../helpers/renderGrid';
import { flatColumns, makePeople, type Person } from '../fixtures';

@Component({
  imports: [DataGrid, DataGridToolbar, NgTemplateOutlet],
  template: `
    <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [toolbar]="useInput() ? own : undefined">
      <ng-template gwToolbar let-builtIn>
        <div data-testid="wrapper"><ng-container [ngTemplateOutlet]="builtIn" /></div>
      </ng-template>
    </gw-data-grid>
    <ng-template #own><div data-testid="own">mine</div></ng-template>
  `,
})
class Host {
  readonly columns = flatColumns;
  readonly data = makePeople(5);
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

describe('toolbar template', () => {
  it('gwToolbar wraps the default toolbar', async () => {
    await mount();
    const wrapper = screen.getByTestId('wrapper');
    expect(within(wrapper).getByRole('toolbar')).toBeInTheDocument();
    expect(within(wrapper).getByRole('searchbox')).toBeInTheDocument();
  });

  it('the toolbar input wins over gwToolbar', async () => {
    await mount(true);
    expect(screen.getByTestId('own')).toHaveTextContent('mine');
    expect(screen.queryByTestId('wrapper')).not.toBeInTheDocument();
    expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
  });
});

describe('toolbar keyboard', () => {
  // Review Focus 2: the grid's hotkeys listen on the grid root; typing in its own search box must not trigger them.
  it('typing in the search box triggers no grid shortcut', async () => {
    const { fixture } = await renderGrid<Person>({ columns: flatColumns, data: makePeople(5), getRowId: (r) => r.id });
    const grid = screen.getByRole('grid');
    const cell = within(grid).getAllByRole('gridcell')[0]!;
    fireEvent.mouseDown(cell);
    fireEvent.mouseUp(cell);
    await fixture.whenStable();
    const search = screen.getByRole('searchbox');
    const firstCol = cell.getAttribute('data-col-id')!;
    const alignOf = () => cell.className.match(/justify-(start|center|end)/)?.[1];
    const before = alignOf();
    await userEvent.click(search);
    // Shift+/ opens the shortcuts dialog, Mod+E the export menu and Ctrl+Shift+C centers the focused column
    // when the grid has focus.
    await userEvent.keyboard('{Shift>}?{/Shift}');
    await userEvent.keyboard('{Control>}e{/Control}');
    await userEvent.keyboard('{Control>}{Shift>}C{/Shift}{/Control}');
    await fixture.whenStable();
    expect(search).toHaveValue('?');
    expect(screen.queryByRole('dialog', { name: 'Keyboard shortcuts' })).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Export' })).not.toBeInTheDocument();
    expect(firstCol).toBeTruthy();
    expect(alignOf()).toBe(before);
  });

  it('the shortcuts dialog closes on Escape and returns focus', async () => {
    const { fixture } = await renderGrid<Person>({
      columns: flatColumns,
      data: makePeople(5),
      getRowId: (r) => r.id,
      toolbarControls: { shortcuts: true },
    });
    const button = screen.getByRole('button', { name: 'Keyboard shortcuts' });
    await userEvent.click(button);
    await fixture.whenStable();
    const dialog = screen.getByRole('dialog', { name: 'Keyboard shortcuts' });
    expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveFocus();
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await fixture.whenStable();
    expect(screen.queryByRole('dialog', { name: 'Keyboard shortcuts' })).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });
});

