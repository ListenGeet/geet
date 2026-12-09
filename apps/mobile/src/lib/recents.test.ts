import { describe, expect, it } from 'vitest';
import { pushRecent } from './recents';

describe('pushRecent', () => {
  it('puts the newest first and dedupes ignoring case', () => {
    expect(pushRecent(['a', 'B', 'c'], 'b')).toEqual(['b', 'a', 'c']);
  });
  it('ignores blanks and caps at 20', () => {
    expect(pushRecent(['a'], '   ')).toEqual(['a']);
    const long = Array.from({ length: 20 }, (_, i) => `q${i}`);
    expect(pushRecent(long, 'new')).toHaveLength(20);
    expect(pushRecent(long, 'new')[0]).toBe('new');
  });
});
