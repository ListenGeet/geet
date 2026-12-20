import { mcpPublicUrl } from '@/lib/mcp-oauth';
import { MCP_SCOPES } from '@geet/shared';

export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({
    resource: `${mcpPublicUrl()}/mcp`,
    authorization_servers: [mcpPublicUrl()],
    scopes_supported: MCP_SCOPES,
    bearer_methods_supported: ['header'],
  });
}
