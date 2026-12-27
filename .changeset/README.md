# Changesets

This folder is managed by [Changesets](https://github.com/changesets/changesets).
Every pull request that changes the published behaviour of `@gridwise/angular`
should include a changeset describing the change for the changelog.

## Adding a changeset

```sh
pnpm changeset
```

Pick the package(s), choose a bump type and write a short, user-facing summary.
A Markdown file is created in this folder; commit it with your change.

| Bump    | Use it for                                                          |
| ------- | ------------------------------------------------------------------- |
| `patch` | Bug fixes and internal changes with no API impact                   |
| `minor` | New, backwards-compatible features (new inputs, exports, themes...)  |
| `major` | Breaking changes to the public API, CSS variables or default styles |

While the package is on `0.x`, breaking changes are released as `minor`.

Docs-only, test-only or tooling-only changes don't need a changeset. The `docs`
app and `projects/repro-template` are Angular CLI projects, not packages, so
Changesets never sees them.

## Releasing

On every push to `master` the [release workflow](../.github/workflows/release.yml)
either updates the "Version Packages" pull request (`pnpm version-packages`) or,
once that PR is merged, publishes to npm with provenance (`pnpm release`). If the
repository doesn't let GitHub Actions open pull requests, the workflow still
pushes the `changeset-release/master` branch; open the PR from it by hand.

`@gridwise/angular` stays `"private": true` (never published) until a release is
asked for.
