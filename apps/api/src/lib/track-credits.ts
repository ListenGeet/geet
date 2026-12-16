import { db } from './db';

export const CREDIT_ROLES = [
  'main_artist',
  'featured_artist',
  'composer',
  'lyricist',
  'producer',
  'music_director',
] as const;

export type CreditRole = (typeof CREDIT_ROLES)[number];
export type ExtraCreditRole = Exclude<CreditRole, 'main_artist' | 'featured_artist'>;
export type CreditFields = Record<ExtraCreditRole, string>;
export const EXTRA_CREDIT_ROLES: ExtraCreditRole[] = [
  'composer',
  'lyricist',
  'producer',
  'music_director',
];

export function isCreditFields(value: unknown): value is Partial<CreditFields> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.entries(value).every(
      ([role, names]) =>
        EXTRA_CREDIT_ROLES.some((candidate) => candidate === role) &&
        typeof names === 'string' &&
        names.length <= 120,
    )
  );
}

export function artistKey(name: string) {
  return name.normalize('NFKC').trim().toLocaleLowerCase('en');
}

export function parseCreditFields(fields: Partial<CreditFields>) {
  const credits: { name: string; key: string; role: ExtraCreditRole; position: number }[] = [];
  for (const role of EXTRA_CREDIT_ROLES) {
    const names = (fields[role] ?? '')
      .split(',')
      .map((name) => name.normalize('NFKC').trim())
      .filter(Boolean);
    const seen = new Set<string>();
    for (const [position, name] of names.entries()) {
      const key = artistKey(name);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      credits.push({ name, key, role, position });
    }
  }
  return credits;
}

export function mergeCredits(
  rows: { artist_id: string; role: CreditRole; position: number }[],
  names: Map<string, string>,
) {
  const grouped = new Map<
    string,
    { artistId: string; name: string; roles: Set<CreditRole>; position: number }
  >();
  for (const row of rows) {
    const name = names.get(row.artist_id);
    if (!name) throw new Error(`Missing artist record for credit ${row.artist_id}`);
    const item = grouped.get(row.artist_id) ?? {
      artistId: row.artist_id,
      name,
      roles: new Set<CreditRole>(),
      position: row.position,
    };
    item.roles.add(row.role);
    item.position = Math.min(item.position, row.position);
    grouped.set(row.artist_id, item);
  }
  const roleOrder = new Map(CREDIT_ROLES.map((role, index) => [role, index]));
  return [...grouped.values()]
    .sort((a, b) => {
      const aMain = a.roles.has('main_artist') ? 0 : 1;
      const bMain = b.roles.has('main_artist') ? 0 : 1;
      return aMain - bMain || a.position - b.position || a.name.localeCompare(b.name);
    })
    .map(({ artistId, name, roles }) => ({
      artistId,
      name,
      roles: [...roles].sort((a, b) => (roleOrder.get(a) ?? 99) - (roleOrder.get(b) ?? 99)),
    }));
}

export async function replaceExtraCredits(trackId: string, fields: Partial<CreditFields>) {
  const credits = parseCreditFields(fields);
  let rows: { track_id: string; artist_id: string; role: ExtraCreditRole; position: number }[] = [];
  if (credits.length) {
    const { error: upsertError } = await db()
      .from('artists')
      .upsert(
        credits.map(({ key, name }) => ({ key, name })),
        { onConflict: 'key', ignoreDuplicates: true },
      );
    if (upsertError) throw new Error(`track credit artists: ${upsertError.message}`);
    const keys = [...new Set(credits.map(({ key }) => key))];
    const { data: artists, error: artistsError } = await db()
      .from('artists')
      .select('id,key')
      .in('key', keys);
    if (artistsError) throw new Error(`track credit artists: ${artistsError.message}`);
    const ids = new Map(
      ((artists ?? []) as { id: string; key: string }[]).map((artist) => [artist.key, artist.id]),
    );
    rows = credits.map(({ key, role, position }) => {
      const artistId = ids.get(key);
      if (!artistId) throw new Error(`Track credit artist is missing for ${key}`);
      return { track_id: trackId, artist_id: artistId, role, position };
    });
  }
  const { error: deleteError } = await db()
    .from('track_credits')
    .delete()
    .eq('track_id', trackId)
    .in('role', EXTRA_CREDIT_ROLES);
  if (deleteError) throw new Error(`track credits delete: ${deleteError.message}`);
  if (!rows.length) return;
  const { error } = await db().from('track_credits').insert(rows);
  if (error) throw new Error(`track credits insert: ${error.message}`);
}
