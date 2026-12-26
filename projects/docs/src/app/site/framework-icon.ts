import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { FrameworkId } from '../brand/frameworks';

interface Shape {
  d: string;
  fill?: string;
  stroke?: string;
}

/** An ellipse centred on 0,0 as a path, rotated by `deg` (React's mark draws `<ellipse transform="rotate()">`). */
function ellipse(rx: number, ry: number, deg: number): string {
  const a = (deg * Math.PI) / 180;
  const [x, y] = [+(rx * Math.cos(a)).toFixed(3), +(rx * Math.sin(a)).toFixed(3)];
  return `M${x} ${y}A${rx} ${ry} ${deg} 1 0 ${-x} ${-y}A${rx} ${ry} ${deg} 1 0 ${x} ${y}Z`;
}

const REACT_BLUE = '#149ECA';

/**
 * Simplified framework marks in their brand colours (the same marks as React's `FrameworkIcon.tsx`, written as paths
 * so one template draws them all). Keyed by `FrameworkId`, so adding a framework to `FRAMEWORKS` fails to compile
 * until it has a mark here.
 */
const MARKS: Record<FrameworkId, { viewBox: string; shapes: Shape[] }> = {
  react: {
    viewBox: '-12 -12 24 24',
    shapes: [
      { d: 'M2 0A2 2 0 1 0 -2 0A2 2 0 1 0 2 0Z', fill: REACT_BLUE },
      ...[0, 60, 120].map((deg) => ({ d: ellipse(10.5, 4.2, deg), stroke: REACT_BLUE })),
    ],
  },
  vue: {
    viewBox: '0 0 24 21',
    shapes: [
      { d: 'M14.8 0 12 4.8 9.2 0H0l12 20.8L24 0z', fill: '#41B883' },
      { d: 'M14.8 0 12 4.8 9.2 0H4.8L12 12.5 19.2 0z', fill: '#35495E' },
    ],
  },
  angular: {
    viewBox: '0 0 24 24',
    shapes: [
      { d: 'M12 1 2 4.6l1.5 13.2L12 22.5l8.5-4.7L22 4.6z', fill: '#DD0031' },
      { d: 'M12 3.6 5.8 17.4h2.3l1.2-3.1h5.4l1.2 3.1h2.3zm-1.8 8.9L12 8.2l1.8 4.3z', fill: '#fff' },
    ],
  },
  svelte: {
    viewBox: '0 0 24 24',
    shapes: [
      {
        d: 'M19.9 3.2c-2.2-3.1-6.5-4.1-9.6-2.1L4.9 4.6a6.2 6.2 0 0 0-2.8 4.1 6.5 6.5 0 0 0 .6 4.2 6.2 6.2 0 0 0-.9 2.3 6.6 6.6 0 0 0 1.1 5c2.2 3.1 6.5 4.1 9.6 2.1l5.4-3.5a6.2 6.2 0 0 0 2.8-4.1 6.5 6.5 0 0 0-.6-4.2 6.2 6.2 0 0 0 .9-2.3 6.6 6.6 0 0 0-1.1-5z',
        fill: '#FF3E00',
      },
      {
        d: 'M10 20.6a4.3 4.3 0 0 1-4.6-1.7 4 4 0 0 1-.7-3l.1-.5.1-.3.3.2a7.1 7.1 0 0 0 2.1 1l.2.1v.2a1.2 1.2 0 0 0 .2.8 1.3 1.3 0 0 0 1.4.5 1.2 1.2 0 0 0 .3-.1l5.4-3.5a1.1 1.1 0 0 0 .5-.7 1.2 1.2 0 0 0-.2-.9 1.3 1.3 0 0 0-1.4-.5 1.2 1.2 0 0 0-.3.1l-2.1 1.3a4 4 0 0 1-1.1.5 4.3 4.3 0 0 1-4.6-1.7 4 4 0 0 1-.7-3 3.7 3.7 0 0 1 1.7-2.5l5.4-3.5a4 4 0 0 1 1.1-.5 4.3 4.3 0 0 1 4.6 1.7 4 4 0 0 1 .7 3l-.1.5-.1.3-.3-.2a7.1 7.1 0 0 0-2.1-1l-.2-.1v-.2a1.2 1.2 0 0 0-.2-.8 1.3 1.3 0 0 0-1.4-.5 1.2 1.2 0 0 0-.3.1L8.5 9.7a1.1 1.1 0 0 0-.5.7 1.2 1.2 0 0 0 .2.9 1.3 1.3 0 0 0 1.4.5 1.2 1.2 0 0 0 .3-.1l2.1-1.3a4 4 0 0 1 1.1-.5 4.3 4.3 0 0 1 4.6 1.7 4 4 0 0 1 .7 3 3.7 3.7 0 0 1-1.7 2.5l-5.4 3.5a4 4 0 0 1-1.3.5z',
        fill: '#fff',
      },
    ],
  },
};

@Component({
  selector: 'gw-framework-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <svg [attr.viewBox]="mark().viewBox" [attr.width]="size()" [attr.height]="size()" aria-hidden="true" focusable="false" class="shrink-0">
      @for (s of mark().shapes; track $index) {
        <path [attr.d]="s.d" [attr.fill]="s.fill ?? 'none'" [attr.stroke]="s.stroke ?? null" [attr.stroke-width]="s.stroke ? 1.3 : null" />
      }
    </svg>
  `,
})
export class FrameworkIcon {
  readonly id = input.required<FrameworkId>();
  readonly size = input(16);
  protected readonly mark = computed(() => MARKS[this.id()]);
}
