import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(300);
const blank: Person = { ...data[0]!, id: '', firstName: '', lastName: '', email: '', title: '', city: '', country: '', department: '' };

// "You" stays on top, the totals stay at the bottom, and both scroll sideways with the columns.
const you: Person = { ...data[42]!, id: 'you', firstName: 'You', lastName: '(signed in)' };
const totals: Person = {
  ...blank,
  id: 'totals',
  firstName: 'Total',
  lastName: `${data.length} people`,
  age: Math.round(data.reduce((sum, p) => sum + p.age, 0) / data.length),
  salary: data.reduce((sum, p) => sum + p.salary, 0),
};

@Component({
  selector: 'gw-ex-pinned-rows',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="460" [pinnedTopRows]="top"
      [pinnedBottomRows]="bottom" [toolbarControls]="toolbarControls" [sidebar]="sidebar" />
  `,
})
export class PinnedRows {
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly top = [you];
  protected readonly bottom = [totals];
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
}
