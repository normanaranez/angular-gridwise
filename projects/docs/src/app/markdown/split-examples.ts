/**
 * A docs page is Markdown with live examples placed by `<gw-example name="File"></gw-example>` markers, optionally
 * with `title="…"` (React's `<Example title>`).
 */
export type PageChunk =
  | { kind: 'md'; text: string }
  | { kind: 'example'; name: string; title?: string }
  | { kind: 'props'; of: string; only?: string[]; exclude?: string[] }
  /** React's `<InstallTabs />`, written `<gw-install-tabs></gw-install-tabs>`. */
  | { kind: 'install' }
  /** React's `<OtherFrameworks />`, written `<gw-other-frameworks></gw-other-frameworks>`. */
  | { kind: 'other-frameworks' }
  /** A marker that couldn't be read: shown as an error, never silently dropped. */
  | { kind: 'error'; text: string };

// Any `<gw-example …>`, `<gw-props-table …>`, `<gw-install-tabs>` or `<gw-other-frameworks>` tag. Attributes are parsed separately, so their order doesn't matter.
const TAG = /<gw-(example|props-table|install-tabs|other-frameworks)\b[^>]*?(?:\/>|><\/gw-\1>|>)/g;
const WELL_FORMED = /^<gw-(example|props-table|install-tabs|other-frameworks)((?:\s+[a-z]+="[^"]*")*)\s*><\/gw-\1>$/;
const ATTR = /([a-z]+)="([^"]*)"/g;
const FENCE = /^(```|~~~)/;

/** Splits a page into Markdown, example and props-table chunks. Markers inside fenced code blocks are left as code. */
export function splitExamples(md: string): PageChunk[] {
  // Mark the ranges covered by fenced code, so a marker shown as code stays text.
  const fenced: [number, number][] = [];
  let open: number | null = null;
  let offset = 0;
  for (const line of md.split('\n')) {
    if (FENCE.test(line.trim())) {
      if (open === null) open = offset;
      else {
        fenced.push([open, offset + line.length]);
        open = null;
      }
    }
    offset += line.length + 1;
  }
  const inFence = (i: number) => fenced.some(([a, b]) => i >= a && i <= b);

  const chunks: PageChunk[] = [];
  let last = 0;
  for (const m of md.matchAll(TAG)) {
    if (inFence(m.index)) continue;
    if (m.index > last) chunks.push({ kind: 'md', text: md.slice(last, m.index) });
    chunks.push(toChunk(m[0]));
    last = m.index + m[0].length;
  }
  if (last < md.length) chunks.push({ kind: 'md', text: md.slice(last) });
  return chunks;
}

function toChunk(tag: string): PageChunk {
  const m = WELL_FORMED.exec(tag);
  if (!m) return { kind: 'error', text: tag };
  const attrs = Object.fromEntries([...m[2]!.matchAll(ATTR)].map((a) => [a[1]!, a[2]!]));
  const list = (v: string | undefined) => v?.split(',').map((x) => x.trim()).filter(Boolean);
  if (m[1] === 'install-tabs') return Object.keys(attrs).length ? { kind: 'error', text: tag } : { kind: 'install' };
  if (m[1] === 'other-frameworks') return Object.keys(attrs).length ? { kind: 'error', text: tag } : { kind: 'other-frameworks' };
  if (m[1] === 'example') {
    if (!attrs['name']) return { kind: 'error', text: tag };
    return attrs['title'] === undefined ? { kind: 'example', name: attrs['name'] } : { kind: 'example', name: attrs['name'], title: attrs['title'] };
  }
  if (!attrs['of']) return { kind: 'error', text: tag };
  const only = list(attrs['only']);
  const exclude = list(attrs['exclude']);
  return { kind: 'props', of: attrs['of'], ...(only ? { only } : {}), ...(exclude ? { exclude } : {}) };
}
