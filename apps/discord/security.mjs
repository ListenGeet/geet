import { createHmac, timingSafeEqual } from 'node:crypto';

export function signature(secret, value) {
  return createHmac('sha256', secret).update(value).digest('hex');
}

function matchesHex(expected, actual) {
  if (!/^[a-f0-9]{64}$/iu.test(actual)) return false;
  const expectedBytes = Buffer.from(expected, 'hex');
  const actualBytes = Buffer.from(actual, 'hex');
  return expectedBytes.length === actualBytes.length && timingSafeEqual(expectedBytes, actualBytes);
}

export function verifyGithubSignature(secret, rawBody, header) {
  const match = /^sha256=([a-f0-9]{64})$/iu.exec(header ?? '');
  return Boolean(secret && match && matchesHex(signature(secret, rawBody), match[1]));
}

export function verifyEventSignature(secret, timestamp, rawBody, header, now = Date.now()) {
  if (!secret || !/^\d{10}$/u.test(timestamp ?? '')) return false;
  if (Math.abs(Math.floor(now / 1000) - Number(timestamp)) > 300) return false;
  const match = /^sha256=([a-f0-9]{64})$/iu.exec(header ?? '');
  return Boolean(match && matchesHex(signature(secret, `${timestamp}.${rawBody}`), match[1]));
}

export class EventDeduplicator {
  #completed = new Map();
  #inFlight = new Set();

  constructor({ ttlMs = 86_400_000, maxEntries = 10_000, now = Date.now } = {}) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
    this.now = now;
  }

  begin(id) {
    this.#expire();
    if (this.#completed.has(id) || this.#inFlight.has(id)) return false;
    this.#inFlight.add(id);
    return true;
  }

  commit(id) {
    this.#inFlight.delete(id);
    this.#completed.set(id, this.now());
    this.#expire();
  }

  release(id) {
    this.#inFlight.delete(id);
  }

  #expire() {
    const cutoff = this.now() - this.ttlMs;
    for (const [id, seenAt] of this.#completed) {
      if (seenAt >= cutoff && this.#completed.size <= this.maxEntries) break;
      this.#completed.delete(id);
    }
  }
}
