/**
 * React Testing Library's `renderHook` / `act` shape for `inject*` functions, so twins of React's hook tests stay
 * line-for-line React's.
 *
 * - `cb` runs once, in its own environment injector (effects inside it are root effects, torn down by `unmount`).
 * - `props` is a live view of the latest props: reading a field (directly or by spreading) inside a `computed`,
 *   `effect` or options function tracks it, so `rerender(next)` re-derives like a React re-render.
 * - `act` runs the callback, then flushes effects with `TestBed.tick()`.
 */
import { createEnvironmentInjector, EnvironmentInjector, runInInjectionContext, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

export { waitFor } from '@testing-library/dom';

export interface RenderHookResult<R, P> {
  result: { readonly current: R };
  rerender: (props?: P) => void;
  unmount: () => void;
}

function liveProps<P extends object>(source: () => P): P {
  return new Proxy({} as P, {
    get: (_, key) => (source() as Record<PropertyKey, unknown>)[key],
    has: (_, key) => key in source(),
    ownKeys: () => Reflect.ownKeys(source()),
    getOwnPropertyDescriptor: (_, key) => {
      const value = (source() as Record<PropertyKey, unknown>)[key];
      return key in source() ? { value, enumerable: true, configurable: true, writable: false } : undefined;
    },
  });
}

export function renderHook<R, P extends object = object>(
  cb: (props: P) => R,
  options: { initialProps?: P } = {},
): RenderHookResult<R, P> {
  const props = signal<P>((options.initialProps ?? {}) as P);
  const injector = createEnvironmentInjector([], TestBed.inject(EnvironmentInjector));
  const current = runInInjectionContext(injector, () => cb(liveProps(props)));
  TestBed.tick();
  let destroyed = false;
  return {
    result: {
      get current() {
        return current;
      },
    },
    rerender: (next) => {
      if (next !== undefined) props.set(next);
      TestBed.tick();
    },
    unmount: () => {
      if (destroyed) return;
      destroyed = true;
      injector.destroy();
    },
  };
}

export function act(fn: () => void): void;
export function act(fn: () => Promise<void>): Promise<void>;
export function act(fn: () => void | Promise<void>): void | Promise<void> {
  const out = fn();
  if (out && typeof (out as Promise<void>).then === 'function') {
    return (out as Promise<void>).then(() => TestBed.tick());
  }
  TestBed.tick();
}
