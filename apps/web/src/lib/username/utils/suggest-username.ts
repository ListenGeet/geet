/* eslint-disable */
// @ts-nocheck
export function suggestUsername(source: string | null | undefined): string {
  if (!source) return '';
  const guess = normalizeUsername(source.normalize('NFKD'))
    .replace(/\s+/g, '')
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, 20);
  return guess;
}
