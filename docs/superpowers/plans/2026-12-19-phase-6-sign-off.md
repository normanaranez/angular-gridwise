# Phase 6: Parity Sign-off Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Close the port: the non-blocking visual-parity report the spec promises (§5.4), a parity record that matches what is built and tested, and a fresh-reviewer pass over the whole port.

**Architecture:** `scripts/visual-parity.mjs` reads React's baselines at the pinned commit (`git show`, like `check-core-drift.mjs`) and compares each with Angular's using `pngjs` + `pixelmatch` over the area both images share; it prints a Markdown table (and appends it to `$GITHUB_STEP_SUMMARY` in CI) and never fails the build. `docs/FEATURE_PARITY.md` statuses are updated only where a test proves the row.

**Tech Stack:** Node 24 `node:test`, `pngjs`, `pixelmatch` (root devDependencies only, not shipped).

**Spec:** `docs/superpowers/specs/2026-12-17-angular-port-design.md` (§5.4 "Visual baselines", §6 phase 6)

## Global Constraints

- The report is non-blocking: it exits 0 whatever the differences; only a missing React baseline or unreadable image is an error row.
- React is read only at the pin in `scripts/core-drift.json` (`react`), from `REACT_DIR` (default `../react-gridwise`).
- A parity row becomes ☑ only when its Angular twin exists and a named test exercises it.
- No public API change. No release step: the release is its own PR (#12).

## Review Focus

- Images of different sizes (React's Theming section is 224 px wider): compare the shared top-left area and report both sizes, never throw.
- A React baseline missing at the pin: an error row, the other rows still print.
- `$GITHUB_STEP_SUMMARY` unset locally: print to stdout only.
- A parity row marked ☑ whose input has no test that binds it.

---

### Task 1: visual-parity report

**Files:** Create `scripts/visual-parity.mjs`, `scripts/visual-parity.test.mjs`; modify `package.json` (script `report:visual-parity`, devDependencies `pngjs`, `pixelmatch`), `.github/workflows/ci.yml` (drift job step, `continue-on-error: true`).

**Interfaces:** Produces `compareImages(a: Buffer, b: Buffer) => { a: {width,height}, b: {width,height}, width, height, diffPixels, diffRatio }` and `renderReport(rows) => string`.

- [ ] Tests: identical images → `diffRatio` 0; one changed pixel in 2×2 → 0.25; 3×2 vs 2×2 compares 2×2 and reports both sizes; `renderReport` prints a row per snapshot with the ratio as a percentage to 2 decimals and an error row for a missing baseline.
- [ ] Run `node --test scripts/visual-parity.test.mjs` → FAIL (module missing). Implement. → PASS.
- [ ] Run the report locally; read it; record the results in `docs/FEATURE_PARITY.md` (Playwright `visual.spec` row) and `docs/DECISIONS.md`.
- [ ] Commit `feat(scripts): visual-parity report against React's baselines`.

### Task 2: parity record sweep

**Files:** Modify `docs/FEATURE_PARITY.md`.

- [ ] For every ☐/◐ row, find the test that proves it (an input bound in a spec under `projects/datagrid/tests/`, an example/page that exists) and set ☑ with the twin named; leave a row open, with why, where no test proves it.
- [ ] Update the summary table counts (library source, exports, props, locale keys, Vitest files, Playwright, examples, pages).
- [ ] Commit `docs(parity): sign-off sweep`.

### Task 3: whole-port review

- [ ] Fresh reviewer (most capable model) over the port against the spec and `FEATURE_PARITY.md`; fix Critical/Important with a failing test each; Minor to the ledger and the final message.
