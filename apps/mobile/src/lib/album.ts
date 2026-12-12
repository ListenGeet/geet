const key = (value: string): string => value.trim().normalize('NFKC').toLocaleLowerCase('en');

/**
 * Album slug used by `/album/{slug}` and `GET /api/albums/{slug}`: `album--artist`, both normalised
 * (NFKC, trimmed, lower case). Same rule as the API's SEO catalogue.
 */
export const albumSlug = (album: string, artist: string): string => `${key(album)}--${key(artist)}`;
