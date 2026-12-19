---
'@gridwise/angular': major
---

1.0.0: the first stable version. Every feature, prop and test of `@gridwise/react` 4.6.1 is ported and proven (see `docs/FEATURE_PARITY.md`); from here on the public API follows semantic versioning, so breaking changes come only in a major version. The API has no breaking changes from 0.2.1. One behaviour change: a column header let go with the mouse outside its own run of siblings now moves to the nearest sibling, as in React, where it used to snap back.
