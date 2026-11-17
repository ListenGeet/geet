'use client';
import { useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

/** Counts shown on the nav: friend requests waiting for you, and songs friends sent that you haven't opened. */
export function useNavBadges({
  sb,
  uid,
  enabled,
  path,
}: {
  sb: SupabaseClient;
  uid: string | null;
  enabled: boolean;
  path: string;
}) {
  const [friends, setFriends] = useState(0);
  const [inbox, setInbox] = useState(0);
  const reloadInbox = useRef<() => void>(() => {});

  // One count at start, then live updates; re-checked when the tab comes back to the front.
  useEffect(() => {
    if (!enabled || !uid) {
      setFriends(0);
      setInbox(0);
      reloadInbox.current = () => {};
      return;
    }
    let off = false;
    const loadFriends = () =>
      sb
        .from('friendships')
        .select('id', { count: 'exact', head: true })
        .eq('addressee', uid)
        .eq('status', 'pending')
        .then(({ count }) => {
          if (!off) setFriends(count ?? 0);
        });
    const loadInbox = () =>
      sb
        .from('suggestions')
        .select('id', { count: 'exact', head: true })
        .eq('recipient', uid)
        .eq('seen', false)
        .then(({ count }) => {
          if (!off) setInbox(count ?? 0);
        });
    reloadInbox.current = loadInbox;
    loadFriends();
    loadInbox();
    const ch = sb
      .channel(`shell-friend-badge:${uid}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friendships' }, loadFriends)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'suggestions' }, loadInbox)
      .subscribe();
    const visible = () => {
      if (!document.hidden) {
        loadFriends();
        loadInbox();
      }
    };
    document.addEventListener('visibilitychange', visible);
    return () => {
      off = true;
      document.removeEventListener('visibilitychange', visible);
      sb.removeChannel(ch);
    };
  }, [sb, uid, enabled]);

  // Opening the inbox marks songs as seen, so count again whenever you move to another page.
  useEffect(() => {
    reloadInbox.current();
  }, [path]);

  return { friends, inbox };
}
