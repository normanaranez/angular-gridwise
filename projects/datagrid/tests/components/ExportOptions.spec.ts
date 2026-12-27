import { fireEvent, screen, waitFor, within } from '@testing-library/dom'; // Angular
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderGrid as render } from '../helpers/renderGrid'; // Angular
import type { DataGrid } from '../../src/lib/DataGrid'; // Angular
import type { DataGridProps, ExportOptions, GridColumnDef } from '../../src/lib/types'; // Angular
import { inflateRawSync } from 'node:zlib';

interface Item {
  id: string;
  name: string;
  net: number;
  note: string;
  secret: string;
}
const item = (id: string, name: string, net: number): Item => ({ id, name, net, note: `n${id}`, secret: 'x' });
const data: Item[] = [item('1', 'Ada', 1234.5), item('2', 'Bob', 7)];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'net', header: 'Net', meta: { dataType: 'number' } },
  { accessorKey: 'note', header: 'Note' },
  { accessorKey: 'secret', header: 'Secret', meta: { exportable: false } },
];
const initialConfig = { columnVisibility: { note: false } };

/** Every file downloaded in the test, with its name. */
let files: { name: string; blob: Blob }[] = [];
beforeEach(() => {
  files = [];
  const blobs: Blob[] = [];
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, writable: true, value: (b: Blob) => (blobs.push(b), 'blob:test') });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, writable: true, value: () => undefined });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    files.push({ name: this.download, blob: blobs.at(-1)! });
  });
});
afterEach(() => vi.restoreAllMocks());
const csv = async () => new TextDecoder().decode(new Uint8Array(await files.at(-1)!.blob.arrayBuffer()).slice(3)).split('\r\n');

/** The text of one file in a zip archive (an .xlsx file is one). */
async function zipText(blob: Blob, name: string): Promise<string> {
  const zip = Buffer.from(await blob.arrayBuffer());
  let at = zip.readUInt32LE(zip.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1')) + 16);
  while (zip.readUInt32LE(at) === 0x02014b50) {
    const [nameLength, extraLength, commentLength] = [zip.readUInt16LE(at + 28), zip.readUInt16LE(at + 30), zip.readUInt16LE(at + 32)];
    if (zip.toString('utf8', at + 46, at + 46 + nameLength) === name) {
      const local = zip.readUInt32LE(at + 42);
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const bytes = zip.subarray(start, start + zip.readUInt32LE(at + 20));
      return (zip.readUInt16LE(at + 10) === 0 ? bytes : inflateRawSync(bytes)).toString('utf8');
    }
    at += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error(`${name} is not in the file`);
}

let ref: { current: DataGrid<Item> | null } = { current: null };
let current: { whenStable: () => Promise<unknown> } | null = null;
const settle = () => current!.whenStable(); // Angular: act()
const onExport = vi.fn();
beforeEach(() => {
  ref = { current: null };
  onExport.mockClear();
});
const renderGrid = async (props: Partial<DataGridProps<Item>> = {}) => {
  const r = await render<Item>({ columns, data, initialConfig, getRowId: (r) => r.id, height: 300, onExport, ...props }, { ref });
  current = r.fixture;
};

const exportData = async (options: ExportOptions) => {
  await ref.current!.exportData(options);
  await settle();
};
const radio = (name: string) => screen.getByRole('radio', { name }) as HTMLInputElement;
const openMenu = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Export' }));
  await settle();
  await screen.findByRole('radio', { name: 'Export CSV' });
};
/** A server grid that has loaded rows 1 and 2 of 4. */
const server = (props: Partial<DataGridProps<Item>> = {}): Partial<DataGridProps<Item>> => ({
  data: undefined,
  // The second page never arrives.
  fetchPage: async ({ pageParam }) => (pageParam ? new Promise(() => undefined) : { rows: data, nextCursor: 'p2', totalCount: 4 }),
  selectionMode: 'multiple',
  checkboxSelection: true,
  ...props,
});
const everything = [...data, item('3', 'Cleo', 3), item('4', 'Dan', 4)];
/** Selects every row across pages, then unticks Bob. */
const selectAllButBob = async () => {
  await screen.findByText('Bob');
  await ref.current!.selectAll({ acrossPages: true });
  await settle();
  fireEvent.click(within(document.querySelector<HTMLElement>('[role="row"][data-row-id="2"]')!).getByRole('checkbox'));
  await settle();
  expect(ref.current!.getSelectionState()).toEqual({ mode: 'all', excludedIds: ['2'] });
};

describe('exportData options', () => {
  it('writes the chosen columns in their order, hidden ones too', async () => {
    await renderGrid();
    await exportData({ format: 'csv', columns: ['note', 'name'] });
    expect(await csv()).toEqual(['Note,Name', 'n1,Ada', 'n2,Bob']);
  });

  it('skips unknown columns and never writes one with exportable: false', async () => {
    await renderGrid();
    await exportData({ format: 'csv', columns: ['secret', 'gone', 'name'] });
    expect(await csv()).toEqual(['Name', 'Ada', 'Bob']);
  });

  it('writes a CSV with semicolons and decimal commas', async () => {
    await renderGrid();
    await exportData({ format: 'csv', csvDelimiter: ';', csvDecimal: ',' });
    expect(await csv()).toEqual(['Name;Net', 'Ada;1234,5', 'Bob;7']);
  });

  it('names the Excel sheet', async () => {
    await renderGrid();
    await exportData({ format: 'xlsx', sheetName: 'Orders/2026' });
    expect(files.at(-1)!.name).toBe('export.xlsx');
    expect(await zipText(files.at(-1)!.blob, 'xl/workbook.xml')).toContain('name="Orders 2026"');
  });
});

describe('exportDefaults', () => {
  const exportDefaults: Partial<ExportOptions> = { fileName: 'orders', csvDelimiter: ';', columns: ['net', 'name'], format: 'xlsx', scope: 'selected' };

  it('apply to exportData, where the options given win', async () => {
    await renderGrid({ exportDefaults });
    await exportData({ format: 'csv', columns: ['name', 'net'] });
    expect(files.at(-1)!.name).toBe('orders.csv');
    expect(await csv()).toEqual(['Name;Net', 'Ada;1234.5', 'Bob;7']);
    expect(onExport.mock.calls).toEqual([[{ format: 'csv', scope: 'all', fileName: 'orders', csvDelimiter: ';', columns: ['name', 'net'] }]]);
  });

  it('apply to the cell menu, which keeps its own format and rows', async () => {
    await renderGrid({ exportDefaults, cellContextMenu: true });
    fireEvent.contextMenu(screen.getByText('Ada'));
    await settle();
    fireEvent.click(await screen.findByRole('menuitem', { name: /Export CSV/ }));
    await settle();
    await waitFor(() => expect(files).toHaveLength(1));
    expect(files[0]!.name).toBe('orders.csv');
    expect(await csv()).toEqual(['Net;Name', '1234.5;Ada', '7;Bob']);
  });

  it('preselect the format and the rows in the export menu, which can still be changed', async () => {
    await renderGrid({ exportDefaults, toolbarControls: { export: true }, selectionMode: 'multiple' });
    fireEvent.click(screen.getByText('Ada'));
    await settle();
    await openMenu();
    expect(radio('Export Excel (.xlsx)').checked).toBe(true);
    expect(radio('Selected rows').checked).toBe(true);
    fireEvent.click(radio('Export CSV'));
    await settle();
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Export' })).getByRole('button', { name: 'Export' }));
    await settle();
    await waitFor(() => expect(files).toHaveLength(1));
    expect(await csv()).toEqual(['Net;Name', '1234.5;Ada']);
  });

  it('preselect the usual rows when the menu does not offer the default ones', async () => {
    await renderGrid({ exportDefaults, toolbarControls: { export: true }, selectionMode: 'multiple' });
    await openMenu();
    expect(screen.queryByRole('radio', { name: 'Selected rows' })).toBeNull();
    expect(radio('All rows').checked).toBe(true);
  });
});

describe('exporting the selected rows after selecting all across pages', () => {
  it('fetches every row and leaves out the unticked ones', async () => {
    const fetchAllForExport = vi.fn(async () => everything);
    await renderGrid(server({ fetchAllForExport }));
    await selectAllButBob();
    await exportData({ format: 'csv', scope: 'selected' });
    expect(fetchAllForExport).toHaveBeenCalledTimes(1);
    expect(await csv()).toEqual(['Name,Net', 'Ada,1234.5', 'Cleo,3', 'Dan,4']);
  });

  it('writes the loaded ones without fetchAllForExport', async () => {
    await renderGrid(server());
    await selectAllButBob();
    await exportData({ format: 'csv', scope: 'selected' });
    expect(await csv()).toEqual(['Name,Net', 'Ada,1234.5']);
  });

  it('does not fetch when only some rows are selected', async () => {
    const fetchAllForExport = vi.fn(async () => everything);
    await renderGrid(server({ fetchAllForExport }));
    await screen.findByText('Bob');
    fireEvent.click(within(document.querySelector<HTMLElement>('[role="row"][data-row-id="2"]')!).getByRole('checkbox'));
    await settle();
    await exportData({ format: 'csv', scope: 'selected' });
    expect(fetchAllForExport).not.toHaveBeenCalled();
    expect(await csv()).toEqual(['Name,Net', 'Bob,7']);
  });

  it('leaves out rows that cannot be selected, fetched or loaded', async () => {
    const isRowSelectable = (r: Item) => r.id !== '1' && r.id !== '4';
    const fetchAllForExport = vi.fn(async () => everything);
    await renderGrid(server({ fetchAllForExport, isRowSelectable }));
    await selectAllButBob();
    await exportData({ format: 'csv', scope: 'selected' });
    expect(await csv()).toEqual(['Name,Net', 'Cleo,3']);
  });

  it('leaves out loaded rows that cannot be selected without fetchAllForExport too', async () => {
    await renderGrid(server({ isRowSelectable: (r) => r.id !== '1' }));
    await screen.findByText('Bob');
    await ref.current!.selectAll({ acrossPages: true });
  await settle();
    await exportData({ format: 'csv', scope: 'selected' });
    expect(await csv()).toEqual(['Name,Net', 'Bob,7']);
  });

  // The selection can't say "this group is unticked" for rows that aren't loaded, so fetching would write them.
  it('writes the loaded rows of a grouped server grid', async () => {
    const fetchAllForExport = vi.fn(async () => everything);
    await renderGrid(
      server({
        fetchAllForExport,
        initialConfig: { ...initialConfig, grouping: ['note'] },
        fetchGroups: async () => ({ groups: [{ key: 'n1', count: 3 }, { key: 'n2', count: 1 }] }),
        fetchPage: async ({ pageParam, groupKeys }) =>
          pageParam ? new Promise(() => undefined) : { rows: data.filter((r) => r.note === groupKeys?.[0]), nextCursor: 'p2' },
      }),
    );
    for (const name of ['Ada', 'Bob']) {
      fireEvent.click((await screen.findAllByRole('button', { name: 'Expand row' }))[0]!);
      await settle();
      await screen.findByText(name);
    }
    await selectAllButBob();
    await exportData({ format: 'csv', scope: 'selected' });
    expect(fetchAllForExport).not.toHaveBeenCalled();
    expect((await csv()).slice(1).map((l) => l.split(',').includes('Ada'))).toEqual([true]);
  });

  it('writes the loaded rows of a tree, children included', async () => {
    const child = item('1a', 'Amy', 5);
    const fetchAllForExport = vi.fn(async () => everything);
    await renderGrid(server({ fetchAllForExport, treeData: { getLabel: (r) => r.name, getChildren: (r) => (r.id === '1' ? [child] : undefined), defaultExpanded: -1 } }));
    await screen.findAllByText('Amy');
    await ref.current!.selectAll({ acrossPages: true });
  await settle();
    await exportData({ format: 'csv', scope: 'selected' });
    expect(fetchAllForExport).not.toHaveBeenCalled();
    const text = (await csv()).join();
    for (const name of ['Ada', 'Amy', 'Bob']) expect(text).toContain(name);
  });
});
