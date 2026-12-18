/** Angular-only (Review Focus 5): the grid works in an app that still uses Zone.js change detection. */
import 'zone.js';
import { Component, provideZoneChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { screen, waitFor } from '@testing-library/dom';
import { describe, expect, it } from 'vitest';
import { DataGrid } from '../../src/lib';
import { flatColumns, makePeople, type Person } from '../fixtures';

@Component({
  imports: [DataGrid],
  template: `<gw-data-grid [columns]="cols" [data]="people()" [getRowId]="id" />`,
})
class ZoneHost {
  cols = flatColumns;
  people = signal(makePeople(3));
  id = (r: Person) => r.id;
}

// No signals in the host: only Zone.js can notice `people` changing.
@Component({
  imports: [DataGrid],
  template: `
    <button type="button" (click)="people = [zed]">Replace</button>
    <gw-data-grid [columns]="cols" [data]="people" [getRowId]="id" selectionMode="multiple" />
  `,
})
class PlainFieldHost {
  cols = flatColumns;
  people = makePeople(3);
  zed = { ...makePeople(1)[0]!, firstName: 'Zed' };
  id = (r: Person) => r.id;
}

const rowBox = (id: string) => document.querySelector<HTMLInputElement>(`[data-row-id="${id}"] input[type="checkbox"]`)!;

async function renderZoned<T>(host: new () => T) {
  TestBed.configureTestingModule({ providers: [provideZoneChangeDetection()] });
  const fixture = TestBed.createComponent(host);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return fixture;
}

describe('Zone.js', () => {
  it('renders rows and follows a new data input under provideZoneChangeDetection', async () => {
    const fixture = await renderZoned(ZoneHost);
    expect(screen.getByText('First1')).toBeInTheDocument();
    fixture.componentInstance.people.set([{ ...makePeople(1)[0]!, firstName: 'Zed' }]);
    await waitFor(() => expect(screen.getByText('Zed')).toBeInTheDocument());
    expect(screen.queryByText('First2')).toBeNull();
  });

  it('follows a plain field changed in a click handler', async () => {
    const fixture = await renderZoned(PlainFieldHost);
    screen.getByRole('button', { name: 'Replace' }).click();
    await fixture.whenStable();
    expect(screen.getByText('Zed')).toBeInTheDocument();
    expect(screen.queryByText('First2')).toBeNull();
  });

  it('a row checkbox shows its row selected and unselected', async () => {
    const fixture = await renderZoned(PlainFieldHost);
    rowBox('2').click();
    await fixture.whenStable();
    expect(screen.getByRole('row', { selected: true })).toHaveAttribute('data-row-id', '2');
    expect(rowBox('2').checked).toBe(true);
    rowBox('2').click();
    await fixture.whenStable();
    expect(screen.queryByRole('row', { selected: true })).toBeNull();
    expect(rowBox('2').checked).toBe(false);
  });

  it('the header checkbox shows every row checked', async () => {
    const fixture = await renderZoned(PlainFieldHost);
    const all = screen.getByRole<HTMLInputElement>('checkbox', { name: 'Select all rows' });
    all.click();
    await fixture.whenStable();
    expect(all.checked).toBe(true);
    expect(['1', '2', '3'].map((id) => rowBox(id).checked)).toEqual([true, true, true]);
  });
});
