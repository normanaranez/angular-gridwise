// Angular-only: the React types that types.ts replaces (spec §5.3). React's twin is the type usage in publicTypes.test.
import { Component, type TemplateRef } from '@angular/core';
import { expectTypeOf } from 'vitest';
import type { DataGridProps, GridColumnMeta, GridRow, TreeDataCommonOptions } from '../../src/lib';

interface Row {
  id: string;
}

@Component({ selector: 'gw-test-editor', template: '' })
class EditorCmp {}

describe('Angular public types', () => {
  it('a column editor can be an Angular component', () => {
    const meta = { editor: EditorCmp } satisfies GridColumnMeta;
    expectTypeOf(meta.editor).toExtend<NonNullable<GridColumnMeta['editor']>>();
    expectTypeOf<'text'>().toExtend<NonNullable<GridColumnMeta['editor']>>();
  });

  it('state templates take TemplateRefs with typed contexts', () => {
    expectTypeOf<NonNullable<DataGridProps<Row>['emptyState']>>().toEqualTypeOf<TemplateRef<unknown>>();
    expectTypeOf<NonNullable<DataGridProps<Row>['loadingState']>>().toEqualTypeOf<TemplateRef<unknown>>();
    expectTypeOf<NonNullable<DataGridProps<Row>['errorState']>>().toEqualTypeOf<
      TemplateRef<{ $implicit: unknown; retry: () => void }>
    >();
    expectTypeOf<NonNullable<DataGridProps<Row>['toolbar']>>().toEqualTypeOf<TemplateRef<{ $implicit: TemplateRef<unknown> }>>();
    expectTypeOf<NonNullable<DataGridProps<Row>['renderDetail']>>().toEqualTypeOf<TemplateRef<{ $implicit: GridRow<Row> }>>();
  });

  it('a tree label can be a string or a TemplateRef', () => {
    type RenderLabel = NonNullable<NonNullable<TreeDataCommonOptions<Row>['column']>['renderLabel']>;
    expectTypeOf<ReturnType<RenderLabel>>().toEqualTypeOf<string | TemplateRef<{ $implicit: GridRow<Row>; label: string }>>();
    expectTypeOf<Parameters<RenderLabel>>().toEqualTypeOf<[GridRow<Row>, string]>();
  });
});
