import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DataGrid, themes, type ThemeName } from '@gridwise/angular';
import { CodeBlock } from './code-block';
import { groupedPersonColumns, personColumns } from './columns';
import { fetchPeople, people, type Person } from './mock-api';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const smallData = people(1000);

interface Options {
  grouped: boolean;
  infinite: boolean;
  selection: 'none' | 'single' | 'multiple';
  checkboxSelection: boolean;
  cellSelection: boolean;
  floatingFilters: boolean;
  showToolbar: boolean;
  sidebar: boolean;
  theme: ThemeName;
  dir: 'ltr' | 'rtl';
}

type BooleanOption = { [K in keyof Options]: Options[K] extends boolean ? K : never }[keyof Options];

const initial: Options = {
  grouped: true,
  infinite: false,
  selection: 'multiple',
  checkboxSelection: true,
  cellSelection: true,
  floatingFilters: false,
  showToolbar: true,
  sidebar: true,
  theme: 'default',
  dir: 'ltr',
};

function toCode(o: Options): string {
  const inputs = [
    `[columns]="${o.grouped ? 'groupedColumns' : 'columns'}"`,
    o.infinite ? '[fetchPage]="fetchPeople"' : '[data]="rows"',
    '[getRowId]="getRowId"',
    o.selection !== 'none' && `selectionMode="${o.selection}"`,
    o.checkboxSelection && '[checkboxSelection]="true"',
    o.cellSelection && '[cellSelection]="true"',
    o.floatingFilters && '[floatingFilters]="true"',
    !o.showToolbar && '[showToolbar]="false"',
    o.showToolbar && '[toolbarControls]="{ undoRedo: true, density: true, export: true, shortcuts: true }"',
    o.sidebar ? '[sidebar]="{ columns: true, filters: true, views: true }"' : '[sidebar]="{ enabled: false }"',
    o.theme !== 'default' && `[theme]="themes.${o.theme}"`,
    o.dir === 'rtl' && 'dir="rtl"',
  ].filter(Boolean);
  return `<gw-data-grid\n${inputs.map((p) => `  ${String(p)}`).join('\n')}\n/>`;
}

const toggles: [BooleanOption, string][] = [
  ['grouped', 'Grouped columns'],
  ['infinite', 'Infinite (server)'],
  ['checkboxSelection', 'Checkboxes'],
  ['cellSelection', 'Cell ranges'],
  ['floatingFilters', 'Floating filters'],
  ['showToolbar', 'Toolbar'],
  ['sidebar', 'Sidebar'],
];

// Toggle inputs and copy the generated template.
@Component({
  selector: 'gw-ex-playground',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataGrid, CodeBlock],
  host: { class: 'grid gap-4' },
  template: `
    <fieldset class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
      <legend class="sr-only">Options</legend>
      @for (t of toggles; track t[0]) {
        <label class="flex items-center gap-1.5"
          ><input type="checkbox" [checked]="o()[t[0]]" (change)="set(t[0], $any($event.target).checked)" />{{ t[1] }}</label
        >
      }
      <label class="flex items-center gap-1.5">
        Selection
        <select class="rounded border px-1 dark:bg-zinc-900" (change)="set('selection', $any($event.target).value)">
          @for (s of selections; track s) {
            <option [selected]="o().selection === s">{{ s }}</option>
          }
        </select>
      </label>
      <label class="flex items-center gap-1.5">
        Theme
        <select class="rounded border px-1 dark:bg-zinc-900" (change)="set('theme', $any($event.target).value)">
          @for (t of themeNames; track t) {
            <option [selected]="o().theme === t">{{ t }}</option>
          }
        </select>
      </label>
      <label class="flex items-center gap-1.5"
        ><input type="checkbox" [checked]="o().dir === 'rtl'" (change)="set('dir', $any($event.target).checked ? 'rtl' : 'ltr')" />RTL</label
      >
    </fieldset>
    <!-- Keyed like React's key prop: these options rebuild the grid instead of updating it. -->
    @for (k of [key()]; track k) {
      <gw-data-grid
        [toolbarControls]="toolbarControls"
        [columns]="o().grouped ? groupedColumns : columns"
        [data]="o().infinite ? undefined : rows"
        [fetchPage]="o().infinite ? fetchPeople : undefined"
        [getRowId]="getRowId"
        [height]="440"
        [selectionMode]="o().selection"
        [checkboxSelection]="o().checkboxSelection"
        [cellSelection]="o().cellSelection"
        [floatingFilters]="o().floatingFilters"
        [showToolbar]="o().showToolbar"
        [sidebar]="sidebar()"
        [theme]="themes[o().theme]"
        [dir]="o().dir"
      />
    }
    <gw-code-block [code]="code()" lang="html" />
  `,
})
export class Playground {
  protected readonly o = signal<Options>(initial);
  protected readonly toggles = toggles;
  protected readonly selections = ['none', 'single', 'multiple'] as const;
  protected readonly themeNames = Object.keys(themes) as ThemeName[];
  protected readonly themes = themes;
  protected readonly toolbarControls = allToolbarControls;
  protected readonly groupedColumns = groupedPersonColumns;
  protected readonly columns = personColumns;
  protected readonly rows = smallData;
  protected readonly fetchPeople = fetchPeople;
  protected readonly getRowId = (r: Person) => r.id;
  protected readonly sidebar = computed(() => ({ ...allSidebarTabs, enabled: this.o().sidebar }));
  protected readonly key = computed(() => `${this.o().infinite}-${this.o().grouped}-${this.o().checkboxSelection}`);
  protected readonly code = computed(() => toCode(this.o()));

  protected set<K extends keyof Options>(key: K, value: Options[K]): void {
    this.o.update((prev) => ({ ...prev, [key]: value }));
  }
}
