import { randomBytes } from 'node:crypto';
import { db } from '@/lib/db';
import {
  mcpCors,
  oauthError,
  parseScopes,
  redirectUriAllowed,
  sha256,
  rateLimitIp,
} from '@/lib/mcp-oauth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const cors = mcpCors(request);
  const limited = await rateLimitIp(request, 'register', 20, 3600);
  if (limited) return limited;
  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (contentLength > 64 * 1024) return oauthError('invalid_request', 'Request too large');
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return oauthError('invalid_request', 'Invalid JSON');
  }
  const clientName =
    typeof body.client_name === 'string' && body.client_name.trim()
      ? body.client_name.trim().slice(0, 200)
      : 'MCP client';
  if (
    !Array.isArray(body.redirect_uris) ||
    body.redirect_uris.length < 1 ||
    body.redirect_uris.length > 10
  )
    return oauthError('invalid_redirect_uri', 'Provide between 1 and 10 redirect URIs');
  const redirectUris = body.redirect_uris as unknown[];
  if (redirectUris.some((uri) => typeof uri !== 'string' || !redirectUriAllowed(uri)))
    return oauthError('invalid_redirect_uri', 'Redirect URI is not allowed');
  const method =
    body.token_endpoint_auth_method === 'client_secret_post' ? 'client_secret_post' : 'none';
  const clientId = `geet_mcp_${randomBytes(18).toString('base64url')}`;
  const clientSecret =
    method === 'client_secret_post' ? `geet_cs_${randomBytes(32).toString('base64url')}` : null;
  const { error } = await db()
    .from('mcp_clients')
    .insert({
      client_id: clientId,
      client_name: clientName,
      redirect_uris: redirectUris as string[],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: method,
      client_secret_hash: clientSecret ? sha256(clientSecret) : null,
      scope: parseScopes(typeof body.scope === 'string' ? body.scope : null).join(' '),
    });
  if (error) return oauthError('server_error', 'Registration failed', 500);
  return Response.json(
    {
      client_id: clientId,
      ...(clientSecret ? { client_secret: clientSecret } : {}),
      client_name: clientName,
      redirect_uris: redirectUris,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: method,
      client_secret_expires_at: 0,
      scope: parseScopes(typeof body.scope === 'string' ? body.scope : null).join(' '),
    },
    { status: 201, headers: { 'Cache-Control': 'no-store', ...cors } },
  );
}

export function OPTIONS(request: Request) {
  const cors = mcpCors(request);
  return Object.keys(cors).length
    ? new Response(null, { status: 204, headers: cors })
    : new Response(null, { status: 403 });
}
