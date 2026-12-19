import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** The grid's icon names (React's `Icon<Name>` components, camel-cased). */
export type IconName = 'arrowUp' | 'arrowDown' | 'filter' | 'menu' | 'grip' | 'close' | 'search' | 'columns' | 'download' | 'undo' | 'redo' | 'keyboard' | 'pin' | 'chevronRight' | 'chevronDown' | 'alignLeft' | 'alignCenter' | 'alignRight' | 'views' | 'group' | 'pencil' | 'copy' | 'star' | 'trash' | 'check';

/**
 * The grid's icons: `<svg gwIcon="chevronDown"></svg>`. Port of React's `components/Icons.tsx`: same paths, same
 * defaults (14px, 16-unit viewBox, 1.6 stroke in `currentColor`, hidden from assistive tech).
 */
@Component({
  // An attribute on <svg> keeps the icon a real SVG element (sizing, currentColor), like React's components.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'svg[gwIcon]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.width]': 'width()',
    '[attr.height]': 'height()',
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.6',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
    focusable: 'false',
  },
  template: `
    @switch (gwIcon()) {
      @case ('arrowUp') {
        <svg:path d="M8 13V3M4 7l4-4 4 4"></svg:path>
      }
      @case ('arrowDown') {
        <svg:path d="M8 3v10M4 9l4 4 4-4"></svg:path>
      }
      @case ('filter') {
        <svg:path d="M2 3h12l-4.5 5.5V13l-3-1.5v-3z"></svg:path>
      }
      @case ('menu') {
        <svg:circle cx="8" cy="3.5" r=".6"></svg:circle><svg:circle cx="8" cy="8" r=".6"></svg:circle><svg:circle cx="8" cy="12.5" r=".6"></svg:circle>
      }
      @case ('grip') {
        <svg:circle cx="6" cy="4" r=".5"></svg:circle><svg:circle cx="10" cy="4" r=".5"></svg:circle><svg:circle cx="6" cy="8" r=".5"></svg:circle><svg:circle cx="10" cy="8" r=".5"></svg:circle><svg:circle cx="6" cy="12" r=".5"></svg:circle><svg:circle cx="10" cy="12" r=".5"></svg:circle>
      }
      @case ('close') {
        <svg:path d="M4 4l8 8M12 4l-8 8"></svg:path>
      }
      @case ('search') {
        <svg:circle cx="7" cy="7" r="4.5"></svg:circle><svg:path d="M10.5 10.5L14 14"></svg:path>
      }
      @case ('columns') {
        <svg:rect x="2" y="2.5" width="12" height="11" rx="1.5"></svg:rect><svg:path d="M6 2.5v11M10 2.5v11"></svg:path>
      }
      @case ('download') {
        <svg:path d="M8 2v8M4.5 6.5L8 10l3.5-3.5M3 13.5h10"></svg:path>
      }
      @case ('undo') {
        <svg:path d="M5 3L2 6l3 3"></svg:path><svg:path d="M2 6h7.5a4 4 0 010 8H7"></svg:path>
      }
      @case ('redo') {
        <svg:path d="M11 3l3 3-3 3"></svg:path><svg:path d="M14 6H6.5a4 4 0 000 8H9"></svg:path>
      }
      @case ('keyboard') {
        <svg:rect x="1.5" y="4" width="13" height="8" rx="1.5"></svg:rect><svg:path d="M4 7h.01M6.5 7h.01M9 7h.01M11.5 7h.01M5 9.5h6"></svg:path>
      }
      @case ('pin') {
        <svg:path d="M6 2h4l-.5 4 2.5 2.5H4L6.5 6zM8 8.5V14"></svg:path>
      }
      @case ('chevronRight') {
        <svg:path d="M6 3.5L10.5 8 6 12.5"></svg:path>
      }
      @case ('chevronDown') {
        <svg:path d="M3.5 6L8 10.5 12.5 6"></svg:path>
      }
      @case ('alignLeft') {
        <svg:path d="M2.5 4h11M2.5 8h7M2.5 12h9"></svg:path>
      }
      @case ('alignCenter') {
        <svg:path d="M2.5 4h11M4.5 8h7M3.5 12h9"></svg:path>
      }
      @case ('alignRight') {
        <svg:path d="M2.5 4h11M6.5 8h7M4.5 12h9"></svg:path>
      }
      @case ('views') {
        <svg:path d="M2 4.5h12M2 8h12M2 11.5h7"></svg:path>
      }
      @case ('group') {
        <svg:path d="M2 3h12M4 7h10M4 11h10M2 3v8"></svg:path>
      }
      @case ('pencil') {
        <svg:path d="M10.5 2.5l3 3L6 13H3v-3z"></svg:path>
      }
      @case ('copy') {
        <svg:rect x="5.5" y="5.5" width="8" height="8" rx="1.5"></svg:rect><svg:path d="M10.5 3.5v-.5a1 1 0 0 0-1-1H3.5a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h.5"></svg:path>
      }
      @case ('star') {
        <svg:path d="M8 2l1.8 3.7 4 .6-2.9 2.8.7 4L8 11.2 4.4 13.1l.7-4L2.2 6.3l4-.6z"></svg:path>
      }
      @case ('trash') {
        <svg:path d="M2.5 4h11M6.5 4V2.5h3V4M4 4l.7 9.5h6.6L12 4"></svg:path>
      }
      @case ('check') {
        <svg:path d="M3 8.5l3 3 7-7"></svg:path>
      }
    }
  `,
})
export class Icon {
  readonly gwIcon = input.required<IconName>();
  readonly width = input<number | string>(14);
  readonly height = input<number | string>(14);
}
