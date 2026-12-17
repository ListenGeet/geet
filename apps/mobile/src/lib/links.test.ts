import { describe, expect, it } from 'vitest';
import { routeForWebPath, shareUrl, ssoCallbackPath } from './links';

describe('routeForWebPath', () => {
  it('maps the supported content deep-link shapes', () => {
    expect(routeForWebPath('https://listengeet.com/t/abc')).toBe('/track/abc');
    expect(routeForWebPath('https://listengeet.com/song/test-song-abc123def456')).toBe(
      '/track/test-song-abc123def456',
    );
    expect(routeForWebPath('https://listengeet.com/j/K7M2QX')).toBe('/jam/join/K7M2QX');
    expect(routeForWebPath('https://listengeet.com/u/hardeep')).toBe('/user/hardeep');
    expect(routeForWebPath('/playlist/p1')).toBe('/playlist/p1');
    expect(routeForWebPath('https://listengeet.com/artist/abc123def456')).toBe(
      '/artist/abc123def456',
    );
    expect(routeForWebPath('https://listengeet.com/artist/diljit%20dosanjh')).toBe(
      '/artist/diljit%20dosanjh',
    );
  });
  it('accepts the geet:// scheme and search params', () => {
    expect(routeForWebPath('geet://t/abc')).toBe('/track/abc');
    expect(routeForWebPath('/search?genre=Pop')).toBe('/search?genre=Pop');
  });
  it('rejects other hosts and unknown paths', () => {
    expect(routeForWebPath('https://evil.example/t/abc')).toBeNull();
    expect(routeForWebPath('/admin')).toBeNull();
    expect(routeForWebPath('/t')).toBeNull();
  });
  it('builds the same share URLs as the web app', () => {
    expect(shareUrl.track('abc')).toBe('https://listengeet.com/t/abc');
    expect(shareUrl.artist('abc123def456')).toBe('https://listengeet.com/artist/abc123def456');
  });
});

describe('routeForWebPath: push notification links (what apps/api sends)', () => {
  it('maps every url the API puts in a push', () => {
    expect(routeForWebPath('/friends')).toBe('/friends');
    expect(routeForWebPath('/friends?tab=requests')).toBe('/friends?tab=requests');
    expect(routeForWebPath('/notifications')).toBe('/notifications');
    expect(routeForWebPath('/chat/3f2b9c1e-0000-4000-8000-000000000000')).toBe(
      '/chat/3f2b9c1e-0000-4000-8000-000000000000',
    );
    expect(routeForWebPath('/j/K7M2QX')).toBe('/jam/join/K7M2QX');
  });
  it('opens the public static pages in the in-app browser', () => {
    expect(routeForWebPath('/about')).toBe('/about');
    expect(routeForWebPath('/privacy')).toBe('/privacy');
    expect(routeForWebPath('/terms')).toBe('/terms');
    expect(routeForWebPath('/copyright')).toBe('/copyright');
  });
  it('maps album links the intent filter now catches', () => {
    expect(routeForWebPath('https://listengeet.com/album/some-album')).toBe('/album/some-album');
  });
});

describe('ssoCallbackPath', () => {
  it('maps the Google sign-in return link and keeps its query', () => {
    expect(
      ssoCallbackPath('geet://sso-callback?rotating_token_nonce=abc&created_session_id=sess_1'),
    ).toBe('/sso-callback?rotating_token_nonce=abc&created_session_id=sess_1');
    expect(ssoCallbackPath('geet://sso-callback')).toBe('/sso-callback');
    expect(ssoCallbackPath('/sso-callback?x=1')).toBe('/sso-callback?x=1');
  });
  it('ignores everything else', () => {
    expect(ssoCallbackPath('geet://t/abc')).toBeNull();
    expect(ssoCallbackPath('https://listengeet.com/sso-callback')).toBeNull();
  });
});
