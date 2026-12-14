import { describe, expect, it } from 'vitest';
import { DEFAULT_PREFS, normalizePrefs, pushEnabledFlag, routeFromPushData } from './logic';

describe('routeFromPushData', () => {
  it('follows every url the API sends today', () => {
    expect(routeFromPushData({ url: '/chat/abc' })).toBe('/chat/abc');
    expect(routeFromPushData({ url: '/j/K7M2QX' })).toBe('/jam/join/K7M2QX');
    expect(routeFromPushData({ url: '/friends?tab=requests' })).toBe('/friends?tab=requests');
    expect(routeFromPushData({ url: '/notifications' })).toBe('/friends?bell=1');
    expect(routeFromPushData({ url: 'https://listengeet.com/t/abc' })).toBe('/track/abc');
  });
  it('ignores anything that is not an app path', () => {
    expect(routeFromPushData({ url: 'https://evil.example/chat/abc' })).toBeNull();
    expect(routeFromPushData({ url: 'javascript:alert(1)' })).toBeNull();
    expect(routeFromPushData({ url: '/admin' })).toBeNull();
    expect(routeFromPushData({ url: 42 })).toBeNull();
    expect(routeFromPushData({ url: 'x'.repeat(600) })).toBeNull();
    expect(routeFromPushData(null)).toBeNull();
    expect(routeFromPushData('/chat/abc')).toBeNull();
  });
});

describe('prefs and flag', () => {
  it('only an explicit false turns a category off (matches the API default)', () => {
    expect(normalizePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(normalizePrefs({ messages: false, jams: 'no', extra: false })).toEqual({
      ...DEFAULT_PREFS,
      messages: false,
    });
  });
  it('flag accepts true and 1 only', () => {
    expect(pushEnabledFlag('true')).toBe(true);
    expect(pushEnabledFlag('1')).toBe(true);
    expect(pushEnabledFlag(undefined)).toBe(false);
    expect(pushEnabledFlag('yes')).toBe(false);
  });
});
