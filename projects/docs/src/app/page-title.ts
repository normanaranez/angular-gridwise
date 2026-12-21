import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { SITE_URL } from './brand/links';

/**
 * Keeps the tab title and the canonical link right after client-side navigation. Each route's built HTML already
 * carries both (scripts/seo-pages.mjs); route titles come from `pageTitle` in nav.ts, the same as the build's.
 */
@Injectable({ providedIn: 'root' })
export class DocsTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly document = inject(DOCUMENT);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const title = this.buildTitle(snapshot);
    if (title === undefined) return; // test pages (`__spike/…`) keep whatever the document had
    this.title.setTitle(title);
    const canonical = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = SITE_URL + snapshot.url.split(/[?#]/)[0]!.replace(/^\//, '');
  }
}
