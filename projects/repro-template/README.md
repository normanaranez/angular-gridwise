# GridWise reproduction template

The smallest possible Angular app that uses `@gridwise/angular`.
Use it to build a **minimal reproduction** for a bug report — issues without one
are labelled `needs-repro` and closed after 14 days.

## Option A: StackBlitz (no install)

1. Open <https://stackblitz.com/fork/angular> (StackBlitz's Angular starter).
2. Run `npm install @gridwise/angular` in its terminal, and add
   `"node_modules/@gridwise/angular/styles.css"` to `styles` in `angular.json`.
3. Replace `src/main.ts`'s root component with [`src/app/app.ts`](src/app/app.ts) and edit it
   until it shows the bug.
4. Click **Fork**, then **Share**, and paste the link into the issue.

## Option B: locally, inside this repo

Useful when you're also trying to fix the bug, because the template uses your
local build of the library:

```sh
pnpm install
pnpm build:lib                  # the template imports the built package (dist/datagrid)
pnpm ng serve repro-template
```

Re-run `pnpm build:lib` after changing library source.
