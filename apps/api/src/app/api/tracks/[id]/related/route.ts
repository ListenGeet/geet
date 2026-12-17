import { relatedTracks } from '@/lib/catalogue';
import { fail, ok, clientIp } from '@/lib/http';
import { limited, serverError } from '@/lib/route';
import { preflight } from '@/lib/cors';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const blocked = await limited(request, `ip:${clientIp(request)}:related-tracks`, 60, 60);
    if (blocked) return blocked;
    const { id } = await context.params;
    const items = await relatedTracks(id);
    if (!items) return fail(request, 'not_found', 'That song was not found.');
    return ok(request, { items, next: null });
  } catch (error) {
    return serverError(request, error);
  }
}

export function OPTIONS(request: Request) {
  return preflight(request);
}
