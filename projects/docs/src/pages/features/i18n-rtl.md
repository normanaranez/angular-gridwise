# i18n & RTL

Every string the grid shows comes from a locale object. Pass a partial one to override some strings; `code` sets the number and date formats.

```html
<gw-data-grid [locale]="{ code: 'de-DE', searchPlaceholder: 'Alle Spalten durchsuchen…' }" … />
```

Set `dir="rtl"` for right-to-left languages: the layout mirrors, the start-pinned columns sit on the right, and the left and right arrow keys swap.

<gw-example name="I18nRtl"></gw-example>

## All strings

<gw-props-table of="GridLocale"></gw-props-table>
