'use client';
import { useSyncExternalStore } from 'react';

export const LIBRARY_TABS = ['playlists', 'favourites', 'history', 'downloads', 'uploads'] as const;
export type LibraryTab = (typeof LIBRARY_TABS)[number];

/** `#downloads` -> 'downloads'; anything unknown falls back to the first tab. */
export const parseTab = (hash: string): LibraryTab => {
  const h = hash.replace(/^#/, '');
  return (LIBRARY_TABS as readonly string[]).includes(h) ? (h as LibraryTab) : 'playlists';
};

// The open tab lives in the address (#favourites) so refresh and back/forward stay on it. history.replaceState fires no
// event, so we announce changes ourselves; that lets the sidebar and the Library page stay in step.
const CHANGED = 'geet:library-tab';
const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  window.addEventListener('popstate', cb);
  window.addEventListener(CHANGED, cb);
  return () => {
    window.removeEventListener('hashchange', cb);
    window.removeEventListener('popstate', cb);
    window.removeEventListener(CHANGED, cb);
  };
};

export const useLibraryTab = (): LibraryTab =>
  useSyncExternalStore(
    subscribe,
    () => parseTab(window.location.hash),
    () => 'playlists',
  );

export function setLibraryTab(tab: LibraryTab) {
  try {
    history.replaceState(null, '', `#${tab}`);
  } catch {}
  window.dispatchEvent(new Event(CHANGED));
}
