# Events

Outputs emit after the grid's state has changed. Every layout change also emits `configChange` with the new config, and `configChangeDetail` with the config and a description of the change.

<gw-props-table of="DataGridOutputs"></gw-props-table>

A few callbacks are inputs, because the grid uses what they return: `onCellEdit` and `onCellsEdit` (a promise that saves the edit, or rejects it), and `onCellContextMenu`.

## Cell events

<gw-props-table of="CellEventParams"></gw-props-table>
