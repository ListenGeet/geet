/** Play-history logging rules (web PlayerProvider.logPlay). */
export type Outcome = 'completed' | 'skipped' | 'partial';
export interface HistoryEntry {
  trackId: string;
  listenedMs: number;
  outcome: Outcome;
}

const MAX_QUEUED = 100;

/**
 * Returns the entry to send, or null when nothing should be logged: guests have no history,
 * and a "partial" under 30 s is noise. `POST /api/history` is a single-entry endpoint.
 */
export function decideLog(input: {
  signedIn: boolean;
  trackId: string | null;
  listenedMs: number;
  outcome: Outcome;
}): HistoryEntry | null {
  if (!input.signedIn || !input.trackId) return null;
  const listenedMs = Math.max(0, Math.round(input.listenedMs));
  if (input.outcome === 'partial' && listenedMs < 30_000) return null;
  return { trackId: input.trackId, listenedMs, outcome: input.outcome };
}

/** Offline queue: newest 100 entries are kept and sent when the connection returns. */
export const enqueueHistory = (queue: HistoryEntry[], entry: HistoryEntry): HistoryEntry[] =>
  [...queue, entry].slice(-MAX_QUEUED);

export function isHistoryEntry(v: unknown): v is HistoryEntry {
  const e = v as HistoryEntry;
  return (
    !!e &&
    typeof e.trackId === 'string' &&
    Number.isSafeInteger(e.listenedMs) &&
    (e.outcome === 'completed' || e.outcome === 'skipped' || e.outcome === 'partial')
  );
}
