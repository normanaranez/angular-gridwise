// What the grid relies on from @tanstack/angular-virtual (React: useVirtualizer in features/virtual/useGridVirtualizer.ts).
// jsdom has no layout, so the viewport size, measuring and scrolling go through the virtualizer's own hooks.
import { ChangeDetectionStrategy, Component, ElementRef, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { injectVirtualizer, type Virtualizer } from '@tanstack/angular-virtual';

const scrolls: number[] = [];

@Component({
  selector: 'gw-virtual-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div #scroll style="height: 200px; overflow: auto"></div>`,
})
class VirtualHost {
  readonly scroll = viewChild<ElementRef<HTMLDivElement>>('scroll');
  readonly count = signal(1000);
  readonly overscan = signal(2);
  readonly rows = injectVirtualizer<HTMLDivElement, HTMLDivElement>(() => ({
    scrollElement: this.scroll(),
    count: this.count(),
    estimateSize: () => 20,
    overscan: this.overscan(),
    scrollPaddingStart: 40,
    scrollPaddingEnd: 30,
    initialRect: { width: 1024, height: 200 },
    observeElementRect: (_: Virtualizer<HTMLDivElement, HTMLDivElement>, cb: (rect: { width: number; height: number }) => void) => {
      cb({ width: 1024, height: 200 });
      return () => undefined;
    },
    scrollToFn: (offset: number) => {
      scrolls.push(offset);
    },
  }));
}

async function setup() {
  scrolls.length = 0;
  const fixture = TestBed.createComponent(VirtualHost);
  // virtual-core clamps scrolls to the element's real scroll range, which jsdom reports as 0.
  const el = fixture.nativeElement.querySelector('div') as HTMLDivElement;
  Object.defineProperty(el, 'clientHeight', { value: 200 });
  Object.defineProperty(el, 'scrollHeight', { get: () => fixture.componentInstance.rows.getTotalSize() });
  await fixture.whenStable();
  return fixture;
}

describe('angular-virtual contract', () => {
  it('renders only the visible rows plus overscan', async () => {
    const fixture = await setup();
    // 200 px viewport / 20 px rows = 10 visible, + 2 overscan after (none before at the top).
    expect(fixture.componentInstance.rows.getVirtualItems().length).toBe(12);
  });

  it('follows an overscan signal', async () => {
    const fixture = await setup();
    fixture.componentInstance.overscan.set(5);
    await fixture.whenStable();
    expect(fixture.componentInstance.rows.getVirtualItems().length).toBe(15);
  });

  it('follows a count signal', async () => {
    const fixture = await setup();
    fixture.componentInstance.count.set(3);
    await fixture.whenStable();
    expect(fixture.componentInstance.rows.getTotalSize()).toBe(60);
  });

  it('a measured row size changes the total size (dynamic row height)', async () => {
    // jsdom has no ResizeObserver, so measuring real elements is an e2e concern; resizeItem is the same reactive path.
    const fixture = await setup();
    const host = fixture.componentInstance;
    host.count.set(2);
    await fixture.whenStable();
    host.rows.resizeItem(0, 55);
    await fixture.whenStable();
    expect(host.rows.getTotalSize()).toBe(75);
  });

  it('scrollToIndex aligns the end above scrollPaddingEnd', async () => {
    const fixture = await setup();
    fixture.componentInstance.rows.scrollToIndex(100, { align: 'end' });
    await fixture.whenStable();
    // Row 100 ends at 2020 px; it must end 30 px (the bottom stack) above the 200 px viewport's bottom.
    expect(scrolls.at(-1)).toBe(2020 - 200 + 30);
  });

  it('scrollToIndex aligns the start below scrollPaddingStart', async () => {
    const fixture = await setup();
    fixture.componentInstance.rows.scrollToIndex(100, { align: 'start' });
    await fixture.whenStable();
    expect(scrolls.at(-1)).toBe(2000 - 40);
  });
});
