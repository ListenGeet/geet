import { createHash } from 'node:crypto';
import { db } from '@/lib/db';
import { storage } from '@/lib/storage';

const normalize = (value: string) =>
  value.normalize('NFKC').trim().toLocaleLowerCase('en');

const licensesAllowed = (name: string) =>
  /^(CC0|Public domain|CC BY(?:-SA)?(?: 4\.0)?)/i.test(name);

async function wikimediaFetch(url: string) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await fetch(url, {
      headers: { 'User-Agent': `GeetBot/1.0 (https://listengeet.com; ${process.env.WIKIMEDIA_CONTACT ?? 'contact@listengeet.com'})` },
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) return response;
    if (response.status !== 429 && response.status < 500) throw new Error(`Wikimedia HTTP ${response.status}`);
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error('Wikimedia request failed');
}

export async function fetchArtistImage(name: string) {
  const key = normalize(name);
  const existing = await db().from('artist_images').select('source').eq('artist_key', key).maybeSingle();
  if (existing.data?.source === 'admin') return { status: 'admin' as const };

  const recent = await db()
    .from('artist_image_checks')
    .select('checked_at')
    .eq('artist_key', key)
    .gte('checked_at', new Date(Date.now() - 90 * 86400_000).toISOString())
    .maybeSingle();
  if (recent.data) return { status: 'none' as const };

  const searchUrl = new URL('https://www.wikidata.org/w/api.php');
  searchUrl.search = new URLSearchParams({
    action: 'wbsearchentities',
    search: name,
    language: 'en',
    uselang: 'en',
    limit: '5',
    format: 'json',
  }).toString();
  const search = await (await wikimediaFetch(searchUrl.toString())).json();
  const wanted = normalize(name);
  const matches: Array<{ id: string; label?: string; aliases?: string[] }> = (
    search.search ?? []
  ).filter((entity: { label?: string; aliases?: string[] }) =>
    [entity.label, ...(entity.aliases ?? [])].some((value) => normalize(value ?? '') === wanted),
  );
  if (matches.length !== 1) {
    await db().from('artist_image_checks').upsert({ artist_key: key, status: matches.length ? 'ambiguous' : 'none' });
    return { status: matches.length ? ('ambiguous' as const) : ('none' as const) };
  }

  const entityUrl = `https://www.wikidata.org/wiki/Special:EntityData/${matches[0].id}.json`;
  const entityData = await (await wikimediaFetch(entityUrl)).json();
  const entity = entityData.entities?.[matches[0].id];
  const claims = entity?.claims ?? {};
  const qids = (property: string) =>
    (claims[property] ?? []).map((claim: any) =>
      claim.mainsnak?.datavalue?.value?.id,
    ).filter(Boolean);
  const human = qids('P31').includes('Q5');
  const group = qids('P31').includes('Q215380');
  const occupations = new Set(qids('P106'));
  const allowedOccupations = new Set(['Q177220','Q488205','Q639669','Q36834','Q488205','Q753110','Q753892','Q755070','Q2405480','Q856887']);
  if (!((human && [...occupations].some((qid) => allowedOccupations.has(qid))) || group) || !qids('P18').length) {
    await db().from('artist_image_checks').upsert({ artist_key: key, status: 'none' });
    return { status: 'none' as const };
  }

  const fileTitle = qids('P18')[0];
  const query = new URL('https://commons.wikimedia.org/w/api.php');
  query.search = new URLSearchParams({
    action: 'query',
    titles: `File:${fileTitle}`,
    prop: 'imageinfo',
    iiprop: 'url|extmetadata|mime',
    iiurlwidth: '600',
    format: 'json',
  }).toString();
  const fileData = await (await wikimediaFetch(query.toString())).json();
  const page = Object.values(fileData.query?.pages ?? {})[0] as any;
  const info = page?.imageinfo?.[0];
  const meta = info?.extmetadata ?? {};
  const licence = meta.LicenseShortName?.value ?? meta.UsageTerms?.value ?? '';
  if (!licensesAllowed(licence) || /(noncommercial|nd|N[A-Z])/i.test(licence)) {
    await db().from('artist_image_checks').upsert({ artist_key: key, status: 'none' });
    return { status: 'none' as const };
  }
  const mime = info.mime as string | undefined;
  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  const image = await wikimediaFetch(info.thumburl);
  const bytes = Buffer.from(await image.arrayBuffer());
  if (bytes.length > 2 * 1024 * 1024) {
    await db().from('artist_image_checks').upsert({ artist_key: key, status: 'none' });
    return { status: 'none' as const };
  }
  const digest = createHash('sha256').update(key).digest('hex');
  const path = `artists/${digest}.${ext}`;
  const grant = await storage().signUpload(path, mime ?? 'image/jpeg');
  const upload = await fetch(grant.url, {
    method: 'PUT',
    headers: grant.headers,
    body: bytes,
  });
  if (!upload.ok) throw new Error(`Artist image upload failed (${upload.status})`);

  const author = (meta.Artist?.value ?? '').replace(/<[^>]*>/g, '').trim() || 'Wikimedia contributor';
  const sourceUrl =
    meta.DescriptionUrl?.value ?? `https://commons.wikimedia.org/wiki/${encodeURIComponent(`File:${fileTitle}`)}`;
  const prior = await db().from('artist_images').select('version,source').eq('artist_key', key).maybeSingle();
  if (prior.data?.source === 'admin') return { status: 'admin' as const };
  await db().from('artist_images').upsert({
    artist_key: key,
    image_path: path,
    version: Number(prior.data?.version ?? 0) + 1,
    source: 'wikimedia',
    source_url: sourceUrl,
    author,
    license: licence,
    checked_at: new Date().toISOString(),
  });
  return { status: 'matched' as const, path, author, licence, sourceUrl };
}
