import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGrid, type GridConfig, type GridLocale } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(300);

// Override any string; `code` drives number and date formatting.
const ar: Partial<GridLocale> = {
  code: 'ar-EG',
  searchPlaceholder: 'ابحث في كل الأعمدة…',
  noRows: 'لا توجد صفوف',
  export: 'تصدير',
  rowsCount: (shown, total) => `${shown.toLocaleString('ar-EG')} من ${total?.toLocaleString('ar-EG') ?? '؟'} صف`,
};

// In RTL, pinned-left columns sit on the right edge, arrow keys are mirrored,
// and resize handles flip sides.
@Component({
  selector: 'gw-ex-i18n-rtl',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="data" [getRowId]="getRowId"
      [height]="420" dir="rtl" [locale]="locale" [initialConfig]="initialConfig" />
  `,
})
export class I18nRtl {
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly locale = ar;
  protected readonly initialConfig: Partial<GridConfig> = { columnPinning: { left: ['firstName'], right: [] } };
}
