import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DataGrid, type GridConfig } from '@gridwise/angular';
import { personColumns } from './columns';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(500);

function parse<T>(raw: string | null, fallback: T): T {
  try {
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

// Recipe: keep sorting and filters in the URL so a link reproduces the view.
// The grid validates whatever it is given, so a hand-edited URL can't break it.
@Component({
  selector: 'gw-ex-url-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [toolbarControls]="toolbarControls" [sidebar]="sidebar" [columns]="columns" [data]="data" [getRowId]="getRowId"
      [height]="400" [initialConfig]="initialConfig" (configChange)="onConfigChange($event)" />
  `,
})
export class UrlState {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly columns = personColumns;
  protected readonly data = data;
  protected readonly getRowId = (r: Person) => r.id;
  // Read the URL once, when the example is created.
  protected readonly initialConfig: Partial<GridConfig> = (() => {
    const params = this.route.snapshot.queryParamMap;
    return {
      sorting: parse<GridConfig['sorting']>(params.get('sort'), []),
      columnFilters: parse<GridConfig['columnFilters']>(params.get('filters'), []),
    };
  })();

  protected onConfigChange(config: GridConfig): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { sort: JSON.stringify(config.sorting), filters: JSON.stringify(config.columnFilters) },
      queryParamsHandling: 'merge',
      replaceUrl: true,
      // React's preventScrollReset: the docs router restores scroll on every navigation, which would jump to the top.
      scroll: 'manual',
      preserveFragment: true,
    });
  }
}
