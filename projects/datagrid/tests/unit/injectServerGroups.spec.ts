// Angular-only: React tests server grouping through <DataGrid> (tests/components/ServerGrouping.test.tsx, Phase 4).
// These mirror its loading cases on the hook's API: the grid opens groups through `expanded`, and an opened group's
// placeholder row calls `loadMore` when it renders, which the tests do directly.
import { signal } from '@angular/core';
import type { ExpandedState } from '@tanstack/angular-table';
import { injectServerGroups } from '../../src/lib/features/grouping/useServerGroups';
import { isServerNode, type ServerNode } from '../../src/lib/features/grouping/serverGroups';
import type { DataQuery } from '../../src/lib/features/infinite/useInfiniteRows';
import type { FetchGroupsParams, FetchPageParams, GroupResult } from '../../src/lib';
import { act, renderHook, waitFor } from '../helpers/renderHook';

interface Person {
  id: string;
  name: string;
  dept: string;
  team: string;
}

const people: Person[] = [
  { id: 'a', name: 'Ada', dept: 'Sales', team: 'A' },
  { id: 'b', name: 'Bob', dept: 'Sales', team: 'A' },
  { id: 'c', name: 'Cy', dept: 'Sales', team: 'B' },
  { id: 'd', name: 'Di', dept: 'Tech', team: 'C' },
  { id: 'e', name: 'Ed', dept: 'Tech', team: 'C' },
  { id: 'f', name: 'Flo', dept: 'Tech', team: 'D' },
];

function matching(p: { columnFilters: FetchPageParams['columnFilters']; grouping: string[]; groupKeys: string[] }) {
  return people.filter(
    (r) =>
      p.columnFilters.every((f) => String(r[f.id as keyof Person]).toLowerCase().includes(String((f.value as { value?: unknown }).value).toLowerCase())) &&
      p.groupKeys.every((k, i) => String(r[p.grouping[i] as keyof Person]) === k),
  );
}

function fakeApi() {
  const fetchGroups = vi.fn(async (p: FetchGroupsParams) => {
    const col = p.grouping[p.groupKeys.length] as keyof Person;
    const counts = new Map<string, number>();
    for (const r of matching(p)) counts.set(String(r[col]), (counts.get(String(r[col])) ?? 0) + 1);
    const groups: GroupResult[] = [...counts].map(([key, count]) => ({ key, count }));
    return { groups } as { groups: GroupResult[]; nextCursor?: unknown };
  });
  const fetchPage = vi.fn(async (p: FetchPageParams) => ({ rows: matching(p) }));
  return { fetchGroups, fetchPage };
}

function setup(api: ReturnType<typeof fakeApi>, grouping: string[] = ['dept'], defaultExpanded = 0) {
  const query = signal<DataQuery>({ sorting: [], columnFilters: [], globalFilter: '', grouping });
  const expanded = signal<ExpandedState>({});
  const hook = renderHook(() =>
    injectServerGroups<Person>(() => ({
      enabled: true,
      fetchGroups: api.fetchGroups,
      fetchPage: api.fetchPage,
      grouping,
      query: query(),
      pageSize: 100,
      defaultExpanded,
      expanded: expanded(),
      setExpanded: (next) => expanded.update((prev) => (typeof next === 'function' ? next(prev) : next)),
      stuckCursorMessage: 'stuck',
    })),
  );
  const api$ = () => hook.result.current()!;
  const nodes = () => {
    const { roots, children } = api$().tree;
    const out: unknown[] = [];
    const walk = (list: unknown[]) => {
      for (const n of list) {
        out.push(n);
        walk((children.get(n as never) ?? []) as unknown[]);
      }
    };
    walk(roots);
    return out;
  };
  const group = (key: string) =>
    nodes().find((n): n is Extract<ServerNode, { __dgServer: 'group' }> => isServerNode(n) && n.__dgServer === 'group' && n.group.key === key)!;
  const open = (key: string) => act(() => expanded.update((e) => ({ ...(e as Record<string, boolean>), [group(key).id]: true })));
  const loadPlaceholders = () => {
    TestBedTick();
    for (const n of nodes()) if (isServerNode(n) && n.__dgServer === 'more') api$().loadMore(n);
    TestBedTick();
  };
  return { ...hook, query, expanded, api: api$, nodes, group, open, loadPlaceholders };
}

// The placeholders' loads write state outside an effect; flush like a render would.
function TestBedTick() {
  act(() => undefined);
}

const names = (nodes: unknown[]) => nodes.filter((n) => !isServerNode(n)).map((n) => (n as Person).name);

afterEach(() => vi.restoreAllMocks());

describe('injectServerGroups: loading (ServerGrouping.test twins)', () => {
  it('fetchGroups receives pageIndex 0 for a first page, then 1', async () => {
    const api = fakeApi();
    let n = 0;
    api.fetchGroups.mockImplementation(async () => (n++ === 0 ? { groups: [{ key: 'Sales', count: 3 }], nextCursor: 'p2' } : { groups: [{ key: 'Tech', count: 3 }] }));
    const s = setup(api);
    await waitFor(() => expect(s.group('Sales')).toBeTruthy());
    s.loadPlaceholders();
    await waitFor(() => expect(api.fetchGroups).toHaveBeenCalledTimes(2));
    expect(api.fetchGroups.mock.calls[0]![0]).toMatchObject({ pageIndex: 0 });
    expect(api.fetchGroups.mock.calls[1]![0]).toMatchObject({ pageIndex: 1, pageParam: 'p2' });
  });

  it('loads the top level with fetchGroups({ groupKeys: [] })', async () => {
    const api = fakeApi();
    const s = setup(api);
    await waitFor(() => expect(s.group('Sales').group.count).toBe(3));
    expect(api.fetchGroups.mock.calls[0]![0]).toMatchObject({ grouping: ['dept'], groupKeys: [], pageParam: undefined });
    expect(api.fetchPage).not.toHaveBeenCalled();
  });

  it('opening a last-level group calls fetchPage with groupKeys [Sales]', async () => {
    const api = fakeApi();
    const s = setup(api);
    await waitFor(() => expect(s.group('Sales')).toBeTruthy());
    s.open('Sales');
    s.loadPlaceholders();
    await waitFor(() => expect(names(s.nodes())).toContain('Ada'));
    expect(api.fetchPage.mock.calls[0]![0]).toMatchObject({ groupKeys: ['Sales'], grouping: ['dept'] });
    expect(names(s.nodes())).not.toContain('Di');
  });

  it('opening an upper-level group calls fetchGroups with its path', async () => {
    const api = fakeApi();
    const s = setup(api, ['dept', 'team']);
    await waitFor(() => expect(s.group('Sales')).toBeTruthy());
    s.open('Sales');
    s.loadPlaceholders();
    await waitFor(() => expect(s.group('A').group.count).toBe(2));
    expect(api.fetchGroups.mock.calls.at(-1)![0]).toMatchObject({ groupKeys: ['Sales'] });
    expect(api.fetchPage).not.toHaveBeenCalled();
  });

  it('groupDefaultExpanded={-1} never calls fetchPage', async () => {
    const api = fakeApi();
    const s = setup(api, ['dept', 'team'], -1);
    await waitFor(() => expect(s.group('Sales')).toBeTruthy());
    s.loadPlaceholders();
    await waitFor(() => expect(s.group('D')).toBeTruthy());
    expect(api.fetchPage).not.toHaveBeenCalled();
  });

  it('a filter change refetches and keeps open groups open', async () => {
    const api = fakeApi();
    const s = setup(api);
    await waitFor(() => expect(s.group('Sales')).toBeTruthy());
    s.open('Sales');
    s.loadPlaceholders();
    await waitFor(() => expect(names(s.nodes())).toContain('Bob'));
    act(() => s.query.update((q) => ({ ...q, columnFilters: [{ id: 'name', value: { kind: 'text', op: 'contains', value: 'a' } }] })));
    await waitFor(() => expect(names(s.nodes())).not.toContain('Bob'));
    await waitFor(() => expect(s.group('Sales')).toBeTruthy());
    s.loadPlaceholders();
    await waitFor(() => expect(names(s.nodes())).toContain('Ada'));
    expect(names(s.nodes())).not.toContain('Bob');
    expect((s.expanded() as Record<string, boolean>)[s.group('Sales').id]).toBe(true);
  });

  it('only the latest response lands after rapid filter changes', async () => {
    const api = fakeApi();
    const slow: (() => void)[] = [];
    api.fetchGroups.mockImplementation(async (p: FetchGroupsParams) => {
      const filter = p.columnFilters[0];
      const term = filter?.value.kind === 'text' ? filter.value.value : undefined;
      const groups = filter ? [{ key: `only-${String(term)}`, count: 1 }] : [{ key: 'Sales', count: 3 }];
      if (term === 'first') await new Promise<void>((r) => slow.push(r));
      return { groups };
    });
    const s = setup(api);
    await waitFor(() => expect(s.group('Sales')).toBeTruthy());
    const filterBy = (value: string) =>
      act(() => s.query.update((q) => ({ ...q, columnFilters: [{ id: 'name', value: { kind: 'text', op: 'contains', value } }] })));
    filterBy('first');
    filterBy('second');
    await waitFor(() => expect(s.group('only-second')).toBeTruthy());
    await act(async () => slow.forEach((r) => r()));
    expect(s.group('only-first')).toBeUndefined();
    expect(s.group('only-second')).toBeTruthy();
  });

  it('never more than 6 requests in flight', async () => {
    const api = fakeApi();
    let inFlight = 0;
    let peak = 0;
    const release: (() => void)[] = [];
    const depts = Array.from({ length: 10 }, (_, i) => `D${i}`);
    api.fetchGroups.mockImplementation(async (p: FetchGroupsParams) => {
      if (p.groupKeys.length === 0) return { groups: depts.map((key) => ({ key, count: 1 })) };
      inFlight++;
      peak = Math.max(peak, inFlight);
      await new Promise<void>((r) => release.push(r));
      inFlight--;
      return { groups: [{ key: `T-${p.groupKeys[0]}`, count: 1 }] };
    });
    const s = setup(api, ['dept', 'team'], 1);
    await waitFor(() => expect(s.group('D9')).toBeTruthy());
    s.loadPlaceholders();
    await waitFor(() => expect(release.length).toBe(6));
    expect(peak).toBe(6);
    while (release.length) await act(async () => release.shift()!());
    await waitFor(() => expect(api.fetchGroups).toHaveBeenCalledTimes(11));
    while (release.length) await act(async () => release.shift()!());
    expect(peak).toBe(6);
  });
});

describe('injectServerGroups: teardown', () => {
  it('a response after destroy writes nothing and aborts the request', async () => {
    const api = fakeApi();
    let signalSeen: AbortSignal | undefined;
    let resolve!: (v: { groups: GroupResult[] }) => void;
    api.fetchGroups.mockImplementation((p: FetchGroupsParams) => {
      signalSeen = p.signal;
      return new Promise((r) => (resolve = r));
    });
    const s = setup(api);
    const before = s.api();
    s.unmount();
    expect(signalSeen?.aborted).toBe(true);
    resolve({ groups: [{ key: 'Sales', count: 3 }] });
    await Promise.resolve();
    expect(before.status).toBe('loading');
    expect(s.api().topGroups).toEqual([]);
  });
});
