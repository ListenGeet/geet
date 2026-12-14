import { describe, expect, it } from 'vitest';
import { activeTab, hidesBottomNav, isTabRoot } from './nav';

describe('bottom nav', () => {
  it('shows on detail pages and hides on full-screen flows', () => {
    expect(hidesBottomNav('/chat/abc')).toBe(false);
    expect(hidesBottomNav('/album/x')).toBe(false);
    expect(hidesBottomNav('/player')).toBe(true);
  });

  it('picks the highlighted tab', () => {
    expect(activeTab('/library', 'index')).toBe('library');
    expect(activeTab('/chat/abc', 'index')).toBe('friends');
    expect(activeTab('/album/x', 'search')).toBe('search');
  });

  it('tells tab roots from detail pages', () => {
    expect(isTabRoot('/')).toBe(true);
    expect(isTabRoot('/chat')).toBe(false);
  });
});
