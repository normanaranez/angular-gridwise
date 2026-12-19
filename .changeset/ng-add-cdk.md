---
'@gridwise/angular': patch
---

`ng add @gridwise/angular` now adds the peer dependency `@angular/cdk` (at `^<major>.0.0` of your app's `@angular/core`) when your app doesn't have it, and installs it. Yarn classic doesn't install peer dependencies, so the grid failed to build there.
