import * as main from '../../src/public-api';
import * as headless from '../../headless/public-api';

it('the entries export the core', () => {
  for (const name of [
    'en', 'mergeLocale', 'themes', 'defaultTheme', 'CONFIG_VERSION', 'configsEqual',
    'localStorageAdapter', 'sessionStorageAdapter', 'noopStorageAdapter', 'memoryStorageAdapter',
    'defaultHotkeys', 'aggregations', 'matchFilter', 'TREE_COLUMN_ID', 'injectDataGrid',
  ]) {
    expect(main, name).toHaveProperty(name);
  }
  for (const name of ['matchText', 'isRowSelected', 'toTsv', 'toCsv', 'en', 'injectDataGrid']) {
    expect(headless, name).toHaveProperty(name);
  }
  expect(main).not.toHaveProperty('GRIDWISE_VERSION');
  expect(headless).not.toHaveProperty('GRIDWISE_VERSION');
});
