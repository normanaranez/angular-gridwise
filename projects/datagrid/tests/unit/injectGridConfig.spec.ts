// Angular-only: teardown behaviour React's useGridConfig.test doesn't pin (plan Review Focus 3).
import { injectGridConfig } from '../../src/lib/features/persistence/useGridConfig';
import { memoryStorageAdapter } from '../../src/lib/features/persistence/storageAdapters';
import type { ConfigChangeMeta, GridConfig } from '../../src/lib';
import { createDefaultConfig } from '../../src/lib/features/persistence/config';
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

// Angular: React reads the parent's config again on the render after each change; a change the parent rejected must
// not leak into the next one (or into the undo stack).
it('controlled: a change the parent ignored does not leak into the next one', () => {
  const defaults = makeDefaults();
  const onConfigChange = vi.fn<(c: GridConfig, change: ConfigChangeMeta) => void>();
  const controlled = createDefaultConfig(defaults);
  const h = renderHook(() => injectGridConfig(() => ({ defaults, onConfigChange, config: controlled })));
  act(() => h.result.current.update((c) => ({ ...c, density: 'compact' }), { type: 'density', density: 'compact' }));
  act(() => h.result.current.update((c) => ({ ...c, sidebarOpen: true }), { type: 'sidebar', open: true }));
  expect(onConfigChange.mock.calls[1]![0].density).toBe('standard');
  expect(onConfigChange.mock.calls[1]![0].sidebarOpen).toBe(true);
});
