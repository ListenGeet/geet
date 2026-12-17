export type Status = 'operational' | 'degraded' | 'down';

export interface Target {
  id: string;
  name: string;
  description: string;
  url: string;
  /** HTTP status the endpoint must answer with. */
  expectStatus: number;
  /** Slower than this many milliseconds counts as degraded. */
  degradedMs: number;
  /** When true the body must be JSON with `ok: true`. */
  json?: boolean;
}

export interface ProbeResult {
  id: string;
  status: Status;
  latencyMs: number | null;
  httpStatus: number | null;
  /** Short plain-words reason when the status is not operational. */
  reason?: string;
  checkedAt: string;
}

/** One day of samples for one component. */
export interface DayBucket {
  checks: number;
  ok: number;
  degraded: number;
  latencyTotalMs: number;
  latencySamples: number;
}

export interface History {
  version: 1;
  updatedAt: string;
  /** componentId -> YYYY-MM-DD (UTC) -> bucket */
  days: Record<string, Record<string, DayBucket>>;
}
