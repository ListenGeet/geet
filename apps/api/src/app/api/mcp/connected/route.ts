import { db } from '@/lib/db';
import { withUser } from '@/lib/route';
import { preflight } from '@/lib/cors';

export const dynamic = 'force-dynamic';

export const GET = withUser(async (request, { profile }) => {
  const grants = await db()
    .from('mcp_grants')
    .select('id,client_id,client_name,scope,last_used_at,created_at')
    .eq('profile_id', profile.id)
    .is('revoked_at', null)
    .order('created_at', { ascending: false });
  const pats = await db()
    .from('mcp_tokens')
    .select('id,name,scope,expires_at,last_used_at,created_at')
    .eq('profile_id', profile.id)
    .eq('token_type', 'pat')
    .is('revoked_at', null)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false });
  if (grants.error || pats.error) throw new Error('Connected apps could not be loaded.');
  return Response.json(
    { grants: grants.data ?? [], pats: pats.data ?? [] },
    { headers: { 'Cache-Control': 'no-store' } },
  );
});

export const POST = withUser(async (request, { profile }) => {
  let body: { grantId?: unknown; tokenId?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'invalid_request' }, { status: 400 });
  }
  if (typeof body.grantId === 'string') {
    await db()
      .from('mcp_grants')
      .update({ revoked_at: new Date().toISOString() })
      .eq('id', body.grantId)
      .eq('profile_id', profile.id);
    await db()
      .from('mcp_tokens')
      .update({ revoked_at: new Date().toISOString() })
      .eq('grant_id', body.grantId);
  } else if (typeof body.tokenId === 'string') {
    await db()
      .from('mcp_tokens')
      .update({ revoked_at: new Date().toISOString() })
      .eq('id', body.tokenId)
      .eq('profile_id', profile.id);
  } else {
    return Response.json({ error: 'invalid_request' }, { status: 400 });
  }
  return Response.json({ revoked: true }, { headers: { 'Cache-Control': 'no-store' } });
});

export function OPTIONS(request: Request) {
  return preflight(request);
}
