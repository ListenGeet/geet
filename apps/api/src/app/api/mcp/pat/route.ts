import { db } from '@/lib/db';
import { withUser } from '@/lib/route';
import { preflight } from '@/lib/cors';
import { MCP_SCOPES, type McpScope } from '@geet/shared';
import { randomToken, sha256 } from '@/lib/mcp-oauth';

export const dynamic = 'force-dynamic';

export const POST = withUser(async (request, { profile }) => {
  let body: { name?: unknown; scopes?: unknown; expiresInDays?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'invalid_request' }, { status: 400 });
  }
  const name =
    typeof body.name === 'string' ? body.name.trim().slice(0, 100) : 'Personal access token';
  if (!name) return Response.json({ error: 'invalid_request' }, { status: 400 });
  const expiresInDays =
    body.expiresInDays === 30 || body.expiresInDays === 365 ? body.expiresInDays : 90;
  const scopes = Array.isArray(body.scopes)
    ? body.scopes.filter(
        (scope): scope is McpScope =>
          typeof scope === 'string' && (MCP_SCOPES as readonly string[]).includes(scope),
      )
    : [];
  if (!scopes.length) return Response.json({ error: 'invalid_request' }, { status: 400 });
  const token = randomToken('geet_pat_');
  const expires = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString();
  const inserted = await db()
    .from('mcp_tokens')
    .insert({
      profile_id: profile.id,
      token_type: 'pat',
      token_hash: sha256(token),
      scope: scopes,
      name,
      expires_at: expires,
    })
    .select('id')
    .single();
  if (inserted.error) return Response.json({ error: 'server_error' }, { status: 500 });
  return Response.json(
    { token, expiresAt: expires, scope: scopes },
    { headers: { 'Cache-Control': 'no-store' } },
  );
});

export function OPTIONS(request: Request) {
  return preflight(request);
}
