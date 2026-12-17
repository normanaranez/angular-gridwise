// What the grid relies on from @tanstack/angular-pacer. React uses `useDebouncedCallback` (search, filter row, config
// writes, resize events) and `useThrottledCallback(fn, { wait: 16, leading: true, trailing: true })` (column sizing).
// The Angular adapter has no *Callback helpers; the bridge is `injectDebouncer` / `injectThrottler` + `maybeExecute`.
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { injectDebouncer, injectThrottler } from '@tanstack/angular-pacer';

const runs: string[] = [];

@Component({ selector: 'gw-pacer-host', changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
class PacerHost {
  readonly debounced = injectDebouncer((v: string) => runs.push(`d:${v}`), { wait: 300 });
  readonly throttled = injectThrottler((v: string) => runs.push(`t:${v}`), { wait: 16, leading: true, trailing: true });
}

describe('angular-pacer contract', () => {
  beforeEach(() => {
    runs.length = 0;
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it('throttles 16 ms leading + trailing: a, b, c runs a then c', () => {
    const host = TestBed.createComponent(PacerHost).componentInstance;
    host.throttled.maybeExecute('a');
    host.throttled.maybeExecute('b');
    host.throttled.maybeExecute('c');
    expect(runs).toEqual(['t:a']);
    vi.advanceTimersByTime(16);
    expect(runs).toEqual(['t:a', 't:c']);
  });

  it('debounces 300 ms: a, b runs only b, once', () => {
    const host = TestBed.createComponent(PacerHost).componentInstance;
    host.debounced.maybeExecute('a');
    vi.advanceTimersByTime(200);
    host.debounced.maybeExecute('b');
    vi.advanceTimersByTime(299);
    expect(runs).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(runs).toEqual(['d:b']);
  });

  it('cancels a pending debounced call when the component is destroyed', () => {
    const fixture = TestBed.createComponent(PacerHost);
    fixture.componentInstance.debounced.maybeExecute('a');
    fixture.destroy();
    vi.advanceTimersByTime(1000);
    expect(runs).toEqual([]);
  });

  it('cancels a pending trailing throttled call when the component is destroyed', () => {
    const fixture = TestBed.createComponent(PacerHost);
    fixture.componentInstance.throttled.maybeExecute('a');
    fixture.componentInstance.throttled.maybeExecute('b');
    fixture.destroy();
    vi.advanceTimersByTime(1000);
    expect(runs).toEqual(['t:a']);
  });
});
