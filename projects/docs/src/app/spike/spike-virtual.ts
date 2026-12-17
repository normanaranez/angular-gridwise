// Throwaway page for the Phase 1 virtualizer spike: real measuring and scrollToIndex with sticky top/bottom stacks,
// which jsdom can't do. Removed in Phase 4, when the grid's virtualization e2e replaces it.
import { ChangeDetectionStrategy, Component, ElementRef, effect, viewChild, viewChildren } from '@angular/core';
import { injectVirtualizer } from '@tanstack/angular-virtual';

const HEADER = 40;
const FOOTER = 30;

@Component({
  selector: 'gw-spike-virtual',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" data-testid="to-500" (click)="rows.scrollToIndex(500, { align: 'end' })">Row 500</button>
    <div #scroll data-testid="scroll" style="height: 300px; overflow: auto; position: relative">
      <div style="position: sticky; top: 0; height: 40px; background: #ddd; z-index: 1">header</div>
      <div [style.height.px]="rows.getTotalSize()" style="position: relative">
        @for (item of rows.getVirtualItems(); track item.key) {
          <div
            #row
            [attr.data-index]="item.index"
            [attr.data-testid]="'row-' + item.index"
            [style.transform]="'translateY(' + item.start + 'px)'"
            [style.height.px]="20 + (item.index % 3) * 10"
            style="position: absolute; top: 0; left: 0; right: 0; box-sizing: border-box; border-bottom: 1px solid #eee"
          >
            Row {{ item.index }}
          </div>
        }
      </div>
      <div style="position: sticky; bottom: 0; height: 30px; background: #ddd">footer</div>
    </div>
  `,
})
export class SpikeVirtual {
  readonly scroll = viewChild<ElementRef<HTMLDivElement>>('scroll');
  readonly rows = injectVirtualizer<HTMLDivElement, HTMLDivElement>(() => ({
    scrollElement: this.scroll(),
    count: 1000,
    estimateSize: () => 20,
    overscan: 5,
    scrollPaddingStart: HEADER,
    scrollPaddingEnd: HEADER + FOOTER,
    measureElement: (el) => el.getBoundingClientRect().height,
  }));

  readonly rendered = viewChildren<ElementRef<HTMLDivElement>>('row');

  constructor() {
    // Measure rendered rows (React does this with a ref callback per row).
    effect(() => {
      for (const row of this.rendered()) this.rows.measureElement(row.nativeElement);
    });
  }
}
