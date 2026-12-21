---
'@gridwise/angular': patch
---

Dragging a column header, a column in the sidebar or a group chip shows its label pill again. CDK's preview reset cleared the pill's background, padding and border, so only loose text moved over the grid. The header and sidebar pills now also sit where React's do: at the dragged item's top-left corner, following the pointer.
