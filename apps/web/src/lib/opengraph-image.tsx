import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { cdnAsset } from './cdn';

const imageSize = { width: 1200, height: 630 };
const fallbackImageUrl = cdnAsset('/og/geet-default-v2.jpg');
const fontBuffers = Promise.all([
  readFile(join(process.cwd(), 'src', 'fonts', 'Inter-latin.woff2')),
  readFile(join(process.cwd(), 'src', 'fonts', 'NotoSansGurmukhi.woff2')),
  readFile(join(process.cwd(), 'src', 'fonts', 'NotoSansDevanagari.woff2')),
]);

type OpenGraphImageData = {
  title: string;
  subtitle: string;
  coverUrl?: string | null;
  apiBaseUrl: string;
};

function shorten(value: string, limit: number) {
  const characters = Array.from(value.trim());
  return characters.length <= limit ? value : `${characters.slice(0, limit - 1).join('')}…`;
}

export function getOpenGraphApiBaseUrl() {
  return process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ?? null;
}

export async function fetchOpenGraphData<T>(path: string): Promise<T | null> {
  const apiBaseUrl = getOpenGraphApiBaseUrl();
  if (!apiBaseUrl) {
    console.warn('[web] Open Graph data unavailable: API URL is not configured.');
    return null;
  }

  try {
    const response = await fetch(`${apiBaseUrl}${path}`, { next: { revalidate: 300 } });
    if (!response.ok) {
      if (response.status !== 404)
        console.warn(`[web] Open Graph data request failed with status ${response.status}.`);
      return null;
    }
    return (await response.json()) as T;
  } catch (error) {
    console.error('[web] Open Graph data request failed:', error);
    return null;
  }
}

async function fetchImageData(url: string, label: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      console.warn(`[web] Open Graph ${label} request failed with status ${response.status}.`);
      return null;
    }
    const contentType = response.headers.get('content-type')?.split(';')[0];
    if (!contentType?.startsWith('image/')) {
      console.warn(`[web] Open Graph ${label} response was not an image.`);
      return null;
    }
    const data = Buffer.from(await response.arrayBuffer()).toString('base64');
    return `data:${contentType};base64,${data}`;
  } catch (error) {
    console.error(`[web] Open Graph ${label} request failed:`, error);
    return null;
  }
}

async function getFallbackImage() {
  const fallback = await fetchImageData(fallbackImageUrl, 'fallback image');
  if (!fallback) throw new Error('The Open Graph fallback image is unavailable.');
  return fallback;
}

export async function renderOpenGraphFallback() {
  const fallback = await getFallbackImage();
  return new ImageResponse(
    <img
      src={fallback}
      alt="Geet"
      width={imageSize.width}
      height={imageSize.height}
      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
    />,
    imageSize,
  );
}

export async function renderOpenGraphImage({
  title,
  subtitle,
  coverUrl,
  apiBaseUrl,
}: OpenGraphImageData) {
  const [loadedFonts, fallback] = await Promise.all([fontBuffers, getFallbackImage()]);
  const [inter, gurmukhi, devanagari] = loadedFonts;
  const cover = coverUrl
    ? await fetchImageData(new URL(coverUrl, `${apiBaseUrl}/`).toString(), 'cover art')
    : null;

  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        width: '100%',
        height: '100%',
        alignItems: 'center',
        gap: 48,
        padding: 48,
        background: '#0B1226',
        color: '#FFFFFF',
        fontFamily: 'Geet Inter, Noto Sans Gurmukhi, Noto Sans Devanagari, sans-serif',
      }}
    >
      <img
        src={cover ?? fallback}
        alt={`${title} cover art`}
        width={500}
        height={500}
        style={{ objectFit: 'cover', borderRadius: 6 }}
      />
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 18 }}>
        <div style={{ color: '#FFDC00', fontSize: 28, fontWeight: 700 }}>GEET</div>
        <div style={{ fontSize: 54, fontWeight: 700, lineHeight: 1.1 }}>{shorten(title, 56)}</div>
        <div style={{ color: '#B3B3B3', fontSize: 34 }}>{shorten(subtitle, 56)}</div>
        <div style={{ color: '#FFDC00', fontSize: 22, marginTop: 28 }}>
          Music sounds better together.
        </div>
      </div>
    </div>,
    {
      ...imageSize,
      fonts: [
        { name: 'Geet Inter', data: inter, weight: 400, style: 'normal' },
        { name: 'Geet Inter', data: inter, weight: 700, style: 'normal' },
        { name: 'Noto Sans Gurmukhi', data: gurmukhi, weight: 400, style: 'normal' },
        { name: 'Noto Sans Devanagari', data: devanagari, weight: 400, style: 'normal' },
      ],
    },
  );
}
