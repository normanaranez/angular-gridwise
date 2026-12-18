<!-- Thanks for contributing! Please read CONTRIBUTING.md before opening a PR. -->

## What & why

<!-- What does this PR change, and why? Link the issue/discussion: "Fixes #123". -->

## How to test

<!-- Steps a reviewer can follow, or the tests that cover it. Screenshots/recordings for UI changes. -->

## Checklist

- [ ] Tests added or updated (`pnpm test`; Playwright for interaction/a11y changes)
- [ ] `pnpm lint && pnpm typecheck` pass locally
- [ ] Parity with `@gridwise/react` kept, or the difference recorded in `docs/FEATURE_PARITY.md` / `docs/DECISIONS.md`
- [ ] Docs updated (`projects/docs`) for user-facing changes
- [ ] Changeset added (`pnpm changeset`) — or not needed (docs/tests/tooling only)
- [ ] No public API change (inputs, outputs, templates, exports, CSS variables, `GridConfig` shape) — or it was agreed in a linked issue/discussion first
- [ ] Keyboard and screen-reader behaviour checked for UI changes
