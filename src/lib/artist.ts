/** The first comma-separated credit is treated as the track's primary artist. */
export function primaryArtist(credit: string): string {
  return credit.split(',')[0].trim();
}