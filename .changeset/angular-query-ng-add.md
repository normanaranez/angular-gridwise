---
'@gridwise/angular': minor
---

Add `@gridwise/angular/angular-query`: `injectGridInfiniteQuery` loads the grid's server rows with TanStack Angular Query's `injectInfiniteQuery`, so pages are cached and shared like any other query. Bind `dataSource()` to the grid's `dataSource` input and `gridHandlers` to its `sortChange` and `filterChange` outputs. Add `ng add @gridwise/angular`, which adds the grid's stylesheet to your app's `angular.json` styles.
