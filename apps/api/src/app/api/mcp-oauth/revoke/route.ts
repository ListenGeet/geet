import { db } from '@/lib/db';
import { mcpCors, sha256, audit, oauthError } from '@/lib/mcp-oauth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const cors = mcpCors(request);
  const text = await request.text();
  if (new TextEncoder().encode(text).length > 64 * 1024)
    return oauthError('invalid_request', 'Request too large');
  const form = new URLSearchParams(text);
  const token = form.get('token');
  if (token) {
    const row = await db()
      .from('mcp_tokens')
      .select('id,grant_id,profile_id')
      .eq('token_hash', sha256(token))
      .maybeSingle();
    if (!row.error && row.data) {
      await db()
        .from('mcp_tokens')
        .update({ revoked_at: new Date().toISOString() })
        .eq('id', row.data.id);
      if (row.data.grant_id)
        await db()
          .from('mcp_grants')
          .update({ revoked_at: new Date().toISOString() })
          .eq('id', row.data.grant_id);
      audit(row.data.profile_id, null, 'revoke', true);
    }
  }
  return new Response(null, { status: 200, headers: { 'Cache-Control': 'no-store', ...cors } });
}

export function OPTIONS(request: Request) {
  const cors = mcpCors(request);
  return Object.keys(cors).length
    ? new Response(null, { status: 204, headers: cors })
    : new Response(null, { status: 403 });
}
