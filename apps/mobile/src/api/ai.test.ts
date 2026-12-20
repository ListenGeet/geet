import { describe, expect, it } from 'vitest';
import { ApiError } from './client';
import {
  Utf8StreamDecoder,
  classifyAiError,
  limitState,
  sanitizeHistory,
  dispatchFrame,
  parseSseBuffer,
  toWireMessages,
  trimHistory,
  type AiMessage,
} from './ai';

const frame = (event: string, data: unknown) =>
  `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

describe('parseSseBuffer', () => {
  it('splits complete frames and keeps the unfinished tail', () => {
    const buf = frame('cards', []) + frame('text', 'Hello ') + 'event: text\ndata: "wor';
    const { frames, rest } = parseSseBuffer(buf);
    expect(frames.map((f) => f.event)).toEqual(['cards', 'text']);
    expect(rest).toBe('event: text\ndata: "wor');
  });
  it('accepts CRLF line endings', () => {
    const { frames } = parseSseBuffer('event: done\r\ndata: {"remaining":3}\r\n\r\n');
    expect(frames).toEqual([{ event: 'done', data: '{"remaining":3}' }]);
  });
  it('ignores frames without data', () => {
    expect(parseSseBuffer(': keep-alive\n\n').frames).toEqual([]);
  });
});

describe('dispatchFrame', () => {
  const collect = () => {
    const out = { cards: [] as unknown[], text: '', done: null as unknown };
    return {
      out,
      h: {
        onCards: (c: unknown[]) => (out.cards = c),
        onText: (t: string) => (out.text += t),
        onDone: (d: unknown) => (out.done = d),
      },
    };
  };
  it('routes cards, text and done like the web screen', () => {
    const { out, h } = collect();
    const buf =
      frame('cards', [{ tracks: [{ id: 't1' }] }]) +
      frame('text', 'ਸਤ ਸ੍ਰੀ ') +
      frame('text', 'ਅਕਾਲ') +
      frame('done', { remaining: 4 });
    for (const f of parseSseBuffer(buf).frames) dispatchFrame(f, h);
    expect(out.cards).toEqual([{ tracks: [{ id: 't1' }] }]);
    expect(out.text).toBe('ਸਤ ਸ੍ਰੀ ਅਕਾਲ');
    expect(out.done).toEqual({ remaining: 4 });
  });
  it('skips malformed JSON and unknown events', () => {
    const { out, h } = collect();
    dispatchFrame({ event: 'text', data: '{oops' }, h);
    dispatchFrame({ event: 'mystery', data: '1' }, h);
    expect(out.text).toBe('');
  });
  it('turns an error event into an ApiError', () => {
    const { h } = collect();
    expect(() =>
      dispatchFrame(
        { event: 'error', data: '{"message":"Ask Geet is busy. Try again in a minute."}' },
        h,
      ),
    ).toThrow(ApiError);
  });
});

describe('Utf8StreamDecoder', () => {
  it('never splits a Gurmukhi character across chunks', () => {
    const text = 'ਪੰਜਾਬੀ ਗਾਣੇ and हिन्दी 🎵';
    const bytes = new TextEncoder().encode(text);
    for (let cut = 1; cut < bytes.length; cut++) {
      const d = new Utf8StreamDecoder();
      const out = d.push(bytes.slice(0, cut)) + d.push(bytes.slice(cut)) + d.flush();
      expect(out).toBe(text);
    }
  });
  it('decodes one byte at a time', () => {
    const text = 'गीत ♪';
    const d = new Utf8StreamDecoder();
    let out = '';
    for (const b of new TextEncoder().encode(text)) out += d.push(new Uint8Array([b]));
    expect(out + d.flush()).toBe(text);
  });
});

describe('history and errors', () => {
  const msgs = (n: number): AiMessage[] =>
    Array.from({ length: n }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `m${i}` }));
  it('keeps the last 20 turns', () => {
    expect(trimHistory(msgs(25))).toHaveLength(20);
    expect(trimHistory(msgs(25))[0]?.content).toBe('m5');
  });
  it('caps only the latest prompt, while preserving a long assistant answer', () => {
    const wire = toWireMessages([
      { role: 'assistant', content: 'x'.repeat(3000), cards: [{}] },
      { role: 'user', content: 'ok', cards: [{}] },
    ]);
    expect(wire).toEqual([
      { role: 'assistant', content: 'x'.repeat(3000) },
      { role: 'user', content: 'ok' },
    ]);
    expect(toWireMessages([{ role: 'user', content: 'x'.repeat(600) }])[0]?.content).toHaveLength(
      500,
    );
  });
  it('classifies the server failures', () => {
    expect(
      classifyAiError(new ApiError(503, 'capped', "You've used today's questions. Back tomorrow."))
        .kind,
    ).toBe('daily');
    expect(
      classifyAiError(new ApiError(429, 'rate_limited', 'Ask Geet is busy. Try again in a minute.'))
        .kind,
    ).toBe('busy');
    expect(
      classifyAiError(new ApiError(503, 'capped', 'Ask Geet is busy. Try again in a minute.')).kind,
    ).toBe('busy');
    expect(classifyAiError(new ApiError(0, 'network', 'x')).kind).toBe('network');
    expect(classifyAiError(new Error('boom')).kind).toBe('other');
  });
});

describe('history and limit helpers', () => {
  it('drops malformed saved turns and keeps the last 20', () => {
    expect(sanitizeHistory('nope')).toEqual([]);
    expect(
      sanitizeHistory([
        { role: 'system', content: 'x' },
        { role: 'user' },
        null,
        { role: 'user', content: 'hi' },
      ]),
    ).toEqual([{ role: 'user', content: 'hi' }]);
    const many = Array.from({ length: 30 }, (_, i) => ({ role: 'user', content: String(i) }));
    expect(sanitizeHistory(many)).toHaveLength(20);
  });
  it('shows the low-count line from 5 left and stops input at 0', () => {
    expect(limitState(null)).toBe('ok');
    expect(limitState(6)).toBe('ok');
    expect(limitState(5)).toBe('low');
    expect(limitState(1)).toBe('low');
    expect(limitState(0)).toBe('none');
  });
});
