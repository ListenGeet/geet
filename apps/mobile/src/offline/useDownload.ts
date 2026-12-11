import * as Haptics from 'expo-haptics';
import type { Track } from '@/api';
import { useSession } from '@/auth';
import { useRequireAuth } from '@/auth/gate';
import { toast } from '@/components/Toast';
import { useLocale } from '@/i18n';
import { download, removeDownload } from './downloader';
import { useOfflineStore } from './store';

export type DownloadState = 'idle' | 'saving' | 'saved' | 'failed';

/** Download button logic shared by the track menu, full player and Downloads tab. */
export function useDownload(track: Track | null) {
  const { api } = useSession();
  const { t } = useLocale();
  const requireAuth = useRequireAuth();
  const id = track?.id ?? '';
  const saved = useOfflineStore((s) => s.items.some((i) => i.id === id));
  const pct = useOfflineStore((s) => s.progress[id]);
  const failed = useOfflineStore((s) => !!s.failed[id]);
  const state: DownloadState = saved
    ? 'saved'
    : pct !== undefined
      ? 'saving'
      : failed
        ? 'failed'
        : 'idle';

  const start = async () => {
    if (!track || !requireAuth('download')) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await download(track, api, { toast, noSpace: t('dl.noSpace') });
  };
  const toggle = async () => {
    if (!track) return;
    if (state === 'saved') {
      await removeDownload(track.id);
      toast(t('dl.removed'));
    } else if (state !== 'saving') await start();
  };
  return { state, pct: pct ?? 0, start, toggle };
}
