import { MCP_DEFAULT_SCOPES } from '@geet/shared';
import {
  mcpPublicUrl,
  mcpCors,
  resolveBearerToken,
  audit,
  hasScope,
  sha256,
} from '../../../lib/mcp-oauth';
import { mcpTools, mcpToolByName } from '../../../lib/tools/registry';
import { db } from '../../../lib/db';
import { limited } from '../../../lib/route';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const landingUrl = () => mcpPublicUrl();

export function GET(request: Request) {
  const host = new URL(request.url).host;
  if (host === 'mcp.listengeet.com' && new URL(request.url).pathname === '/') {
    const publicUrl = landingUrl();
    const mcpUrl = `${publicUrl}/mcp`;
    const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Geet MCP Server</title><meta name="description" content="Connect any AI assistant to your own Geet music data with the official Geet MCP server.">
<meta name="canonical" content="${publicUrl}/"><meta property="og:title" content="Geet MCP Server"><meta property="og:description" content="Your music, playlists and favourites in the AI tools you choose."><meta property="og:type" content="website"><meta property="og:url" content="${publicUrl}/">
<style>
:root{color-scheme:light dark;--bg:#f7f8fa;--panel:#fff;--text:#17181c;--muted:#60646d;--brand:#d9ff43;--brandInk:#1a1d12;--line:#dfe3e8}
@media(prefers-color-scheme:dark){:root{--bg:#111216;--panel:#191b20;--text:#f6f7f9;--muted:#afb4bd;--line:#30343b}}
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:var(--bg);color:var(--text);line-height:1.55}main{max-width:980px;margin:auto;padding:48px 20px}header{padding:28px;border:1px solid var(--line);border-radius:20px;background:var(--panel)}h1{font-size:clamp(2rem,8vw,4.6rem);line-height:1;margin:0 0 16px}h2{margin-top:36px}.lede{max-width:720px;font-size:1.12rem;color:var(--muted)}.urlrow{display:flex;gap:10px;margin-top:22px}.urlrow code{flex:1;min-width:0;overflow-wrap:anywhere;padding:12px;border:1px solid var(--line);border-radius:10px;background:var(--bg)}button,a{font:inherit}button{border:0;border-radius:10px;padding:12px 16px;background:var(--brand);color:var(--brandInk);font-weight:700;cursor:pointer}button:focus-visible,a:focus-visible{outline:3px solid #4c8fff;outline-offset:3px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}.card{border:1px solid var(--line);border-radius:14px;padding:18px;background:var(--panel)}pre{overflow:auto;padding:14px;border-radius:10px;background:#101114;color:#eff2f5}footer{margin-top:44px;padding-top:20px;border-top:1px solid var(--line);color:var(--muted)}a{color:inherit}
</style></head><body><main>
<header><h1>Geet MCP Server</h1><p class="lede">Give your AI assistant secure, permission-based access to your own Geet music catalogue, library, playlists and allowed social activity.</p><div class="urlrow"><code id="server-url">${mcpUrl}</code><button type="button" id="copy" aria-label="Copy MCP server URL">Copy</button></div></header>
<h2>Setup</h2><div class="grid">
<section class="card"><h3>Claude</h3><p>Open Settings → Connectors → Add custom connector, then paste the URL above.</p></section>
<section class="card"><h3>ChatGPT</h3><p>Open Settings → Connectors → Add a custom connector, then paste the URL above.</p></section>
<section class="card"><h3>Cursor / VS Code</h3><p>Add to <code>.vscode/mcp.json</code> or Cursor MCP settings:</p><pre>{"mcpServers":{"geet":{"type":"http","url":"${mcpUrl}"}}}</pre></section>
</div><section class="card"><h3>Fallback for local MCP clients</h3><pre>npx mcp-remote ${mcpUrl}</pre></section>
<h2>What it can do</h2><ul><li>“Find Punjabi songs like this track.”</li><li>“Show my favourite songs and recent plays.”</li><li>“Create a playlist named Road Trip with these songs.”</li><li>“What should I listen to tonight?”</li></ul>
<p>Reading scopes are granted by default. Creating or changing playlists needs separate <strong>playlists:write</strong> approval. Catalogue, library, social and documentation scopes are described in plain terms during sign-in consent.</p>
<h2>Privacy and security</h2><p>You sign in with your Geet account and choose what to share. The assistant can access only your own data and only the scopes you approve. Revoke connected apps at any time from <a href="https://listengeet.com/settings">Geet Settings</a>.</p>
<footer><a href="https://docs.listengeet.com">User guide</a> · <a href="https://developers.listengeet.com">Developer docs</a> · <a href="https://listengeet.com">ListenGeet</a> · <a href="https://status.listengeet.com">Status</a></footer>
</main><script>document.getElementById('copy').addEventListener('click',async()=>{const text=document.getElementById('server-url').textContent;await navigator.clipboard.writeText(text);const b=document.getElementById('copy');b.textContent='Copied';setTimeout(()=>b.textContent='Copy',1200)});</script></body></html>`;
    return new Response(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'index,follow',
      },
    });
  }
  return new Response(null, { status: 405, headers: { Allow: 'POST', 'X-Robots-Tag': 'noindex' } });
}

export function OPTIONS(request: Request) {
  const cors = mcpCors(request);
  return Object.keys(cors).length
    ? new Response(null, { status: 204, headers: cors })
    : new Response(null, { status: 403 });
}

export async function POST(request: Request) {
  const cors = mcpCors(request);
  const auth = await resolveBearerToken(request);
  if (!auth) {
    return Response.json(
      { jsonrpc: '2.0', error: { code: -32001, message: 'Unauthorized' } },
      {
        status: 401,
        headers: {
          ...cors,
          'WWW-Authenticate': `Bearer resource_metadata="${mcpPublicUrl()}/.well-known/oauth-protected-resource", scope="${MCP_DEFAULT_SCOPES.join(' ')}"`,
        },
      },
    );
  }
  const limitedPerToken = await limited(request, `mcp:token:${await tokenKey(request)}`, 120, 60);
  if (limitedPerToken) return limitedPerToken;
  const global = await limited(request, 'mcp:global', 600, 60);
  if (global) return global;
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > 64 * 1024)
    return Response.json({ error: 'invalid_request' }, { status: 413, headers: cors });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return rpcError(null, -32700, 'Parse error', cors);
  }
  const id = (body as { id?: unknown }).id ?? null;
  const method = typeof body.method === 'string' ? body.method : '';
  try {
    if (method === 'initialize')
      return rpc(
        id,
        {
          protocolVersion: '2025-03-26',
          capabilities: { tools: {}, resources: {}, prompts: {} },
          serverInfo: { name: 'Geet MCP', version: '1.0.0' },
        },
        cors,
      );
    if (method === 'ping') return rpc(id, {}, cors);
    if (method === 'notifications/initialized')
      return new Response(null, { status: 202, headers: cors });
    if (method === 'tools/list') {
      const tools = mcpTools.map((t) => ({
        name: t.name,
        description: t.description,
        inputSchema: t.inputSchema,
        annotations: t.annotations,
      }));
      return rpc(id, { tools }, cors);
    }
    if (method === 'tools/call') {
      const params = (body.params ?? {}) as { name?: unknown; arguments?: unknown };
      const name = typeof params.name === 'string' ? params.name : '';
      const tool = mcpToolByName.get(name);
      if (!tool) return rpcError(id, -32602, 'Unknown tool', cors);
      const scopes = tool.requiredScopes ?? [tool.requiredScope];
      if (scopes.some((scope) => !auth.scopes.includes(scope))) {
        audit(auth.profileId, auth.clientId, name, false);
        return rpcError(id, -32003, 'Insufficient scope', cors);
      }
      const parsed = tool.zodSchema.safeParse(params.arguments ?? {});
      if (!parsed.success) return rpcError(id, -32602, 'Invalid input', cors);
      const timeout = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Tool timed out')), 10000),
      );
      const value = await Promise.race([
        tool.handler(auth.profileId, parsed.data as Record<string, unknown>),
        timeout,
      ]);
      audit(auth.profileId, auth.clientId, name, true);
      return rpc(id, { ...(value as object), isError: false }, cors);
    }
    if (method === 'resources/list')
      return rpc(
        id,
        {
          resources: [
            { uri: 'geet://me/favourites', name: 'My favourites', mimeType: 'application/json' },
            { uri: 'geet://me/playlists', name: 'My playlists', mimeType: 'application/json' },
          ],
        },
        cors,
      );
    if (method === 'resources/read') {
      const uri = (body.params as { uri?: unknown })?.uri;
      if (uri === 'geet://me/favourites') {
        const tool = mcpToolByName.get('get_my_favourites')!;
        if (!hasScope(auth.scopes, 'library:read'))
          return rpcError(id, -32003, 'Insufficient scope', cors);
        const value = await tool.handler(auth.profileId, { limit: 50 });
        return rpc(
          id,
          {
            contents: [
              { uri, text: JSON.stringify(value.structuredContent), mimeType: 'application/json' },
            ],
          },
          cors,
        );
      }
      if (uri === 'geet://me/playlists') {
        if (!hasScope(auth.scopes, 'library:read'))
          return rpcError(id, -32003, 'Insufficient scope', cors);
        const { data, error } = await db()
          .from('playlists')
          .select('id,name,kind,visibility')
          .eq('owner_id', auth.profileId)
          .eq('kind', 'user')
          .limit(50);
        if (error) throw new Error('Playlists could not be loaded.');
        return rpc(
          id,
          {
            contents: [
              {
                uri,
                text: JSON.stringify({ playlists: data ?? [] }),
                mimeType: 'application/json',
              },
            ],
          },
          cors,
        );
      }
      return rpcError(id, -32602, 'Unknown resource', cors);
    }
    if (method === 'prompts/list')
      return rpc(
        id,
        {
          prompts: [
            {
              name: 'make_a_playlist',
              description: 'Create a playlist for a mood or theme',
              arguments: [{ name: 'mood', description: 'Mood or theme', required: true }],
            },
            { name: 'what_should_i_listen_to', description: 'Suggest what to listen to next' },
          ],
        },
        cors,
      );
    if (method === 'prompts/get') {
      const params = (body.params ?? {}) as { name?: unknown; arguments?: Record<string, unknown> };
      if (params.name === 'make_a_playlist') {
        const mood =
          typeof params.arguments?.mood === 'string' ? params.arguments.mood : 'your current mood';
        return rpc(
          id,
          {
            messages: [
              {
                role: 'user',
                content: {
                  type: 'text',
                  text: `Make me a Geet playlist for ${mood}. Search tracks, then create the playlist only if I have granted playlist write access.`,
                },
              },
            ],
          },
          cors,
        );
      }
      if (params.name === 'what_should_i_listen_to')
        return rpc(
          id,
          {
            messages: [
              {
                role: 'user',
                content: {
                  type: 'text',
                  text: 'Look at my favourites and recent plays, then suggest what I should listen to next.',
                },
              },
            ],
          },
          cors,
        );
      return rpcError(id, -32602, 'Unknown prompt', cors);
    }
    return rpcError(id, -32601, 'Method not found', cors);
  } catch (error) {
    audit(auth.profileId, auth.clientId, method, false);
    return rpcError(
      id,
      -32603,
      error instanceof Error && error.message === 'Tool timed out'
        ? 'Tool timed out'
        : 'Tool call failed',
      cors,
    );
  }
}

async function tokenKey(request: Request) {
  return sha256(request.headers.get('authorization') ?? 'anonymous');
}

function rpc(id: unknown, result: unknown, cors: Record<string, string>): Response {
  return Response.json(
    { jsonrpc: '2.0', id, result },
    { headers: { 'Cache-Control': 'no-store', ...cors } },
  );
}
function rpcError(
  id: unknown,
  code: number,
  message: string,
  cors: Record<string, string>,
): Response {
  return Response.json(
    { jsonrpc: '2.0', id, error: { code, message } },
    { status: code === -32003 ? 403 : 400, headers: { 'Cache-Control': 'no-store', ...cors } },
  );
}
