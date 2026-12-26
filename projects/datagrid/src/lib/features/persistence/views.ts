import { isPlatformBrowser } from '@angular/common';
import { computed, effect, inject, PLATFORM_ID, signal, untracked } from '@angular/core';
import type { GridConfig, GridConfigInput, GridView, StorageAdapter, ViewsState } from '../../types';
import {
  addView,
  deleteView,
  duplicateView,
  isViewModified,
  parseViews,
  renameView,
  saveView,
  serializeViews,
  setDefaultView,
  VIEWS_KEY,
} from '@gridwise/core';

export interface ViewsApi {
  state: ViewsState;
  activeView: GridView | undefined;
  modified: boolean;
  apply: (id: string) => void;
  saveAsNew: (name: string) => void;
  saveActive: () => void;
  rename: (id: string, name: string) => void;
  duplicate: (id: string) => void;
  remove: (id: string) => void;
  setDefault: (id: string | null) => void;
  clearActive: () => void;
}

/** Saved views: built-in views plus user views kept in `storage`. Angular port of React's `useViews`. */
export function injectViews(
  options: () => {
    builtIn?: GridView[];
    storage?: StorageAdapter;
    storageKey?: string;
    config: GridConfig;
    applyConfig: (config: GridConfigInput) => void;
    copySuffix: string;
    /** What applying a config does to it beyond merging (sanitizing against the current columns). */
    normalize?: (config: GridConfig) => GridConfig;
  },
): ViewsApi {
  const opts = computed(options);
  const storage = computed(() => opts().storage);
  const key = computed(() => {
    const storageKey = opts().storageKey;
    return storageKey ? `${storageKey}:${VIEWS_KEY}` : VIEWS_KEY;
  });
  const builtIn = computed(() => opts().builtIn);
  const builtInViews = computed(() => (builtIn() ?? []).map((v) => ({ ...v, readOnly: true })));
  const config = computed(() => opts().config);
  const userState = signal<ViewsState>({ views: [], activeViewId: null, defaultViewId: null });
  let loaded = !untracked(storage);

  const state = computed<ViewsState>(() => {
    const user = userState();
    return { ...user, views: [...builtInViews(), ...user.views.filter((v) => !v.readOnly)] };
  });

  // Angular: effects run on the server too, React's never do; an app adapter may do I/O, so the browser loads it.
  const browser = isPlatformBrowser(inject(PLATFORM_ID));
  effect((onCleanup) => {
    const store = storage();
    const storeKey = key();
    if (!store || !browser) return;
    let cancelled = false;
    const apply = (json: string | null) => {
      if (cancelled) return;
      const parsed = parseViews(json);
      userState.update((s) => ({ ...s, ...parsed, views: parsed.views ?? s.views }));
      loaded = true;
    };
    untracked(() => {
      const result = store.get(storeKey);
      if (result instanceof Promise) result.then(apply, () => apply(null));
      else apply(result);
    });
    onCleanup(() => {
      cancelled = true;
    });
  });

  const change = (fn: (s: ViewsState) => ViewsState) => {
    const store = untracked(storage);
    const storeKey = untracked(key);
    const views = untracked(builtInViews);
    userState.update((prev) => {
      const next = fn({ ...prev, views: [...views, ...prev.views] });
      if (store && loaded) void store.set(storeKey, serializeViews(next));
      return { ...next, views: next.views.filter((v) => !v.readOnly) };
    });
  };

  const apply = (id: string) => {
    const view = untracked(state).views.find((v) => v.id === id);
    if (!view) return;
    untracked(opts).applyConfig(view.config);
    change((s) => ({ ...s, activeViewId: id }));
  };

  // Sanitizing and comparing configs isn't free: only when the views or the config change.
  const modified = computed(() => isViewModified(state(), config(), untracked(opts).normalize));
  const activeView = computed(() => {
    const s = state();
    return s.views.find((v) => v.id === s.activeViewId);
  });
  return {
    get state() {
      return state();
    },
    get activeView() {
      return activeView();
    },
    get modified() {
      return modified();
    },
    apply,
    saveAsNew: (name) => change((s) => addView(s, name, untracked(config))),
    saveActive: () => {
      if (untracked(state).activeViewId) change((s) => saveView(s, s.activeViewId as string, untracked(config)));
    },
    rename: (id, name) => change((s) => renameView(s, id, name)),
    duplicate: (id) => change((s) => duplicateView(s, id, untracked(opts).copySuffix)),
    remove: (id) => change((s) => deleteView(s, id)),
    setDefault: (id) => change((s) => setDefaultView(s, id)),
    clearActive: () => change((s) => ({ ...s, activeViewId: null })),
  };
}
