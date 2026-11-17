/** Safe accessors for values caught as `unknown`. */
export const errMsg = (e: unknown, fallback = ''): string =>
  e instanceof Error && e.message ? e.message : typeof e === 'string' && e ? e : fallback;

export const errStatus = (e: unknown): number | undefined => {
  const s = (e as { status?: unknown } | null)?.status;
  return typeof s === 'number' ? s : undefined;
};
