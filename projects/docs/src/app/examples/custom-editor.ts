import { ChangeDetectionStrategy, Component, computed, signal, input, type ElementRef, viewChild, afterNextRender } from '@angular/core';
import { DataGrid, type CellEditParams, type EditMove, type GridColumnDef } from '@gridwise/angular';
import { people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

/** A 0–5 rating slider. Enter saves, Escape cancels, Tab saves and moves on. Its inputs are CellEditorProps fields. */
@Component({
  selector: 'gw-ex-rating-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="display: flex; align-items: center; gap: 6px; width: 100%; padding: 0 6px">
      <input #range type="range" min="0" max="5" step="0.5" [value]="rating()" [attr.aria-label]="ariaLabel()" style="flex: 1"
        (input)="onChange()(+$any($event.target).value)" (keydown)="onKey($event)" />
      <output style="width: 28px; text-align: right">{{ rating().toFixed(1) }}</output>
    </div>
  `,
})
export class RatingEditor {
  readonly value = input<unknown>();
  readonly onChange = input.required<(value: unknown) => void>();
  readonly onCommit = input.required<(move?: EditMove) => void>();
  readonly onCancel = input.required<() => void>();
  readonly ariaLabel = input.required<string>();
  protected readonly rating = computed(() => (typeof this.value() === 'number' ? (this.value() as number) : 0));
  private readonly range = viewChild.required<ElementRef<HTMLInputElement>>('range');

  constructor() {
    // React's autoFocus.
    afterNextRender(() => this.range().nativeElement.focus());
  }

  protected onKey(e: KeyboardEvent): void {
    if (e.key === 'Enter') this.onCommit()('down');
    else if (e.key === 'Escape') this.onCancel()();
    else if (e.key === 'Tab') {
      e.preventDefault();
      this.onCommit()(e.shiftKey ? 'previous' : 'next');
    }
  }
}

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  {
    accessorKey: 'rating',
    header: 'Rating',
    size: 200,
    meta: {
      dataType: 'number',
      editable: true,
      editor: RatingEditor,
      valueFormatter: (v) => `${'★'.repeat(Math.round(Number(v)))}${'☆'.repeat(5 - Math.round(Number(v)))} ${Number(v).toFixed(1)}`,
    },
  },
  { accessorKey: 'title', header: 'Title' },
];

// meta.editor accepts your own component. Its inputs get the draft value and onChange/onCommit/onCancel.
@Component({
  selector: 'gw-ex-custom-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid],
  template: `
    <gw-data-grid [columns]="columns" [data]="rows()" [getRowId]="getRowId" [height]="380" [onCellEdit]="onCellEdit"
      [toolbarControls]="toolbarControls" [sidebar]="sidebar" />
  `,
})
export class CustomEditor {
  protected readonly columns = columns;
  protected readonly rows = signal(people(50));
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly sidebar = allSidebarTabs;
  protected readonly onCellEdit = ({ rowId, columnId, newValue }: CellEditParams<Person>) =>
    this.rows.update((prev) => prev.map((r) => (r.id === rowId ? { ...r, [columnId]: newValue } : r)));
}
