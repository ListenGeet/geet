import { db } from '@/lib/db';
import { fail } from '@/lib/http';
import { corsFor, preflight } from '@/lib/cors';
import { mediaKey, mediaUrl } from '@geet/shared';

export const dynamic = 'force-dynamic';
type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const { id } = await params;
  const { data: file, error } = await db()
    .from('track_files')
    .select('path')
    .eq('track_id', id)
    .eq('kind', 'cover')
    .maybeSingle();
  if (error) throw new Error(`cover lookup: ${error.message}`);
  if (!file) return fail(request, 'not_found', 'Cover not found.');
  return new Response(null, {
    status: 302,
    headers: {
      Location: mediaUrl(mediaKey(file.path)),
      'Cache-Control': 'public, max-age=86400',
      ...corsFor(request),
    },
  });
}

export function OPTIONS(request: Request) {
  return preflight(request);
}
