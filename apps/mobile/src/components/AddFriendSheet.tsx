import { useState } from 'react';
import { Share, TextInput, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { create } from 'zustand';
import { errorMessage, type FriendRequestStatus } from '@/api';
import { useSession } from '@/auth';
import { useLocale } from '@/i18n';
import { profileUrl } from '@/lib/people';
import { qk, useSocialApi } from '@/social/hooks';
import { normalizeUsername } from '@/shared/profile';
import { colors, radii } from '@/theme';
import { Button } from './Button';
import { QRCode } from './QRCode';
import { Sheet } from './Sheet';
import { T } from './Text';
import { toast } from './Toast';

interface State {
  open: boolean;
  show: () => void;
  close: () => void;
}
export const useAddFriend = create<State>((set) => ({
  open: false,
  show: () => set({ open: true }),
  close: () => set({ open: false }),
}));

/** Toast copy for the result of sending a request. `ignored` reads as sent so nothing about blocks or privacy leaks. */
export const requestResultKey = (status: FriendRequestStatus) =>
  status === 'already_friends'
    ? 'friends.alreadyFriends'
    : status === 'pending'
      ? 'friends.alreadyPending'
      : 'friends.requestSent';

/** Add friend by username, plus my QR code and link (doc 07). */
export function AddFriendHost() {
  const { open, close } = useAddFriend();
  const { t } = useLocale();
  const { me } = useSession();
  const social = useSocialApi();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    const username = normalizeUsername(name).replace(/^@/, '');
    if (!username) return;
    setBusy(true);
    setError(null);
    try {
      const res = await social.sendRequest(username);
      toast(t(requestResultKey(res.status)));
      setName('');
      void queryClient.invalidateQueries({ queryKey: qk.friends });
      close();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onClose={close} label={t('friends.add')}>
      <View style={{ paddingHorizontal: 24, gap: 16 }}>
        <T variant="h2">{t('friends.add')}</T>
        <View style={{ gap: 8 }}>
          <TextInput
            value={name}
            onChangeText={(v) => {
              setName(v);
              setError(null);
            }}
            placeholder={t('friends.usernamePlaceholder')}
            placeholderTextColor={colors.text3}
            accessibilityLabel={t('friends.usernamePlaceholder')}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="send"
            onSubmitEditing={() => void send()}
            style={{
              height: 48,
              borderRadius: radii.pill,
              backgroundColor: colors.raised,
              color: colors.text,
              paddingHorizontal: 20,
              fontFamily: 'Inter-400',
              fontSize: 16,
            }}
          />
          {error ? (
            <T variant="meta" color={colors.danger} accessibilityRole="alert">
              {error}
            </T>
          ) : null}
          <Button
            label={t('friends.sendRequest')}
            onPress={() => void send()}
            loading={busy}
            disabled={!name.trim()}
          />
        </View>
        {me?.username ? (
          <View style={{ alignItems: 'center', gap: 12, paddingTop: 8 }}>
            <T variant="meta" color={colors.text2}>
              {t('friends.myCode')}
            </T>
            <QRCode value={profileUrl(me.username)} />
            <T variant="body">@{me.username}</T>
            <Button
              kind="secondary"
              small
              label={t('friends.shareLink')}
              onPress={() => void Share.share({ message: profileUrl(me.username as string) })}
            />
          </View>
        ) : (
          <T variant="meta" color={colors.text2}>
            {t('friends.needUsername')}
          </T>
        )}
      </View>
    </Sheet>
  );
}
