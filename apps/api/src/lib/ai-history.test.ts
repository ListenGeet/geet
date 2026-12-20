import { describe, expect, it } from 'vitest';
import { trimAiHistory, validateLatestPrompt } from './ai-history';

describe('Ask Geet history limits', () => {
  it('allows a two-character prompt after a 3000-character assistant answer', () => {
    expect(
      validateLatestPrompt([
        { role: 'user', content: 'Before' },
        { role: 'assistant', content: 'a'.repeat(3000) },
        { role: 'user', content: 'ok' },
      ]),
    ).toBeNull();
  });

  it('rejects a 501-character new prompt with a clear limit message', () => {
    expect(validateLatestPrompt([{ role: 'user', content: 'x'.repeat(501) }])).toContain(
      '500 characters',
    );
  });

  it('trims history oldest-first when the character budget is exceeded', () => {
    const limits = { inputMax: 500, historyMax: 20, messageMax: 4000, charsMax: 1000 };
    const result = trimAiHistory(
      [
        { role: 'user', content: 'old prompt' },
        { role: 'assistant', content: 'z'.repeat(800) },
        { role: 'user', content: 'new prompt' },
        { role: 'assistant', content: 'n'.repeat(400) },
        { role: 'user', content: 'latest' },
      ],
      limits,
    );
    expect(result.at(-1)?.content).toBe('latest');
    expect(result[0]?.content).not.toBe('old prompt');
  });
});
