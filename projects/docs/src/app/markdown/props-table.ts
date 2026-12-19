import { ChangeDetectionStrategy, Component, computed, input, resource } from '@angular/core';

export interface ApiMember {
  name: string;
  type: string;
  optional: boolean;
  description: string;
  defaultValue?: string;
}
export type ApiData = Record<string, { description: string; members: ApiMember[] }>;

/**
 * A members table generated from the library's types (`pnpm api` writes `generated/api.json`), React's `<PropsTable>`.
 * The data loads lazily, so it stays out of the docs' initial bundle.
 */
@Component({
  selector: 'gw-props-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (entry(); as e) {
      <div class="my-4 overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
        <table class="w-full text-sm">
          <caption class="sr-only">{{ of() }}</caption>
          <thead class="bg-zinc-50 text-start dark:bg-zinc-900">
            <tr>
              <th scope="col" class="px-3 py-2 text-start font-semibold">Name</th>
              <th scope="col" class="px-3 py-2 text-start font-semibold">Type</th>
              <th scope="col" class="px-3 py-2 text-start font-semibold">Description</th>
            </tr>
          </thead>
          <tbody>
            @for (m of members(); track m.name) {
              <tr class="border-t border-zinc-200 align-top dark:border-zinc-800">
                <td class="px-3 py-2 font-mono text-xs whitespace-nowrap">{{ m.name }}@if (!m.optional) {<span class="text-rose-600" title="required"> *</span>}</td>
                <td class="max-w-xs px-3 py-2 font-mono text-xs break-words text-zinc-600 dark:text-zinc-400">{{ m.type }}</td>
                <td class="px-3 py-2">
                  @if (m.description) {{{ m.description }}} @else {<span class="text-zinc-400">—</span>}
                  @if (m.defaultValue) {
                    <div class="mt-1 text-xs text-zinc-500">Default: <code>{{ m.defaultValue }}</code></div>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    } @else if (data()) {
      <p class="text-rose-600">Unknown type “{{ of() }}”.</p>
    }
  `,
})
export class PropsTable {
  readonly of = input.required<string>();
  readonly only = input<string[]>();
  readonly exclude = input<string[]>();
  /** The data; by default the generated `api.json`. */
  readonly api = input<ApiData>();

  private readonly loaded = resource({
    params: () => (this.api() ? undefined : true),
    loader: async () => (await import('../../generated/api.json')).default as ApiData,
  });
  protected readonly data = computed(() => this.api() ?? (this.loaded.hasValue() ? this.loaded.value() : undefined));
  protected readonly entry = computed(() => this.data()?.[this.of()]);
  protected readonly members = computed(() => {
    let members = this.entry()?.members ?? [];
    const only = this.only();
    const exclude = this.exclude();
    if (only) members = only.map((n) => members.find((m) => m.name === n)).filter((m): m is ApiMember => !!m);
    if (exclude) members = members.filter((m) => !exclude.includes(m.name));
    return members;
  });
}
