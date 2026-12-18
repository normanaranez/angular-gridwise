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

describe('Zone.js', () => {
  it('renders rows and follows a new data input under provideZoneChangeDetection', async () => {
    TestBed.configureTestingModule({ providers: [provideZoneChangeDetection()] });
    const fixture = TestBed.createComponent(ZoneHost);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    expect(screen.getByText('First1')).toBeInTheDocument();
    fixture.componentInstance.people.set([{ ...makePeople(1)[0]!, firstName: 'Zed' }]);
    await waitFor(() => expect(screen.getByText('Zed')).toBeInTheDocument());
    expect(screen.queryByText('First2')).toBeNull();
  });
});
