import { randomBytes } from 'node:crypto';
import { db } from '@/lib/db';
import {
  mcpConsentUrl,
  mcpPublicUrl,
  mcpPreflight,
  oauthError,
  parseScopes,
  redirectUriAllowed,
  rateLimitIp,
} from '@/lib/mcp-oauth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const limited = await rateLimitIp(request, 'authorize', 60, 60);
  if (limited) return limited;
  const url = new URL(request.url);
  const responseType = url.searchParams.get('response_type');
  const clientId = url.searchParams.get('client_id');
  const redirectUri = url.searchParams.get('redirect_uri');
  const challenge = url.searchParams.get('code_challenge');
  const challengeMethod = url.searchParams.get('code_challenge_method');
  const state = url.searchParams.get('state');
  const resource = url.searchParams.get('resource');
  if (resource && resource !== `${mcpPublicUrl()}/mcp`)
    return oauthError('invalid_target', 'The requested resource is invalid');
  if (responseType !== 'code') return plainError('unsupported response type');
  if (!clientId || !redirectUri || !redirectUriAllowed(redirectUri))
    return plainError('invalid client or redirect URI');
  if (!challenge || challengeMethod !== 'S256') return plainError('PKCE with S256 is required');
  const { data: client, error } = await db()
    .from('mcp_clients')
    .select('client_id,client_name,redirect_uris')
    .eq('client_id', clientId)
    .maybeSingle();
  if (error || !client || !client.redirect_uris.includes(redirectUri))
    return plainError('invalid client or redirect URI');
  const requestId = randomBytes(32).toString('base64url');
  const scopes = parseScopes(url.searchParams.get('scope')).join(' ');
  const { error: insertError } = await db()
    .from('mcp_auth_requests')
    .insert({
      id: requestId,
      client_id: clientId,
      redirect_uri: redirectUri,
      code_challenge: challenge,
      code_challenge_method: 'S256',
      state,
      scope: scopes,
      resource,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
  if (insertError) return plainError('authorization request could not be created');
  const consent = new URL(mcpConsentUrl());
  consent.searchParams.set('request', requestId);
  return Response.redirect(consent.toString(), 302);
}

export function OPTIONS(request: Request) {
  return mcpPreflight(request);
}

function plainError(message: string): Response {
  return new Response(
    `<!doctype html><html><meta name="robots" content="noindex"><body><p>${escapeHtml(message)}</p></body></html>`,
    {
      status: 400,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    },
  );
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!,
  );
}
