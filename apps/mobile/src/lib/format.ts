/** m:ss for track durations (tabular in the UI). */
export function formatDuration(ms: number | null | undefined): string {
  if (!ms || ms < 0) return '';
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Scripts that map to a language tile label (doc 01: language in its own script). */
export const LANGUAGE_LABELS: Record<string, string> = { pa: 'ਪੰਜਾਬੀ', hi: 'हिन्दी', en: 'English' };
export const languageLabel = (code: string): string => LANGUAGE_LABELS[code] ?? code;
