// The docs' props tables come from `projects/docs/src/generated/api.json`; it must match the library's types.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateApi } from './generate-api.mjs';

const api = generateApi();

test('the committed api.json matches the library types (run `pnpm api`)', () => {
  const committed = JSON.parse(readFileSync(new URL('../projects/docs/src/generated/api.json', import.meta.url), 'utf8'));
  assert.deepEqual(committed, api);
});

test('reads exported interfaces with JSDoc, optionality and @default', () => {
  const sidebar = api.SidebarOptions.members.find((m) => m.name === 'columns');
  assert.equal(sidebar.optional, true);
  assert.ok(sidebar.description.length > 0);
  assert.ok('GridLocale' in api && 'GridTokens' in api && 'GridActions' in api && 'NumberFilterValue' in api);
});

test('an interface lists the members it inherits', () => {
  const names = (name) => api[name].members.map((m) => m.name);
  assert.deepEqual(names('NumberFilterValue'), ['op', 'value', 'valueTo', 'kind', 'join', 'more']);
});

test('lists DataGrid inputs under Angular names, described by the matching DataGridProps member', () => {
  const inputs = api.DataGridInputs.members;
  const columns = inputs.find((m) => m.name === 'columns');
  assert.equal(columns.optional, false);
  assert.equal(columns.description, api.DataGridProps.members.find((m) => m.name === 'columns').description);
  assert.ok(inputs.some((m) => m.name === 'aria-label'), 'uses the alias');
  // React's event callbacks are outputs here; only callbacks whose return value matters (onCellEdit…) stay inputs.
  const outputs = new Set(api.DataGridOutputs.members.map((m) => `on${m.name[0].toUpperCase()}${m.name.slice(1)}`));
  assert.deepEqual(inputs.filter((m) => outputs.has(m.name)).map((m) => m.name), []);
});

test('lists DataGrid outputs under Angular names with their payload', () => {
  const outputs = api.DataGridOutputs.members;
  const sort = outputs.find((m) => m.name === 'sortChange');
  assert.ok(sort, 'sortChange');
  assert.ok(sort.description.length > 0, 'described by onSortChange');
  assert.ok(!outputs.some((m) => m.name === 'onSortChange'));
});
