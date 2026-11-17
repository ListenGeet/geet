import { AsyncLocalStorage } from 'node:async_hooks';

type Level = 'debug' | 'info' | 'warn' | 'error';
type Ctx = { route?: string; uid?: string; requestId?: string };

const store = new AsyncLocalStorage<Ctx>();
const order: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };

/** Run `fn` with request context (route, requestId, uid) attached to every log line written inside it. */
export const withLogContext = <T>(ctx: Ctx, fn: () => T): T => store.run({ ...ctx }, fn);
/** Add fields (e.g. uid once known) to the current request's context. No-op outside a request. */
export const setLogContext = (patch: Ctx) => {
  const s = store.getStore();
  if (s) Object.assign(s, patch);
};

const errorFields = (e: unknown) =>
  e instanceof Error
    ? { error: e.message, stack: e.stack?.split('\n').slice(0, 6).join('\n') }
    : e === undefined
      ? {}
      : { error: String(e) };

function write(level: Level, msg: string, fields?: Record<string, unknown>, err?: unknown) {
  const min = order[(process.env.LOG_LEVEL as Level) in order ? (process.env.LOG_LEVEL as Level) : 'info'];
  if (order[level] < min) return;
  const line = JSON.stringify({
    level,
    time: new Date().toISOString(),
    msg,
    ...store.getStore(),
    ...fields,
    ...errorFields(err),
  });
  (level === 'error' ? process.stderr : process.stdout).write(line + '\n');
}

type Reporter = (msg: string, err: unknown, fields?: Record<string, unknown>) => void;
let reporter: Reporter | null = null;
/** Forward every error-level log to an error tracker (set once at server boot). Pass null to detach. */
export const setErrorReporter = (fn: Reporter | null) => {
  reporter = fn;
};

/** Structured JSON logger. Never log tokens, emails or message text. */
export const logger = {
  debug: (msg: string, fields?: Record<string, unknown>) => write('debug', msg, fields),
  info: (msg: string, fields?: Record<string, unknown>) => write('info', msg, fields),
  warn: (msg: string, fields?: Record<string, unknown>, err?: unknown) => write('warn', msg, fields, err),
  error: (msg: string, err?: unknown, fields?: Record<string, unknown>) => {
    write('error', msg, fields, err);
    try {
      reporter?.(msg, err, fields);
    } catch {
      // Reporting must never break the request being logged.
    }
  },
};
