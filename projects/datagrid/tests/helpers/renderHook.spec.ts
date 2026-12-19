import { computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { act, renderHook } from './renderHook';

describe('renderHook (inject functions under test)', () => {
  it('runs effects after act', () => {
    const log: number[] = [];
    const { result } = renderHook(() => {
      const n = signal(0);
      effect(() => log.push(n()));
      return n;
    });
    act(() => result.current.set(1));
    expect(log).toEqual([0, 1]);
  });

  it('rerender updates props read in a computed', () => {
    const { result, rerender } = renderHook((props: { n: number }) => computed(() => props.n * 2), { initialProps: { n: 1 } });
    expect(result.current()).toBe(2);
    rerender({ n: 2 });
    expect(result.current()).toBe(4);
  });

  it('spreading props tracks them', () => {
    const { result, rerender } = renderHook((props: { n: number }) => computed(() => ({ ...props }).n), { initialProps: { n: 1 } });
    rerender({ n: 5 });
    expect(result.current()).toBe(5);
  });

  it('unmount runs DestroyRef callbacks and stops effects', () => {
    const log: string[] = [];
    const n = signal(0);
    const { unmount } = renderHook(() => {
      inject(DestroyRef).onDestroy(() => log.push('destroyed'));
      effect(() => log.push(`n=${n()}`));
    });
    act(() => undefined);
    unmount();
    n.set(1);
    act(() => undefined);
    expect(log).toEqual(['n=0', 'destroyed']);
  });

  it('awaits async act callbacks before ticking', async () => {
    const { result } = renderHook(() => signal('a'));
    await act(async () => {
      await Promise.resolve();
      result.current.set('b');
    });
    expect(result.current()).toBe('b');
  });
});
