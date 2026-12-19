import { computed, effect, untracked, type Signal } from '@angular/core';
import type { ExpandedState, RowData } from '@tanstack/angular-table';
import type { FilterItem, GridColumnDef, TreeDataOptions } from '../../types';
import type { GridLocale } from '../i18n/locales/en';
import { asShape, resolveColumnId, type ColumnDefShape } from '../../core/columns';
import { isColumnFilterValue, matchFilter, matchGlobal } from '../filter/filterFns';
import { buildTree, defaultExpandedIds, filterTree, type TreeModel, type TreeSource, type VisibleTree } from './treeData';
import { createTreeColumn, wrapColumnsForTree, type TreeRef } from './treeColumns';

type TreeKind = 'path' | 'children' | 'parentId';

function kindOf<TData extends RowData>(tree: TreeDataOptions<TData> | undefined): TreeKind | null {
  if (!tree) return null;
  if (typeof tree.getDataPath === 'function') return 'path';
  if (typeof tree.getChildren === 'function') return 'children';
  if (typeof tree.getParentId === 'function') return 'parentId';
  return null;
}

/**
 * Step 1 (before the column model is built): adds the tree column and wraps the
 * other columns' accessors. Returns the columns to use and the shared tree ref.
 */
export function injectTreeColumns<TData extends RowData>(
  columns: () => ReadonlyArray<GridColumnDef<TData>>,
  treeData: () => TreeDataOptions<TData> | undefined,
  locale: () => GridLocale,
): {
  readonly columns: ReadonlyArray<GridColumnDef<TData>>;
  readonly kind: TreeKind | null;
  treeRef: TreeRef<TData>;
  optionsRef: { readonly current: TreeDataOptions<TData> | undefined };
} {
  const kind = computed(() => kindOf(treeData()));
  const optionsRef = {
    get current() {
      return untracked(treeData);
    },
  };
  const treeRef: TreeRef<TData> = { current: null };
  const header = computed(() => treeData()?.column?.header ?? locale().treeColumn);

  const treeColumns = computed(() => {
    const defs = columns();
    if (!kind()) return defs;
    const labelOf = (row: TData): string => {
      const model = treeRef.current;
      if (model?.fillers.has(row)) return model.pathLabel.get(row) ?? '';
      const getLabel = optionsRef.current?.getLabel;
      if (getLabel) return getLabel(row);
      return model?.pathLabel.get(row) ?? '';
    };
    return [createTreeColumn<TData>(() => optionsRef.current?.column, header(), labelOf, treeRef), ...wrapColumnsForTree(defs, treeRef)];
  });

  return {
    get columns() {
      return treeColumns();
    },
    get kind() {
      return kind();
    },
    treeRef,
    optionsRef,
  };
}

export interface TreeState<TData> {
  model: TreeModel<TData>;
  visible: VisibleTree<TData>;
  /** Row id of any node, including filler rows. */
  idOf: (row: TData) => string;
  nodeById: Map<string, TData>;
  allIds: string[];
}

/**
 * Step 2 (once the rows are known): builds the tree, filters it on the client,
 * assigns ids and opens the default-expanded rows.
 */
export function injectTreeModel<TData extends RowData>(
  params: () => {
  kind: TreeKind | null;
  data: readonly TData[];
  optionsRef: { current: TreeDataOptions<TData> | undefined };
  treeRef: TreeRef<TData>;
  getRowId: (row: TData, index: number) => string;
  columns: ReadonlyArray<GridColumnDef<TData>>;
  /** Filter on the client (false when the server filters). */
  clientFiltering: boolean;
  columnFilters: FilterItem[];
  globalFilter: string;
  setExpanded: (next: ExpandedState | ((prev: ExpandedState) => ExpandedState)) => void;
},
): Signal<TreeState<TData> | null> {
  const p = computed(params);
  const kind = computed(() => p().kind);
  const data = computed(() => p().data);
  const columns = computed(() => p().columns);
  const getRowId = (row: TData, index: number) => untracked(p).getRowId(row, index);

  const model = computed(() => {
    const k = kind();
    const rows = data();
    const { optionsRef, treeRef } = untracked(p);
    const built = untracked(() => {
      if (!k) return null;
      const opts = optionsRef.current;
      let source: TreeSource<TData>;
      if (k === 'path' && opts?.getDataPath) {
        const get = opts.getDataPath;
        source = { kind: 'path', getDataPath: (row) => get(row) };
      } else if (k === 'children' && opts?.getChildren) {
        const get = opts.getChildren;
        source = { kind: 'children', getChildren: (row) => get(row) };
      } else if (k === 'parentId' && opts?.getParentId) {
        const get = opts.getParentId;
        source = { kind: 'parentId', getParentId: (row) => get(row), getRowId };
      } else return null;
      return buildTree(rows, source, () => Object.freeze({}) as TData);
    });
    // Column accessors read the tree through the ref (React sets it during render).
    treeRef.current = built;
    return built;
  });

  // Ids: fillers get a path-based id; real rows use getRowId with their index among siblings.
  const ids = computed(() => {
    const m = model();
    const map = new Map<TData, string>();
    const byId = new Map<string, TData>();
    if (!m) return { map, byId, all: [] as string[] };
    const assign = (list: readonly TData[]) =>
      list.forEach((node, i) => {
        const id = m.fillerIds.get(node) ?? getRowId(node, i);
        map.set(node, id);
        byId.set(id, node);
        assign(m.children.get(node) ?? []);
      });
    untracked(() => assign(m.roots));
    return { map, byId, all: m.all.map((n) => map.get(n) ?? '') };
  });

  // Getters for client-side filtering: every leaf column with an accessor.
  const getters = computed(() => {
    const out: { id: string; get: (row: TData) => unknown; global: boolean }[] = [];
    const walk = (defs: ReadonlyArray<ColumnDefShape>) =>
      defs.forEach((d) => {
        if (d.columns?.length) walk(d.columns);
        else if (typeof d.accessorFn === 'function') {
          const fn = d.accessorFn as (row: TData, index: number) => unknown;
          out.push({ id: resolveColumnId(d), get: (row) => fn(row, 0), global: d.enableGlobalFilter !== false });
        }
      });
    walk(columns().map(asShape));
    return out;
  });

  const visible = computed<VisibleTree<TData> | null>(() => {
    const m = model();
    if (!m) return null;
    const { clientFiltering, columnFilters, globalFilter, optionsRef } = p();
    const excludeChildren = optionsRef.current?.excludeChildrenWhenFiltering ?? false;
    const filters = clientFiltering ? columnFilters.filter((f) => isColumnFilterValue(f.value)) : [];
    const search = clientFiltering ? globalFilter.trim() : '';
    if (!filters.length && !search) return { roots: m.roots, children: m.children };
    const byId = new Map(getters().map((g) => [g.id, g.get]));
    const all = getters();
    const matches = (row: TData) =>
      filters.every((f) => {
        const get = byId.get(f.id);
        return !get || !isColumnFilterValue(f.value) || matchFilter(get(row), f.value);
      }) && (!search || all.some((g) => g.global && matchGlobal(g.get(row), search)));
    return untracked(() => filterTree(m, matches, excludeChildren));
  });

  // Open the default-expanded rows the first time each parent appears; after
  // that the user's own expand/collapse choices are kept across data updates.
  const seen = new Set<string>();
  effect(() => {
    const m = model();
    const idMap = ids();
    if (!m) return;
    untracked(() => {
      const { optionsRef, setExpanded } = p();
      const opts = optionsRef.current;
      const idOf = (row: TData) => idMap.map.get(row) ?? '';
      const open = defaultExpandedIds(m, idOf, opts?.defaultExpanded ?? 0, opts?.isOpenByDefault).filter((id) => !seen.has(id));
      for (const node of m.all) if (m.children.get(node)?.length) seen.add(idOf(node));
      if (open.length) {
        setExpanded((prev) => (prev === true ? prev : { ...prev, ...Object.fromEntries(open.map((id) => [id, true])) }));
      }
    });
  });

  return computed(() => {
    const m = model();
    const v = visible();
    const idMap = ids();
    if (!m || !v) return null;
    return {
      model: m,
      visible: v,
      idOf: (row: TData) => idMap.map.get(row) ?? '',
      nodeById: idMap.byId,
      allIds: idMap.all,
    };
  });
}
