'use client';
/** Client side of recommendations: fetch + short cache (so moving around the app does not re-score), and the reason labels. */
import { api } from '@/lib/format';
import type { HomeRecs, Rec } from '@/lib/types';

const KEY = 'lg_cache_recs';
const TTL = 5 * 60_000;
let mem: { at: number; uid: string; data: HomeRecs } | null = null;
const offline = () => typeof navigator !== 'undefined' && !navigator.onLine;

/** Home shelves. Kept for five minutes in memory, and the last copy is stored on the device so Home still shows them offline. */
export async function homeRecs(uid: string, force = false): Promise<HomeRecs> {
  if (offline()) {
    try {
      const c = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (c?.uid === uid && c.data) return c.data as HomeRecs;
    } catch {}
    return { madeForYou: [], because: [], dailyMix: null };
  }
  if (!force && mem && mem.uid === uid && Date.now() - mem.at < TTL) return mem.data;
  const data = await api<HomeRecs>('/api/recommendations/home');
  mem = { at: Date.now(), uid, data };
  try {
    localStorage.setItem(KEY, JSON.stringify({ uid, data }));
  } catch {}
  return data;
}
export const forgetRecs = () => {
  mem = null;
  try {
    localStorage.removeItem(KEY);
  } catch {}
};

/** Songs that fit after `trackId` (never any of `exclude`). */
export async function similarTo(trackId: string, exclude: string[] = [], limit = 12): Promise<Rec[]> {
  const r = await api<{ tracks: Rec[] }>('/api/recommendations/similar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ track: trackId, exclude: exclude.slice(-150), limit }),
  });
  return r.tracks;
}

const dayPart = () => {
  const h = new Date().getHours();
  return h >= 5 && h < 12 ? 'morning' : h < 17 ? 'afternoon' : h < 22 ? 'evening' : 'night';
};
/** One short line saying why a song was picked. */
export function reasonLabel(t: Rec): string | null {
  switch (t.reason) {
    case 'artist':
      return t.artist && t.artist.toLowerCase() !== 'unknown artist' ? `More from ${t.artist}` : null;
    case 'album':
      return t.album ? `From ${t.album}` : null;
    case 'similar':
      return 'Listeners like you play this';
    case 'sequence':
      return 'Often played next';
    case 'friends':
      return 'Your friends like this';
    case 'time':
      return `Fits your ${dayPart()} listening`;
    case 'language':
      return 'In a language you like';
    case 'popular':
      return 'Popular on Geet';
    default:
      return null;
  }
}
