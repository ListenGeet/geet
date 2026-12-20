import { db } from '@/lib/db';
import {
  constantEqual,
  mcpCors,
  oauthError,
  pkceS256,
  randomToken,
  sha256,
  audit,
  rateLimitIp,
} from '@/lib/mcp-oauth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const cors = mcpCors(request);
  const limited = await rateLimitIp(request, 'token', 30, 60);
  if (limited) return limited;
  const text = await request.text();
  if (new TextEncoder().encode(text).length > 64 * 1024)
    return oauthError('invalid_request', 'Request too large');
  const form = new URLSearchParams(text);
  const grantType = form.get('grant_type');
  if (grantType === 'authorization_code') return exchangeCode(request, form, cors);
  if (grantType === 'refresh_token') return exchangeRefresh(request, form, cors);
  return oauthError('unsupported_grant_type');
}

async function exchangeCode(request: Request, form: URLSearchParams, cors: Record<string, string>) {
  const code = form.get('code');
  const redirectUri = form.get('redirect_uri');
  const verifier = form.get('code_verifier');
  const clientId = form.get('client_id');
  if (!code || !redirectUri || !verifier || !clientId) return oauthError('invalid_request');
  const client = await db()
    .from('mcp_clients')
    .select('token_endpoint_auth_method,client_secret_hash')
    .eq('client_id', clientId)
    .maybeSingle();
  if (client.error || !client.data) return oauthError('invalid_client');
  if (client.data.token_endpoint_auth_method === 'client_secret_post') {
    const secret = form.get('client_secret');
    if (
      !secret ||
      !client.data.client_secret_hash ||
      !constantEqual(sha256(secret), client.data.client_secret_hash)
    )
      return oauthError('invalid_client');
  }
  const codeHash = sha256(code);
  const codeRow = await db()
    .from('mcp_authorization_codes')
    .select('*')
    .eq('code_hash', codeHash)
    .maybeSingle();
  if (codeRow.error || !codeRow.data || codeRow.data.consumed_at)
    return oauthError('invalid_grant');
  if (new Date(codeRow.data.expires_at).getTime() <= Date.now()) return oauthError('invalid_grant');
  if (
    codeRow.data.client_id !== clientId ||
    codeRow.data.redirect_uri !== redirectUri ||
    !pkceS256(verifier, codeRow.data.code_challenge)
  )
    return oauthError('invalid_grant');
  const consumed = await db()
    .from('mcp_authorization_codes')
    .update({ consumed_at: new Date().toISOString() })
    .eq('id', codeRow.data.id)
    .is('consumed_at', null)
    .select('id')
    .maybeSingle();
  if (consumed.error || !consumed.data) return oauthError('invalid_grant');
  return issueTokens(
    codeRow.data.profile_id,
    codeRow.data.grant_id,
    codeRow.data.scope,
    codeRow.data.client_id,
    cors,
  );
}

async function exchangeRefresh(
  request: Request,
  form: URLSearchParams,
  cors: Record<string, string>,
) {
  const refreshToken = form.get('refresh_token');
  const clientId = form.get('client_id');
  if (!refreshToken) return oauthError('invalid_request');
  const old = await db()
    .from('mcp_tokens')
    .select('*')
    .eq('token_hash', sha256(refreshToken))
    .eq('token_type', 'refresh')
    .maybeSingle();
  if (
    old.error ||
    !old.data ||
    old.data.revoked_at ||
    new Date(old.data.expires_at).getTime() <= Date.now()
  )
    return oauthError('invalid_grant');
  const grant = await db()
    .from('mcp_grants')
    .select('id,profile_id,client_id,scope,revoked_at')
    .eq('id', old.data.grant_id)
    .maybeSingle();
  if (grant.error || !grant.data || grant.data.revoked_at) return oauthError('invalid_grant');
  if (clientId && grant.data.client_id !== clientId) return oauthError('invalid_grant');
  if (clientId) {
    const client = await db()
      .from('mcp_clients')
      .select('token_endpoint_auth_method,client_secret_hash')
      .eq('client_id', clientId)
      .maybeSingle();
    if (client.error || !client.data) return oauthError('invalid_client');
    if (client.data.token_endpoint_auth_method === 'client_secret_post') {
      const secret = form.get('client_secret');
      if (
        !secret ||
        !client.data.client_secret_hash ||
        !constantEqual(sha256(secret), client.data.client_secret_hash)
      )
        return oauthError('invalid_client');
    }
  }
  const rotate = await db()
    .from('mcp_tokens')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', old.data.id)
    .is('revoked_at', null)
    .select('id')
    .maybeSingle();
  if (rotate.error || !rotate.data) {
    await db()
      .from('mcp_grants')
      .update({ revoked_at: new Date().toISOString() })
      .eq('id', grant.data.id);
    await db()
      .from('mcp_tokens')
      .update({ revoked_at: new Date().toISOString() })
      .eq('grant_id', grant.data.id);
    audit(grant.data.profile_id, grant.data.client_id, 'refresh_reuse', false);
    return oauthError('invalid_grant');
  }
  await db()
    .from('mcp_grants')
    .update({ last_used_at: new Date().toISOString() })
    .eq('id', grant.data.id);
  return issueTokens(
    grant.data.profile_id,
    grant.data.id,
    grant.data.scope,
    grant.data.client_id,
    cors,
  );
}

async function issueTokens(
  profileId: string,
  grantId: string,
  scope: string[],
  clientId: string,
  cors: Record<string, string>,
) {
  const access = randomToken('geet_at_');
  const refresh = randomToken('geet_rt_');
  const now = Date.now();
  const insert = await db()
    .from('mcp_tokens')
    .insert([
      {
        grant_id: grantId,
        profile_id: profileId,
        token_type: 'access',
        token_hash: sha256(access),
        scope,
        expires_at: new Date(now + 60 * 60 * 1000).toISOString(),
      },
      {
        grant_id: grantId,
        profile_id: profileId,
        token_type: 'refresh',
        token_hash: sha256(refresh),
        scope,
        expires_at: new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ]);
  if (insert.error) return oauthError('server_error', 'Token issuance failed', 500);
  audit(profileId, clientId, 'token_issue', true);
  return Response.json(
    {
      access_token: access,
      token_type: 'Bearer',
      expires_in: 3600,
      refresh_token: refresh,
      scope: scope.join(' '),
    },
    { headers: { 'Cache-Control': 'no-store', ...cors } },
  );
}

export function OPTIONS(request: Request) {
  const cors = mcpCors(request);
  return Object.keys(cors).length
    ? new Response(null, { status: 204, headers: cors })
    : new Response(null, { status: 403 });
}
