import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { ChatCircle, MusicNotes, Prohibit, UserMinus, Waveform } from 'phosphor-react-native';
import { create } from 'zustand';
import { errorMessage } from '@/api';
import { useJamActions } from '@/jam/actions';
import { useLocale } from '@/i18n';
import { personName } from '@/lib/people';
import type { FriendItem } from '@/shared/social';
import { qk, useSocialApi } from '@/social/hooks';
import { useConfirm } from './Dialogs';
import { Menu, MenuRow } from './MenuRow';
import { Sheet } from './Sheet';
import { useSongPicker } from './SongPickerSheet';
import { T } from './Text';
import { toast } from './Toast';
import { Avatar } from './Avatar';

interface State {
  friend: FriendItem | null;
  show: (friend: FriendItem) => void;
  close: () => void;
}
export const useFriendSheet = create<State>((set) => ({
  friend: null,
  show: (friend) => set({ friend }),
  close: () => set({ friend: null }),
}));

/** Tap a friend: Message, Start a jam, Suggest a song, Remove friend, Block (doc 07). */
export function FriendSheetHost() {
  const { friend, close } = useFriendSheet();
  const { t } = useLocale();
  const router = useRouter();
  const social = useSocialApi();
  const jams = useJamActions();
  const confirm = useConfirm((s) => s.ask);
  const picker = useSongPicker((s) => s.show);
  const queryClient = useQueryClient();
  const name = personName(friend, t('user.someone'));

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (err) {
      toast(errorMessage(err));
    }
  };

  return (
    <Sheet open={friend !== null} onClose={close} label={name}>
      {friend ? (
        <View style={{ gap: 8 }}>
          <View style={{ alignItems: 'center', gap: 8, paddingBottom: 8 }}>
            <Avatar uri={friend.avatarUrl} name={name} id={friend.id} size={64} />
            <T variant="h2">{name}</T>
            {friend.username ? (
              <T variant="meta" color="#b3b3b3">
                @{friend.username}
              </T>
            ) : null}
          </View>
          <Menu>
            <MenuRow
              icon={ChatCircle}
              label={t('friends.message')}
              onPress={() => {
                close();
                void run(async () => {
                  const conv = await social.openConversation(friend.id);
                  router.push(`/chat/${conv.id}`);
                });
              }}
            />
            <MenuRow
              icon={Waveform}
              label={t('friends.startJam')}
              onPress={() => {
                close();
                void run(async () => {
                  const snap = await jams.create();
                  await jams.endpoints.invite(snap.id, [friend.id]);
                  toast(t('jam.inviteSent', { name }));
                  router.push(`/jam/${snap.id}`);
                });
              }}
            />
            <MenuRow
              icon={MusicNotes}
              label={t('friends.suggestSong')}
              onPress={() => {
                close();
                picker({
                  title: t('friends.suggestSong'),
                  onPick: (track) =>
                    run(async () => {
                      await social.suggest({ toIds: [friend.id], trackId: track.id });
                      toast(t('suggest.sent', { n: 1 }));
                    }),
                });
              }}
            />
            <MenuRow
              icon={UserMinus}
              label={t('friends.remove')}
              onPress={() => {
                close();
                confirm({
                  title: t('friends.removeConfirm', { name }),
                  confirmLabel: t('friends.remove'),
                  run: () =>
                    void run(async () => {
                      await social.removeFriend(friend.id);
                      void queryClient.invalidateQueries({ queryKey: qk.friends });
                    }),
                });
              }}
            />
            <MenuRow
              icon={Prohibit}
              label={t('friends.block')}
              destructive
              onPress={() => {
                close();
                confirm({
                  title: t('friends.blockConfirm', { name }),
                  confirmLabel: t('friends.block'),
                  run: () =>
                    void run(async () => {
                      await social.block(friend.id);
                      void queryClient.invalidateQueries({ queryKey: qk.friends });
                      void queryClient.invalidateQueries({ queryKey: qk.conversations });
                      toast(t('friends.blocked', { name }));
                    }),
                });
              }}
            />
          </Menu>
        </View>
      ) : null}
    </Sheet>
  );
}
