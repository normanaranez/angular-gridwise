import { Directive, inject, TemplateRef } from '@angular/core';
import type { RowData } from '@tanstack/angular-table';
import type { GridRow } from '../types';

/** Context of the `gwErrorState` template: the error, and `retry` to load again. */
export interface DataGridErrorStateContext {
  $implicit: unknown;
  retry: () => void;
}

/**
 * Replaces the "no rows" overlay: `<ng-template gwEmptyState>Nothing yet</ng-template>` inside `<gw-data-grid>`
 * (React's `emptyState` prop). An `[emptyState]` input wins over it.
 */
@Directive({ selector: 'ng-template[gwEmptyState]' })
export class DataGridEmptyState {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/** Replaces the first-load skeleton: `<ng-template gwLoadingState>Loading…</ng-template>` (React's `loadingState`). */
@Directive({ selector: 'ng-template[gwLoadingState]' })
export class DataGridLoadingState {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/**
 * Replaces the error overlay (React's `errorState`):
 * `<ng-template gwErrorState let-error let-retry="retry">…</ng-template>`.
 */
@Directive({ selector: 'ng-template[gwErrorState]' })
export class DataGridErrorState {
  readonly template = inject<TemplateRef<DataGridErrorStateContext>>(TemplateRef);

  // Types `let-error` and `let-retry` in the template.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static ngTemplateContextGuard(_dir: DataGridErrorState, ctx: unknown): ctx is DataGridErrorStateContext {
    return true;
  }
}

/** Context of the `gwToolbar` template: the built-in toolbar, to place with `ngTemplateOutlet` (or leave out). */
export interface DataGridToolbarContext {
  $implicit: TemplateRef<unknown>;
}

/**
 * Renders the toolbar (React's `toolbar` prop): `<ng-template gwToolbar let-toolbar>…</ng-template>` inside
 * `<gw-data-grid>`. The context is the built-in toolbar, so you can wrap it, add to it or replace it. A `[toolbar]`
 * input wins over it.
 */
@Directive({ selector: 'ng-template[gwToolbar]' })
export class DataGridToolbar {
  readonly template = inject<TemplateRef<DataGridToolbarContext>>(TemplateRef);

  // Types `let-toolbar` in the template.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static ngTemplateContextGuard(_dir: DataGridToolbar, ctx: unknown): ctx is DataGridToolbarContext {
    return true;
  }
}

/** Context of the `gwDetail` template: the expanded row. */
export interface DataGridDetailContext<TData extends RowData = RowData> {
  $implicit: GridRow<TData>;
}

/**
 * The detail panel under an expanded row (React's `renderDetail` prop): `<ng-template gwDetail let-row>…</ng-template>`
 * inside `<gw-data-grid>`. Adds the expand column. A `[renderDetail]` input wins over it.
 */
// `any` by default: nothing on the directive names the row type, so templates read `row.original` fields untyped
// rather than not at all (a `RowData` default rejects `row.original.name` under strictTemplates).
@Directive({ selector: 'ng-template[gwDetail]' })
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class DataGridDetail<TData extends RowData = any> {
  readonly template = inject<TemplateRef<DataGridDetailContext<TData>>>(TemplateRef);

  // Types `let-row` in the template.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static ngTemplateContextGuard<TData extends RowData>(_dir: DataGridDetail<TData>, ctx: unknown): ctx is DataGridDetailContext<TData> {
    return true;
  }
}
