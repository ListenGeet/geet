import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSession } from '@/auth';
import { useGateStore } from '@/auth/gate';
import { toast } from '@/components/Toast';
import { useLocale } from '@/i18n';
import { useOnline } from '@/lib/useOnline';
import { bindOwner, hydrate, purgeRemoved, removeAllDownloads } from '@/offline/downloader';
import { configure, flushHistory, init, reset } from './engine';
import { useFavourites } from './favourites';

/**
 * Connects the engine to the React world: current session, locale, gate and toast.
 * Also flushes queued offline plays, seeds favourite flags and stops audio on sign-out.
 */
export function PlayerBridge() {
  const { api, status, me } = useSession();
  const { t } = useLocale();
  const openGate = useGateStore((s) => s.open);
  const online = useOnline();
  const previous = useRef(status);

  configure({
    api,
    signedIn: status === 'ready',
    autoplaySimilar: me?.autoplaySimilar ?? true,
    openGate,
    toast,
    t,
  });

  useEffect(() => init(), []);
  useEffect(() => void hydrate(), []);

  useEffect(() => {
    if (previous.current === 'ready' && status === 'guest') {
      void reset();
      void removeAllDownloads(); // downloads are tied to the account (doc 06)
    }
    previous.current = status;
  }, [status]);

  useEffect(() => {
    if (status === 'ready' && online) void flushHistory();
  }, [status, online]);

  useEffect(() => {
    if (status !== 'ready' || !me?.id) return;
    void bindOwner(me.id).then(() => {
      if (online) void purgeRemoved(api);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, me?.id, online]);

  const favourites = useQuery({
    queryKey: ['favourite-ids', status],
    queryFn: () => api<{ items: { track_id: string }[] }>('/api/favorites'),
    enabled: status === 'ready',
    staleTime: 300_000,
  });
  useEffect(() => {
    const items = favourites.data?.items;
    if (!items) return;
    const ids: Record<string, boolean> = {};
    items.forEach((i) => (ids[i.track_id] = true));
    useFavourites.setState({ ids });
  }, [favourites.data]);

  return null;
}
