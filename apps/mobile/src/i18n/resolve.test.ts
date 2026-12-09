import { describe, expect, it } from 'vitest';
import { pickLanguage, translate } from './resolve';
import { en, pa, hi } from './strings';

describe('pickLanguage', () => {
  it('prefers the profile, then the saved choice, then the device', () => {
    expect(pickLanguage({ profile: 'hi', saved: 'pa', device: 'en' })).toBe('hi');
    expect(pickLanguage({ saved: 'pa', device: 'en' })).toBe('pa');
    expect(pickLanguage({ device: 'pa-IN' })).toBe('pa');
    expect(pickLanguage({ device: 'hi' })).toBe('hi');
    expect(pickLanguage({ device: 'fr' })).toBe('en');
    expect(pickLanguage({ profile: 'xx', saved: 'yy' })).toBe('en');
  });
});

describe('translate', () => {
  it('interpolates and falls back to English', () => {
    expect(translate('en', 'search.noResults', { query: 'xyz' })).toBe('No songs for “xyz”');
    expect(translate('pa', 'search.recent')).toBe(en['search.recent']);
    expect(translate('pa', 'nav.home')).toBe('ਮੁੱਖ ਪੰਨਾ');
  });
  it('only translates keys that exist in English', () => {
    for (const k of [...Object.keys(pa), ...Object.keys(hi)]) expect(k in en).toBe(true);
  });
});
