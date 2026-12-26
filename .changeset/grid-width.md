---
'@gridwise/angular': minor
---

New `width` input, next to `height`: a number in pixels or any CSS length. By default the grid fills its container even inside a flex row, where it used to shrink to its content (pass `width="auto"` for the old behaviour there). `height="100%"` now fills a container that has a height, without sizing `<gw-data-grid>` yourself; a class that sizes the element still wins. The grid's border now counts inside its size (`box-sizing: border-box`), so in an app without a CSS reset `[height]="480"` makes a grid exactly 480px tall (it was 482px).
