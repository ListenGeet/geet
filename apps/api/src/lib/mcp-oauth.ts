import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { MCP_DEFAULT_SCOPES, MCP_SCOPES, type McpScope } from '@geet/shared';
import { db } from './db';
import { limited, type UserContext } from './route';

export function mcpPublicUrl(): string {
  return (process.env.MCP_PUBLIC_URL || 'https://mcp.listengeet.com').replace(/\/+$/, '');
}

export function mcpConsentUrl(): string {
  return process.env.MCP_CONSENT_URL || 'https://listengeet.com/connect';
}

export function mcpAllowedOrigins(): string[] {
  return [
    process.env.MCP_ALLOWED_ORIGINS,
    process.env.CORS_ORIGINS,
    'https://claude.ai,https://chatgpt.com,https://listengeet.com',
  ]
    .filter(Boolean)
    .join(',')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function mcpCors(request: Request): Record<string, string> {
  const origin = request.headers.get('origin');
  if (!origin || (origin !== 'https://listengeet.com' && !mcpAllowedOrigins().includes(origin)))
    return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'Authorization,Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    Vary: 'Origin',
  };
}

export function mcpPreflight(request: Request): Response {
  const headers = mcpCors(request);
  return Object.keys(headers).length
    ? new Response(null, { status: 204, headers })
    : new Response(null, { status: 403 });
}

export function oauthError(error: string, description?: string, status = 400): Response {
  return Response.json(
    { error, ...(description ? { error_description: description } : {}) },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function randomToken(prefix: 'geet_at_' | 'geet_rt_' | 'geet_pat_'): string {
  return `${prefix}${randomBytes(32).toString('base64url')}`;
}

export function constantEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function pkceS256(verifier: string, challenge: string): boolean {
  return constantEqual(createHash('sha256').update(verifier).digest('base64url'), challenge);
}

export function parseScopes(value: string | null | undefined): McpScope[] {
  if (!value) return [...MCP_DEFAULT_SCOPES];
  const requested = value.split(/\s+/).filter(Boolean);
  const allowed = requested.filter((scope): scope is McpScope =>
    (MCP_SCOPES as readonly string[]).includes(scope),
  );
  return [...new Set(allowed)];
}

export function hasScope(granted: string[], required: McpScope): boolean {
  return granted.includes(required);
}

export function redirectUriAllowed(value: string): boolean {
  if (!value || value.includes('#') || value.length > 200) return false;
  try {
    const url = new URL(value);
    if (/^https?:$/i.test(url.protocol)) {
      if (url.protocol === 'https:') return true;
      return (
        url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]'
      );
    }
  } catch {
    const match = /^([a-z][a-z0-9+.-]*):\/\/[^?#]+$/i.exec(value);
    const schemeValue = match?.[1];
    if (schemeValue) {
      const scheme = schemeValue.toLowerCase();
      return !['javascript', 'data', 'file'].includes(scheme);
    }
  }
  return false;
}

export async function rateLimitIp(
  request: Request,
  key: string,
  limit: number,
  windowSeconds: number,
) {
  const ip =
    request.headers.get('x-real-ip')?.trim() ||
    request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() ||
    'unknown';
  return limited(request, `mcp:${key}:${ip}`, limit, windowSeconds);
}

export async function resolveBearerToken(request: Request): Promise<{
  profileId: string;
  scopes: McpScope[];
  clientId: string | null;
  grantId: string | null;
} | null> {
  const match = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') ?? '');
  if (!match) return null;
  const token = match[1];
  if (!token || (!token.startsWith('geet_at_') && !token.startsWith('geet_pat_'))) return null;
  const { data, error } = await db()
    .from('mcp_tokens')
    .select('profile_id,scope,grant_id,expires_at,revoked_at')
    .eq('token_hash', sha256(token))
    .maybeSingle();
  if (error || !data) return null;
  if (data.revoked_at || new Date(data.expires_at).getTime() <= Date.now()) return null;
  let clientId: string | null = null;
  if (data.grant_id) {
    const grant = await db()
      .from('mcp_grants')
      .select('client_id,revoked_at')
      .eq('id', data.grant_id)
      .maybeSingle();
    if (grant.error || !grant.data || grant.data.revoked_at) return null;
    clientId = grant.data.client_id;
  }
  await db()
    .from('mcp_tokens')
    .update({ last_used_at: new Date().toISOString() })
    .eq('token_hash', sha256(token));
  return {
    profileId: data.profile_id,
    scopes: (data.scope as McpScope[]).filter((scope) =>
      (MCP_SCOPES as readonly string[]).includes(scope),
    ),
    clientId,
    grantId: data.grant_id ?? null,
  };
}

export function audit(
  profileId: string | null,
  clientId: string | null,
  eventName: string,
  success: boolean,
) {
  void Promise.resolve(
    db().from('mcp_audit_log').insert({
      profile_id: profileId,
      client_id: clientId,
      event_name: eventName,
      success,
    }),
  )
    .then(({ error }) => {
      if (error) console.error('[mcp] audit record failed');
    })
    .catch(() => console.error('[mcp] audit record failed'));
}

export function clerkProfileContext(profile: UserContext['profile']): string {
  return profile.id;
}
