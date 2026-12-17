import { fail, ok, clientIp } from '@/lib/http';
import { limited, serverError } from '@/lib/route';
import { preflight } from '@/lib/cors';
import { albumPage } from '@/lib/catalogue';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  try {
    const blocked = await limited(request, `ip:${clientIp(request)}:album`, 60, 60);
    if (blocked) return blocked;
    const { slug } = await context.params;
    if (slug.length > 400) return fail(request, 'not_found', 'Album not found.');
    const album = await albumPage(slug.normalize('NFKC').trim().toLocaleLowerCase('en'));
    if (!album) return fail(request, 'not_found', 'Album not found.');
    return ok(request, album);
  } catch (error) {
    return serverError(request, error);
  }
}

export function OPTIONS(request: Request) {
  return preflight(request);
}
