import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { DataGrid } from '../../src/lib/DataGrid';
import { DataGridThemeProvider } from '../../src/lib/theme/ThemeProvider';
import type { DataGridProps, GridColumnDef } from '../../src/lib/types';

interface Item {
  id: string;
  name: string;
}
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];
type InitialConfig = DataGridProps<Item>['initialConfig'];

async function renderGrid(props: { initialConfig?: InitialConfig } = {}) {
  @Component({
    imports: [DataGrid, DataGridThemeProvider],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
      <gw-data-grid-theme density="compact">
        <gw-data-grid [columns]="columns" [data]="data" [getRowId]="getRowId" [height]="300" [initialConfig]="initialConfig" />
      </gw-data-grid-theme>
    `,
  })
  class Host {
    readonly columns = columns;
    readonly data: Item[] = [{ id: 'a', name: 'Ada' }];
    readonly getRowId = (r: Item) => r.id;
    readonly initialConfig = props.initialConfig;
    readonly grid = viewChild.required<DataGrid<Item>>(DataGrid);
  }
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  return { ref: { current: fixture.componentInstance.grid() }, settled: () => fixture.whenStable() };
}
const shown = () => document.querySelector('[data-dg-density]')!.getAttribute('data-dg-density');

describe('density on DataGridThemeProvider', () => {
  it('is the density a grid starts with', async () => {
    const { ref } = await renderGrid();
    expect(shown()).toBe('compact');
    expect(ref.current.getConfig().density).toBe('compact');
  });

  it('gives way to the grid’s own initialConfig, which keeps its other settings', async () => {
    await renderGrid({ initialConfig: { density: 'comfortable' } });
    expect(shown()).toBe('comfortable');
  });

  it('works beside an initialConfig that says nothing about density', async () => {
    const { ref } = await renderGrid({ initialConfig: { sorting: [{ id: 'name', desc: true }] } });
    expect(shown()).toBe('compact');
    expect(ref.current.getConfig().sorting).toEqual([{ id: 'name', desc: true }]);
  });

  it('gives way to the user’s choice, and is what resetting goes back to', async () => {
    const { ref, settled } = await renderGrid();
    ref.current.setConfig({ density: 'standard' });
    await settled();
    expect(shown()).toBe('standard');
    ref.current.resetConfig();
    await settled();
    expect(shown()).toBe('compact');
  });
});
