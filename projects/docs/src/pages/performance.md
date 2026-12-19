# Performance

Run the benchmark below on your machine. It mounts 100,000 rows and scrolls through them for two seconds.

<gw-example name="PerfBench"></gw-example>

## What makes it fast

- Rows **and** columns are virtualized.
- Cells are `OnPush` components on signals, so only the cells whose value, width or selection changed update.
- Column resizing updates are throttled to one per frame.
- Filtering, quick search and persistence are debounced.
- The Excel writer is only loaded when someone exports.

