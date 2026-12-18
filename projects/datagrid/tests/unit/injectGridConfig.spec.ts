// Angular-only: teardown behaviour React's useGridConfig.test doesn't pin (plan Review Focus 3).
import { injectGridConfig } from '../../src/lib/features/persistence/useGridConfig';
import { memoryStorageAdapter } from '../../src/lib/features/persistence/storageAdapters';
import type { GridConfig } from '../../src/lib';
import { makeDefaults } from '../fixtures';
import { act, renderHook } from '../helpers/renderHook';

afterEach(() => vi.useRealTimers());

it('a storage write still pending at destroy is dropped, as in React (pacer cancels on unmount)', () => {
  vi.useFakeTimers();
  const storage = memoryStorageAdapter();
  const { result, unmount } = renderHook(() => injectGridConfig(() => ({ defaults: makeDefaults(), storage })));
  act(() => result.current.update((c: GridConfig) => ({ ...c, density: 'compact' }), { type: 'density', density: 'compact' }));
  unmount();
  expect(() => vi.advanceTimersByTime(1000)).not.toThrow();
  expect(storage.data.get('config')).toBeUndefined();
});

it('an async stored config that arrives after destroy is ignored', async () => {
  let resolve!: (json: string) => void;
  const storage = { ...memoryStorageAdapter(), get: () => new Promise<string>((r) => (resolve = r)) };
  const onConfigChange = vi.fn();
  const { unmount } = renderHook(() => injectGridConfig(() => ({ defaults: makeDefaults(), storage, onConfigChange })));
  unmount();
  resolve(JSON.stringify({ density: 'compact' }));
  await Promise.resolve();
  expect(onConfigChange).not.toHaveBeenCalled();
});
