import { randomUUID } from 'node:crypto';
import { mkdir, open, readFile, rename, stat, unlink } from 'node:fs/promises';
import { dirname } from 'node:path';

const STATE_VERSION = 1;
const MAX_PENDING = 10_000;
const MAX_COMPLETED = 50_000;
const MAX_VIOLATION_KEYS = 50_000;
const MAX_MODERATION_EVENTS = 50_000;
const COMPLETED_TTL_MS = 90 * 24 * 60 * 60 * 1000;
const MODERATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_RETRY_MS = 15 * 60 * 1000;

function emptyState() {
  return {
    entries: new Map(),
    completed: new Map(),
    violations: new Map(),
    executionIds: new Map(),
    lastFailureAt: null,
  };
}

function cloneState(state) {
  return {
    entries: new Map(state.entries),
    completed: new Map(state.completed),
    violations: new Map(
      [...state.violations].map(([key, value]) => [key, { ...value }]),
    ),
    executionIds: new Map(state.executionIds),
    lastFailureAt: state.lastFailureAt,
  };
}

function serializeState(state) {
  return JSON.stringify({
    version: STATE_VERSION,
    entries: [...state.entries.values()],
    completed: [...state.completed],
    violations: [...state.violations],
    executionIds: [...state.executionIds],
    lastFailureAt: state.lastFailureAt,
  });
}

function parseState(raw) {
  const value = JSON.parse(raw);
  if (
    value?.version !== STATE_VERSION ||
    !Array.isArray(value.entries) ||
    !Array.isArray(value.completed) ||
    !Array.isArray(value.violations) ||
    !Array.isArray(value.executionIds)
  )
    throw new Error('Discord delivery state has an unsupported or invalid format.');

  const state = emptyState();
  for (const entry of value.entries) {
    if (
      !entry ||
      typeof entry.eventId !== 'string' ||
      typeof entry.channel !== 'string' ||
      !entry.payload ||
      typeof entry.payload !== 'object' ||
      !Number.isFinite(entry.createdAt) ||
      !Number.isSafeInteger(entry.attempts) ||
      !Number.isFinite(entry.nextAttemptAt)
    )
      throw new Error('Discord delivery state contains an invalid pending event.');
    state.entries.set(entry.eventId, entry);
  }
  for (const item of value.completed) {
    if (!Array.isArray(item) || typeof item[0] !== 'string' || !Number.isFinite(item[1]))
      throw new Error('Discord delivery state contains an invalid delivery receipt.');
    state.completed.set(item[0], item[1]);
  }
  for (const item of value.violations) {
    if (
      !Array.isArray(item) ||
      typeof item[0] !== 'string' ||
      !Number.isSafeInteger(item[1]?.count) ||
      !Number.isFinite(item[1]?.windowStartedAt)
    )
      throw new Error('Discord delivery state contains invalid moderation state.');
    state.violations.set(item[0], item[1]);
  }
  for (const item of value.executionIds) {
    if (!Array.isArray(item) || typeof item[0] !== 'string' || !Number.isFinite(item[1]))
      throw new Error('Discord delivery state contains an invalid moderation receipt.');
    state.executionIds.set(item[0], item[1]);
  }
  state.lastFailureAt = Number.isFinite(value.lastFailureAt) ? value.lastFailureAt : null;
  if (state.entries.size > MAX_PENDING)
    throw new Error('Discord delivery state exceeds the pending event limit.');
  return state;
}

export function retryDelayMs(attempt) {
  const exponent = Math.max(0, Math.min(20, attempt - 1));
  return Math.min(1000 * 2 ** exponent, MAX_RETRY_MS);
}

export class PersistentDeliveryQueue {
  #filePath;
  #lockPath;
  #deliver;
  #now;
  #state = emptyState();
  #opened = false;
  #running = false;
  #worker;
  #processing = false;
  #waiter;
  #mutation = Promise.resolve();
  #lockHandle;

  constructor({ filePath, deliver, now = Date.now }) {
    if (typeof filePath !== 'string' || !filePath)
      throw new Error('A persistent Discord delivery state path is required.');
    if (typeof deliver !== 'function')
      throw new Error('A Discord delivery function is required.');
    this.#filePath = filePath;
    this.#lockPath = `${filePath}.lock`;
    this.#deliver = deliver;
    this.#now = now;
  }

  get health() {
    const pending = [...this.#state.entries.values()];
    return {
      ready: this.#opened,
      pending: pending.length,
      oldestPendingAt: pending.length
        ? Math.min(...pending.map((entry) => entry.createdAt))
        : null,
      lastFailureAt: this.#state.lastFailureAt,
    };
  }

  async open() {
    if (this.#opened) return this;
    await mkdir(dirname(this.#filePath), { recursive: true });
    try {
      await this.#acquireLock();
      let current;
      try {
        current = await readFile(this.#filePath, 'utf8');
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
      this.#state = current === undefined ? emptyState() : parseState(current);
      await this.#persist(this.#state);
      this.#opened = true;
      return this;
    } catch (error) {
      await this.#releaseLock();
      throw error;
    }
  }

  async enqueue({ eventId, eventType, channel, payload }) {
    this.#assertOpen();
    if (typeof eventId !== 'string' || !/^[A-Za-z0-9:_.-]{1,200}$/u.test(eventId))
      throw new Error('Invalid Discord delivery event ID.');
    if (typeof eventType !== 'string' || typeof channel !== 'string')
      throw new Error('Discord delivery type and channel are required.');
    if (!payload || typeof payload !== 'object' || Array.isArray(payload))
      throw new Error('Discord delivery payload must be an object.');
    const serializedPayload = JSON.stringify(payload);
    if (Buffer.byteLength(serializedPayload) > 64 * 1024)
      throw new Error('Discord delivery payload exceeds 64 KiB.');

    const result = await this.#mutate((state) => {
      this.#pruneCompleted(state);
      if (state.completed.has(eventId) || state.entries.has(eventId))
        return { duplicate: true };
      if (state.entries.size >= MAX_PENDING)
        throw new Error('Discord delivery queue is full; refusing to drop the event.');
      state.entries.set(eventId, {
        eventId,
        eventType,
        channel,
        payload,
        createdAt: this.#now(),
        attempts: 0,
        nextAttemptAt: this.#now(),
      });
      return { duplicate: false };
    });
    this.#wake();
    return result;
  }

  async recordViolation(memberKey, executionId, windowMs) {
    this.#assertOpen();
    if (
      typeof memberKey !== 'string' ||
      !/^[a-f0-9]{64}$/u.test(memberKey) ||
      typeof executionId !== 'string' ||
      !/^[a-f0-9]{64}$/u.test(executionId) ||
      !Number.isSafeInteger(windowMs) ||
      windowMs < 1
    )
      throw new Error('Invalid moderation event state.');

    return this.#mutate((state) => {
      this.#pruneModeration(state);
      const existing = state.violations.get(memberKey);
      if (state.executionIds.has(executionId))
        return { duplicate: true, count: existing?.count ?? 0 };

      if (state.executionIds.size >= MAX_MODERATION_EVENTS) {
        const oldest = [...state.executionIds].sort((a, b) => a[1] - b[1])[0];
        if (oldest) state.executionIds.delete(oldest[0]);
      }
      const now = this.#now();
      state.executionIds.set(executionId, now);
      const current =
        existing && now - existing.windowStartedAt <= windowMs
          ? { count: existing.count + 1, windowStartedAt: existing.windowStartedAt }
          : { count: 1, windowStartedAt: now };
      state.violations.set(memberKey, current);
      if (state.violations.size > MAX_VIOLATION_KEYS) {
        const oldest = [...state.violations].sort(
          (a, b) => a[1].windowStartedAt - b[1].windowStartedAt,
        )[0];
        if (oldest && oldest[0] !== memberKey) state.violations.delete(oldest[0]);
      }
      return { duplicate: false, count: current.count };
    });
  }

  start() {
    this.#assertOpen();
    if (this.#running) return;
    this.#running = true;
    this.#worker = this.#run();
  }

  async processNext() {
    this.#assertOpen();
    if (this.#processing) return false;
    const entry = [...this.#state.entries.values()]
      .filter((candidate) => candidate.nextAttemptAt <= this.#now())
      .sort((a, b) => a.nextAttemptAt - b.nextAttemptAt)[0];
    if (!entry) return false;

    this.#processing = true;
    try {
      try {
        await this.#deliver(entry);
      } catch (error) {
        const attempts = entry.attempts + 1;
        const delay = retryDelayMs(attempts);
        await this.#mutate((state) => {
          if (!state.entries.has(entry.eventId)) return;
          state.entries.set(entry.eventId, {
            ...entry,
            attempts,
            nextAttemptAt: this.#now() + delay,
          });
          state.lastFailureAt = this.#now();
        });
        const failure = Number.isInteger(error?.status)
          ? `HTTP ${error.status}`
          : error instanceof Error
            ? error.name
            : 'unknown error';
        console.error(
          `[discord] delivery failed (${failure}); retrying event type ${entry.eventType}, channel ${entry.channel}, attempt ${attempts} in ${delay}ms`,
        );
        return true;
      }

      await this.#mutate((state) => {
        if (!state.entries.has(entry.eventId)) return;
        state.entries.delete(entry.eventId);
        state.completed.set(entry.eventId, this.#now());
        this.#pruneCompleted(state);
      });
      return true;
    } finally {
      this.#processing = false;
      this.#wake();
    }
  }

  async close() {
    if (this.#running) {
      this.#running = false;
      this.#wake();
      await this.#worker;
    }
    this.#opened = false;
    await this.#releaseLock();
  }

  async #run() {
    while (this.#running) {
      const next = [...this.#state.entries.values()].sort(
        (a, b) => a.nextAttemptAt - b.nextAttemptAt,
      )[0];
      if (next && next.nextAttemptAt <= this.#now()) {
        try {
          await this.processNext();
        } catch (error) {
          console.error(
            '[discord] delivery queue state could not be persisted:',
            error instanceof Error ? error.name : 'unknown error',
          );
          await this.#wait(1000);
        }
      } else {
        const delay = next
          ? Math.min(Math.max(1, next.nextAttemptAt - this.#now()), 60_000)
          : 60_000;
        await this.#wait(delay);
      }
    }
  }

  async #mutate(change) {
    const operation = this.#mutation.then(async () => {
      const next = cloneState(this.#state);
      const result = change(next);
      await this.#persist(next);
      this.#state = next;
      return result;
    });
    this.#mutation = operation.catch(() => {});
    return operation;
  }

  async #persist(state) {
    const temporaryPath = `${this.#filePath}.${process.pid}.${randomUUID()}.tmp`;
    let handle;
    try {
      handle = await open(temporaryPath, 'wx', 0o600);
      await handle.writeFile(serializeState(state), 'utf8');
      await handle.sync();
      await handle.close();
      handle = undefined;
      await rename(temporaryPath, this.#filePath);
    } catch (error) {
      await handle?.close().catch(() => {});
      await unlink(temporaryPath).catch((cleanupError) => {
        if (cleanupError.code !== 'ENOENT') throw cleanupError;
      });
      throw error;
    }
  }

  async #acquireLock() {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        this.#lockHandle = await open(this.#lockPath, 'wx', 0o600);
        await this.#lockHandle.writeFile(`${process.pid}\n`, 'utf8');
        await this.#lockHandle.sync();
        return;
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
        const lockStat = await stat(this.#lockPath).catch(() => null);
        const contents = await readFile(this.#lockPath, 'utf8').catch(() => '');
        const ownerPid = Number(contents.trim());
        let stale = false;
        if (Number.isSafeInteger(ownerPid) && ownerPid > 0) {
          try {
            process.kill(ownerPid, 0);
          } catch (probeError) {
            stale = probeError.code === 'ESRCH';
          }
        } else if (lockStat && Date.now() - lockStat.mtimeMs > 30_000) {
          stale = true;
        }
        if (stale) {
          await unlink(this.#lockPath).catch((unlinkError) => {
            if (unlinkError.code !== 'ENOENT') throw unlinkError;
          });
          continue;
        }
        throw new Error(
          `Discord delivery state is already locked${ownerPid ? ` by process ${ownerPid}` : ''}.`,
        );
      }
    }
    throw new Error('Could not acquire the Discord delivery state lock.');
  }

  async #releaseLock() {
    if (!this.#lockHandle) return;
    await this.#lockHandle.close().catch(() => {});
    this.#lockHandle = undefined;
    await unlink(this.#lockPath).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
  }

  #pruneCompleted(state) {
    const minimumTime = this.#now() - COMPLETED_TTL_MS;
    for (const [eventId, completedAt] of state.completed) {
      if (completedAt < minimumTime) state.completed.delete(eventId);
    }
    while (state.completed.size > MAX_COMPLETED) {
      const oldest = [...state.completed].sort((a, b) => a[1] - b[1])[0];
      if (!oldest) break;
      state.completed.delete(oldest[0]);
    }
  }

  #pruneModeration(state) {
    const minimumTime = this.#now() - MODERATION_TTL_MS;
    for (const [key, record] of state.violations) {
      if (record.windowStartedAt < minimumTime) state.violations.delete(key);
    }
    for (const [key, timestamp] of state.executionIds) {
      if (timestamp < minimumTime) state.executionIds.delete(key);
    }
  }

  #wake() {
    if (!this.#waiter) return;
    clearTimeout(this.#waiter.timer);
    const resolve = this.#waiter.resolve;
    this.#waiter = undefined;
    resolve();
  }

  #wait(delay) {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.#waiter = undefined;
        resolve();
      }, delay);
      this.#waiter = { timer, resolve };
    });
  }

  #assertOpen() {
    if (!this.#opened) throw new Error('Discord delivery queue is not open.');
  }
}
