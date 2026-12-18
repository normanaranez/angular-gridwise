// Angular-only: React covers the tree column and its cell through <DataGrid> (tests/components/TreeData.test.tsx,
// Phase 4); these pin the column helpers, the cell component, the icons and the tree model hook on their own.
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import type { ExpandedState } from '@tanstack/angular-table';
import { Icon } from '../../src/lib/components/Icons';
import { GRID_UI, injectGridUi } from '../../src/lib/components/GridContext';
import { createTreeColumn, TreeCell, wrapColumnsForTree, type TreeRef } from '../../src/lib/features/tree/treeColumns';
import { buildTree, TREE_COLUMN_ID, type TreeModel } from '../../src/lib/features/tree/treeData';
import { injectTreeColumns, injectTreeModel } from '../../src/lib/features/tree/useTreeData';
import { en } from '../../src/lib/features/i18n/locales/en';
import type { GridColumnDef, GridRow, TreeDataOptions } from '../../src/lib';
import { act, renderHook } from '../helpers/renderHook';

interface File {
  id: string;
  path: string[];
  size?: number;
}

const files: File[] = [
  { id: 'cv', path: ['Documents', 'cv.pdf'], size: 10 },
  { id: 'tax', path: ['Documents', 'Taxes', '2025.pdf'], size: 30 },
  { id: 'cat', path: ['Pictures', 'cat.png'], size: 5 },
];
const model = (): TreeModel<File> => buildTree(files, { kind: 'path', getDataPath: (f) => f.path }, () => Object.freeze({}) as File);

describe('wrapColumnsForTree', () => {
  it('filler rows read undefined and aggregated columns show the aggregate of leaf rows', () => {
    const tree: TreeRef<File> = { current: model() };
    const [size] = wrapColumnsForTree<File>([{ accessorKey: 'size', meta: { aggregation: 'sum' } }], tree) as { accessorFn: (r: File, i: number) => unknown }[];
    const docs = tree.current!.roots[0]!;
    expect(tree.current!.fillers.has(docs)).toBe(true);
    expect(size!.accessorFn(docs, 0)).toBe(40);
    expect(size!.accessorFn(files[2]!, 0)).toBe(5);
    const [plain] = wrapColumnsForTree<File>([{ accessorKey: 'size' }], tree) as { accessorFn: (r: File, i: number) => unknown }[];
    expect(plain!.accessorFn(docs, 0)).toBeUndefined();
  });
});

describe('createTreeColumn', () => {
  it('the tree column exports with indentation and uses the default sizes', () => {
    const tree: TreeRef<File> = { current: model() };
    const col = createTreeColumn<File>(() => undefined, 'Group', (r) => r.path.at(-1) ?? '', tree) as {
      id: string;
      size: number;
      minSize: number;
      meta: { exportValue: (v: unknown, row: unknown) => string };
    };
    expect(col.id).toBe(TREE_COLUMN_ID);
    expect([col.size, col.minSize]).toEqual([260, 120]);
    expect(col.meta.exportValue('2025.pdf', files[1])).toBe('        2025.pdf');
  });
});

function fakeRow(over: Partial<{ depth: number; canExpand: boolean; expanded: boolean; original: File }> = {}) {
  const state = { expanded: over.expanded ?? false };
  return {
    depth: over.depth ?? 1,
    original: over.original ?? files[0]!,
    getCanExpand: () => over.canExpand ?? true,
    getIsExpanded: () => state.expanded,
    toggleExpanded: vi.fn(() => (state.expanded = !state.expanded)),
  } as unknown as GridRow<File> & { toggleExpanded: ReturnType<typeof vi.fn> };
}

describe('TreeCell', () => {
  const providers = [{ provide: GRID_UI, useValue: { grid: { locale: en } } }];

  it('the tree cell renders the expand button and label', async () => {
    const row = fakeRow();
    const tree: TreeRef<File> = { current: model() };
    await render(TreeCell<File>, { inputs: { row, label: 'Documents', getOptions: () => undefined, tree }, providers });
    const button = screen.getByRole('button', { name: en.expandRow });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('Documents')).toBeInTheDocument();
    button.click();
    expect(row.toggleExpanded).toHaveBeenCalledTimes(1);
  });

  it('renderLabel and showChildCount change the label', async () => {
    const tree: TreeRef<File> = { current: model() };
    const docs = tree.current!.roots[0]!;
    await render(TreeCell<File>, {
      inputs: { row: fakeRow({ original: docs }), label: 'Documents', getOptions: () => ({ showChildCount: true, renderLabel: (_r: unknown, l: string) => `<${l}>` }), tree },
      providers,
    });
    expect(screen.getByText('<Documents>')).toBeInTheDocument();
    expect(screen.getByText('(2)')).toBeInTheDocument();
  });

  it('a leaf has no expand button', async () => {
    const tree: TreeRef<File> = { current: model() };
    await render(TreeCell<File>, { inputs: { row: fakeRow({ canExpand: false }), label: 'cv.pdf', getOptions: () => undefined, tree }, providers });
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('GridContext', () => {
  it('injectGridUi throws outside the grid', () => {
    expect(() => TestBed.runInInjectionContext(() => injectGridUi())).toThrow('[datagrid] Grid components must be rendered inside <DataGrid>.');
  });
});

describe('Icon', () => {
  @Component({
    selector: 'gw-icon-host',
    imports: [Icon],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<svg gwIcon="chevronDown" data-testid="down"></svg><svg gwIcon="chevronRight" [width]="12" data-testid="right"></svg>`,
  })
  class IconHost {}

  it("renders React's markup: 14px, stroke, hidden from assistive tech", async () => {
    await render(IconHost);
    const down = screen.getByTestId('down');
    expect(down.getAttribute('width')).toBe('14');
    expect(down.getAttribute('viewBox')).toBe('0 0 16 16');
    expect(down.getAttribute('aria-hidden')).toBe('true');
    expect(down.querySelector('path')?.getAttribute('d')).toBe('M3.5 6L8 10.5 12.5 6');
    expect(screen.getByTestId('right').getAttribute('width')).toBe('12');
  });
});

describe('injectTreeColumns / injectTreeModel', () => {
  const columns: GridColumnDef<File>[] = [{ accessorKey: 'size', header: 'Size' }];

  function setup(treeData: TreeDataOptions<File>, data: File[] = files) {
    const expanded = signal<ExpandedState>({});
    const filter = signal('');
    const hook = renderHook(() => {
      const cols = injectTreeColumns(() => columns, () => treeData, () => en);
      const state = injectTreeModel<File>(() => ({
        kind: cols.kind,
        data,
        optionsRef: cols.optionsRef,
        treeRef: cols.treeRef,
        getRowId: (r) => r.id,
        columns: cols.columns,
        clientFiltering: true,
        columnFilters: [],
        globalFilter: filter(),
        setExpanded: (next) => expanded.update((prev) => (typeof next === 'function' ? next(prev) : next)),
      }));
      return { cols, state };
    });
    return { ...hook, expanded, filter };
  }

  it('adds the tree column first, with the locale header', () => {
    const { result } = setup({ getDataPath: (f) => f.path });
    expect(result.current.cols.kind).toBe('path');
    expect(result.current.cols.columns.map((c) => (c as { id?: string }).id)).toEqual([TREE_COLUMN_ID, 'size']);
    expect((result.current.cols.columns[0] as { header: string }).header).toBe(en.treeColumn);
  });

  it('builds the tree with path ids for filler rows', () => {
    const { result } = setup({ getDataPath: (f) => f.path });
    const state = result.current.state()!;
    expect(state.model.roots).toHaveLength(2);
    expect(state.allIds).toContain('cv');
    expect(state.nodeById.get('cv')).toBe(files[0]);
  });

  it('opens the default-expanded parents once', () => {
    const { expanded, result } = setup({ getDataPath: (f) => f.path, defaultExpanded: 1 });
    const ids = Object.keys(expanded() as Record<string, boolean>);
    expect(ids).toHaveLength(2);
    const docsId = result.current.state()!.idOf(result.current.state()!.model.roots[0]!);
    act(() => expanded.set({ [docsId]: false }));
    act(() => undefined);
    expect(expanded()).toEqual({ [docsId]: false });
  });

  it('filters on the client and keeps the ancestors of matches', () => {
    const { result, filter } = setup({ getDataPath: (f) => f.path, getLabel: (f) => f.path.at(-1) ?? '' });
    act(() => filter.set('cat'));
    const visible = result.current.state()!.visible;
    expect(visible.roots).toHaveLength(1);
  });

  it('is null without treeData', () => {
    const { result } = setup(undefined as unknown as TreeDataOptions<File>);
    expect(result.current.cols.kind).toBeNull();
    expect(result.current.state()).toBeNull();
  });
});
