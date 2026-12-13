/* eslint-disable */
// @ts-nocheck
export interface CallOptions {
  method?: 'GET' | 'PATCH' | 'PUT' | 'POST' | 'DELETE';
  body?: unknown;
  /** Resolves a session token, or null for a guest call. */
  token?: () => Promise<string | null>;
  signal?: AbortSignal;
}
