import * as Haptics from 'expo-haptics';
import { errorMessage, type Track } from '@/api';
import { useSession } from '@/auth';
import { useRequireAuth } from '@/auth/gate';
import { toast } from '@/components/Toast';
import { useLocale } from '@/i18n';
import { useFavourites } from './favourites';

/** Heart toggle: guests get the gate; signed-in users toggle optimistically with rollback. */
export function useFavourite(track: Track | null) {
  const { api } = useSession();
  const { t } = useLocale();
  const requireAuth = useRequireAuth();
  const on = useFavourites((s) => (track ? !!s.ids[track.id] : false));
  const toggle = async () => {
    if (!track || !requireAuth('favourite')) return;
    const next = !on;
    useFavourites.getState().set(track.id, next);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await api('/api/favorites', {
        method: next ? 'POST' : 'DELETE',
        body: { trackId: track.id },
      });
      toast(next ? t('player.favouriteAdded') : t('player.favouriteRemoved'));
    } catch (err) {
      useFavourites.getState().set(track.id, !next);
      toast(errorMessage(err));
    }
  };
  return { on, toggle };
}
