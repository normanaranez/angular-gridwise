import { ChangeDetectionStrategy, Component } from '@angular/core';
import { OTHER_FRAMEWORKS, listNames } from '../brand/frameworks';

/** Getting-started note pointing users of the other frameworks to their own package and docs (`<gw-other-frameworks>`). */
@Component({
  selector: 'gw-other-frameworks',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'prose-docs block' },
  template: `
    <p>
      Using {{ names }}? The same grid is available as
      @for (f of others; track f.id; let i = $index, last = $last) {<ng-container>{{ i === 0 ? '' : last ? ' and ' : ', ' }}</ng-container><a [href]="f.docs + 'getting-started'"><code>{{ f.pkg }}</code></a>}, each with its own docs. The framework switcher in the header opens the page you're reading in another framework's docs.
    </p>
  `,
})
export class OtherFrameworks {
  protected readonly others = OTHER_FRAMEWORKS;
  protected readonly names = listNames(OTHER_FRAMEWORKS).replace(/ and ([^ ]+)$/, ' or $1');
}
