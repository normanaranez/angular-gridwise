import { EXAMPLES } from './examples/registry';
import { allPages } from './nav';
import { PAGES } from './pages';

const markers = (md: string) => [...md.matchAll(/<gw-example name="([A-Za-z0-9]+)"(?: title="[^"]*")?><\/gw-example>/g)].map((m) => m[1]!);

describe('docs pages and examples', () => {
  it('every registered example loads and has a source', async () => {
    for (const [name, entry] of Object.entries(EXAMPLES)) {
      expect(typeof (await entry.load()), name).toBe('function');
      expect(await entry.source(), name).toMatch(/@Component\(/);
    }
  });

  it('every marker in a page names a registered example', async () => {
    for (const [slug, load] of Object.entries(PAGES)) {
      for (const name of markers(await load())) expect(EXAMPLES, `${slug} → ${name}`).toHaveProperty(name);
    }
  });

  it('every page is in the nav', () => {
    const slugs = allPages.map((p) => p.slug);
    for (const slug of Object.keys(PAGES)) expect(slugs, slug).toContain(slug);
  });
});
