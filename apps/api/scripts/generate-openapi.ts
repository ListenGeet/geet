import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  OpenAPIRegistry,
  OpenApiGeneratorV31,
  extendZodWithOpenApi,
} from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';

extendZodWithOpenApi(z);
const registry = new OpenAPIRegistry();
const Track = z
  .object({
    id: z.string().uuid(),
    publicId: z
      .string()
      .regex(/^[a-z0-9]{12}$/)
      .optional(),
    albumId: z
      .string()
      .regex(/^[a-z0-9]{12}$/)
      .optional(),
    title: z.string(),
    artist: z.string(),
    artists: z.array(z.object({ id: z.string().regex(/^[a-z0-9]{12}$/), name: z.string() })),
    credits: z.array(
      z.object({
        artistId: z.string().regex(/^[a-z0-9]{12}$/),
        name: z.string(),
        roles: z.array(
          z.enum([
            'main_artist',
            'featured_artist',
            'composer',
            'lyricist',
            'producer',
            'music_director',
          ]),
        ),
      }),
    ),
    hasLyrics: z.boolean(),
    album: z.string().nullable(),
    language: z.string().nullable(),
    genre: z.string().nullable(),
    durationMs: z.number().nullable(),
    waveform: z.array(z.number()).nullable(),
    coverUrl: z.string(),
  })
  .openapi('Track');
const TrackList = z.object({ items: z.array(Track), next: z.null() }).openapi('TrackList');
const ErrorResponse = z
  .object({ error: z.object({ code: z.string(), message: z.string() }) })
  .openapi('Error');
const Album = z
  .object({
    id: z.string().regex(/^[a-z0-9]{12}$/),
    slug: z.string(),
    title: z.string(),
    artist: z.string(),
    artistId: z.string().regex(/^[a-z0-9]{12}$/),
    tracks: z.array(Track),
  })
  .openapi('Album');
const AlbumCard = z
  .object({
    id: z.string().regex(/^[a-z0-9]{12}$/),
    slug: z.string(),
    title: z.string(),
    artistId: z.string().regex(/^[a-z0-9]{12}$/),
    artist: z.string(),
    coverUrl: z.string(),
  })
  .openapi('AlbumCard');
const ArtistCard = z
  .object({
    id: z.string().regex(/^[a-z0-9]{12}$/),
    slug: z.string(),
    name: z.string(),
    coverUrl: z.string(),
  })
  .openapi('ArtistCard');
const SharedPlaylist = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    trackCount: z.number().int(),
    visibility: z.enum(['public', 'unlisted']),
    updatedAt: z.string(),
    tracks: z.array(Track.extend({ position: z.number().int() })),
  })
  .openapi('SharedPlaylist');
const Artist = z
  .object({
    id: z.string().regex(/^[a-z0-9]{12}$/),
    name: z.string(),
    imageUrl: z.string().nullable().optional(),
    imageCredit: z
      .object({ author: z.string(), license: z.string(), url: z.string().url() })
      .nullable(),
    tracks: z.array(Track),
    trackCount: z.number().int().optional(),
  })
  .openapi('Artist');
const ProfileCard = z
  .object({
    username: z.string(),
    displayName: z.string().nullable().optional(),
    avatarUrl: z.string().nullable().optional(),
  })
  .openapi('PublicProfileCard');
const Health = z.object({
  ok: z.boolean(),
  version: z.string().optional(),
  db: z.string().optional(),
});
const Catalog = z
  .object({
    count: z.number().int(),
    pageSize: z.number().int(),
    tracks: z.array(
      z.object({
        id: z.string().regex(/^[a-z0-9]{12}$/),
        slug: z.string(),
        lastModified: z.string(),
      }),
    ),
    artists: z.array(
      z.object({
        id: z.string().regex(/^[a-z0-9]{12}$/),
        slug: z.string(),
        key: z.string(),
        name: z.string(),
        lastModified: z.string(),
      }),
    ),
    albums: z
      .array(
        z.object({
          id: z.string().regex(/^[a-z0-9]{12}$/),
          slug: z.string(),
          album: z.string(),
          artist: z.string(),
          artistId: z.string().regex(/^[a-z0-9]{12}$/),
          lastModified: z.string(),
        }),
      )
      .optional(),
    playlists: z.array(z.object({ id: z.string().uuid(), lastModified: z.string() })).optional(),
  })
  .openapi('SeoCatalogPage');
const idParam = z.object({ id: z.string() });
const slugParam = z.object({ slug: z.string() });
const idOrKeyParam = z.object({ idOrKey: z.string() });
const keyParam = z.object({ key: z.string() });

function get(
  path: string,
  summary: string,
  schema: z.ZodType,
  request: { params?: z.ZodType; query?: z.ZodType } = {},
) {
  registry.registerPath({
    method: 'get',
    path,
    summary,
    request,
    responses: {
      200: { description: 'Successful response', content: { 'application/json': { schema } } },
      404: {
        description: 'Resource not found',
        content: { 'application/json': { schema: ErrorResponse } },
      },
    },
  });
}

get('/api/health', 'Check API and database health', Health);
get('/api/time', 'Read the server time in milliseconds', z.object({ now: z.number() }));
registry.registerPath({
  method: 'get',
  path: '/api/media-token',
  summary: 'Issue a short-lived signed full-track media pass',
  responses: {
    200: {
      description: 'Media pass or egress limit',
      content: {
        'application/json': {
          schema: z.object({
            token: z.string().nullable(),
            expiresAt: z.number().optional(),
            egressLimited: z.boolean().optional(),
          }),
        },
      },
    },
  },
});
get('/api/tracks', 'List ready tracks', TrackList, {
  query: z.object({
    sort: z.enum(['new', 'popular', 'random']).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    language: z.string().optional(),
    genre: z.string().optional(),
  }),
});
get('/api/tracks/{id}', 'Read a ready track', z.object({ track: Track }), { params: idParam });
get('/api/tracks/{id}/related', 'List related ready tracks', TrackList, { params: idParam });
get(
  '/api/artists',
  'List popular public artists for the artists hub',
  z.object({ items: z.array(ArtistCard) }),
  {
    query: z.object({ limit: z.coerce.number().int().min(1).max(100).optional() }),
  },
);
get('/api/artists/{idOrKey}', 'Read an artist by random id or legacy key', Artist, {
  params: idOrKeyParam,
});
get(
  '/api/artists/{key}/albums',
  'List public albums credited to an artist',
  z.object({
    artist: z.object({ id: z.string().regex(/^[a-z0-9]{12}$/), name: z.string() }),
    items: z.array(AlbumCard),
  }),
  {
    params: keyParam,
    query: z.object({ limit: z.coerce.number().int().min(1).max(100).optional() }),
  },
);
registry.registerPath({
  method: 'get',
  path: '/api/artists/{idOrKey}/image',
  summary: 'Redirect to an artist image by random id or legacy key',
  request: { params: idOrKeyParam },
  responses: {
    302: { description: 'Redirect to the signed artist image URL' },
    404: {
      description: 'Artist image not found',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
});
get('/api/albums/{slug}', 'Read an album and ready tracks', Album, { params: slugParam });
get(
  '/api/albums',
  'List public albums for the albums hub',
  z.object({ items: z.array(AlbumCard) }),
  {
    query: z.object({ limit: z.coerce.number().int().min(1).max(100).optional() }),
  },
);
get('/api/public/playlists/{id}', 'Read a public or unlisted playlist', SharedPlaylist, {
  params: idParam,
});
get('/api/users/{username}', 'Read a public profile card', ProfileCard, {
  params: z.object({ username: z.string() }),
});
get('/api/seo/catalog', 'Read a page of public indexable catalogue entries', Catalog, {
  query: z.object({ page: z.coerce.number().int().min(0).optional() }),
});

const document = new OpenApiGeneratorV31(registry.definitions).generateDocument({
  openapi: '3.1.0',
  info: {
    title: 'ListenGeet Public Read API',
    version: '1.0.0',
    description:
      'ListenGeet public read-only routes. Authentication keys and /v1 routes are not currently provided.',
  },
  servers: [
    {
      url: 'https://api.listengeet.com',
      description:
        'Production API host documented in repository configuration; verify deployment settings.',
    },
  ],
});
const output = `${JSON.stringify(document, null, 2)}\n`;
const target = resolve(process.cwd(), 'openapi.json');
if (process.argv.includes('--check')) {
  const current = await readFile(target, 'utf8').catch(() => '');
  let isCurrent: boolean;
  try {
    isCurrent = JSON.stringify(JSON.parse(current)) === JSON.stringify(document);
  } catch {
    isCurrent = false;
  }
  if (!isCurrent) {
    console.error(
      'apps/api/openapi.json is stale. Run npm run openapi:generate --workspace=@geet/api.',
    );
    process.exitCode = 1;
  }
} else {
  await writeFile(target, output);
}
