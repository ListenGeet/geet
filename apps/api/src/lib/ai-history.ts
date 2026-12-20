import {
  AI_HISTORY_CHARS_MAX,
  AI_HISTORY_MAX,
  AI_HISTORY_MESSAGE_MAX,
  AI_INPUT_MAX,
} from '@geet/shared';

export type AiHistoryMessage = { role: 'user' | 'assistant'; content: string };

function clampEnv(name: string, fallback: number, min: number, max: number) {
  const value = Number(process.env[name] ?? fallback);
  return Number.isFinite(value) ? Math.max(min, Math.min(Math.floor(value), max)) : fallback;
}

export function aiHistoryLimits() {
  return {
    inputMax: clampEnv('AI_INPUT_MAX', AI_INPUT_MAX, 1, 500),
    historyMax: clampEnv('AI_HISTORY_MAX', AI_HISTORY_MAX, 1, 100),
    messageMax: clampEnv('AI_HISTORY_MESSAGE_MAX', AI_HISTORY_MESSAGE_MAX, 500, 20000),
    charsMax: clampEnv('AI_HISTORY_CHARS_MAX', AI_HISTORY_CHARS_MAX, 1000, 100000),
  };
}

export function validateLatestPrompt(
  messages: AiHistoryMessage[],
  limits = aiHistoryLimits(),
): string | null {
  if (!messages.length) return 'Ask a question.';
  const latest = messages[messages.length - 1];
  if (!latest || latest.role !== 'user') return 'The latest message must be from the user.';
  if (latest.content.length > limits.inputMax)
    return `New prompt is too long. The maximum is ${limits.inputMax} characters.`;
  return null;
}

export function trimAiHistory(
  messages: AiHistoryMessage[],
  limits = aiHistoryLimits(),
): AiHistoryMessage[] {
  let trimmed = messages.map((message) => ({
    role: message.role,
    content: message.content.slice(0, limits.messageMax),
  }));

  while (trimmed.length > limits.historyMax) trimmed.shift();

  while (
    trimmed.length > 1 &&
    trimmed.reduce((sum, message) => sum + message.content.length, 0) > limits.charsMax
  )
    trimmed.shift();

  // Never return a leading assistant answer, and never remove the latest user prompt.
  while (trimmed.length > 1 && trimmed[0]?.role === 'assistant') trimmed.shift();

  let latestIndex = -1;
  for (let index = trimmed.length - 1; index >= 0; index--) {
    if (trimmed[index]?.role === 'user') {
      latestIndex = index;
      break;
    }
  }
  if (latestIndex < 0 && trimmed.length) trimmed = trimmed.slice(-1);
  return trimmed;
}
