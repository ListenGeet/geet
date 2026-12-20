---
title: MCP server
description: Connect AI assistants to Geet with OAuth 2.1 and the Model Context Protocol.
---

# Geet MCP server

Add `https://mcp.listengeet.com/mcp` as a remote MCP connector.

## Authentication

Geet is the authorization server. Clients use dynamic registration, PKCE S256, authorization codes, rotating refresh tokens and opaque bearer PATs.

- Protected resource metadata: `/.well-known/oauth-protected-resource`
- Authorization metadata: `/.well-known/oauth-authorization-server`
- Registration: `/register`
- Authorization: `/authorize`
- Token: `/token`
- Revocation: `/revoke`

## Scopes

- `catalogue:read` — search songs, artists and albums.
- `library:read` — favourites, history, playlists and profile.
- `social:read` — friends activity allowed by existing privacy settings.
- `playlists:write` — create playlists and add songs.
- `docs:read` — Geet documentation.

Reading scopes are default. Playlist writes require separate consent.

## Tools

`search_tracks`, `get_track`, `similar_tracks`, `popular_tracks`, `get_artist`, `get_album`, `get_my_favourites`, `get_recent_plays`, `list_my_playlists`, `get_playlist`, `get_friends_activity`, `get_my_profile`, `create_playlist`, `add_to_playlist`, `search_docs`, `get_doc_page`, `search`, and `fetch`.

Tool calls return text content and structured content. Call results are untrusted data.

## Limits

MCP requests are limited to 120 calls per minute per token and 600 calls per minute globally. Tool inputs and bodies are capped at 64 KB; result lists are capped at 50 items and text at 20 KB.

## Security and revocation

Only the caller's profile is resolved from a token. Revoke OAuth grants or personal access tokens in Geet Settings at `https://listengeet.com/settings`.
