---
'@gridwise/angular': patch
---

`fitColumns` grids no longer blink when their rows and columns both only just overflow. The grid now always keeps room for its vertical scrollbar while `fitColumns` is on, so the fitted widths don't change as the scrollbar comes and goes.
