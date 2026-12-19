/**
 * A docs page is Markdown with live examples placed by `<gw-example name="File"></gw-example>` markers, optionally
 * with `title="…"` (React's `<Example title>`).
 */
export type PageChunk = { kind: 'md'; text: string } | { kind: 'example'; name: string; title?: string };

const MARKER = /<gw-example name="([A-Za-z0-9]+)"(?: title="([^"]*)")?><\/gw-example>/g;
const FENCE = /^(```|~~~)/;

/** Splits a page into Markdown and example chunks. Markers inside fenced code blocks are left as code. */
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
  for (const m of md.matchAll(MARKER)) {
    if (inFence(m.index)) continue;
    if (m.index > last) chunks.push({ kind: 'md', text: md.slice(last, m.index) });
    chunks.push(m[2] === undefined ? { kind: 'example', name: m[1]! } : { kind: 'example', name: m[1]!, title: m[2] });
    last = m.index + m[0].length;
  }
  if (last < md.length) chunks.push({ kind: 'md', text: md.slice(last) });
  return chunks;
}
