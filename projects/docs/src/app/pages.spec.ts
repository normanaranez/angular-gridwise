import api from '../generated/api.json';
import { EXAMPLES } from './examples/registry';
import { splitExamples } from './markdown/split-examples';
import { allPages } from './nav';
import { PAGES } from './pages';

// The same parser the page uses, so a marker it can't read fails here.
const markers = (md: string) => splitExamples(md).flatMap((c) => (c.kind === 'example' ? [c.name] : []));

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

  it('every props table names a generated type and members it has, and no marker is unreadable', async () => {
    const data = api as Record<string, { members: { name: string }[] }>;
    for (const [slug, load] of Object.entries(PAGES)) {
      for (const chunk of splitExamples(await load())) {
        expect(chunk.kind, `${slug}: ${chunk.kind === 'error' ? chunk.text : ''}`).not.toBe('error');
        if (chunk.kind !== 'props') continue;
        expect(data, `${slug} → ${chunk.of}`).toHaveProperty(chunk.of);
        const names = data[chunk.of]!.members.map((m) => m.name);
        for (const n of [...(chunk.only ?? []), ...(chunk.exclude ?? [])]) expect(names, `${slug} → ${chunk.of}.${n}`).toContain(n);
      }
    }
  });
});
