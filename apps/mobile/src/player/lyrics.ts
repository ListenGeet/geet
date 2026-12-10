export interface SyncedLine {
  t_ms: number;
  line: string;
}
export interface Lyrics {
  plain: string | null;
  synced: SyncedLine[] | null;
  source?: 'uploader' | 'lrclib' | 'lyrics_ovh';
}

/** Index of the line being sung at `positionMs` (last line whose timestamp has passed), -1 before the first. */
export function currentLyricIndex(lines: SyncedLine[], positionMs: number): number {
  let lo = 0;
  let hi = lines.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid]!.t_ms <= positionMs) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}

/** Footer copy from doc 06. */
export function lyricsFooter(source: Lyrics['source']): string | null {
  switch (source) {
    case 'lrclib':
      return 'Lyrics from LRCLIB via LyricsLIB.';
    case 'lyrics_ovh':
      return 'Lyrics from Lyrics.ovh.';
    case 'uploader':
      return 'Lyrics added by the uploader.';
    default:
      return null;
  }
}
