// @vitest-environment node
// Angular: run by vitest.ssr.config.ts against the built library; the compiler links its partial declarations.
import '@angular/compiler';
import { Component, provideZonelessChangeDetection, type Type } from '@angular/core';
import { bootstrapApplication, type BootstrapContext } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, localStorageAdapter, themes, type FetchPageResult } from '@gridwise/angular'; // Angular
import { flatColumns, groupedColumns, makePeople, type Person } from '../fixtures';

// Angular: React's renderToString is renderApplication of a root component holding the grid.
const renderToString = (root: Type<unknown>) =>
  renderApplication((context: BootstrapContext) => bootstrapApplication(root, { providers: [provideServerRendering(), provideZonelessChangeDetection()] }, context), {
    document: '<html><body><gw-ssr-root></gw-ssr-root></body></html>',
    url: '/',
  });

const getRowId = (r: Person) => r.id;

// Server rendering must not touch window/document/localStorage, and must
// produce the grid's skeleton so hydration has something to match.
describe('server rendering', () => {
  it('has no DOM globals in this environment', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders a client-data grid', async () => {
    @Component({ selector: 'gw-ssr-root', imports: [DataGrid], template: `<gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="400" />` })
    class Root {
      columns = flatColumns;
      data = makePeople(50);
      getRowId = getRowId;
    }
    const html = await renderToString(Root);
    expect(html).toContain('role="grid"');
    expect(html).toContain('First name');
  });

  it('renders grouped columns, selection, theme and RTL', async () => {
    @Component({
      selector: 'gw-ssr-root',
      imports: [DataGrid],
      template: `
        <gw-data-grid
          [columns]="columns"
          [data]="data"
          [getRowId]="getRowId"
          selectionMode="multiple"
          [checkboxSelection]="true"
          [theme]="theme"
          colorMode="dark"
          dir="rtl"
          [floatingFilters]="true"
        />
      `,
    })
    class Root {
      columns = groupedColumns;
      data = makePeople(10);
      getRowId = getRowId;
      theme = themes.material;
    }
    const html = await renderToString(Root);
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('data-dg-mode="dark"');
  });

  // Angular: the chrome's effects (filter option loading, popover and focus effects) must stay in the browser.
  it('renders the toolbar, floating filters and an open sidebar on the server', async () => {
    const getFilterOptions = vi.fn(() => ['Berlin']);
    @Component({
      selector: 'gw-ssr-root',
      imports: [DataGrid],
      template: `
        <gw-data-grid
          [columns]="columns"
          [dataSource]="dataSource"
          [getRowId]="getRowId"
          [floatingFilters]="true"
          [toolbarControls]="{ undoRedo: true, density: true, export: true, shortcuts: true }"
          [sidebar]="{ filters: true, views: true, defaultTab: 'filters' }"
          [initialConfig]="{ sidebarOpen: true, globalFilter: 'a' }"
          [getFilterOptions]="getFilterOptions"
        />
      `,
    })
    class Root {
      columns = flatColumns;
      // Server data: getFilterOptions only serves server grids (client grids list the loaded values).
      dataSource = { rows: makePeople(10), hasNextPage: false, isFetching: false, isLoading: false, error: null, fetchNextPage: () => undefined, retry: () => undefined };
      getRowId = getRowId;
      getFilterOptions = getFilterOptions;
    }
    const html = await renderToString(Root);
    expect(html).toContain('role="toolbar"');
    expect(html).toContain('role="searchbox"');
    expect(html).toContain('role="complementary"');
    expect(html).toContain('data-dg-sidebar-title');
    expect(html).toContain('aria-label="Filter City"');
    expect(getFilterOptions).not.toHaveBeenCalled();
  });

  it('renders a server-data grid without fetching', async () => {
    const fetchPage = vi.fn(async (): Promise<FetchPageResult<Person>> => ({ rows: [], nextCursor: null }));
    @Component({ selector: 'gw-ssr-root', imports: [DataGrid], template: `<gw-data-grid [columns]="columns" [fetchPage]="fetchPage" [getRowId]="getRowId" />` })
    class Root {
      columns = flatColumns;
      fetchPage = fetchPage;
      getRowId = getRowId;
    }
    const html = await renderToString(Root);
    expect(html).toContain('role="grid"');
    expect(fetchPage).not.toHaveBeenCalled();
  });

  // Angular-only: React's fetches run in effects, which never run on the server; Angular's effects do.
  it('renders a server-grouped grid without fetching groups', async () => {
    const fetchPage = vi.fn(async (): Promise<FetchPageResult<Person>> => ({ rows: [], nextCursor: null }));
    const fetchGroups = vi.fn(async () => ({ groups: [], nextCursor: null }));
    @Component({
      selector: 'gw-ssr-root',
      imports: [DataGrid],
      template: `<gw-data-grid [columns]="columns" [fetchPage]="fetchPage" [fetchGroups]="fetchGroups" [initialConfig]="{ grouping: ['city'] }" [getRowId]="getRowId" />`,
    })
    class Root {
      columns = flatColumns;
      fetchPage = fetchPage;
      fetchGroups = fetchGroups;
      getRowId = getRowId;
    }
    const html = await renderToString(Root);
    expect(html).toContain('role="treegrid"');
    expect(fetchGroups).not.toHaveBeenCalled();
    expect(fetchPage).not.toHaveBeenCalled();
  });

  it('does not touch storage while rendering on the server', async () => {
    @Component({
      selector: 'gw-ssr-root',
      imports: [DataGrid],
      template: `<gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [storage]="storage" storageKey="ssr" />`,
    })
    class Root {
      columns = flatColumns;
      data = makePeople(5);
      getRowId = getRowId;
      storage = localStorageAdapter('ssr');
    }
    const html = await renderToString(Root);
    expect(html).toContain('role="grid"');
  });

  // Angular-only: Angular's effects run on the server, React's never do.
  it('does not emit scrollEnd while rendering on the server', async () => {
    const onEnd = vi.fn();
    @Component({
      selector: 'gw-ssr-root',
      imports: [DataGrid],
      template: `<gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" (scrollEnd)="onEnd()" />`,
    })
    class Root {
      columns = flatColumns;
      data = makePeople(2);
      getRowId = getRowId;
      onEnd = onEnd;
    }
    const html = await renderToString(Root);
    expect(html).toContain('First2');
    expect(onEnd).not.toHaveBeenCalled();
  });
});
