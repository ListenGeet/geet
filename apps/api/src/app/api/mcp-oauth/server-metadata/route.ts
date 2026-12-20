import { mcpPublicUrl, mcpPreflight } from '@/lib/mcp-oauth';
import { MCP_SCOPES } from '@geet/shared';

export const dynamic = 'force-dynamic';

export function GET() {
  const base = mcpPublicUrl();
  return Response.json({
    issuer: base,
    authorization_endpoint: `${base}/authorize`,
    token_endpoint: `${base}/token`,
    registration_endpoint: `${base}/register`,
    revocation_endpoint: `${base}/revoke`,
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none', 'client_secret_post'],
    scopes_supported: MCP_SCOPES,
  });
}

export function OPTIONS(request: Request) {
  return mcpPreflight(request);
}
