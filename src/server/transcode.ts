import { spawn } from 'node:child_process';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ffmpegStatic from 'ffmpeg-static';
import { parseBuffer } from 'music-metadata';
import { limits } from '@/lib/env';

const ffmpegBin = () => process.env.FFMPEG_PATH || (ffmpegStatic as unknown as string) || 'ffmpeg';

function run(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpegBin(), ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
    let err = '';
    p.stderr.on('data', (d) => (err += d));
    p.on('error', reject);
    p.on('close', (code) =>
      code === 0 ? resolve() : reject(new Error(`ffmpeg failed: ${err.slice(-300)}`)),
    );
  });
}

export type Processed = {
  full: Buffer;
  preview: Buffer;
  durationS: number;
  title?: string;
  artist?: string;
  album?: string;
  cover?: Buffer;
  lyrics?: string;
};

/** ~128 kbps AAC full copy (+faststart so playback starts early) and a ~40 s preview with a short fade-out. */
export async function processAudio(input: Buffer, fallbackName: string): Promise<Processed> {
  const meta = await parseBuffer(input, undefined, { duration: true }).catch(() => null);
  const dir = await mkdtemp(join(tmpdir(), 'lg-'));
  try {
    const inp = join(dir, 'in'),
      full = join(dir, 'full.m4a'),
      prev = join(dir, 'preview.m4a');
    await writeFile(inp, input);
    await run([
      '-i',
      inp,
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
    const p = limits.previewSeconds;
    await run([
      '-i',
      inp,
      '-vn',
      '-map_metadata',
      '-1',
      '-t',
      String(p),
      '-af',
      `afade=t=out:st=${p - 3}:d=3`,
      '-c:a',
      'aac',
      '-b:a',
      '96k',
      '-movflags',
      '+faststart',
      prev,
    ]);
    const pic = meta?.common.picture?.[0];
    let cover: Buffer | undefined;
    if (pic) cover = await thumbnail(Buffer.from(pic.data)).catch(() => undefined);
    const c = meta?.common;
    return {
      full: await readFile(full),
      preview: await readFile(prev),
      cover,
      durationS: Math.round(meta?.format.duration ?? 0),
      title: c?.title?.trim() || fallbackName,
      artist: c?.artist?.trim(),
      album: c?.album?.trim(),
      lyrics: c?.lyrics?.join('\n').trim() || undefined,
    };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/** Square-ish 400px JPEG thumbnail. */
export async function thumbnail(img: Buffer): Promise<Buffer> {
  const dir = await mkdtemp(join(tmpdir(), 'lg-'));
  try {
    const i = join(dir, 'img'),
      o = join(dir, 'out.jpg');
    await writeFile(i, img);
    await run(['-i', i, '-vf', "scale='min(400,iw)':-2", '-frames:v', '1', '-q:v', '4', o]);
    return await readFile(o);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
