import { expect, test } from 'vitest';
import * as main from '../../src/lib'; // Angular
import * as headless from '../../src/lib/headless'; // Angular
// Every type that appears on the instance or the ref must be importable, or users can't name it.
import type {
  ColumnInfo,
  ColumnNode,
  GridConfigApi,
  GridHistory,
  InfiniteStatus,
  RowSelectionApi,
  ServerGroupsApi,
  ServerNode,
  TreeState,
  UpdateOptions,
  ViewsApi,
} from '../../src/lib'; // Angular
import type { GridConfigApi as HeadlessConfigApi, ServerNode as HeadlessServerNode } from '../../src/lib/headless'; // Angular

type Named = [ColumnInfo, ColumnNode, GridConfigApi, GridHistory, InfiniteStatus, RowSelectionApi, ServerGroupsApi<unknown>, ServerNode, TreeState<unknown>, UpdateOptions, ViewsApi, HeadlessConfigApi, HeadlessServerNode];

test('the main entry exports the documented runtime API', () => {
  const names: Named | null = null;
  expect(names).toBeNull();
  expect(Object.keys(main).sort()).toEqual(
    [
      'CONFIG_VERSION', 'DataGrid', 'DataGridThemeProvider', 'TREE_COLUMN_ID', 'aggregations', 'antdTheme', 'bootstrapTheme',
      'chakraTheme', 'configsEqual', 'defaultDensity', 'defaultHotkeys', 'defaultTheme', 'ar', 'de', 'en', 'es', 'fr', 'ja', 'localStorageAdapter',
      'materialTheme', 'matchFilter', 'memoryStorageAdapter', 'mergeLocale', 'noopStorageAdapter', 'sessionStorageAdapter',
      'shadcnTheme', 'themes', 'injectDataGrid', // Angular: React's useDataGrid
      'provideDataGridTheme', 'DataGridEmptyState', 'DataGridLoadingState', 'DataGridErrorState', 'DataGridToolbar', 'DataGridDetail', // Angular-only
    ].sort(),
  );
});

test('the headless entry no longer exports the helpers deprecated in 0.5', () => {
  for (const name of ['moveColumn', 'buildTree', 'useViews', 'useGridConfig', 'useGridVirtualizer', 'migrateConfig',
    'injectViews', 'injectGridConfig', 'injectGridVirtualizer']) { // Angular: and their inject names
    expect(headless).not.toHaveProperty(name);
  }
});

test('the headless entry exports the filter helpers as functions, not only as types', () => {
  expect(headless.toText(12)).toBe('12');
  expect(headless.toDayKey('2026-12-30')).toBe('2026-12-30');
  expect(headless.isFilterEmpty(undefined)).toBe(true);
  expect(headless.isColumnFilterValue({ kind: 'set', values: ['a'] })).toBe(true);
});

test('the exported ServerGroupsApi type matches the instance (no internal tree)', () => {
  // @ts-expect-error `tree` is internal
  const tree: ServerGroupsApi<unknown>['tree'] | undefined = undefined;
  expect(tree).toBeUndefined();
});
