import { isPlatformBrowser } from '@angular/common';
import { computed, effect, inject, PLATFORM_ID, signal, untracked } from '@angular/core';
import { injectDebouncer } from '@tanstack/angular-pacer';
import type { ConfigChangeMeta, GridConfig, GridConfigInput, StorageAdapter } from '../../types';
import {
  createDefaultConfig,
  migrateConfig,
  parseConfig,
  sanitizeConfig,
  stableStringify,
  upgradeSchema,
  type ConfigDefaults,
  type MigrateFn,
} from '@gridwise/core';

export interface UseGridConfigOptions {
  defaults: ConfigDefaults;
  initialConfig?: Partial<GridConfig>;
  /** Controlled config. When set, the grid never stores config itself. */
  config?: GridConfigInput;
  onConfigChange?: (config: GridConfig, change: ConfigChangeMeta) => void;
  storage?: StorageAdapter;
  storageKey?: string;
  migrate?: MigrateFn;
  historyLimit?: number;
  persistWait?: number;
  /** Shared counter that orders layout and edit history on one timeline. */
  nextSeq?: () => number;
  /** Called when a new layout step is recorded (edit redo is cleared then too). */
  onPush?: () => void;
}

export interface UpdateOptions {
  /** Skip the undo history (e.g. transient state). */
  history?: boolean;
  /** Consecutive updates with the same key within 1s form one undo step (e.g. a resize drag). */
  coalesceKey?: string;
}

/** The grid's layout state (`grid.configApi`). Undo and redo live in `grid.history`, which also covers edits. */
export interface GridConfigApi {
  /** The current layout: column order, sizes, visibility, pinning, sorting, filters and more. */
  config: GridConfig;
  /** The layout `reset` returns to. */
  defaultConfig: GridConfig;
  /** Changes the layout and records an undo step (unless `options.history` is false). */
  update: (updater: (config: GridConfig) => GridConfig, change: ConfigChangeMeta, options?: UpdateOptions) => void;
  /** Replaces part of the layout; the result is checked against the current columns. */
  setConfig: (config: Partial<GridConfig>, source?: 'api' | 'view' | 'import' | 'storage') => void;
  /** Returns to `defaultConfig` (keeps the sidebar open or closed). */
  reset: () => void;
  /** False until the stored config has been read (async adapters). */
  hydrated: boolean;
}

/** @internal The config API plus its own layout timeline, which the grid merges with edits into `history`. */
export interface GridConfigInternal extends GridConfigApi {
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  /** @internal Timeline position of the next undo step, if any. */
  peekUndoSeq: () => number | undefined;
  /** @internal Timeline position of the next redo step, if any. */
  peekRedoSeq: () => number | undefined;
  /** @internal Drops the redo steps (a newer edit happened). */
  clearRedo: () => void;
}

const CONFIG_KEY = 'config';
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** The grid's layout store: config, undo/redo and persistence. Angular port of React's `useGridConfig`. */
export function injectGridConfig(options: () => UseGridConfigOptions): GridConfigInternal {
  const opts = computed(options);
  const controlled = computed(() => opts().config);
  const storage = computed(() => opts().storage);
  const key = computed(() => {
    const storageKey = opts().storageKey;
    return storageKey ? `${storageKey}:${CONFIG_KEY}` : CONFIG_KEY;
  });
  const historyLimit = () => untracked(opts).historyLimit ?? 50;
  const defaultsNow = () => untracked(opts).defaults;

  // Re-derive defaults only when the column structure itself changes.
  const treeSignature = computed(() => stableStringify(opts().defaults.tree));
  const defaultConfig = computed(() => {
    treeSignature();
    return untracked(() => createDefaultConfig(opts().defaults, opts().initialConfig));
  });

  const internal = signal<GridConfig>(untracked(defaultConfig));
  const hydrated = signal(!untracked(storage));
  const current = computed(() => {
    treeSignature();
    const input = controlled() ?? internal();
    return untracked(() => sanitizeConfig(input, defaultsNow()));
  });
  // React's currentRef: the latest committed config, until a newly derived one replaces it.
  let latest = untracked(current);
  let seen = latest;
  const currentNow = (): GridConfig => {
    const derived = untracked(current);
    if (derived !== seen) {
      seen = derived;
      latest = derived;
    }
    return latest;
  };

  let past: GridConfig[] = [];
  let future: GridConfig[] = [];
  // Timeline positions, parallel to past/future.
  let pastSeq: number[] = [];
  let futureSeq: number[] = [];
  let localSeq = 0;
  const seq = () => untracked(opts).nextSeq?.() ?? ++localSeq;
  let lastCoalesce: { key: string; at: number } | null = null;
  const historyVersion = signal(0);
  const historyChanged = () => historyVersion.update((n) => n + 1);
  // Angular: React sets currentRef to the derived config on every render, and a recorded step re-renders; so once
  // effects flush, a change a controlling parent didn't apply is dropped (`latest` keeps it only within the tick).
  effect(() => {
    historyVersion();
    const derived = current();
    untracked(() => {
      seen = derived;
      latest = derived;
    });
  });

  const persister = injectDebouncer(
    (next: GridConfig) => {
      const store = untracked(storage);
      if (!store) return;
      void store.set(untracked(key), JSON.stringify(next));
    },
    {
      wait: untracked(opts).persistWait ?? 300,
      // A change made just before the grid goes away is saved then, not dropped with the timer.
      onUnmount: (debouncer) => debouncer.flush(),
    },
  );

  const commit = (next: GridConfig, change: ConfigChangeMeta) => {
    if (untracked(controlled) === undefined) internal.set(next);
    currentNow();
    latest = next;
    persister.maybeExecute(next);
    untracked(opts).onConfigChange?.(next, change);
  };

  const pushHistory = (prev: GridConfig, updateOptions?: UpdateOptions) => {
    if (updateOptions?.history === false) return;
    const now = Date.now();
    const last = lastCoalesce;
    if (updateOptions?.coalesceKey && last && last.key === updateOptions.coalesceKey && now - last.at < 1000) {
      lastCoalesce = { key: updateOptions.coalesceKey, at: now };
      return;
    }
    lastCoalesce = updateOptions?.coalesceKey ? { key: updateOptions.coalesceKey, at: now } : null;
    past = [...past, prev].slice(-historyLimit());
    pastSeq = [...pastSeq, seq()].slice(-historyLimit());
    future = [];
    futureSeq = [];
    untracked(opts).onPush?.();
    historyChanged();
  };

  const update: GridConfigApi['update'] = (updater, change, updateOptions) => {
    const prev = currentNow();
    const next = updater(prev);
    if (next === prev) return;
    pushHistory(prev, updateOptions);
    commit(next, change);
  };

  const setConfig: GridConfigApi['setConfig'] = (partial, source = 'api') => {
    const prev = currentNow();
    // Any config may be in an older grid format (a view, an import, or one an app saved and passes back through
    // ref.setConfig): upgrade it before merging, or it would take the current schemaVersion and skip its migrations.
    // Migrations are no-ops on configs already in the current format.
    const input = upgradeSchema(partial as Record<string, unknown>);
    const next = sanitizeConfig({ ...prev, ...input }, defaultsNow());
    if (source !== 'storage') pushHistory(prev);
    commit(next, { type: 'set', source });
  };

  const reset = () => {
    const prev = currentNow();
    pushHistory(prev);
    commit({ ...untracked(defaultConfig), sidebarOpen: prev.sidebarOpen }, { type: 'reset' });
  };

  const undo = () => {
    const prev = past.at(-1);
    if (!prev) return;
    past = past.slice(0, -1);
    pastSeq = pastSeq.slice(0, -1);
    future = [currentNow(), ...future];
    futureSeq = [seq(), ...futureSeq];
    lastCoalesce = null;
    historyChanged();
    commit(prev, { type: 'set', source: 'undo' });
  };

  const redo = () => {
    const next = future[0];
    if (!next) return;
    future = future.slice(1);
    futureSeq = futureSeq.slice(1);
    past = [...past, currentNow()].slice(-historyLimit());
    pastSeq = [...pastSeq, seq()].slice(-historyLimit());
    lastCoalesce = null;
    historyChanged();
    commit(next, { type: 'set', source: 'redo' });
  };

  // Load the stored config once per storage and key (sync or async adapter).
  // Angular: effects run on the server too, React's never do; an app adapter may do I/O, so the browser loads it.
  const browser = isPlatformBrowser(inject(PLATFORM_ID));
  effect((onCleanup) => {
    const store = storage();
    const storeKey = key();
    if (!store || !browser) return;
    let cancelled = false;
    const apply = (json: string | null) => {
      if (cancelled) return;
      if (json) {
        // The grid's format first, so the app's `migrate` only ever sees the current format.
        const parsed = parseConfig(json);
        const raw = migrateConfig(isRecord(parsed) ? upgradeSchema(parsed) : parsed, defaultsNow().version, untracked(opts).migrate);
        if (raw) {
          const next = sanitizeConfig(raw, defaultsNow());
          if (untracked(controlled) === undefined) internal.set(next);
          currentNow();
          latest = next;
          untracked(opts).onConfigChange?.(next, { type: 'set', source: 'storage' });
        }
      }
      hydrated.set(true);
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

  return {
    get config() {
      return current();
    },
    get defaultConfig() {
      return defaultConfig();
    },
    update,
    setConfig,
    reset,
    undo,
    redo,
    get canUndo() {
      historyVersion();
      return past.length > 0;
    },
    get canRedo() {
      historyVersion();
      return future.length > 0;
    },
    get hydrated() {
      return hydrated();
    },
    peekUndoSeq: () => pastSeq.at(-1),
    peekRedoSeq: () => futureSeq[0],
    // Called when an edit lands on the shared timeline. It also ends a coalescing run: a resize after the edit merged
    // into one before it would keep the older position, and undo would skip past the edit.
    clearRedo: () => {
      future = [];
      futureSeq = [];
      lastCoalesce = null;
    },
  };
}
