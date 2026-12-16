export function canShowLyrics(options: {
  trackHasLyrics?: boolean;
  showLyrics?: boolean;
  lyricsLoaded?: boolean;
  fetchedLyricsAvailable?: boolean;
  offlineLyricsAvailable?: boolean;
}): boolean {
  if (options.showLyrics === false) return false;
  if (options.offlineLyricsAvailable) return true;
  if (options.trackHasLyrics !== true) return false;
  return !options.lyricsLoaded || options.fetchedLyricsAvailable === true;
}
