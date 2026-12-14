/**
 * Network side of Ask Geet. Kept apart from ai.ts because `expo/fetch` pulls in React Native,
 * and everything in ai.ts is unit tested under plain Node.
 */
import { fetch as streamFetch } from 'expo/fetch';
import { ApiError, apiBase, NETWORK_MESSAGE } from './client';
import {
  AI_BUSY_MESSAGE,
  Utf8StreamDecoder,
  dispatchFrame,
  parseSseBuffer,
  toWireMessages,
  type AiMessage,
  type AiStreamHandlers,
} from './ai';

export async function askGeet(
  token: () => Promise<string | null>,
  messages: AiMessage[],
  handlers: AiStreamHandlers,
  signal?: AbortSignal,
): Promise<void> {
  const jwt = await token().catch(() => null);
  let res: Awaited<ReturnType<typeof streamFetch>>;
  try {
    res = await streamFetch(`${apiBase()}/api/ai/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}),
      },
      body: JSON.stringify({ messages: toWireMessages(messages) }),
      signal,
    });
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') throw err;
    throw new ApiError(0, 'network', NETWORK_MESSAGE);
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as {
      error?: { code?: string; message?: string };
    } | null;
    throw new ApiError(
      res.status,
      data?.error?.code ?? 'server_error',
      data?.error?.message ?? AI_BUSY_MESSAGE,
    );
  }
  let buffer = '';
  const feed = (text: string) => {
    buffer += text;
    const { frames, rest } = parseSseBuffer(buffer);
    buffer = rest;
    for (const frame of frames) dispatchFrame(frame, handlers);
  };
  const reader = res.body?.getReader();
  if (!reader) {
    feed(await res.text());
    feed('\n\n');
    return;
  }
  const decoder = new Utf8StreamDecoder();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if (value) feed(decoder.push(value));
  }
  feed(decoder.flush());
  feed('\n\n');
}
