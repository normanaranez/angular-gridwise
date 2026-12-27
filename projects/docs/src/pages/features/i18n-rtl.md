# i18n & RTL

The grid comes in English, German (`de`), French (`fr`), Spanish (`es`), Japanese (`ja`) and Arabic (`ar`). Import a language and pass it as `locale`; it also sets the number and date formats. Languages you don't import aren't in your bundle.

```ts
import { DataGrid, de } from '@gridwise/angular';

@Component({
  imports: [DataGrid],
  template: `<gw-data-grid [locale]="locale" … />`,
})
export class Orders {
  protected readonly locale = de;
}
```

To change some texts, spread the language and add your own:

```ts
protected readonly locale = { ...de, search: 'Finden' };
```

For any other language, pass the texts you have, with a `code` for the number and date formats. The rest stays in English.

Set `dir="rtl"` for right-to-left languages: the layout mirrors, the start-pinned columns sit on the right, and the left and right arrow keys swap. The `ar` texts don't set the direction, so set both.

<gw-example name="I18nRtl"></gw-example>

## All strings

<gw-props-table of="GridLocale"></gw-props-table>
