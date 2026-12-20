import { randomBytes } from 'node:crypto';
import { db } from '@/lib/db';
import { withUser } from '@/lib/route';
import { MCP_SCOPES, type McpScope } from '@geet/shared';
import { audit, mcpPreflight, sha256 } from '@/lib/mcp-oauth';

export const dynamic = 'force-dynamic';

export const POST = withUser(async (request, { profile }) => {
  let body: { request?: unknown; scopes?: unknown; deny?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'invalid_request' }, { status: 400 });
  }
  const requestId = typeof body.request === 'string' ? body.request : '';
  if (!requestId) return Response.json({ error: 'invalid_request' }, { status: 400 });
  const pending = await db()
    .from('mcp_auth_requests')
    .select('*')
    .eq('id', requestId)
    .maybeSingle();
  if (
    pending.error ||
    !pending.data ||
    pending.data.consumed_at ||
    new Date(pending.data.expires_at).getTime() <= Date.now()
  )
    return Response.json({ error: 'invalid_request' }, { status: 400 });
  const redirect = new URL(pending.data.redirect_uri);
  if (body.deny === true) {
    redirect.searchParams.set('error', 'access_denied');
    if (pending.data.state) redirect.searchParams.set('state', pending.data.state);
    await db()
      .from('mcp_auth_requests')
      .update({ consumed_at: new Date().toISOString() })
      .eq('id', requestId);
    return Response.json({ redirectUrl: redirect.toString() });
  }
  const chosen: McpScope[] = Array.isArray(body.scopes)
    ? body.scopes.filter(
        (scope): scope is McpScope =>
          typeof scope === 'string' && (MCP_SCOPES as readonly string[]).includes(scope),
      )
    : pending.data.scope
        .split(' ')
        .filter((scope: string): scope is McpScope =>
          (MCP_SCOPES as readonly string[]).includes(scope),
        );
  const readScopes = chosen.filter((scope) => !scope.endsWith(':write'));
  const writeScopes = chosen.filter((scope) => scope === 'playlists:write');
  const scopes = [...new Set([...readScopes, ...writeScopes])];
  const client = await db()
    .from('mcp_clients')
    .select('client_name')
    .eq('client_id', pending.data.client_id)
    .maybeSingle();
  const grant = await db()
    .from('mcp_grants')
    .insert({
      profile_id: profile.id,
      client_id: pending.data.client_id,
      client_name: client.data?.client_name ?? 'MCP client',
      scope: scopes,
    })
    .select('id')
    .single();
  if (grant.error || !grant.data) return Response.json({ error: 'server_error' }, { status: 500 });
  const code = `geet_ac_${randomBytes(32).toString('base64url')}`;
  const codeInsert = await db()
    .from('mcp_authorization_codes')
    .insert({
      code_hash: sha256(code),
      grant_id: grant.data.id,
      profile_id: profile.id,
      client_id: pending.data.client_id,
      redirect_uri: pending.data.redirect_uri,
      code_challenge: pending.data.code_challenge,
      scope: scopes,
      expires_at: new Date(Date.now() + 60 * 1000).toISOString(),
    });

  export function OPTIONS(request: Request) {
    return mcpPreflight(request);
  }
  if (codeInsert.error) return Response.json({ error: 'server_error' }, { status: 500 });
  await db()
    .from('mcp_auth_requests')
    .update({ consumed_at: new Date().toISOString() })
    .eq('id', requestId);
  redirect.searchParams.set('code', code);
  if (pending.data.state) redirect.searchParams.set('state', pending.data.state);
  audit(profile.id, pending.data.client_id, 'grant', true);
  return Response.json({ redirectUrl: redirect.toString() });
});
