import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { RowData } from '@tanstack/angular-table';
import type { GridHeader } from '../../types';

/** Drag handle on a header's trailing edge. Double-click auto-sizes the column(s). */
@Component({
  selector: '[gw-resize-handle]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'separator',
    'aria-orientation': 'vertical',
    '[attr.aria-label]': 'label()',
    '[attr.aria-valuenow]': 'header().getSize()',
    tabindex: '-1',
    '[attr.data-resizing]': 'header().column.getIsResizing() || null',
    '(pointerdown)': '$event.stopPropagation()',
    '(mousedown)': 'start($event)',
    '(touchstart)': 'start($event)',
    '(click)': '$event.stopPropagation()',
    '(dblclick)': '$event.stopPropagation(); autosize.emit()',
    '[class]': "'absolute inset-y-0 end-0 z-10 w-1.5 cursor-col-resize touch-none select-none hover:bg-dg-accent ' + (header().column.getIsResizing() ? 'bg-dg-accent' : '')",
  },
  template: '',
})
export class ResizeHandle<TData extends RowData> {
  readonly header = input.required<GridHeader<TData>>();
  readonly label = input.required<string>();
  readonly autosize = output();

  protected start(e: MouseEvent | TouchEvent): void {
    e.stopPropagation();
    this.header().getResizeHandler()(e);
  }
}
