/** Angular-only: what the component adds over React's props (inputs after the first render, host attributes, templates). */
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { screen, waitFor, within } from '@testing-library/dom';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid } from '../../src/lib/DataGrid';
import { DataGridEmptyState, DataGridErrorState } from '../../src/lib/components/templates';
import type { FetchPage, GridColumnDef } from '../../src/lib/types';
import { flatColumns, makePeople, type Person } from '../fixtures';
import { renderGrid, tplOf } from '../helpers/renderGrid';

const getRowId = (r: Person) => r.id;

describe('DataGrid shell', () => {
  it('a new columns input replaces the headers', async () => {
    const { rerender } = await renderGrid({ columns: flatColumns, data: makePeople(3), getRowId });
    expect(screen.getByRole('columnheader', { name: /City/ })).toBeInTheDocument();
    await rerender({ columns: [{ accessorKey: 'firstName', header: 'Given name' }], data: makePeople(3), getRowId });
    expect(screen.getByRole('columnheader', { name: /Given name/ })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: /City/ })).toBeNull();
    expect(screen.getByRole('grid')).toHaveAttribute('aria-colcount', '1');
  });

  it('aria-label names the grid, not the host', async () => {
    @Component({
      imports: [DataGrid],
      template: `<gw-data-grid aria-label="People" [columns]="columns" [data]="data" [getRowId]="getRowId" />`,
    })
    class Host {
      columns = flatColumns;
      data = makePeople(2);
      getRowId = getRowId;
    }
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(screen.getByRole('grid', { name: 'People' })).toBeInTheDocument();
    const host = (fixture.nativeElement as HTMLElement).querySelector('gw-data-grid')!;
    expect(host.getAttribute('aria-label')).toBeNull();
    expect(host.getAttribute('role')).toBeNull();
  });

  it('a cell function that throws shows the render error text and emits renderError', async () => {
    const onRenderError = vi.fn();
    const columns: GridColumnDef<Person>[] = [
      { accessorKey: 'firstName', header: 'First name' },
      {
        accessorKey: 'age',
        header: 'Age',
        cell: (ctx) => {
          if (ctx.row.id === '2') throw new Error('boom');
          return String(ctx.getValue());
        },
      },
    ];
    await renderGrid({ columns, data: makePeople(3), getRowId, onRenderError });
    const bad = document.querySelector<HTMLElement>('[data-row-id="2"] [role="gridcell"][data-col-id="age"]')!;
    expect(within(bad).getByRole('img', { name: 'Error' })).toBeInTheDocument();
    expect(document.querySelector('[data-row-id="1"] [data-col-id="age"]')!.textContent).toContain('20');
    expect(onRenderError).toHaveBeenCalledWith(expect.objectContaining({ message: 'boom' }), { rowId: '2', columnId: 'age' });
  });

  it('an emptyState template and a gwEmptyState content template both replace the empty text; the input wins', async () => {
    @Component({
      imports: [DataGrid, DataGridEmptyState],
      template: `
        <gw-data-grid [columns]="columns" [data]="[]" [getRowId]="getRowId" [emptyState]="input()">
          <ng-template gwEmptyState><b>From content</b></ng-template>
        </gw-data-grid>
      `,
    })
    class Host {
      columns = flatColumns;
      getRowId = getRowId;
      input = signal<ReturnType<typeof tplOf> | undefined>(undefined);
    }
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(screen.getByText('From content')).toBeInTheDocument();
    expect(screen.queryByText('No rows to show')).toBeNull();
    fixture.componentInstance.input.set(tplOf('<i>From input</i>'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(screen.getByText('From input')).toBeInTheDocument();
    expect(screen.queryByText('From content')).toBeNull();
  });

  it('gwErrorState gets the error and a retry that loads again', async () => {
    let fail = true;
    const fetchPage: FetchPage<Person> = vi.fn(async () => {
      if (fail) throw new Error('offline');
      return { rows: makePeople(2), nextCursor: null };
    });
    @Component({
      imports: [DataGrid, DataGridErrorState],
      template: `
        <gw-data-grid [columns]="columns" [fetchPage]="fetchPage" [getRowId]="getRowId">
          <ng-template gwErrorState let-error let-retry="retry">
            <span>Failed: {{ $any(error).message }}</span>
            <button type="button" (click)="retry()">Again</button>
          </ng-template>
        </gw-data-grid>
      `,
    })
    class Host {
      columns = flatColumns;
      getRowId = getRowId;
      fetchPage = fetchPage;
    }
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await waitFor(() => expect(screen.getByText('Failed: offline')).toBeInTheDocument());
    fail = false;
    screen.getByRole('button', { name: 'Again' }).click();
    await waitFor(() => expect(screen.getByText('First1')).toBeInTheDocument());
  });
});
