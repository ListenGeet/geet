const allowedRepository = 'listengeet/geet';
const cache = new Map<string, { at: number; value: unknown }>();
const CACHE_MS = 10 * 60 * 1000;

class GithubLookupError extends Error {
  constructor(readonly status: number) {
    super(`GitHub lookup failed (${status}).`);
  }
}

function safePath(filePath: string) {
  const normalized = filePath.replace(/\\/g, '/').replace(/^\/+/, '');
  const parts = normalized.split('/');
  return (
    parts.every((part) => part !== '.' && part !== '..') &&
    !parts.some((part) => /^(\.env(?:\..*)?|secrets?|\.branches)$/i.test(part))
  );
}

export function githubToken() {
  return process.env.GH_ASK_GEET_TOKEN?.trim() || null;
}

export async function githubFetch(path: string, init: RequestInit = {}) {
  const key = `${path}:${init.method ?? 'GET'}`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.value;

  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/vnd.github+json');
  headers.set('X-GitHub-Api-Version', '2022-11-28');
  const token = githubToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const baseUrl = path.startsWith('search/')
    ? `https://api.github.com/${path}`
    : `https://api.github.com/repos/${allowedRepository}/${path}`;
  const response = await fetch(baseUrl, {
    ...init,
    headers,
    cache: 'no-store',
  });
  if (!response.ok) throw new GithubLookupError(response.status);
  const value = await response.json();
  cache.set(key, { at: Date.now(), value });
  return value;
}

export async function searchGithub(query: string, limit = 10) {
  const bounded = Math.max(1, Math.min(Math.floor(limit), 20));
  const terms = query
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}\s._-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200);
  if (!terms) return { results: [], error: 'Use plain keywords for GitHub search.' };

  const params = new URLSearchParams({
    q: `${terms} repo:${allowedRepository}`,
    per_page: String(bounded),
  });
  try {
    const result = (await githubFetch(`search/issues?${params}`)) as {
      items?: { title?: string; html_url?: string; body?: string }[];
    };
    return {
      results: (result.items ?? []).map((item) => ({
        title: item.title ?? '',
        url: item.html_url ?? '',
        excerpt: (item.body ?? '').slice(0, 1200),
      })),
    };
  } catch (error) {
    if (error instanceof GithubLookupError && error.status === 422)
      return {
        results: [],
        error: 'GitHub could not process that search. Try simpler keywords.',
      };
    throw error;
  }
}

export async function getGithubFile(filePath: string) {
  if (!safePath(filePath)) throw new Error('That GitHub path is not allowed.');
  const encodedPath = filePath.replace(/\\/g, '/').split('/').map(encodeURIComponent).join('/');
  const params = new URLSearchParams({ ref: 'main' });
  try {
    const result = (await githubFetch(`contents/${encodedPath}?${params}`)) as {
      type?: string;
      content?: string;
      encoding?: string;
      html_url?: string;
    };
    if (
      result.type !== 'file' ||
      result.encoding !== 'base64' ||
      typeof result.content !== 'string'
    )
      return { error: 'File not found.' };
    return {
      path: filePath,
      url: result.html_url ?? '',
      content: Buffer.from(result.content, 'base64').toString('utf8').slice(0, 12000),
    };
  } catch (error) {
    if (error instanceof GithubLookupError && error.status === 404)
      return { error: 'File not found in listengeet/geet on main.' };
    if (error instanceof GithubLookupError && error.status === 422)
      return { error: 'GitHub could not read that file path.' };
    throw error;
  }
}
