import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import type { RowData } from '@tanstack/angular-table';
import { selectionSummaryTexts, summarizeSelection, type SummaryColumn } from '@gridwise/core';
import { isSystemColumn } from '../../core/columns';
import { injectGridUi } from '../../components/GridContext';

/** The average, count, minimum, maximum and sum of the selected cells (`showSelectionSummary`). */
@Component({
  selector: 'gw-selection-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Not live: it changes with every cell a range grows by. -->
    @if (texts().length) {
      <span class="dg-selection-summary flex flex-wrap justify-end gap-x-4 px-2" aria-live="off">
        @for (text of texts(); track text) {<span>{{ text }}</span>}
      </span>
    }
  `,
})
export class SelectionSummary<TData extends RowData> {
  private readonly ui = injectGridUi<TData>();
  protected readonly texts = computed(() => {
    const { table, locale } = this.ui.grid;
    if (table.getSelectedCellCount() <= 1) return [];
    const columns: (SummaryColumn | undefined)[] = [];
    for (const [id, index] of Object.entries(table.getCellSelectionColumnIndexes())) columns[index] = isSystemColumn(id) ? undefined : table.getColumn(id);
    return selectionSummaryTexts(summarizeSelection(table.getCellSelectionBounds(), table.getRowModel().rows, columns), locale);
  });
}
