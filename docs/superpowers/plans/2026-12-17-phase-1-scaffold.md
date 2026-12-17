# Phase 1: scaffold + adapter spike — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A working Angular CLI workspace for `@gridwise/angular` (library, docs shell, repro template, e2e, CI, release tooling, drift check, parity inventory) plus a spike proving each TanStack Angular adapter and CDK drag-drop cover what `@gridwise/react` relies on.

**Architecture:** One Angular CLI workspace (`angular.json`) managed with pnpm. `projects/datagrid` is an ng-packagr library with three entry points; `projects/docs` and `projects/repro-template` are `@angular/build:application` apps that import the library from source through tsconfig `paths`. Pure modules are later copied from React and guarded by a drift check against React commit `ab7d19b`.

**Tech Stack:** Angular 22.3 (standalone, signals, zoneless), TypeScript ~6.0, ng-packagr 22, `@angular/build:unit-test` (Vitest 4, jsdom), `@testing-library/angular` 19.7, angular-eslint 22, Tailwind v4, Playwright 1.65.2, Changesets, size-limit, pnpm 12.28.0, Node 24.

**Spec:** `docs/superpowers/specs/2026-12-17-angular-port-design.md`

## Global Constraints

- React source is read only, from commit `ab7d19bcb3efa421c69c851327795efd0f2b1566` via `git -C ../react-gridwise show <commit>:<path>`; never modify `react-gridwise`.
- Package name `@gridwise/angular`, version `0.1.0`, `"private": true`, `license: MIT`, `repository.url: git+https://github.com/normanaranez/angular-gridwise.git`, `directory: projects/datagrid`, homepage `https://normanaranez.github.io/angular-gridwise/`, funding identical to React's.
- Peer deps: `@angular/core`, `@angular/common`, `@angular/cdk` `>=22.0.0`; optional peer `@tanstack/angular-query` `>=5.0.0`.
- Runtime deps: `@tanstack/angular-table` ^9.3.2, `@tanstack/angular-virtual` ^6.2.2, `@tanstack/angular-hotkeys` ^1.0.0, `@tanstack/angular-pacer` ^0.27.0, `write-excel-file` ^4.1.13.
- Entries: `.`, `./headless`, `./angular-query`, `./styles.css`. ESM only.
- Component selector prefix `gw`; standalone; `ChangeDetectionStrategy.OnPush`; no NgModules.
- TypeScript pinned `~6.0.0` (Angular 22 compiler requires `>=6.0 <6.1`).
- Playwright pinned exactly `1.65.2`, Docker image `mcr.microsoft.com/playwright:v1.65.2-noble`.
- Default branch `master`. Phase 1 bootstraps `master` directly (empty repo); later phases use `feat/*` branches and PRs.
- Commit messages: Conventional Commits; **no Claude attribution** (React CLAUDE.md rule 3 is copied into this repo).
- Warnings prefix `[angular-gridwise]`.

## Review Focus

1. **Library imported from a fresh app, not the workspace** — `pnpm pack` output installed into the repro template must build; a `paths`-only setup hides missing exports. Pinned by Task 2 Step 1 (`buildOutput.spec.ts` checks `dist/datagrid/package.json` exports) and Task 6 Step 4 (repro template builds against `dist`).
2. **Docs deployed under `/angular-gridwise/`** — deep links and assets must resolve under the base href, and a refresh on a sub-route must not 404. Pinned by Task 5 Step 1 (`docs-shell.spec.ts` loads `/getting-started` directly) and Task 7 (404.html fallback in `docs.yml`).
3. **Accidental publish** — `release.yml` runs `changeset publish` on every `master` push; the scaffold must not burn `0.1.0`. Pinned by Task 2 Step 1 (`packageManifest.spec.ts` asserts `private: true`).
4. **Hotkeys inside inputs and nested grids** — grid shortcuts must not fire while typing in an editor and must stay scoped to their grid element. Pinned by Task 4 (`hotkeys.contract.spec.ts` cases `ignoreInputs` and element scoping).
5. **Drift check passing vacuously** — a check with an empty manifest or a wrong React path must fail, not pass. Pinned by Task 3 Step 1 (`missing react commit fails`, `unlisted shared file fails`).

---

### Task 1: Workspace skeleton and repo docs

**Files:**
- Create (CLI): `angular.json`, `package.json`, `tsconfig.json`, `.editorconfig`, `.gitignore`, `projects/datagrid/**`, `projects/docs/**`, `projects/repro-template/**`, `eslint.config.js`
- Create: `pnpm-workspace.yaml`, `LICENSE`, `README.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `CONTRIBUTING.md`, `CLAUDE.md`
- Test: `projects/datagrid/tests/unit/smoke.spec.ts`

**Interfaces:**
- Produces: root scripts `lint`, `typecheck`, `test`, `build`, `dev`; projects named `datagrid`, `docs`, `repro-template` in `angular.json`.

- [ ] **Step 1: Generate the workspace into the existing folder**

```bash
cd /home/cody/Development/Personal/gridwise
npx -y @angular/cli@22 new angular-gridwise --directory angular-gridwise --create-application=false --package-manager=pnpm --skip-git --defaults
cd angular-gridwise
pnpm ng generate library datagrid --prefix gw
pnpm ng generate application docs --routing --style=css --ssr=false --prefix gw
pnpm ng generate application repro-template --routing=false --style=css --ssr=false --prefix app
pnpm ng add angular-eslint --skip-confirmation
```

Then: `pnpm-workspace.yaml` lists `projects/datagrid` (needed by Changesets); set `packageManager: pnpm@12.28.0`, `engines.node >=20`, `typescript ~6.0.0`. Library `package.json` gets the name/version/private/metadata/peers/deps from Global Constraints. Keep the docs `docs` folder (`docs/superpowers`) untouched.

- [ ] **Step 2: Root scripts in `package.json`**

`dev`: `ng serve docs`; `build`: `pnpm build:lib && ng build docs`; `build:lib`: `ng build datagrid && tailwindcss -i projects/datagrid/src/styles.css -o dist/datagrid/styles.css --minify`; `typecheck`: `tsc -p projects/datagrid/tsconfig.lib.json --noEmit && tsc -p projects/docs/tsconfig.app.json --noEmit && tsc -p projects/repro-template/tsconfig.app.json --noEmit`; `test`: `ng test datagrid --watch=false && ng test docs --watch=false`; `lint`: `ng lint`. Library and docs test builders use `@angular/build:unit-test` with `runner: vitest`, `environment: jsdom`; library specs live under `projects/datagrid/tests/**/*.spec.ts` (set `include`). Docs `tsconfig` `paths`: `@gridwise/angular` → `projects/datagrid/src/public-api.ts`, `@gridwise/angular/headless` → `projects/datagrid/headless/src/public-api.ts`, `@gridwise/angular/angular-query` → `projects/datagrid/angular-query/src/public-api.ts`.

- [ ] **Step 3: Write the smoke test**

```ts
// projects/datagrid/tests/unit/smoke.spec.ts
import { GRIDWISE_VERSION } from '../../src/public-api';
it('exposes the package version', () => {
  expect(GRIDWISE_VERSION).toBe('0.1.0');
});
```

- [ ] **Step 4: Run it, watch it fail** — `pnpm ng test datagrid --watch=false` → FAIL, `GRIDWISE_VERSION` not exported.

- [ ] **Step 5: Implement** `export const GRIDWISE_VERSION = '0.1.0';` in `projects/datagrid/src/lib/version.ts`, re-exported from `src/public-api.ts`; delete the CLI's generated sample component/spec.

- [ ] **Step 6: Repo docs.** Copy `LICENSE`, `CODE_OF_CONDUCT.md`, `SECURITY.md` from React (repo name and package name substituted). Write `CLAUDE.md` from React's: same sections, rules 1–8 and testing/code conventions translated to Angular (signals, `OnPush`, `inject*` functions, `@testing-library/angular`, `ng test`, angular-eslint, `pnpm test:e2e:docker`); keep only Lessons learned entries about framework-free behaviour (TanStack grouping keys, cursors, config `SCHEMA`, CSS/Playwright) and add a pointer to `docs/DECISIONS.md`. `CONTRIBUTING.md` and `README.md` adapted the same way (README: "Angular port in progress", install snippet `ng add @gridwise/angular`).

- [ ] **Step 7: Verify** — `pnpm lint && pnpm typecheck && pnpm test && pnpm ng build docs` all exit 0; the smoke test passes.

- [ ] **Step 8: Commit** — `git add -A && git commit -m "chore: scaffold the Angular CLI workspace"`

---

### Task 2: Library entry points, styles, build-output and manifest tests, size budgets

**Files:**
- Create: `projects/datagrid/headless/{ng-package.json,src/public-api.ts}`, `projects/datagrid/angular-query/{ng-package.json,src/public-api.ts}`, `projects/datagrid/src/styles.css`, `projects/datagrid/.size-limit.json`
- Modify: `projects/datagrid/ng-package.json`, `projects/datagrid/package.json`
- Test: `projects/datagrid/tests/unit/packageManifest.spec.ts`, `projects/datagrid/tests/unit/buildOutput.spec.ts`

**Interfaces:**
- Consumes: Task 1 workspace.
- Produces: `dist/datagrid/` publishable package with `fesm2022/gridwise-angular.mjs`, `…-headless.mjs`, `…-angular-query.mjs`, `styles.css`; `pnpm size` script.

- [ ] **Step 1: Write the failing tests**

```ts
// packageManifest.spec.ts — reads projects/datagrid/package.json
it('stays private until 0.1.0 is released on request', () => expect(pkg.private).toBe(true));
it('is @gridwise/angular 0.1.0, MIT, ESM', () => {
  expect([pkg.name, pkg.version, pkg.license, pkg.type]).toEqual(['@gridwise/angular', '0.1.0', 'MIT', 'module']);
});
it('peers on Angular 22+ and optionally angular-query', () => {
  expect(pkg.peerDependencies).toMatchObject({ '@angular/core': '>=22.0.0', '@angular/common': '>=22.0.0', '@angular/cdk': '>=22.0.0', '@tanstack/angular-query': '>=5.0.0' });
  expect(pkg.peerDependenciesMeta['@tanstack/angular-query'].optional).toBe(true);
});
it('publishes from dist', () => expect(pkg.publishConfig.directory).toBe('../../dist/datagrid'));
it('marks CSS as the only side effect', () => expect(pkg.sideEffects).toEqual(['**/*.css']));

// buildOutput.spec.ts — skipped with a clear message when dist/datagrid is missing locally; CI builds first
it('exports ., ./headless, ./angular-query and ./styles.css', () => {
  expect(Object.keys(dist.exports)).toEqual(expect.arrayContaining(['.', './headless', './angular-query', './styles.css', './package.json']));
});
it('ships the compiled styles', () => expect(readFileSync('dist/datagrid/styles.css', 'utf8')).toContain('--dg-'));
it('headless bundle does not import the angular-query adapter', () => {
  expect(readFileSync('dist/datagrid/fesm2022/gridwise-angular-headless.mjs', 'utf8')).not.toContain('@tanstack/angular-query');
});
```

- [ ] **Step 2: Run them, watch them fail** — `pnpm ng test datagrid --watch=false` → FAIL (no `publishConfig`, no secondary entries).

- [ ] **Step 3: Implement.** Secondary entry points via ng-packagr (`ng-package.json` `{ "lib": { "entryFile": "src/public-api.ts" } }`), each exporting `GRIDWISE_VERSION` for now. `styles.css` copied verbatim from React `packages/datagrid/src/styles.css` (adjust only its `@source` path to `./**/*.{ts,html}`). Main `ng-package.json`: `"assets": []`, `allowedNonPeerDependencies` for the runtime deps. `exports["./styles.css"]` added to the dist package via ng-packagr's `package.json` `exports` merge. `.size-limit.json` with React's three budget names, paths `dist/datagrid/fesm2022/gridwise-angular.mjs` / `…-headless.mjs` / `dist/datagrid/styles.css`, `ignore` `@angular/*`, `@tanstack/angular-query`, and placeholder limits 128 kB / 46 kB / 4.5 kB (re-measured in Phase 4).

- [ ] **Step 4: Verify** — `pnpm build:lib && pnpm ng test datagrid --watch=false && pnpm --filter @gridwise/angular size` pass.

- [ ] **Step 5: Commit** — `feat(build): add the headless and angular-query entries and package styles`

---

### Task 3: React drift check

**Files:**
- Create: `scripts/check-core-drift.mjs`, `scripts/core-drift.json`, `scripts/drift/` (patch dir, `.gitkeep`)
- Test: `scripts/check-core-drift.test.mjs` (run with `node --test`)

**Interfaces:**
- Produces: `pnpm check:drift` (exit 0 = in sync). Manifest shape:

```json
{ "react": "ab7d19bcb3efa421c69c851327795efd0f2b1566",
  "map": { "src/": "projects/datagrid/src/lib/", "tests/": "projects/datagrid/tests/" },
  "same": [], "patch": [], "exempt": {} }
```

`same`: files identical to React's after import substitutions (`@tanstack/react-*` → `@tanstack/angular-*`, `.test.ts` → `.spec.ts`); `patch`: differ only by `scripts/drift/<path>.patch`; `exempt`: `{ "<react path>": "<reason>" }` for files rewritten for Angular. Every React file under `packages/datagrid/{src,tests}` must be in exactly one list. `REACT_DIR` env overrides `../react-gridwise`; `--write` regenerates patches.

- [ ] **Step 1: Write the failing tests** (each builds throwaway git repos in `os.tmpdir()`):
  - `identical copied file passes`
  - `changed copied file fails and names the file`
  - `patched file passes when the patch reproduces it`
  - `missing react commit fails` (exit ≠ 0, message contains the commit)
  - `unlisted shared file fails` (React file in neither list → names it)
  - `react working-tree edits are ignored` (only the pinned commit is read)

- [ ] **Step 2: Run, watch them fail** — `node --test scripts/` → FAIL, script missing.

- [ ] **Step 3: Implement** `check-core-drift.mjs`: `git show <commit>:packages/datagrid/<path>` with a clean git env (`GIT_CONFIG_GLOBAL=/dev/null`, `GIT_CONFIG_NOSYSTEM=1`); diff via `git diff --no-index`; non-zero exit listing every problem. Phase 1 manifest: all React files `exempt` with reason `"not ported yet (Phase N)"`, N from spec §6 (pure modules → 2, `core/useDataGrid` and hooks → 3, components → 4).

- [ ] **Step 4: Verify** — `node --test scripts/` passes; `pnpm check:drift` exits 0 against `../react-gridwise`.

- [ ] **Step 5: Commit** — `chore: add the React drift check`

---

### Task 4: Adapter spike (contract tests)

**Files:**
- Create: `projects/datagrid/tests/contracts/{table,virtual,hotkeys,pacer}.contract.spec.ts`, `projects/docs/src/app/spike/cdk-drag.ts` (throwaway route `/__spike/drag`), `e2e/spike-cdk-drag.spec.ts`
- Create: `docs/DECISIONS.md`
- Modify: `projects/datagrid/package.json` (install the five runtime deps + `@angular/cdk`)

**Interfaces:**
- Produces: `docs/DECISIONS.md` with a **Spike** table: gate, result (GO / GO with bridge / NO-GO), evidence (test file + mutation that fails it). Later phases rely on the bridges named there.

Every contract test is mutation-checked: change the one option it depends on, see it fail, revert; record the mutation in DECISIONS.

- [ ] **Step 1: `table.contract.spec.ts`** — `injectTable` with a signal `data`: (a) `getRowModel().rows.length` follows `data.set([...])`; (b) grouping keys `null` as `"null"` (pins React lesson 2026-12-10); (c) `autoResetExpanded: false` keeps expanded rows when data changes; (d) a custom feature added after `rowExpandingFeature` wraps `row.toggleExpanded` (React's `serverGroupExpandingFeature` pattern).
- [ ] **Step 2: `virtual.contract.spec.ts`** — `injectVirtualizer` in a host component (jsdom with stubbed `getBoundingClientRect`/`ResizeObserver`): `getVirtualItems()` count respects `overscan`; `measureElement` changes total size (dynamic row height); `scrollToIndex(n, { align: 'end' })` honours `scrollPaddingEnd`.
- [ ] **Step 3: `hotkeys.contract.spec.ts`** — on an element target: fires on `Mod+Z`; `{ ctrlKey: true, metaKey: true }` does **not** fire `Mod+Z` (exact modifiers); does not fire when the event target is an `<input>` (`ignoreInputs`); a binding on grid A ignores keys targeted at grid B; handler sees `event.target`; unregisters on destroy; `Shift+/` fires; `formatForDisplay('Mod+Z')` equals React's string for the same platform.
- [ ] **Step 4: `pacer.contract.spec.ts`** (fake timers) — throttle 16 ms leading+trailing over calls a,b,c → executes `a` then `c`; debounce 300 ms over a,b → executes `b`; pending call cancelled on destroy. Record the Angular API used (e.g. `injectDebouncedCallback` or `injectDebouncer(...).maybeExecute`).
- [ ] **Step 5: CDK drag e2e** (`pnpm test:e2e:docker e2e/spike-cdk-drag.spec.ts`, needs Task 6's Playwright config — run this step after Task 6 if executing in order): horizontal `cdkDropList` of 4 headers with `cdkDragStartDelay`-free `cdkDragLockAxis="x"` and a 6 px threshold (`cdkDragDragStartThreshold` or `DragDropConfig.dragStartThreshold: 6`): 5 px move does not start a drag; pointer reorder works; keyboard reorder works (record CDK's keyboard story; if CDK has none, record the bridge: a keyboard handler calling `moveItemInArray`); dragging into a connected second list (group panel) emits `cdkDropListDropped` with the source item; drop position between rows is computable from `event.currentIndex` (row drop slots).
- [ ] **Step 6: Write `docs/DECISIONS.md`** — Dependencies table (spec §5.2), Tooling (TS ~6.0 reason, Playwright pin), Spike table with results. Any NO-GO: stop and report to the user before Phase 2.
- [ ] **Step 7: Verify** — `pnpm test` green; the e2e spike green in Docker 3 runs in a row; each recorded mutation fails its test.
- [ ] **Step 8: Commit** — `test(contracts): pin the TanStack Angular adapters and CDK drag-drop`; delete the spike route and its e2e in the same commit if they are not needed as regression tests (keep a note in DECISIONS).

---

### Task 5: Docs site shell

**Files:**
- Create: `projects/docs/src/app/{app.ts,app.routes.ts,nav.ts}`, `projects/docs/src/app/site/{site-header.ts,site-footer.ts,theme-toggle.ts,brand-logo.ts,icons.ts,sponsor-button.ts}`, `projects/docs/src/app/layout/{doc-layout.ts,toc.ts}`, `projects/docs/src/app/markdown/{markdown-page.ts,split-examples.ts}`, `projects/docs/src/app/examples/{example.ts,registry.ts}`, `projects/docs/src/app/settings/docs-settings.ts`, `projects/docs/src/pages/getting-started.md`, `projects/docs/src/styles/tokens.css`, `projects/docs/src/styles.css`, `projects/docs/public/**` (brand assets)
- Test: `projects/docs/src/app/markdown/split-examples.spec.ts`, `projects/docs/src/app/layout/doc-layout.spec.ts`, `e2e/docs-shell.spec.ts`

**Interfaces:**
- Produces:
  - `nav: NavSection[]` — copied from React `apps/docs/src/nav.ts` verbatim (same slugs, titles, keywords).
  - `splitExamples(md: string): Array<{ kind: 'md'; text: string } | { kind: 'example'; name: string }>` — splits on `<gw-example name="X"></gw-example>` markers.
  - `EXAMPLES: Record<string, () => Promise<Type<unknown>>>` in `registry.ts` (lazy imports; empty except a `Hello` placeholder in Phase 1).
  - `DocsSettings` service: `colorMode: WritableSignal<'light' | 'dark'>`, persisted to `localStorage` key React uses.
  - Route per nav slug; pages whose `.md` doesn't exist yet are not routed and not linked (`hasPage(slug)`).

- [ ] **Step 1: Write failing tests**
  - `split-examples.spec.ts`: `'returns one markdown chunk when there are no markers'`; `'splits around an example marker'` (`'a\n<gw-example name="Basic"></gw-example>\nb'` → `[md 'a\n', example 'Basic', md '\nb']`); `'ignores markers inside fenced code'`.
  - `doc-layout.spec.ts` (Testing Library): renders the sidebar with only routed pages; the table of contents lists the page's `h2`/`h3` ids; theme toggle flips `html.dark` and persists.
  - `e2e/docs-shell.spec.ts`: direct load of `/getting-started` shows its `h1`; header version text equals `projects/datagrid/package.json` version; axe scan of the page has no violations (reduced motion).
- [ ] **Step 2: Run, watch them fail.**
- [ ] **Step 3: Implement.** Port React's `SiteHeader`, `SiteFooter`, `ThemeToggle`, `BrandLogo`, `Icons`, `SponsorButton`, `DocLayout` markup and Tailwind classes 1:1 as standalone OnPush components; brand links from React `brand/links.ts` with the repo name changed. Markdown via `ngx-markdown` (`provideMarkdown()`, Shiki not required — use ngx-markdown's Prism with light/dark themes; record in DECISIONS). `getting-started.md` ported from React's MDX, Angular install (`ng add @gridwise/angular`) and code samples. `__LIB_VERSION__` via `angular.json` `define`. Base href from `DOCS_BASE` (`ng build docs --base-href "$DOCS_BASE"`). Fonts: same `@fontsource-variable/*` packages.
- [ ] **Step 4: Verify** — `pnpm ng test docs --watch=false` green; `pnpm dev` renders header/sidebar/page/toc at http://localhost:4200 in light and dark (look at it).
- [ ] **Step 5: Commit** — `docs: add the docs site shell and getting started page`

---

### Task 6: Repro template, Playwright and e2e harness

**Files:**
- Create: `playwright.config.ts`, `e2e/helpers.ts`, `projects/repro-template/README.md`, `projects/repro-template/src/app/app.ts`
- Modify: root `package.json` (`test:e2e`, `test:e2e:docker`, devDeps `@playwright/test@1.65.2`, `@axe-core/playwright`, `axe-core`)
- Test: `e2e/repro-template.spec.ts`

**Interfaces:**
- Produces: `pnpm test:e2e:docker [spec…]` identical to React's script (same image, same pnpm bootstrap); Playwright `webServer` builds docs and serves `dist/docs/browser` on port 5199 (`npx serve -s` or `http-server` with SPA fallback).

- [ ] **Step 1: Copy React's `playwright.config.ts`**, changing only `webServer.command` to `pnpm build && npx -y serve@14 -s dist/docs/browser -l 5199`.
- [ ] **Step 2: Failing test** `e2e/repro-template.spec.ts`: skip-free check that `dist/repro-template/browser/index.html` exists after `pnpm ng build repro-template` (run via `test.beforeAll` exec) and contains `<app-root`.
- [ ] **Step 3: Repro template app**: one component importing `GRIDWISE_VERSION` from `@gridwise/angular`, resolved from **`dist/datagrid`** (its tsconfig `paths` points at `dist/datagrid`, not source); README mirrors React's repro README (StackBlitz link to `projects/repro-template`).
- [ ] **Step 4: Verify** — `pnpm build:lib && pnpm ng build repro-template` exit 0; `pnpm test:e2e:docker` green (docs-shell + repro-template + spike).
- [ ] **Step 5: Commit** — `test(e2e): add Playwright, the Docker runner and the repro template`

---

### Task 7: CI, docs deploy, release, GitHub metadata

**Files:**
- Create: `.github/workflows/{ci.yml,docs.yml,release.yml,labels.yml,needs-repro.yml}`, `.github/{FUNDING.yml,PULL_REQUEST_TEMPLATE.md,labels.yml}`, `.github/ISSUE_TEMPLATE/{bug_report.yml,config.yml,feature_request.yml}`, `.changeset/{config.json,README.md}`
- Test: `projects/datagrid/tests/unit/workflows.spec.ts`

- [ ] **Step 1: Failing test** `workflows.spec.ts` (parses YAML with `yaml`): `'ci builds the library before running tests'` (index of `pnpm build` < index of `pnpm test` in `ci.yml` and `release.yml`); `'ci runs the drift check'` (a step runs `pnpm check:drift` after checking out `normanaranez/react-gridwise` at the `react` commit from `scripts/core-drift.json` into `../react-gridwise`); `'docs deploy adds the SPA 404 fallback'` (`cp dist/docs/browser/index.html dist/docs/browser/404.html`); `'label colours are quoted strings'` in `.github/labels.yml`.
- [ ] **Step 2: Run, watch it fail.**
- [ ] **Step 3: Implement** by adapting React's files: same actions and versions; `ci.yml` steps `install → lint → typecheck → build → test → size → check:drift → node --test scripts/`, e2e job in the Playwright container; `docs.yml` paths `projects/**`, `DOCS_BASE: /${{ github.event.repository.name }}/`, upload `dist/docs/browser`; `release.yml` = React's with `pnpm build` before `pnpm test`; `.changeset/config.json` = React's with repo `normanaranez/angular-gridwise` and ignore `["docs", "repro-template"]`. Root scripts `changeset`, `version-packages`, `release: pnpm build && changeset publish`. Issue templates mention Angular version instead of React.
- [ ] **Step 4: Verify** — `pnpm ng test datagrid --watch=false` green; `actionlint` (via `npx -y actionlint` or Docker `rhysd/actionlint`) clean.
- [ ] **Step 5: Commit** — `ci: add CI, docs deploy, release and repo metadata`

---

### Task 8: Feature parity inventory, push

**Files:**
- Create: `docs/FEATURE_PARITY.md`

- [ ] **Step 1: Write `FEATURE_PARITY.md`** from React at `ab7d19b`: scope table (source lines/files, 812 tests in 56 files, 22 e2e specs, 61 examples, 85 props, 30 ref methods + `views`, locale keys counted from `GridLocale`, 4 entries); one row per export, prop (→ Angular input/output/template per spec §5.3), ref method, locale key group, test file (→ Angular spec path), e2e spec, example and docs page, each `☐ todo` with its phase. Status legend as React-port convention: `☐ todo · ◐ in progress · ☑ done + tested · ⚠ needs decision`.
- [ ] **Step 2: Verify the definition of done** — `pnpm lint && pnpm typecheck && pnpm build && pnpm test && pnpm --filter @gridwise/angular size && pnpm check:drift && node --test scripts/ && pnpm test:e2e:docker` all green, output read.
- [ ] **Step 3: Commit** — `docs: add the feature parity inventory`
- [ ] **Step 4: Push** (the user supplied these commands):

```bash
git remote add origin https://github.com/normanaranez/angular-gridwise.git
git branch -M master
git push -u origin master
```

Then watch the CI run (`gh run watch`) and fix until green; the Docs workflow needs GitHub Pages source set to "GitHub Actions" (tell the user if it isn't).
