import { albumCards, resolveArtist } from '@/lib/catalogue';
import { fail, ok, clientIp } from '@/lib/http';
import { limited, serverError } from '@/lib/route';
import { preflight } from '@/lib/cors';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, context: { params: Promise<{ key: string }> }) {
  try {
    const blocked = await limited(request, `ip:${clientIp(request)}:artist-albums`, 60, 60);
    if (blocked) return blocked;
    const { key } = await context.params;
    const artist = await resolveArtist(key);
    if (!artist) return fail(request, 'not_found', "We don't have that artist.");
    const rawLimit = Number(new URL(request.url).searchParams.get('limit') ?? '100');
    const limit = Math.min(Math.max(Number.isSafeInteger(rawLimit) ? rawLimit : 100, 1), 100);
    return ok(request, {
      artist: { id: artist.id, name: artist.name },
      items: await albumCards(limit, artist.id),
    });
  } catch (error) {
    return serverError(request, error);
  }
}

export function OPTIONS(request: Request) {
  return preflight(request);
}
