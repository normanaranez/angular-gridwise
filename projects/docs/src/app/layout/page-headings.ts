import { Injectable, signal } from '@angular/core';

export interface PageHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

/** The current page's h2/h3 headings, for the table of contents. Pages call `scan` once they have rendered. */
@Injectable({ providedIn: 'root' })
export class PageHeadings {
  readonly headings = signal<PageHeading[]>([]);

  scan(root: HTMLElement): void {
    const els = Array.from(root.querySelectorAll<HTMLElement>('h2[id], h3[id]'));
    this.headings.set(els.map((el) => ({ id: el.id, text: el.textContent?.trim() ?? '', level: el.tagName === 'H2' ? 2 : 3 })));
  }

  clear(): void {
    this.headings.set([]);
  }
}
