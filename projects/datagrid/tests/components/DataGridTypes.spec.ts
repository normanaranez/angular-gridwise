/**
 * Angular-only (Review Focus 2): `TData` is inferred from the inputs in a typed template. The host's template is
 * type-checked by the AOT compile `ng test` runs (strictTemplates): if `$event.row.original` weren't a `Person`,
 * `takePerson(...)` would not compile.
 */
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { DataGrid } from '../../src/lib';
import { flatColumns, makePeople, type Person } from '../fixtures';

@Component({
  imports: [DataGrid],
  template: `
    <gw-data-grid
      [columns]="cols"
      [data]="people"
      [getRowId]="id"
      (rowClick)="last = takePerson($event.row.original).firstName"
      (selectionChange)="count = $event.selectedRows.length"
    />
  `,
})
class TypedHost {
  cols = flatColumns;
  people = makePeople(3);
  id = (r: Person) => r.id;
  last = '';
  count = 0;
  takePerson(p: Person): Person {
    return p;
  }
}

describe('DataGrid types', () => {
  it('infers TData from the inputs in a typed template', async () => {
    const fixture = TestBed.createComponent(TypedHost);
    fixture.detectChanges();
    await fixture.whenStable();
    (document.querySelector('[data-row-id="2"]') as HTMLElement).click();
    expect(fixture.componentInstance.last).toBe('First2');
  });

  it('outputs carry the row type', () => {
    const grid = TestBed.runInInjectionContext(() => null);
    expect(grid).toBeNull();
    type Click = Parameters<Parameters<DataGrid<Person>['rowClick']['subscribe']>[0]>[0];
    const ok: Click['row']['original']['firstName'] = 'Ada';
    // @ts-expect-error a Person has no `salary`
    const bad: Click['row']['original']['salary'] = 1;
    expect([ok, bad]).toHaveLength(2);
  });
});
