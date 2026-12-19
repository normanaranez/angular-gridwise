# GridWise for Angular

`@gridwise/angular` is an AG Grid-style data grid for Angular, built on
[TanStack Table](https://tanstack.com/table), [TanStack Virtual](https://tanstack.com/virtual) and
Tailwind CSS. It is the Angular member of the GridWise family, next to
[`@gridwise/react`](https://github.com/normanaranez/react-gridwise) and
[`@gridwise/vue`](https://github.com/normanaranez/vue-gridwise).

> **Status: stable (1.x).** Every feature of `@gridwise/react` 4.6.1 is ported and tested, and the parity
> sign-off is done. The public API follows semantic versioning: breaking changes come only in a major
> version. Progress is tracked in [`docs/FEATURE_PARITY.md`](docs/FEATURE_PARITY.md).

Docs and live examples: https://normanaranez.github.io/angular-gridwise/

## Install

```sh
ng add @gridwise/angular
```

`ng add` installs the package, adds `@angular/cdk` (a peer dependency) when your app doesn't have it yet, and adds `@gridwise/angular/styles.css` to your app's styles.

## Requirements

Angular 22 or later. Works with and without Zone.js, and with server-side rendering.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Report security issues as described in
[SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
