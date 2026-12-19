# Phase 5c: Landing Page, Playground and the Last Docs Specs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port React's home page (`index.mdx` → `<Overview/>`), the playground page, their six examples, `InstallTabs`, and the six remaining Playwright specs, so every docs row in `docs/FEATURE_PARITY.md` is done.

**Architecture:** The site root `''` becomes a lazy route to `overview/overview.ts` (layout `full`, already in `nav.ts`), so the grid library stays out of the initial bundle. Each React landing component becomes a standalone OnPush component in `projects/docs/src/app/overview/`; `Reveal` becomes a directive and `LazyMount` a component with a `<ng-content>` inside `@if`. Live grids theme themselves with `gwDataGridTheme` in their own template (projected content can't see a wrapper's providers, CLAUDE.md 2026-12-19). `overview.css` is copied verbatim and imported from `styles.css`. Custom cells use `flexRenderComponent` + `injectFlexRenderContext` from `@tanstack/angular-table`.

**Tech Stack:** Angular 22 (zoneless, signals), `@gridwise/angular`, `@tanstack/angular-table` flexRender, Tailwind v4, Vitest + Testing Library, Playwright in Docker.

**Spec:** `docs/superpowers/specs/2026-12-17-angular-port-design.md` (Phase 5: docs pages, examples, Playwright specs). React source at pin `ab7d19bcb3efa421c69c851327795efd0f2b1566`: `apps/docs/src/components/{landing,overview}/*`, `components/InstallTabs.tsx`, `examples/{KitchenSink,KitchenSinkServer,Playground,QuickStart,TourCustom,TourTree}.tsx`, `pages/{index,playground}.mdx`, `e2e/{brand,header,install,landing,overview,visual}.spec.ts`.

## Global Constraints

- Copy text, numbers, labels and ARIA names verbatim from React, except: "React" → "Angular" where it names the framework (hero headline "The fast, flexible Angular data grid", "Angular Query support"), package `@gridwise/angular`, repo `normanaranez/angular-gridwise`.
- Every e2e twin keeps React's test names and assertions; differences are only the deploy path (`page.goto('')`, relative) and waits for a rendered state (CLAUDE.md 2026-12-19).
- No library change unless a ported test finds a product bug (then: failing test first, changeset).
- Library imports only in lazy chunks; `pnpm build` initial-bundle warning raised only by the size rule (overage rounded up + 1 kB).
- No new public API.

## Review Focus

1. Reduced motion: `Reveal` must show content immediately, and `KeyCaps` and the price flash must not animate, under `prefers-reduced-motion: reduce` (axe runs with it).
2. No `IntersectionObserver` (SSR, jsdom): `LazyMount` and `Reveal` render their content at once.
3. Leaving the home page stops `LiveMarket`'s interval and rAF loop (no ticking in the background after navigating away).
4. The install-tab choice is shared live between two `InstallTabs` on one page and across pages (`docs:pm` + `docs:pm-change`), and survives `localStorage` throwing.
5. Narrow viewports (390px): nothing overflows sideways (the landing spec checks 4 widths).

---

### Task 1: InstallTabs and the install spec

**Files:**
- Create: `projects/docs/src/app/site/install-tabs.ts`, `projects/docs/src/app/site/install-tabs.spec.ts`, `e2e/install.spec.ts`
- Modify: `projects/docs/src/pages/getting-started.md` (replace the manual `pnpm add` code block with `<gw-install-tabs>`), the markdown renderer's component allow-list if one exists

**Interfaces:** Produces `InstallTabs` (`gw-install-tabs`, input `pkg`, default `` `${NPM_PACKAGE} @angular/cdk` ``, since `@angular/cdk` is a peer that Yarn doesn't install) used by Task 2's Hero.

- [ ] Unit tests (`install-tabs.spec.ts`): `'shows npm, pnpm, yarn and bun and the npm command first'`, `'clicking a tab shows its command and remembers it'` (localStorage `docs:pm`), `'arrow keys, Home and End move between tabs'`, `'two instances stay in step'`, `'a throwing localStorage falls back to npm'`. Watch them fail.
- [ ] Implement as React's `InstallTabs` (same classes, ids from a counter, `aria-live` copy label, `navigator.clipboard`).
- [ ] Put it on Getting Started where React has `<InstallTabs />`; keep `ng add` as the first block.
- [ ] Port `e2e/install.spec.ts` (PKG = the command's package text); docs tests + the spec in Docker pass.
- [ ] Commit `feat(docs): install tabs`.

### Task 2: Overview shell, hero and live market

**Files:**
- Create: `projects/docs/src/app/overview/{overview.ts,reveal.ts,lazy-mount.ts,hero.ts,live-market.ts,market.ts,overview.spec.ts}`, `projects/docs/src/styles/overview.css` (verbatim)
- Modify: `app.routes.ts` (`''` → `loadComponent` overview, drop the redirect), `styles.css` (`@import './styles/overview.css'`), `e2e/docs-shell.spec.ts` (the "site root opens Getting Started" test now checks the home page), `pages.ts`/`nav.ts` only if the `''` entry needs it

**Interfaces:** Produces `Reveal` directive (`[gwReveal]`, input `revealDelay`), `LazyMount` (`gw-lazy-mount`, inputs `height`, `label`), `createQuotes`/`tick`/`CELLS_PER_CHANGE` from `market.ts` (verbatim).

- [ ] Tests: `'the home page shows the hero headline and both calls to action'`, `'LazyMount shows a labelled skeleton until it is near the viewport'` (stub IntersectionObserver), `'LazyMount renders at once without IntersectionObserver'`, `'Reveal shows content at once without IntersectionObserver'`, `'LiveMarket stops ticking when destroyed'` (spy on clearInterval/cancelAnimationFrame). Watch them fail.
- [ ] Implement; LiveMarket's cells: `FlashCell`, `ChangeCell`, `PctCell`, `SparklineCell`, `SymbolCell` components via `flexRenderComponent`; the flash runs in an effect keyed on the row's `at` and skips the first run.
- [ ] Commit `feat(docs): overview hero and live market`.

### Task 3: Bento, mini demos, performance showcase, code to result

**Files:** Create `overview/{bento.ts,mini-demos.ts,perf-showcase.ts,code-to-result.ts}`, `examples/quick-start.ts` (+ registry entry `QuickStart`).

- [ ] Tests: `'the perf showcase loads 10K rows and reports a render time'`, `'the code panel shows the QuickStart source'`. Watch fail, implement, pass.
- [ ] Bento sizes: the measured `pnpm size` numbers of this repo (all features, headless, stylesheet), not React's; the caption says "Angular excluded".
- [ ] Commit `feat(docs): bento, perf showcase and code-to-result`.

### Task 4: Styled showcase, comparison, features, sponsors, community

**Files:** Create `overview/{styled-showcase.ts,comparison.ts,sponsors.ts,community.ts}`, `brand/sponsors.ts` (verbatim).

- [ ] Tests: `'the comparison table marks master-detail and cell editing as included'`, `'the sponsors section lists three tiers inviting sponsors'`. Watch fail, implement, pass.
- [ ] Comparison: drop the MUI X column and its sources (React-only product); AG Grid source links use `/angular-data-grid/`; caption "…other Angular data grids"; issue link to the Angular repo.
- [ ] Commit `feat(docs): showcase, comparison, sponsors and community`.

### Task 5: Feature tour and its examples

**Files:** Create `overview/feature-tour.ts`, `examples/{kitchen-sink.ts,kitchen-sink-server.ts,tour-custom.ts,tour-tree.ts}` (+ registry entries).

- [ ] Tests: `'the tour opens on Everything and switches tabs with the arrow keys'` (only one tabpanel), plus each new example in `examples-smoke` (already covers every registry entry). Watch fail, implement, pass.
- [ ] Commit `feat(docs): feature tour`.

### Task 6: Playground page

**Files:** Create `examples/playground.ts` (+ registry), `pages/playground.md`; modify `pages.ts`.

- [ ] Test: `'toggling an option updates the generated code'` (Angular template code, not JSX). Watch fail, implement, pass.
- [ ] Commit `feat(docs): playground`.

### Task 7: The remaining e2e specs and records

**Files:** Create `e2e/{landing,overview,header,brand,visual}.spec.ts` (+ snapshots recorded in Docker); modify `e2e/a11y.spec.ts` (lift the `/` fixme), `docs/FEATURE_PARITY.md`, `docs/DECISIONS.md`, `angular.json` (budget by the size rule), `CLAUDE.md` lessons.

- [ ] Port each spec; run the whole `pnpm test:e2e:docker`; record the visual baselines with `--update-snapshots=all` and look at them.
- [ ] Definition of done: `pnpm lint && pnpm typecheck && pnpm build && pnpm test && pnpm size && pnpm check:drift` and the full e2e run.
- [ ] Commit `test(e2e): landing, overview, header, brand and visual specs`.
