import { describe, expect, it } from 'vitest';
import { formatDuration, languageLabel } from './format';

describe('format', () => {
  it('formats durations', () => {
    expect(formatDuration(231_000)).toBe('3:51');
    expect(formatDuration(5_000)).toBe('0:05');
    expect(formatDuration(null)).toBe('');
  });
  it('shows languages in their own script', () => {
    expect(languageLabel('pa')).toBe('ਪੰਜਾਬੀ');
    expect(languageLabel('Ghazal')).toBe('Ghazal');
  });
});
