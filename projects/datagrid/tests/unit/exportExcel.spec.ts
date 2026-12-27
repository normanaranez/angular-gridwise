// Angular-only: React's export.test covers toExcelRows; this runs exportExcel itself, so the lazily imported
// `write-excel-file/browser` must resolve and work under the Angular test runner's bundler.
import { afterEach, vi } from 'vitest';
import type { ExportTable } from '@gridwise/core';
import { exportExcel } from '@gridwise/core/export-excel';

const table: ExportTable = {
  headerRows: [[{ label: 'Name', span: 1 }, { label: 'Age', span: 1 }]],
  columns: [
    { id: 'name', label: 'Name', width: 120 },
    { id: 'age', label: 'Age', width: 80, dataType: 'number' },
  ],
  rows: [['Ada', 36], ['Linus', null]],
};

afterEach(() => vi.restoreAllMocks());

it('exportExcel downloads an .xlsx workbook', async () => {
  let blob: Blob | undefined;
  // Defined, not assigned: spec files share one environment, and another file's stub may be read-only.
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, writable: true, value: (b: Blob) => ((blob = b), 'blob:x') });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, writable: true, value: () => undefined });
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    expect(this.download).toBe('people.xlsx');
  });

  await exportExcel(table, 'people');

  expect(click).toHaveBeenCalledTimes(1);
  expect(blob).toBeInstanceOf(Blob);
  // jsdom's Blob: read it with jsdom's FileReader (Node's Response would stringify it).
  const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob!);
  });
  const bytes = new Uint8Array(buffer);
  expect(String.fromCharCode(bytes[0]!, bytes[1]!)).toBe('PK'); // an .xlsx file is a zip archive
});
