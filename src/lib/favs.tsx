'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useApp, useToast } from './app';
import { invalidate } from './query';

type FavApi = {
  ids: Set<string>;
  version: number;
  isFav(id: string): boolean;
  toggle(id: string): Promise<void>;
};
const Ctx = createContext<FavApi>({ ids: new Set(), version: 0, isFav: () => false, toggle: async () => {} });
export const useFavs = () => useContext(Ctx);

/** The signed-in user's favourite song ids, loaded once and updated instantly (optimistic) when the heart is tapped. */
export function FavProvider({ children }: { children: React.ReactNode }) {
  const { sb, uid, ready, signedIn } = useApp();
  const toast = useToast();
  const [ids, setIds] = useState<Set<string>>(new Set());
  const [version, setVersion] = useState(0);
  const idsRef = useRef(ids);
  idsRef.current = ids;

  useEffect(() => {
    if (!ready || !signedIn || !uid) {
      setIds(new Set());
      return;
    }
    let off = false;
    sb.from('favorites')
      .select('track_id')
      .eq('user_id', uid)
      .limit(5000)
      .then(
        ({ data }) => {
          if (!off && data) setIds(new Set((data as { track_id: string }[]).map((r) => r.track_id)));
        },
        () => {},
      );
    return () => {
      off = true;
    };
  }, [sb, uid, ready, signedIn]);

  const toggle = useCallback(
    async (id: string) => {
      if (!uid) return;
      const had = idsRef.current.has(id);
      const flip = () =>
        setIds((s) => {
          const n = new Set(s);
          if (n.has(id)) n.delete(id);
          else n.add(id);
          return n;
        });
      flip();
      const { error } = had
        ? await sb.from('favorites').delete().eq('user_id', uid).eq('track_id', id)
        : await sb.from('favorites').insert({ user_id: uid, track_id: id });
      if (error) {
        flip();
        toast('Couldn’t update your favourites. Check your connection and try again.', 'error');
        return;
      }
      setVersion((v) => v + 1);
      invalidate('favs:'); // the Favourites list refetches only if it is open; otherwise on its next visit
      if (!had) toast('Added to Favourites', 'ok');
    },
    [sb, uid, toast],
  );

  const value = useMemo(
    () => ({ ids, version, isFav: (id: string) => ids.has(id), toggle }),
    [ids, version, toggle],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
