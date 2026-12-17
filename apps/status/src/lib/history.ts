import { isHistory } from './summary';
import type { History } from './types';

const DEFAULT_URL = 'https://raw.githubusercontent.com/listengeet/geet/status-data/history.json';

/** Reads the uptime history that the status-probe workflow keeps on the status-data branch. */
export async function loadHistory(
  fetcher: typeof fetch = fetch,
  url = process.env.STATUS_HISTORY_URL || DEFAULT_URL,
): Promise<History | null> {
  try {
    const response = await fetcher(url, { next: { revalidate: 300 } } as RequestInit);
    if (!response.ok) return null;
    const data: unknown = await response.json();
    return isHistory(data) ? data : null;
  } catch {
    return null;
  }
}
