import { Pressable, ScrollView, View } from 'react-native';
import { Plus } from 'phosphor-react-native';
import { create } from 'zustand';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { errorMessage, libraryApi, type Track } from '@/api';
import { useSession } from '@/auth';
import { useLocale } from '@/i18n';
import { colors, layout } from '@/theme';
import { useNamePrompt } from './Dialogs';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { T } from './Text';
import { toast } from './Toast';

export const usePlaylistPicker = create<{
  track: Track | null;
  open: (t: Track) => void;
  close: () => void;
}>((set) => ({
  track: null,
  open: (track) => set({ track }),
  close: () => set({ track: null }),
}));

/** "Add to playlist" sheet: your playlists plus a New playlist row (the song is added to it). */
export function PlaylistPickerHost() {
  const { track, close } = usePlaylistPicker();
  const { api, status } = useSession();
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const lib = libraryApi(api);
  const askName = useNamePrompt((s) => s.ask);
  const list = useQuery({
    queryKey: ['playlists'],
    queryFn: () => lib.playlists(),
    enabled: status === 'ready' && !!track,
  });
  const mine = (list.data?.items ?? []).filter((p) => p.kind === 'user');

  const add = async (id: string, name: string) => {
    if (!track) return;
    const already = mine
      .find((p) => p.id === id)
      ?.playlist_tracks.some((r) => r.track_id === track.id);
    close();
    if (already) return toast(t('lib.alreadyIn', { name }));
    try {
      await lib.addToPlaylist(id, track.id);
      toast(t('lib.addedToPlaylist', { name }));
      void queryClient.invalidateQueries({ queryKey: ['playlists'] });
    } catch (err) {
      toast(errorMessage(err));
    }
  };
  const create = () => {
    const target = track;
    close();
    askName({
      title: t('lib.newPlaylist'),
      submitLabel: t('lib.create'),
      run: async (name) => {
        try {
          const made = await lib.createPlaylist(name);
          if (target) await lib.addToPlaylist(made.id, target.id);
          toast(t('lib.addedToPlaylist', { name }));
          void queryClient.invalidateQueries({ queryKey: ['playlists'] });
        } catch (err) {
          toast(errorMessage(err));
        }
      },
    });
  };
  return (
    <Sheet open={track !== null} onClose={close} label={t('lib.addToPlaylist')}>
      <T variant="h2" style={{ paddingHorizontal: 24, paddingBottom: 8 }}>
        {t('lib.addToPlaylist')}
      </T>
      <ScrollView style={{ maxHeight: 360 }}>
        <Pressable
          accessibilityRole="button"
          onPress={create}
          style={({ pressed }) => ({
            height: 52,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 16,
            paddingHorizontal: 24,
            backgroundColor: pressed ? colors.raised : 'transparent',
          })}
        >
          <Icon as={Plus} color={colors.accent} />
          <T variant="rowTitle" color={colors.accent}>
            {t('lib.newPlaylist')}
          </T>
        </Pressable>
        {mine.map((p) => (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            onPress={() => void add(p.id, p.name)}
            style={({ pressed }) => ({
              height: 52,
              justifyContent: 'center',
              paddingHorizontal: 24,
              backgroundColor: pressed ? colors.raised : 'transparent',
            })}
          >
            <T variant="rowTitle" numberOfLines={1}>
              {p.name}
            </T>
            <T variant="meta" color={colors.text2}>
              {t('lib.songsCount', { n: p.playlist_tracks.length })}
            </T>
          </Pressable>
        ))}
      </ScrollView>
      <View style={{ height: layout.gutter }} />
    </Sheet>
  );
}
