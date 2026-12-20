/**
 * Ask Geet. POST /api/ai/chat answers with Server-Sent Events in this order:
 *   `cards`  JSON array of { tracks?, play?, proposal? } built from server data. Sent once, after
 *            any tools have run and before the final text; omitted when there are no cards.
 *   `text`   JSON string chunks, forwarded as the model produces them
 *   `done`   { remaining } messages left today
 *   `error`  { message } if the provider fails after the stream has started
 * The server streams from the model (`stream: true`), so text arrives incrementally.
 * Comment lines (`: ok`) may appear and are ignored by the parser.
 * Playlist writes only happen after the person confirms a proposal (POST /api/ai/confirm).
 */
import { ApiError, GENERIC_MESSAGE, NETWORK_MESSAGE, type Api } from './client';
import type { Track } from './types';

export interface AiProposal {
  action: 'create' | 'add';
  name?: string;
  playlistId?: string;
  playlistName?: string;
  tracks: Track[];
}
export interface AiCard {
  tracks?: Track[];
  play?: Track[];
  proposal?: AiProposal;
}
export interface AiMessage {
  role: 'user' | 'assistant';
  content: string;
  cards?: AiCard[];
}

export const AI_INPUT_MAX = 500;
export const AI_HISTORY_MAX = 20;
export const AI_LOW_WARNING_AT = 5;
export const AI_BUSY_MESSAGE = 'Ask Geet is busy. Try again in a minute.';

export interface SseFrame {
  event: string;
  data: string;
}

/** Splits a buffer into complete frames and returns what is left over (an unfinished frame). */
export function parseSseBuffer(buffer: string): { frames: SseFrame[]; rest: string } {
  const frames: SseFrame[] = [];
  let rest = buffer.replace(/\r\n/g, '\n');
  let split = rest.indexOf('\n\n');
  while (split >= 0) {
    const raw = rest.slice(0, split);
    rest = rest.slice(split + 2);
    let event = 'message';
    const data: string[] = [];
    for (const line of raw.split('\n')) {
      if (line.startsWith('event:')) event = line.slice(6).trim();
      else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''));
    }
    if (data.length) frames.push({ event, data: data.join('\n') });
    split = rest.indexOf('\n\n');
  }
  return { frames, rest };
}

/** UTF-8 decoder that survives a multi-byte character (Gurmukhi, Devanagari) split across chunks. */
export class Utf8StreamDecoder {
  private pending: number[] = [];
  push(bytes: Uint8Array): string {
    const all = this.pending.length ? [...this.pending, ...bytes] : Array.from(bytes);
    this.pending = [];
    // Hold back an incomplete trailing sequence.
    let end = all.length;
    for (let back = 1; back <= 3 && back <= all.length; back++) {
      const b = all[all.length - back]!;
      if ((b & 0xc0) === 0x80) continue; // continuation byte, keep looking for the lead byte
      const need = b >= 0xf0 ? 4 : b >= 0xe0 ? 3 : b >= 0xc0 ? 2 : 1;
      if (need > back) end = all.length - back;
      break;
    }
    this.pending = all.slice(end);
    return decodeUtf8(all.slice(0, end));
  }
  flush(): string {
    const out = decodeUtf8(this.pending);
    this.pending = [];
    return out;
  }
}

export function decodeUtf8(bytes: ArrayLike<number>): string {
  let out = '';
  let i = 0;
  while (i < bytes.length) {
    const b = bytes[i++]!;
    if (b < 0x80) {
      out += String.fromCharCode(b);
      continue;
    }
    const extra = b >= 0xf0 ? 3 : b >= 0xe0 ? 2 : b >= 0xc0 ? 1 : -1;
    if (extra < 0 || i + extra > bytes.length) {
      out += '\ufffd'; // stray continuation byte or a truncated sequence
      continue;
    }
    let cp = b & (0x3f >> extra);
    for (let k = 0; k < extra; k++) cp = (cp << 6) | (bytes[i++]! & 0x3f);
    out += cp > 0x10ffff ? '\ufffd' : String.fromCodePoint(cp);
  }
  return out;
}

export interface AiStreamHandlers {
  onCards: (cards: AiCard[]) => void;
  onText: (chunk: string) => void;
  onDone: (info: { remaining: number | null }) => void;
}

/** Feeds one frame to the handlers. Unknown events and malformed JSON are ignored. */
export function dispatchFrame(frame: SseFrame, h: AiStreamHandlers): void {
  let value: unknown;
  try {
    value = JSON.parse(frame.data);
  } catch {
    return;
  }
  if (frame.event === 'cards' && Array.isArray(value)) h.onCards(value as AiCard[]);
  else if (frame.event === 'text' && typeof value === 'string') h.onText(value);
  else if (frame.event === 'done')
    h.onDone({
      remaining:
        typeof (value as { remaining?: unknown })?.remaining === 'number'
          ? (value as { remaining: number }).remaining
          : null,
    });
  else if (frame.event === 'error')
    throw new ApiError(503, 'capped', (value as { message?: string })?.message ?? AI_BUSY_MESSAGE);
}

/** Why a send failed, so the screen can show the right line and disable the input for the day. */
export type AiFailure = 'daily' | 'busy' | 'network' | 'other';
export function classifyAiError(err: unknown): { kind: AiFailure; message: string } {
  if (err instanceof ApiError) {
    if (err.code === 'network') return { kind: 'network', message: NETWORK_MESSAGE };
    if (/back tomorrow/i.test(err.message)) return { kind: 'daily', message: err.message };
    if (err.status === 429 || err.code === 'capped')
      return { kind: 'busy', message: err.message || AI_BUSY_MESSAGE };
    return { kind: 'other', message: err.message || GENERIC_MESSAGE };
  }
  return { kind: 'other', message: GENERIC_MESSAGE };
}

export function trimHistory(messages: AiMessage[]): AiMessage[] {
  return messages.slice(-AI_HISTORY_MAX);
}

/** The API takes `{role, content}` only. The 500-character cap applies only to the latest prompt. */
export const toWireMessages = (messages: AiMessage[]) =>
  trimHistory(messages).map(({ role, content }, index, list) => ({
    role,
    content:
      index === list.length - 1 && role === 'user' ? content.slice(0, AI_INPUT_MAX) : content,
  }));

export const aiApi = (api: Api) => ({
  /** Confirm a proposal. `create` needs name + trackIds; `add` needs playlistId + trackIds. */
  confirm: (body: {
    action: 'create' | 'add';
    name?: string;
    playlistId?: string;
    trackIds: string[];
  }) =>
    api<{ playlist: { id: string; name: string; count: number } }>('/api/ai/confirm', {
      method: 'POST',
      body,
    }),
});

/** Reads saved history defensively (web does the same): only well-formed user/assistant turns, last 20. */
export function sanitizeHistory(raw: unknown): AiMessage[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (m): m is AiMessage =>
        !!m &&
        typeof m === 'object' &&
        ((m as AiMessage).role === 'user' || (m as AiMessage).role === 'assistant') &&
        typeof (m as AiMessage).content === 'string',
    )
    .slice(-AI_HISTORY_MAX);
}

/** Line under the input: only from 5 questions left; 0 means the input is off for the day. */
export function limitState(remaining: number | null): 'ok' | 'low' | 'none' {
  if (remaining === null) return 'ok';
  if (remaining <= 0) return 'none';
  return remaining <= AI_LOW_WARNING_AT ? 'low' : 'ok';
}
