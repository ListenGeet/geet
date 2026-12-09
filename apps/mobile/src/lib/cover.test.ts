import { describe, expect, it } from 'vitest';
import { duotoneFor, hashString } from './cover';
import { coverDuotones } from '@/theme/tokens';
import { detectScript, shouldUppercase, textStyle } from '@/theme/typography.logic';

describe('cover duotone', () => {
  it('is stable for the same title and always one of the 8 pairs', () => {
    expect(duotoneFor('Lover')).toEqual(duotoneFor('Lover'));
    expect(coverDuotones).toContainEqual(duotoneFor('ਦਿਲ'));
    expect(hashString('a')).not.toBe(hashString('b'));
  });
});

describe('typography', () => {
  it('detects script', () => {
    expect(detectScript('Hello')).toBe('latin');
    expect(detectScript('ਪੰਜਾਬੀ')).toBe('gurmukhi');
    expect(detectScript('हिन्दी')).toBe('devanagari');
    expect(detectScript('Geet ਉੱਤੇ ਨਵੇਂ')).toBe('gurmukhi');
  });
  it('applies the Indic rules: +0.1 line height, no tracking, never uppercase', () => {
    const latin = textStyle('display', 'Geet');
    const pa = textStyle('display', 'ਗੀਤ');
    expect(latin.letterSpacing).toBeLessThan(0);
    expect(pa.letterSpacing).toBe(0);
    expect(pa.lineHeight).toBeCloseTo(38 * 1.1, 1);
    expect(shouldUppercase('caption', 'New')).toBe(true);
    expect(shouldUppercase('caption', 'ਨਵੇਂ')).toBe(false);
  });
});
