# CLAUDE.md

How to work in this repo. Read it at the start of every session. `CONTRIBUTING.md` is the human guide; this file adds the rules and lessons an agent needs. When they disagree, this file wins (and fix the other one).

## The project

`@gridwise/angular`: an AG Grid-style Angular data grid built on TanStack Table v9 (`@tanstack/angular-table`), TanStack Virtual, Angular CDK drag-drop and Tailwind v4. It is a port of `@gridwise/react` ([react-gridwise](https://github.com/normanaranez/react-gridwise)); the design is `docs/superpowers/specs/2026-12-17-angular-port-design.md`. Angular CLI workspace, pnpm.

| Path | What |
| --- | --- |
| `projects/datagrid/` | The published library (`ng build datagrid` → `dist/datagrid`) |
| `projects/datagrid/src/lib/types.ts` | Public inputs and types. **Any change here is a public API change** |
| `projects/datagrid/headless/`, `angular-query/` | Secondary entry points (`@gridwise/angular/headless`, `/angular-query`) |
| `projects/datagrid/schematics/` | The `ng add` schematic (CommonJS, built into `dist/datagrid/schematics` by `scripts/build-schematics.mjs`) |
| `projects/datagrid/tests/{unit,components,contracts,ssr,schematics}` | Vitest + Angular Testing Library (jsdom), run by `ng test`; `ssr` and `schematics` run in plain Node against `dist` |
| `projects/docs/` | Docs site (Angular + Router + Markdown), deployed to https://normanaranez.github.io/angular-gridwise/ |
| `projects/repro-template/` | Minimal app for bug reports; builds against `dist/datagrid`, not source |
| `e2e/` | Playwright specs (+ axe scans and visual snapshots) |
| `scripts/check-core-drift.mjs` | Checks files still copied from React against the pinned React commit (moved ones are `exempt`: they are in `@gridwise/core`) |
| `docs/FEATURE_PARITY.md` | Every React prop, method, test, example and page, and its Angular status |
| `docs/DECISIONS.md` | Every dependency choice and intentional difference from React, with the reason |
| `docs/superpowers/{specs,plans}/` | Design specs and implementation plans |
| `../core-gridwise` | `@gridwise/core`: the framework-free logic the React, Vue, Svelte and Angular grids share (filters, editing, export, clipboard, saved config, themes, English locale) |

Naming: the product is **GridWise**; the npm package is `@gridwise/angular`; the component class is `DataGrid`, selector `gw-data-grid`. Selector prefix `gw` everywhere.

Default branch: `master`; work happens on `develop`. Releases come from Changesets via `.github/workflows/release.yml`, on `master` only (see [Branches and releases](#branches-and-releases)).

## Branches and releases

Features and fixes collect on `develop`. `master` is what is released: every push to it can publish to npm, and deploys the docs site (user, 2026-12-27).

- **Branch from `develop`** for every feature and fix, and open the PR into `develop`.
- **Never open a PR into `master`, or merge or push to `master`, unless the user explicitly says "release" in their current message.** "Done", "merge it" and "looks good" do not mean release.
- **When the user says "release"**, open one PR from `develop` into `master`:
  1. On an up-to-date `develop` with green CI, run `GITHUB_TOKEN=$(gh auth token) pnpm version-packages` and commit the result as `chore: version packages`. It uses up the changesets, so that merging the PR publishes at once. Merged with changesets still pending, `release.yml` would only prepare another PR into `master`.
  2. The PR lists all unreleased changes and the expected next version.
  3. Don't merge it: the user does, **with a merge commit, not a squash**, so that the individual commits are kept.
  4. Until it is merged, merge nothing else into `develop`. If something must go in, run step 1 again and update the PR.
- **After the release**, check that npm has the new version and the docs are deployed, then merge `master` back into `develop` and push, so that they stay in sync.

## Rules (always)

1. **Ask before changing the public API.** That is anything exported from the package: `types.ts`, `DataGrid` inputs, outputs and templates, `DataGridRef` methods, column `meta`, `GridConfig` (a stored-shape change bumps `SCHEMA.version` and must stay byte-compatible with React's), locale keys, CSS variables, `classNames` slots and default hotkeys. Show the TypeScript signature and a usage example, and wait for a yes.
2. **After each step, run the app and the tests before moving on.** "Tests pass" means the commands below were run in this session and their output was read.
3. **Never add Claude attribution** (`Co-Authored-By: Claude`, "Generated with Claude Code") to commits or PRs.
4. **Never commit, push, merge, tag or publish without being asked.** Work on a feature branch (`feat/<name>`) from `develop`, never directly on `master`.
5. **Never paste, store or use secrets** (npm tokens and the like). If one shows up in chat, tell the user to revoke it.
6. **Write tests first.** Write the test, watch it fail for the right reason, then implement. Every bug fix ships with a test that fails without the fix.
7. **Record what you learn.** When something surprising costs you time, add a dated line to [Lessons learned](#lessons-learned) in the same change.
8. **Run the full test suites for any feature a change touches**: `pnpm test` and the whole `pnpm test:e2e:docker` run, and read the output, before calling a step done.
9. **Never modify `react-gridwise`.** Read it only at the commit pinned in `scripts/core-drift.json` (`git -C ../react-gridwise show <commit>:<path>`). Anything in React that looks like a bug is flagged in `docs/FEATURE_PARITY.md` and asked about, never silently fixed or copied.
10. **Use the official Angular packages**: `@tanstack/angular-*` for every TanStack library, Angular CDK where React uses dnd-kit. Bridge gaps on top of the adapter; never swap in a core package to avoid one.
11. **Framework-free logic belongs in `@gridwise/core`, not here.** Pure functions, stores without reactivity, constants, locale strings and themes go there; components, reactive code, drag and drop, and anything typed with TanStack Table stay. Change core first, test it here before its release with `node scripts/use-local-core.mjs ../angular-gridwise` (run in `../core-gridwise`; `--restore` undoes it), release it, then raise the `@gridwise/core` range. Never commit that override, a `file:` or `link:` dependency, or core's source. `types.ts` keeps the public types, and core has its own copy of the framework-free ones: change both (`coreTypes.spec.ts` fails when they differ).

## Commands

Run from the repo root.

| Command | When |
| --- | --- |
| `pnpm dev` | Docs site with the library from source at http://localhost:4200 |
| `pnpm ng test datagrid --watch=false [--include tests/unit/x.spec.ts]` | Library tests; pass a file while iterating |
| `pnpm typecheck` | Library, its tests and the docs with `tsc` |
| `pnpm lint` | angular-eslint on every project |
| `pnpm test` | Library and docs tests, then `pnpm test:ssr` and `pnpm test:schematics` |
| `pnpm test:ssr` | Server rendering against `dist/datagrid` (run `pnpm build:lib` first) |
| `pnpm test:schematics` | `ng add` against `dist/datagrid/schematics` (run `pnpm build:lib` first) |
| `pnpm build` | Library (`dist/datagrid`, incl. `styles.css`), then docs, then per-route HTML, `sitemap.xml` and a noindex `404.html` (`scripts/seo-pages.mjs`) |
| `DOCS_BASE=/angular-gridwise/ pnpm prerender` | After `pnpm build` with the same `DOCS_BASE`: puts each page's rendered HTML into its file (`scripts/prerender.mjs`, the deploy runs it; needs Playwright's Chromium, so run it in the Playwright image) |
| `pnpm size` | Bundle budgets in `.size-limit.json` |
| `pnpm check:drift` | Copied files still match React at the pinned commit |
| `pnpm check:pack` | The packed library installs and resolves every entry through its `exports` (after `pnpm build:lib`) |
| `pnpm test:e2e:docker [spec…]` | Playwright in the same Docker image CI uses. **Use this, not `pnpm test:e2e`**, or visual snapshots differ by font rendering |
| `pnpm changeset` | Add a changeset for any user-visible change |

The definition of done: `pnpm lint && pnpm typecheck && pnpm build && pnpm test && pnpm size && pnpm check:drift` all green, plus `pnpm test:e2e:docker` when UI, keyboard, focus, layout or ARIA changed.

## Testing standards

- **Test behaviour through the public surface.** Render `<gw-data-grid>` with Angular Testing Library, act like a user, and assert on what's on screen (roles, names, text, ARIA attributes) and on output payloads. Unit-test pure modules directly.
- **Every React test has an Angular twin** with the same name and the same assertions; the twin's path is recorded in `docs/FEATURE_PARITY.md`. A twin that can't assert the same thing is a finding, not a skip.
- **Name tests by behaviour**, for example `'blank values form one "(Blank)" group'`.
- **Where tests go:** `tests/components/<Feature>.spec.ts` for UI behaviour, `tests/unit/<module>.spec.ts` for pure logic, `tests/contracts/*.contract.spec.ts` for what we rely on from TanStack/CDK, `e2e/<feature>.spec.ts` for what jsdom can't do (drag and drop, scrolling and virtualization, real focus, layout).
- **Zoneless by default.** Tests run without Zone.js; wait for signals and effects with `await fixture.whenStable()` / Testing Library's `findBy*`, never with `fakeAsync` zones.
- **e2e runs under the deploy path.** Playwright serves the docs at `/angular-gridwise/` (`e2e/pages-server.mjs`, GitHub Pages behaviour: `/features/x` serves `features/x.html`, unknown paths get `404.html` with status 404), so navigate with relative paths: `page.goto('getting-started')`, never `'/getting-started'`.
- **Flaky means broken.** Re-run a new async test three times before calling it green.

## Code conventions

- TypeScript strict, `strictTemplates`. Standalone components only, `ChangeDetectionStrategy.OnPush`, signal `input()` / `output()` / `model()`, `inject()` over constructor injection.
- Logic shared between components lives in `inject*` functions on signals (the counterpart of React's hooks); browser-only code is guarded (`afterNextRender`, `isPlatformBrowser`).
- Every UI string goes in the locale (`GridLocale` + `en`), never hard-coded.
- New behaviour is opt-in, and disabled features render nothing extra.
- Development-only warnings use the prefix `[angular-gridwise]`.
- Comments explain *why*, not *what*. Keep JSDoc on everything in `types.ts`; the docs inputs tables are generated from it.
- Commits: Conventional Commits, `type(scope): imperative lower-case summary`.
- Changesets: `minor` for features, `patch` for fixes, `major` for breaking changes (stable since 1.0.0, 2026-12-19).

## How features get built

1. **Design:** a spec in `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md`, approved by the user, including the exact public API.
2. **Plan:** `docs/superpowers/plans/YYYY-MM-DD-<topic>.md`.
3. **Build** task by task with TDD. Progress and judgment calls go in the git-ignored ledger `.superpowers/sdd/<plan>/progress.md`.
4. **Review** the whole branch with a fresh reviewer, fix Critical/Important findings with a test each.

## Lessons learned

Framework-free lessons carried over from react-gridwise (they apply to the same copied code):

- TanStack keys groups by `` `${value}` ``, so `null` becomes `"null"`. Normalise in `getGroupingValue`, not in the label.
- `autoResetExpanded` must stay `false` grid-wide, or new data collapses every opened group.
- Server group nodes aren't `getIsGrouped()`; always test with `grid.isGroupRow(row)`.
- Export and copy use data rows in display order, never the rendered rows (collapsed groups hide selected rows).
- Server group path keys are `JSON.stringify(path)`; build CSS selectors with `CSS.escape` and Playwright selectors with `JSON.stringify(id)`.
- Compare server cursors by value (`sameCursor`), never `Object.is`.
- Column filter values are objects (`{ kind: 'text', op: 'equals', value }`); a bare string filters nothing.
- `sanitizeConfig` stamps `schemaVersion`; anything comparing configs must ignore it, and stored configs go through `upgradeSchema` before merging.
- TanStack hotkeys match modifiers exactly: test Ctrl *or* Meta, never both.
- ARIA allows `aria-expanded` on a row only in a `treegrid`; detail panels sit in a spanning `gridcell`.
- `vite preview`-style SPA servers answer unknown paths with `index.html` and a 200; an e2e that checks a static file must also check its content type.
- Visual snapshots allow a 1% pixel diff, so small UI changes pass against stale baselines. Re-record with `--update-snapshots=all` inside the Playwright image and look at the images.
- `pkill` patterns can match the shell running them. Stop processes by PID.

Angular port:

- 2026-12-17: Angular 22's CLI builds libraries with `@angular/build:library` (APF, no separate ng-packagr dependency); secondary entry points come from the library `package.json` `exports` map pointing at `.ts` files.
- 2026-12-17: Angular 22's compiler needs TypeScript `>=6.0 <6.1`; the workspace pins `~6.0`.
- 2026-12-17: `@tanstack/angular-table` schedules auto resets (`autoResetExpanded`, page index…) in a microtask when the row model is *read* after a change. A test that asserts right after `data.set()` sees the old state; settle by reading the row model, awaiting a macrotask and `whenStable()`, then assert (`table.contract.spec.ts`).
- 2026-12-18: The sibling `../react-gridwise` checkout is *ahead* of the pin (it had the `width` prop, which the Getting Started port picked up by mistake). Read React only with `git -C ../react-gridwise show <pin>:<path>` or an archive of the pin, never the working tree; newer React commits are listed in `docs/FEATURE_PARITY.md` until the pin moves.
- 2026-12-18: tsconfig `paths` to `dist/datagrid` never reads the package's `exports`, so a broken map still compiles; and a check installed under `projects/datagrid` resolves `@gridwise/angular` to the workspace package itself (self-reference). `check-pack.mjs` installs the tarball under the repo root and takes the expected entries from the source manifest.
- 2026-12-18: `pnpm dev` broke while `ng build`, tests and e2e passed: Vite's dev pre-bundling reformats ngx-markdown's `import(/* @vite-ignore */ 'marked-katex-extension')` (an optional peer we don't install) so the ignore no longer applies, and the module 500s. ngx-markdown is excluded from `prebundle` and the import is external in the development build. `scripts/dev-server.test.mjs` (in `pnpm test:scripts`) requests every module the dev server serves.
- 2026-12-18: Verbatim React code failed the Angular CLI defaults: `noPropertyAccessFromIndexSignature` (React doesn't set it) and typescript-eslint's stylistic rules (React lints with oxlint). The root tsconfig matches React's flags (`noUncheckedIndexedAccess` on, the index-signature flag off), and `eslint.config.js` relaxes only style rules for the files `scripts/drift-paths.mjs` lists from `core-drift.json`.
- 2026-12-18: `ng test` failed to resolve `write-excel-file/browser` only when two specs imported `exportExcel.ts`: the unit-test builder moved it into a shared chunk and left the lazy `import()` for Vitest to resolve from the workspace root, where pnpm hadn't installed the library-only dependency. A run of one spec passed. It happened again with `@tanstack/angular-pacer` once two specs shared `useGridConfig.ts`: any library dependency can end up in a shared chunk. Every `projects/datagrid` dependency is also a root `devDependency` with the same range, checked by `scripts/workspace-deps.test.mjs`.
- 2026-12-18: The headless inject functions (`injectDataGrid`, `injectGridConfig`) read their options when they are created, but a component's `input.required()` throws NG0950 until Angular sets inputs, after construction. `DataGrid` therefore creates its grid lazily (first use, at the latest `ngOnInit`) with `runInInjectionContext` + `untracked`. Any component that hosts an inject function with eager reads needs the same.
- 2026-12-18: `TestBed.createComponent` removes the root elements of earlier fixtures from the document. A test helper that needs a throwaway component (like `tplOf`) must use `createComponent(...)` with `TestBed.inject(EnvironmentInjector)`, or the grid it serves vanishes from `screen`.
- 2026-12-18: Server rendering can't run under `ng test`: the unit-test builder always initialises TestBed's browser platform, and `setRootDomAdapter` is `_DOM ??= adapter`, so the server adapter never replaces it ("document is not defined"). SSR specs are `tests/ssr/*.test.ts`, run by `vitest.ssr.config.ts` against the built package. Angular effects also run on the server (React effects don't): every effect that can start I/O or call app code (outputs, function inputs) needs an `isPlatformBrowser` guard; the whole-branch review found `scrollEnd` emitted during SSR after the fetch effects were already guarded.
- 2026-12-18: Installing `zone.js` (for `zone.spec.ts`) failed 27 zoneless tests: `@angular/build:unit-test` injects `zone.js` + `zone.js/testing` whenever it can resolve `zone.js` and the test target sets no `polyfills` (a deprecated fallback). Both test targets set `"polyfills": []`; the Zone.js spec imports `zone.js` itself.
- 2026-12-18: Zoneless tests can't catch Zone.js-only bugs: a checkbox that called `preventDefault()` stayed unchecked under Zone.js (change detection runs inside the click's dispatch, then the browser undoes the prevented toggle over Angular's write) while every zoneless test passed. `zone.spec.ts` drives the grid through clicks and plain (non-signal) fields; signal updates schedule change detection by themselves and prove nothing about Zone.js.
- 2026-12-18: Whitespace inside `@if`/`@case` blocks becomes text: `@case ('text') { {{ x }} }` rendered `" Last5 "` where React renders `"Last5"`, and twins compare `textContent` exactly. Keep a block that renders text tight: `@case ('text') {<ng-container>{{ x }}</ng-container>}`. 2026-12-19: three more cells had it (tree label, group-row aggregates, footer totals), found only when their twins landed: an element whose content is an interpolation on its own line renders `" x "` too. Write cell text inline: `<div …>{{ x }}</div>`.
- 2026-12-18: React Testing Library wraps `fireEvent` in `act()`, so the table already shows a click when the next event fires. Under `@tanstack/angular-table` the state reaches the table in an effect: a keydown fired right after a mousedown saw no focused cell. Twins `await fixture.whenStable()` after each event, where React's `act()` would flush.
- 2026-12-18: A component whose host is moved elsewhere in the DOM (the `Popover` portal) is not removed with its view: Angular detaches only a destroyed view's root nodes, and the moved host is no longer under them. Such a component removes its own host in `DestroyRef.onDestroy`. Also, a static attribute that feeds an input (`role="menu"` on `<gw-popover>`) still lands on the host as a DOM attribute: bind it (`[role]="'menu'"`) when the host must not carry it.
- 2026-12-18: A `[value]` binding writes the DOM only when the bound value differs from the last *rendered* one. The search box set its signal to `'berlin'` on input and back to `''` on Escape before any render, so Angular saw `'' → ''` and left "berlin" in the box. Code that resets an input it binds (clear buttons, Escape) also writes `el.value` itself.
- 2026-12-19: A directive inside an `ng-template` resolves DI from where the template is *declared*, not where `ngTemplateOutlet` inserts it. Header cells from a shared `#cell` template declared outside their `cdkDropList` got no drop list, so CDK fell back to a free drag (no placeholder, no drop event) while every jsdom test passed. Keep `cdkDrag` markup inline inside its list; `ColumnDrag.spec.ts` checks each header's `dropContainer`.
- 2026-12-19: Chromium fires `blur`/`focusout` on a focused element that is removed from the DOM, and Angular removes a view's DOM *before* its listeners, so a handler runs for an element that is going away (`isConnected` is still true at that moment). React never sees these: it ignores events during its commit. The cell editor saved its draft when its row scrolled out of the virtual window; jsdom fires nothing on removal, so only an e2e caught it. Defer such commits a microtask and check `isConnected`.
- 2026-12-19: `scripts/core-drift.json` checks verbatim (`same`) files byte for byte: an Angular-only helper added to one (`components/layout.ts`) fails `check:drift`. Put Angular-only helpers in their own file (`components/rows.ts`).
- 2026-12-19: Tailwind v4 scans the directory it runs in as well as `@source`. `build:lib` ran it from the repo root, so `dist/datagrid/styles.css` shipped the docs app's classes (5.07 kB against React's 4.5 kB budget). It now runs inside `projects/datagrid`, as React's build runs inside its package; `buildOutput.spec.ts` checks for docs-only classes (it builds the names at run time, since the package's tests are scanned too).
- 2026-12-19: The Angular CLI looks for `angular.json` from its own install path as well as the working directory, so this repo's `ng new` refuses to run anywhere ("not available … inside a workspace"), even in the scratchpad. To try `ng add` through the real CLI, link `dist/datagrid` as `node_modules/@gridwise/angular` and run `ng generate @gridwise/angular:ng-add --project docs --dry-run` here (remove the link after). The workspace package's own manifest has no `./package.json` export, which the CLI needs; the built one has it.
- 2026-12-19: A provider in a wrapper component's template never reaches content projected into it: projected nodes take their injector from where they are *declared*. The docs' theme wrapper themed nothing until the `gwDataGridTheme` directive and the `ngComponentOutlet` sat in the same template. Also, any eager import from `@gridwise/angular` in the docs shell pulls the whole library into the initial bundle (1.10 MB); keep library imports in lazy chunks.
- 2026-12-19: Playwright e2e against zoneless Angular: a click's render lands on the next frame, so a key pressed right after it can reach the old UI (Escape before the menu opens, ArrowRight before the grid takes the focused cell). Twins wait for something the render shows (`toBeVisible`, the roving `tabindex="0"`) before the next key; never add a fixed timeout.
- 2026-12-19: The next-frame render is a product bug when the user's next keys depend on it: typing "Zoe" on a cell opened the editor with "Z" and the grid swallowed "oe" before the editor existed (React renders it inside the keydown). Before adding an e2e wait, ask whether a fast typist or a scanner would hit the same gap; `DataGrid.typeToEdit` now routes those keys into the draft.
- 2026-12-19: `@defer` is not free: wrapping one small component in `@defer (on immediate)` grew the docs initial bundle (580.69 → 583.99 kB), since the defer runtime outweighed the component.
- 2026-12-19: A master-detail grid with a few hundred rows stopped jsdom tests with NG0103 (infinite change detection) while Chromium was fine: jsdom measures every row at 0 px while the scroll area keeps the virtualizer's 600 px `initialRect`, so measured rows never settle. Chromium with the grid hidden renders no rows at all. Docs tests that mount such a grid stub `getBoundingClientRect` with a row height.
- 2026-12-19: `<ng-content>` inside `@if` doesn't make content lazy: projected components are created (and run `ngOnInit`) even while the slot is hidden. `LazyMount` takes an `<ng-template>` instead.
- 2026-12-19: The SSR twin "does not touch storage while rendering on the server" passed while the grid read storage on the server: it used `localStorageAdapter`, which returns null without `window`. Server tests of an I/O guard use a `vi.fn` adapter and assert it was never called; the config and views loads are now browser-only.
- 2026-12-19: The first publish (0.2.0) failed in CI only: pnpm 12 refuses a `publishConfig.directory` outside the package (`ERR_PNPM_INVALID_PUBLISH_DIRECTORY`), and nothing ran `pnpm publish` before the package went public. `pnpm release` now copies `dist/datagrid` into `projects/datagrid/dist` (`scripts/stage-publish.mjs`). Before a release change, dry-run it: `node scripts/stage-publish.mjs && cd projects/datagrid && pnpm publish --dry-run --no-git-checks`.
- 2026-12-21: Every CDK drag preview lost its background, padding and border, and only loose text moved over the grid. CDK 22 injects `.cdk-drag-preview { background: none; padding: 0; border: none; … }` in `@layer cdk-resets` when the first drag starts. That layer is declared after Tailwind's, so it outranks every utility on the preview's root element. Put the styled element *inside* the preview root. Note that CDK also sets `pointer-events: none !important` on the preview's descendants, so a hit test must switch that off (`previewLook` in `e2e/helpers.ts`). The old e2e only measured the preview's box, which a transparent preview passes.
- 2026-12-21: A Playwright config outside the repo root (`e2e/readme-assets.config.ts`) resolves `testDir` and `webServer.cwd` from its own folder, not from the working directory, so the spread base config served nothing ("cannot stat dist/docs/browser/index.html"). Set `testDir: '.'` and `webServer.cwd: '..'` in such configs.
- 2026-12-21: GitHub Pages serves an SPA's deep links through 404.html with status 404, so Google indexed only the home page. `pnpm build` writes `<slug>.html` per route (`scripts/seo-pages.mjs`), which Pages serves at `/<slug>` with 200 (`<slug>/index.html` would 301 to a trailing slash), and the deploy prerenders their content (`pnpm prerender`). A project site's robots.txt is ignored (only the host root's counts), so the sitemap is submitted in Search Console.
- 2026-12-21: Without hydration Angular clears the root element's prerendered HTML when it creates the root component. It isn't painted empty only if the first route and its content need nothing more to load: `main.ts` loads the page first, `MarkdownPage` renders a loaded page synchronously, and `loadOverview` returns the cached class, because Chromium resolves even a repeated `import()` of a loaded module in a later task (two blank frames on the home page). Sample painted frames with a `ResizeObserver` on a sentinel resized each frame (it runs after every rAF callback, right before paint); a rAF sampler runs before Angular's rAF-scheduled change detection and reports gaps that never paint. `withEnabledBlockingInitialNavigation` would also do it, but it hangs `TestBed` (nothing calls the bootstrap listener).
- 2026-12-21: The CLI's critical-CSS inlining (Beasties) inlines what the *empty* `index.html` uses and loads the full stylesheet with `media="print"`, so prerendered pages flashed unstyled. The docs production build sets `inlineCritical: false`.
- 2026-12-26: `<gw-data-grid>` is a box between the app's container and the grid's root, so a React size on the root alone doesn't reach the container: the root's `100%` was relative to an element that shrinks to its content in a flex row. The host takes percentages through `--dg-host-width`/`--dg-host-height`, applied by a `:where(gw-data-grid)` rule in `styles.css` so an app's class still wins. The default is `stretch` (with prefixed names), not `100%`: a margin on the host made `100%` overflow its container (`e2e/grid-size.spec.ts`).
- 2026-12-26: Playwright's headless Chromium hides scrollbars, so scrollbar-width bugs pass every test. `launchOptions` works only at the top level of a spec file, never in a `describe`; see `e2e/fit-scrollbars.spec.ts`.
- 2026-12-26: TanStack Pacer cancels pending calls on unmount. For a write that must not be lost, pass `onUnmount: (d) => d.flush()`.
