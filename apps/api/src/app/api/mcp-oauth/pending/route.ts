import { db } from '@/lib/db';
import { withUser } from '@/lib/route';
import { mcpPreflight } from '@/lib/mcp-oauth';

export const dynamic = 'force-dynamic';

export const GET = withUser(async (request) => {
  const id = new URL(request.url).searchParams.get('request');
  if (!id) return Response.json({ error: 'invalid_request' }, { status: 400 });
  const { data, error } = await db()
    .from('mcp_auth_requests')
    .select('id,client_id,redirect_uri,scope,expires_at,consumed_at')
    .eq('id', id)
    .maybeSingle();
  if (error || !data || data.consumed_at || new Date(data.expires_at).getTime() <= Date.now())
    return Response.json({ error: 'invalid_request' }, { status: 400 });
  const client = await db()
    .from('mcp_clients')
    .select('client_name,created_at,redirect_uris')
    .eq('client_id', data.client_id)
    .maybeSingle();
  if (client.error || !client.data)
    return Response.json({ error: 'invalid_request' }, { status: 400 });
  return Response.json({
    clientName: client.data.client_name,
    redirectUri: data.redirect_uri,
    scope: data.scope.split(' ').filter(Boolean),
    expiresAt: data.expires_at,
    clientCreatedAt: client.data.created_at,
  });

  export function OPTIONS(request: Request) {
    return mcpPreflight(request);
  }
});
