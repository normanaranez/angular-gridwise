---
'@gridwise/angular': patch
---

Server rendering no longer reads a custom `storage` adapter or emits `configChange`: the stored layout and saved views load in the browser, as in `@gridwise/react`. Before, an adapter that fetched over HTTP or IndexedDB ran during SSR.
