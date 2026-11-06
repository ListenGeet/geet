// One-time import of the first 500-1000 songs from a developer computer.
//   node scripts/bulk-import.mjs ./music --uploader user_xxx   (Clerk user id of an admin)
// Needs ffmpeg on PATH. Uses the same pipeline as the web upload: ~128 kbps AAC + 40 s preview + cover.
import { readdirSync, readFileSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';
import { parseFile } from 'music-metadata';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { loadEnv } from './load-env.mjs';
loadEnv();
const [dir, flag, uploader] = process.argv.slice(2);
if (!dir || flag !== '--uploader' || !uploader) {
  console.error('Usage: node scripts/bulk-import.mjs <folder> --uploader <clerk_user_id>');
  process.exit(1);
}
const E = process.env,
  db = createClient(E.NEXT_PUBLIC_SUPABASE_URL, E.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
const s3 =
  E.STORAGE_PROVIDER === 'b2'
    ? new S3Client({
        endpoint: `https://${E.B2_ENDPOINT}`,
        region: E.B2_ENDPOINT.split('.')[1],
        forcePathStyle: true,
        credentials: { accessKeyId: E.B2_KEY_ID, secretAccessKey: E.B2_APPLICATION_KEY },
      })
    : null;
async function put(key, body, type) {
  if (s3)
    await s3.send(new PutObjectCommand({ Bucket: E.B2_BUCKET, Key: key, Body: body, ContentType: type }));
  else {
    const { error } = await db.storage
      .from(E.STORAGE_BUCKET || 'audio')
      .upload(key, body, { contentType: type, upsert: true });
    if (error) throw new Error(error.message);
  }
}
const { data: prof } = await db.from('profiles').select('id').eq('id', uploader).maybeSingle();
if (!prof) {
  console.error('That uploader has no profile yet. Sign in to the app once with that account first.');
  process.exit(1);
}
const files = (function walk(d) {
  return readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? walk(p) : /\.(mp3|m4a|aac|wav|flac|ogg|opus)$/i.test(n) ? [p] : [];
  });
})(dir);
console.log(`Found ${files.length} audio files`);
let done = 0,
  failed = 0;
for (const f of files) {
  const tmp = mkdtempSync(join(tmpdir(), 'lg-'));
  try {
    const m = await parseFile(f, { duration: true });
    const { data: t, error } = await db
      .from('tracks')
      .insert({
        uploader,
        title: m.common.title || basename(f, extname(f)),
        artist: m.common.artist || 'Unknown artist',
        album: m.common.album || '',
        duration_s: Math.round(m.format.duration || 0),
        status: 'processing',
      })
      .select('id')
      .single();
    if (error) throw new Error(error.message);
    const full = join(tmp, 'full.m4a'),
      prev = join(tmp, 'preview.m4a');
    execFileSync('ffmpeg', [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-i',
      f,
      '-vn',
      '-map_metadata',
      '-1',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-movflags',
      '+faststart',
      full,
    ]);
    execFileSync('ffmpeg', [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-i',
      f,
      '-vn',
      '-map_metadata',
      '-1',
      '-t',
      '40',
      '-af',
      'afade=t=out:st=37:d=3',
      '-c:a',
      'aac',
      '-b:a',
      '96k',
      '-movflags',
      '+faststart',
      prev,
    ]);
    const fb = readFileSync(full),
      pb = readFileSync(prev);
    await put(`tracks/${t.id}/full.m4a`, fb, 'audio/mp4');
    await put(`tracks/${t.id}/preview.m4a`, pb, 'audio/mp4');
    let cover = null;
    const pic = m.common.picture?.[0];
    if (pic) {
      const i = join(tmp, 'c'),
        o = join(tmp, 'c.jpg');
      (await import('node:fs')).writeFileSync(i, pic.data);
      try {
        execFileSync('ffmpeg', [
          '-hide_banner',
          '-loglevel',
          'error',
          '-y',
          '-i',
          i,
          '-vf',
          "scale='min(400,iw)':-2",
          '-frames:v',
          '1',
          '-q:v',
          '4',
          o,
        ]);
        cover = `covers/${t.id}.jpg`;
        await put(cover, readFileSync(o), 'image/jpeg');
      } catch {}
    }
    await db.from('track_files').insert([
      { track_id: t.id, kind: 'full', path: `tracks/${t.id}/full.m4a`, bytes: fb.length },
      { track_id: t.id, kind: 'preview', path: `tracks/${t.id}/preview.m4a`, bytes: pb.length },
    ]);
    await db.from('tracks').update({ status: 'ready', cover_path: cover }).eq('id', t.id);
    done++;
    console.log(`  ✓ ${basename(f)}`);
  } catch (e) {
    failed++;
    console.log(`  ✗ ${basename(f)}: ${e.message}`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
console.log(`\nImported ${done}, failed ${failed}`);
