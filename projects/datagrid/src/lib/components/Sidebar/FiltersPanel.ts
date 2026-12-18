import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { injectGridUi } from '../GridContext';
import { ColumnFilter } from '../../features/filter/ColumnFilter';
import { isSystemColumn } from '../../core/columns';

/** Every filterable column with its filter editor. */
@Component({
  selector: 'gw-filters-panel',
  imports: [ColumnFilter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    @if (columns().length === 0) {
      <p class="p-2 text-dg-muted">{{ ui.grid.locale.noFilterableColumns }}</p>
    } @else {
      <div class="flex flex-col">
        @for (c of columns(); track c.id) {
          <details class="border-b border-dg-border" [open]="c.getIsFiltered()">
            <summary class="cursor-pointer px-2 py-1.5 font-medium">
              {{ ui.grid.getLabel(c.id) }}
              @if (c.getIsFiltered()) {
                <span class="ms-1.5 inline-block size-2 rounded-full bg-dg-accent" [attr.aria-label]="ui.grid.locale.activeFilters"></span>
              }
            </summary>
            <gw-column-filter [column]="c" />
          </details>
        }
      </div>
    }
  `,
})
export class FiltersPanel {
  protected readonly ui = injectGridUi();
  protected readonly columns = computed(() => {
    // The config is read so filtered markers follow filter changes (React re-renders on every grid change).
    void this.ui.grid.config.columnFilters;
    return this.ui.grid.table.getAllLeafColumns().filter((c) => !isSystemColumn(c.id) && c.getCanFilter());
  });
}
