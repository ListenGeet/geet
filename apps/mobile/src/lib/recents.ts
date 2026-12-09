/** Pure helper (no Expo imports) so it can be unit tested. */
/** Merge a new query to the front, dedupe case-insensitively, keep 20 (matches the API's limit). */
export function pushRecent(list: string[], query: string): string[] {
  const q = query.trim();
  if (!q) return list;
  return [q, ...list.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 20);
}
