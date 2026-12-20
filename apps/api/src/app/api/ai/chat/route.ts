import { askGeet } from '@/lib/ai';
import { corsFor, preflight } from '@/lib/cors';
import { fail, readJson } from '@/lib/http';
import { rateLimitHit } from '@/lib/repo';
import { serverError, withUser } from '@/lib/route';
import { aiHistoryLimits, trimAiHistory, validateLatestPrompt } from '@/lib/ai-history';

export const dynamic = 'force-dynamic';

export const POST = withUser(async (request, { profile }) => {
  // Per-user first, so one caller cannot drain the shared provider budget.
  const userRpm = Math.max(1, Math.min(60, Number(process.env.AI_USER_RPM || 5)));
  if (!(await rateLimitHit(`ai:user:${profile.id}`, userRpm, 60)))
    return fail(request, 'rate_limited', 'Too many questions. Try again in a minute.', {
      'Retry-After': '60',
    });
  const rpm = Math.max(1, Math.min(120, Number(process.env.AI_GLOBAL_RPM || 30)));
  if (!(await rateLimitHit('ai:global', rpm, 60)))
    return fail(request, 'rate_limited', 'Ask Geet is busy. Try again in a minute.', {
      'Retry-After': '60',
    });
  const parsed = await readJson(request);
  if ('response' in parsed) return parsed.response;
  const messages = (parsed.body as { messages?: unknown })?.messages;
  if (
    !Array.isArray(messages) ||
    messages.length < 1 ||
    messages.some(
      (message) =>
        !message ||
        typeof message !== 'object' ||
        !['user', 'assistant'].includes((message as { role?: string }).role ?? '') ||
        typeof (message as { content?: unknown }).content !== 'string',
    )
  )
    return fail(request, 'invalid', 'Send a valid conversation ending with a user question.');

  const history = messages as { role: 'user' | 'assistant'; content: string }[];
  const promptError = validateLatestPrompt(history);
  if (promptError) return fail(request, 'invalid', promptError);

  const limits = aiHistoryLimits();
  const trimmedHistory = trimAiHistory(history, limits);
  if (!trimmedHistory.length) return fail(request, 'invalid', 'Conversation too long to process.');

  try {
    // Stops the provider call if the person leaves or the stream is cancelled.
    const abort = new AbortController();
    request.signal.addEventListener('abort', () => abort.abort(), { once: true });
    const result = await askGeet(profile.id, trimmedHistory, { signal: abort.signal });
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: string, data: unknown) =>
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        try {
          // A comment line flushes the headers through proxies before the first token.
          controller.enqueue(encoder.encode(': ok\n\n'));
          for await (const event of result.events) {
            if (event.type === 'cards') send('cards', event.cards);
            else send('text', event.text);
          }
          send('done', { remaining: result.remaining });
        } catch (error) {
          if (!abort.signal.aborted) {
            console.error('Ask Geet stream failed', error);
            send('error', { message: 'Ask Geet is busy. Try again in a minute.' });
          }
        }
        try {
          controller.close();
        } catch {
          /* already closed by a cancelled client */
        }
      },
      cancel() {
        abort.abort();
      },
    });
    return new Response(stream, {
      headers: {
        ...corsFor(request),
        'Cache-Control': 'no-store, no-transform',
        'Content-Type': 'text/event-stream; charset=utf-8',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error) {
    if ((error as { code?: string }).code === 'daily_limit')
      return fail(request, 'capped', "You've used today's questions. Back tomorrow.");
    if ((error as { code?: string }).code === 'unavailable')
      return fail(request, 'capped', 'Ask Geet is busy. Try again in a minute.');
    return serverError(request, error);
  }
});

export function OPTIONS(request: Request) {
  return preflight(request);
}
