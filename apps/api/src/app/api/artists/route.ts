import { publicArtistCards } from '@/lib/catalogue';
import { ok, clientIp } from '@/lib/http';
import { limited, serverError } from '@/lib/route';
import { preflight } from '@/lib/cors';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const blocked = await limited(request, `ip:${clientIp(request)}:artist-hub`, 60, 60);
    if (blocked) return blocked;
    const rawLimit = Number(new URL(request.url).searchParams.get('limit') ?? '24');
    const limit = Math.min(Math.max(Number.isSafeInteger(rawLimit) ? rawLimit : 24, 1), 100);
    return ok(request, { items: await publicArtistCards(limit) });
  } catch (error) {
    return serverError(request, error);
  }
}

export function OPTIONS(request: Request) {
  return preflight(request);
}
