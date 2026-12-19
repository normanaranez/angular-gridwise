import { Component } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { LazyMount } from './lazy-mount';
import { LiveMarket } from './live-market';
import { Reveal } from './reveal';

/** An IntersectionObserver that reports nothing until a test calls `enter()`. */
function stubObserver() {
  const observers: { cb: IntersectionObserverCallback; disconnected: boolean }[] = [];
  class Stub {
    private readonly entry;
    constructor(cb: IntersectionObserverCallback) {
      this.entry = { cb, disconnected: false };
      observers.push(this.entry);
    }
    observe() {
      // entries come from enter()
    }
    disconnect() {
      this.entry.disconnected = true;
    }
  }
  vi.stubGlobal('IntersectionObserver', Stub);
  return {
    enter: () => {
      for (const o of observers) if (!o.disconnected) o.cb([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    },
  };
}

@Component({
  imports: [LazyMount],
  template: `<gw-lazy-mount [height]="300" label="styled grids"><ng-template><p>Mounted content</p></ng-template></gw-lazy-mount>`,
})
class Lazy {}

@Component({ imports: [Reveal], template: `<div gwReveal [revealDelay]="2">Revealed</div>` })
class Revealed {}

afterEach(() => vi.unstubAllGlobals());

it('LazyMount shows a labelled skeleton until it comes near the viewport', async () => {
  const io = stubObserver();
  const { fixture } = await render(Lazy);
  expect(screen.getByRole('status', { name: 'Loading styled grids' })).toBeTruthy();
  expect(screen.queryByText('Mounted content')).toBeNull();
  io.enter();
  await fixture.whenStable();
  expect(screen.getByText('Mounted content')).toBeTruthy();
  expect(screen.queryByRole('status')).toBeNull();
});

it('LazyMount renders at once without IntersectionObserver', async () => {
  vi.stubGlobal('IntersectionObserver', undefined);
  await render(Lazy);
  expect(await screen.findByText('Mounted content')).toBeTruthy();
});

it('Reveal shows its content once it scrolls into view, with the stagger delay', async () => {
  const io = stubObserver();
  const { fixture } = await render(Revealed);
  const el = screen.getByText('Revealed');
  expect(el.classList).toContain('gw-reveal');
  expect(el.classList).not.toContain('is-visible');
  expect(el.style.getPropertyValue('--d')).toBe('2');
  io.enter();
  await fixture.whenStable();
  expect(el.classList).toContain('is-visible');
});

it('Reveal shows content at once without IntersectionObserver', async () => {
  vi.stubGlobal('IntersectionObserver', undefined);
  const { fixture } = await render(Revealed);
  await fixture.whenStable();
  expect(screen.getByText('Revealed').classList).toContain('is-visible');
});

it('LiveMarket stops ticking and measuring when it is destroyed', async () => {
  stubObserver();
  const clear = vi.spyOn(globalThis, 'clearInterval');
  const cancel = vi.spyOn(globalThis, 'cancelAnimationFrame');
  const { fixture } = await render(LiveMarket);
  expect(await screen.findByRole('grid', { name: 'Live market prices (mock data)' })).toBeTruthy();
  fixture.destroy();
  expect(clear).toHaveBeenCalled();
  expect(cancel).toHaveBeenCalled();
});
