'use client';
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { usePlayer } from '@/lib/player';
import { SEEK_STEP_S, matchShortcut, openShortcuts } from '@/lib/shortcuts';

/** / search, ? help, ←/→ seek 5 s, M mute. Decisions come from matchShortcut; this only wires them to the app. */
export function useGlobalShortcuts() {
  const router = useRouter();
  const player = usePlayer();
  const p = useRef(player);
  p.current = player; // the player object changes every tick; a ref keeps the listener from being re-added each time
  const volumeBeforeMute = useRef(0.8);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target instanceof HTMLElement ? e.target : null;
      const action = matchShortcut({
        key: e.key,
        shiftKey: e.shiftKey,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        altKey: e.altKey,
        defaultPrevented: e.defaultPrevented,
        tag: el?.tagName ?? '',
        role: el?.getAttribute('role') ?? null,
        editable: !!el?.isContentEditable,
        dialogOpen: !!document.querySelector('[role="dialog"],[role="alertdialog"]'),
      });
      if (!action) return;
      const cur = p.current;
      if (action === 'search') {
        e.preventDefault();
        router.push('/search');
      } else if (action === 'help') {
        e.preventDefault();
        openShortcuts();
      } else if (action === 'mute') {
        e.preventDefault();
        if (cur.volume > 0) {
          volumeBeforeMute.current = cur.volume;
          cur.setVolume(0);
        } else cur.setVolume(volumeBeforeMute.current || 0.8);
      } else if (cur.current) {
        e.preventDefault();
        const step = action === 'seekBack' ? -SEEK_STEP_S : SEEK_STEP_S;
        cur.seek(Math.max(0, Math.min(cur.duration || Infinity, cur.position + step)));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [router]);
}
