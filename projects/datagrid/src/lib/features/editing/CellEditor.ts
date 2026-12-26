import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  reflectComponentType,
  untracked,
  viewChild,
  type Type,
} from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import type { RowData } from '@tanstack/angular-table';
import type { EditMove, GridColumnMeta, GridRow } from '../../types';
import { injectGridUi } from '../../components/GridContext';
import type { EditingInternal } from './useCellEditing';
import type { EditorKind } from './editorKind';

let nextId = 0;

/**
 * The editor shown in a cell while it is edited: a built-in input, or the column's own component (port of React's
 * `CellEditor`). Angular: a custom editor is created with `NgComponentOutlet`, and gets only the `CellEditorProps`
 * inputs it declares (Angular throws on an undeclared input; React ignores unknown props).
 */
@Component({
  selector: '[gw-cell-editor]',
  imports: [NgComponentOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'dg-editor-wrap',
    '(keydown)': 'onKeyDown($event)',
    '(focusout)': 'onBlur($event)',
  },
  template: `
    @if (custom(); as c) {
      <ng-container *ngComponentOutlet="c.type; inputs: c.inputs" />
    } @else if (editor() === 'select') {
      <select
        #field
        [attr.aria-label]="label()"
        [attr.aria-invalid]="error() ? true : null"
        [attr.aria-describedby]="error() ? errorId : null"
        [class]="cls()"
        [value]="selectValue()"
        (change)="onSelect($event)"
      >
        @if (selectValue() === '') {
          <option value="" disabled></option>
        }
        @for (o of options(); track $index) {
          <option [value]="'' + $index">{{ o.label }}</option>
        }
      </select>
    } @else {
      <input
        #field
        [attr.aria-label]="label()"
        [attr.aria-invalid]="error() ? true : null"
        [attr.aria-describedby]="error() ? errorId : null"
        [class]="cls()"
        [type]="editor() === 'date' ? 'date' : 'text'"
        [attr.inputmode]="editor() === 'number' ? 'decimal' : null"
        [value]="text()"
        (input)="set($any($event.target).value)"
      />
    }
    @if (error()) {
      <div [id]="errorId" class="dg-edit-msg">{{ error() }}</div>
    }
  `,
})
export class CellEditor<TData extends RowData> {
  protected readonly ui = injectGridUi<TData>();
  readonly row = input.required<GridRow<TData>>();
  readonly columnId = input.required<string>();
  readonly meta = input.required<GridColumnMeta>();
  readonly editor = input.required<EditorKind>();
  /** Whether this editor should take focus (the active cell; in row mode, the others don't). */
  readonly active = input.required<boolean>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly field = viewChild<ElementRef<HTMLInputElement | HTMLSelectElement>>('field');
  protected readonly errorId = `dg-edit-msg-${nextId++}`;

  private get editing(): EditingInternal<TData> {
    return this.ui.grid.editing as EditingInternal<TData>;
  }
  protected readonly draft = computed(() => this.editing.getDraft(this.row().id, this.columnId()));
  protected readonly error = computed(() => this.editing.getError(this.row().id, this.columnId()));
  protected readonly label = computed(() => this.ui.grid.locale.editCell(this.ui.grid.getLabel(this.columnId())));
  protected readonly cls = computed(() => `dg-editor ${this.ui.classNames().editor ?? ''}`);
  protected readonly text = computed(() => String(this.draft() ?? ''));
  protected readonly options = computed(() => this.meta().editorOptions ?? []);
  protected readonly selectValue = computed(() => {
    const index = this.options().findIndex((o) => Object.is(o.value, this.draft()));
    return index < 0 ? '' : String(index);
  });

  protected readonly custom = computed(() => {
    const type = this.editor();
    if (typeof type === 'string') return null;
    const declared = new Set((reflectComponentType(type as Type<unknown>)?.inputs ?? []).map((i) => i.templateName));
    const meta = this.meta();
    const error = this.error();
    const initialText = this.active() ? untracked(() => this.editing.initialText) : undefined;
    const all: Record<string, unknown> = {
      value: this.draft(),
      row: this.row().original,
      columnId: this.columnId(),
      onChange: (value: unknown) => this.set(value),
      onCommit: (move?: EditMove) => this.finish(move ?? 'none'),
      onCancel: () => this.finish('cancel'),
      ...(error ? { error } : {}),
      ...(meta.editorOptions ? { options: meta.editorOptions } : {}),
      ariaLabel: this.label(),
      ...(initialText !== undefined ? { initialText } : {}),
    };
    const inputs: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(all)) if (declared.has(k)) inputs[k] = v;
    return { type: type as Type<unknown>, inputs };
  });

  constructor() {
    // Angular: a `[value]` binding skips writes when the bound value didn't change since the last render (CLAUDE.md
    // lesson), so a draft reset from code is also written to the element.
    effect(() => {
      const value = this.editor() === 'select' ? this.selectValue() : this.text();
      const el = this.field()?.nativeElement;
      if (el && el.value !== value) el.value = value;
    });
    // Focus the editor when it becomes the active one. With typed text, the caret goes after it; otherwise select all.
    effect(() => {
      if (!this.active()) return;
      const initialText = untracked(() => this.editing.initialText);
      afterNextRender(
        () => {
          const el = this.field()?.nativeElement ?? this.host.querySelector<HTMLElement>('input, select, textarea, [tabindex]');
          if (!el) return;
          el.focus({ preventScroll: true });
          if (el instanceof HTMLInputElement && el.type === 'text') {
            if (initialText !== undefined) el.setSelectionRange(el.value.length, el.value.length);
            else el.select();
          }
        },
        { injector: this.injector },
      );
    });
  }

  protected set(value: unknown): void {
    this.editing.setDraft(this.row().id, this.columnId(), value);
  }

  private finish(move: EditMove | 'cancel'): void {
    const rowId = this.row().id;
    const columnId = this.columnId();
    const editing = this.editing;
    if (move === 'cancel') {
      editing.stop({ cancel: true });
      this.ui.focusCell(rowId, columnId);
      return;
    }
    if (editing.mode === 'row' && (move === 'next' || move === 'previous')) {
      this.ui.moveRowEditor(rowId, columnId, move);
      return;
    }
    editing.commit(move);
  }

  protected onSelect(e: Event): void {
    const option = this.options()[Number((e.target as HTMLSelectElement).value)];
    if (!option) return;
    this.set(option.value);
    if (this.editing.mode === 'row') return;
    this.editing.commit('none');
    this.ui.focusCell(this.row().id, this.columnId());
  }

  protected onKeyDown(e: KeyboardEvent): void {
    // Keys typed in an editor never reach the grid's navigation.
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      this.finish('cancel');
    } else if (e.key === 'Enter' && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      this.finish(e.shiftKey ? 'up' : 'down');
    } else if (e.key === 'Tab') {
      e.preventDefault();
      this.finish(e.shiftKey ? 'previous' : 'next');
    }
  }

  // Blur commits, unless focus stays in this cell (or, in row mode, in this row).
  protected onBlur(e: FocusEvent): void {
    const next = e.relatedTarget as Node | null;
    if (next && this.host.contains(next)) return;
    const editing = this.editing;
    if (editing.mode === 'row') {
      const rowEl = this.host.closest('[role="row"]');
      // The row's detail panel lives inside the row element but isn't part of the row edit. Only this row's panel counts:
      // a grid nested in an outer grid's panel has that panel around all of it.
      const panel = (next as Element | null)?.closest?.('[data-dg-detail]');
      if (next && rowEl?.contains(next) && !(panel && rowEl.contains(panel))) return;
    }
    // Angular: Chromium fires blur when it removes the focused editor (its row scrolled out of the virtual window),
    // and Angular removes a view's DOM before its listeners; React ignores events during its commit. Wait a microtask:
    // an editor whose host has left the DOM keeps the draft (final review 4d).
    queueMicrotask(() => {
      if (!this.host.isConnected) return;
      const active = editing.active;
      if (!active) return;
      if (editing.mode === 'row' || (active.rowId === this.row().id && active.columnId === this.columnId())) editing.commit('none');
    });
  }
}
