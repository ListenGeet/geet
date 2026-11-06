import type { LyricLine } from './types';

const STAMP = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const META_TAG = /^\[[a-z]{2,}:[^\]]*\]$/i; // [ar:Artist] [ti:Title] ...

/** True when the text looks like LRC ("[01:23.45] line"). */
export const looksSynced = (body: string) => /\[\d{1,3}:\d{2}(?:[.:]\d{1,3})?\]/.test(body);

/** Turns LRC or plain lyrics into lines. Synced lines carry their start time in seconds. */
export function parseLyrics(body: string): { lines: LyricLine[]; synced: boolean } {
  const rows = body.replace(/\r/g, '').split('\n');
  const synced = looksSynced(body);
  const out: LyricLine[] = [];
  for (const raw of rows) {
    const line = raw.trim();
    if (META_TAG.test(line)) continue;
    const stamps = [...line.matchAll(STAMP)];
    const text = line.replace(STAMP, '').trim();
    if (synced) {
      for (const m of stamps) {
        const frac = m[3] ? parseInt(m[3].padEnd(3, '0').slice(0, 3), 10) / 1000 : 0;
        out.push({ t: parseInt(m[1], 10) * 60 + parseInt(m[2], 10) + frac, text });
      }
    } else if (text || (out.length && out[out.length - 1].text)) {
      out.push({ t: null, text }); // keep single blank lines as stanza breaks
    }
  }
  if (synced) out.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
  while (out.length && !out[out.length - 1].text) out.pop();
  return { lines: out, synced };
}

/** Index of the line being sung at `position` seconds (-1 before the first line). */
export function activeLine(lines: LyricLine[], position: number): number {
  let lo = 0, hi = lines.length - 1, ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if ((lines[mid].t ?? Infinity) <= position + 0.2) { ans = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return ans;
}
