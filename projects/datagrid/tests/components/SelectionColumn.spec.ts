/** Angular-only: React covers the checkbox column through later twins (RowGrouping, ExternalControls); these pin it for 4a. */
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { screen, waitFor } from '@testing-library/dom';
import { Checkbox } from '../../src/lib/features/selection/SelectionColumn';
import { describe, expect, it, vi } from 'vitest';
import type { FetchPage } from '../../src/lib/types';
import { flatColumns, makePeople, type Person } from '../fixtures';
import { renderGrid } from '../helpers/renderGrid';

const getRowId = (r: Person) => r.id;
const rowBox = (id: string) => document.querySelector<HTMLInputElement>(`[data-row-id="${id}"] input[type="checkbox"]`)!;

describe('selection column', () => {
  it('the header checkbox selects every row and shows mixed when some are selected', async () => {
    const { fixture } = await renderGrid({ columns: flatColumns, data: makePeople(3), getRowId, selectionMode: 'multiple' });
    const all = screen.getByRole<HTMLInputElement>('checkbox', { name: 'Select all rows' });
    expect(all.checked).toBe(false);
    rowBox('2').click();
    await fixture.whenStable();
    expect(all.indeterminate).toBe(true);
    expect(rowBox('2').checked).toBe(true);
    all.click();
    await fixture.whenStable();
    expect(all.checked).toBe(true);
    expect(all.indeterminate).toBe(false);
    expect(['1', '2', '3'].map((id) => rowBox(id).checked)).toEqual([true, true, true]);
  });

  it('a row checkbox toggles its row and emits selectionChange with the rows', async () => {
    const onSelectionChange = vi.fn();
    const people = makePeople(3);
    const { fixture } = await renderGrid({ columns: flatColumns, data: people, getRowId, selectionMode: 'multiple', onSelectionChange });
    rowBox('1').click();
    await fixture.whenStable();
    expect(onSelectionChange).toHaveBeenLastCalledWith({ mode: 'some', selectedIds: ['1'] }, [people[0]]);
    expect(screen.getByRole('row', { selected: true })).toHaveAttribute('data-row-id', '1');
    rowBox('1').click();
    await fixture.whenStable();
    expect(onSelectionChange).toHaveBeenLastCalledWith({ mode: 'some', selectedIds: [] }, []);
  });

  it('selecting every loaded row of a longer server list offers select all across pages', async () => {
    const fetchPage: FetchPage<Person> = async () => ({ rows: makePeople(2), nextCursor: null, totalCount: 100 });
    const { fixture } = await renderGrid({ columns: flatColumns, fetchPage, getRowId, selectionMode: 'multiple' });
    await waitFor(() => expect(screen.getByText('First1')).toBeInTheDocument());
    screen.getByRole('checkbox', { name: 'Select all rows' }).click();
    await fixture.whenStable();
    expect(screen.getByText('2 selected', { selector: '[role="status"] span' })).toBeInTheDocument();
    screen.getByRole('button', { name: /Select all 100/ }).click();
    await fixture.whenStable();
    expect(screen.getByText(/All 100 rows selected/)).toBeInTheDocument();
  });

  it('a checkbox whose toggle changes nothing stays as its state says', async () => {
    @Component({
      imports: [Checkbox],
      template: `<input type="checkbox" gw-checkbox [checked]="false" label="Locked" (toggled)="clicks = clicks + 1" />`,
    })
    class Host {
      clicks = 0;
    }
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const box = screen.getByRole<HTMLInputElement>('checkbox', { name: 'Locked' });
    box.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.clicks).toBe(1);
    expect(box.checked).toBe(false);
  });
});
