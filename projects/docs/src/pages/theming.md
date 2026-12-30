# Theming

A theme is a set of tokens: colours, radius, font, shadows and densities. The grid turns them into CSS variables (`--dg-*`) on its root element, and its Tailwind classes read those variables.

<gw-example name="Theming"></gw-example>

## Presets

`themes.default`, `themes.material`, `themes.antd`, `themes.bootstrap`, `themes.chakra` and `themes.shadcn`. Each has light and dark tokens. The shadcn preset reads your shadcn CSS variables (`--background`, `--primary`, …), so it follows your app's theme.

## Your own

Override a few tokens on top of a preset:

<gw-example name="CustomTheme"></gw-example>

<gw-props-table of="GridTokens"></gw-props-table>

## For the whole app

`provideDataGridTheme` sets the theme and mode for every grid an injector creates, and `<gw-data-grid-theme>` (or `[gwDataGridTheme]`) for every grid inside it:

```ts
// app.config.ts: every grid in the app
providers: [provideDataGridTheme({ theme: themes.material, colorMode: 'dark' })],
```

Or for part of a page, with the element or the attribute form:

```html
<gw-data-grid-theme [theme]="themes.material" colorMode="dark">
  <gw-data-grid … />
</gw-data-grid-theme>
```

All of them also take `density`: the density each grid starts with. A grid's own `initialConfig`, a saved layout and the user's choice win over it.

## Class names

For one-off changes, the `classNames` input adds classes to parts of the grid (`root`, `toolbar`, `header`, `headerCell`, `row`, `cell` and more).
