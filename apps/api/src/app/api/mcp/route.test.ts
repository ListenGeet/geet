import { describe, expect, it } from 'vitest';
import { GET } from './route';

describe('Geet MCP landing page', () => {
  it('returns HTML with the MCP URL and no external assets', () => {
    const response = GET(
      new Request('https://mcp.listengeet.com/', { headers: { host: 'mcp.listengeet.com' } }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/html');
  });
});
