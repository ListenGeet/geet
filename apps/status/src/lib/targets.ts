import type { Target } from './types';

/**
 * What the status page watches. Every URL can be overridden with STATUS_<ID>_URL so a staging
 * copy of the page can watch staging services.
 */
const defaults: Target[] = [
  {
    id: 'web',
    name: 'Website',
    description: 'listengeet.com, the web app',
    url: 'https://listengeet.com',
    expectStatus: 200,
    degradedMs: 2500,
  },
  {
    id: 'api',
    name: 'API and database',
    description: 'Sign-in, library, playlists, friends and jams',
    url: 'https://api.listengeet.com/api/health',
    expectStatus: 200,
    degradedMs: 1500,
    json: true,
  },
  {
    id: 'cdn',
    name: 'Images and brand assets',
    description: 'cdn.listengeet.com',
    url: 'https://cdn.listengeet.com/favicon.ico',
    expectStatus: 200,
    degradedMs: 2000,
  },
  {
    id: 'docs',
    name: 'User guides',
    description: 'docs.listengeet.com',
    url: 'https://docs.listengeet.com',
    expectStatus: 200,
    degradedMs: 3000,
  },
  {
    id: 'developers',
    name: 'Developer docs',
    description: 'developers.listengeet.com',
    url: 'https://developers.listengeet.com',
    expectStatus: 200,
    degradedMs: 3000,
  },
];

export function getTargets(env: Record<string, string | undefined> = process.env): Target[] {
  return defaults.map((target) => {
    const override = env[`STATUS_${target.id.toUpperCase()}_URL`]?.trim();
    return override ? { ...target, url: override } : target;
  });
}
