export const MCP_SCOPES = [
  'catalogue:read',
  'library:read',
  'social:read',
  'playlists:write',
  'docs:read',
] as const;

export type McpScope = (typeof MCP_SCOPES)[number];

export const MCP_DEFAULT_SCOPES: McpScope[] = [
  'catalogue:read',
  'library:read',
  'social:read',
  'docs:read',
];
