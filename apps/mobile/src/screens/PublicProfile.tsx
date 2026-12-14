import { useState } from 'react';
import { ScrollView, Share, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, errorMessage } from '@/api';
import { useSession } from '@/auth';
import { useRequireAuth } from '@/auth/gate';
import { requestResultKey } from '@/components/AddFriendSheet';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Equalizer } from '@/components/Equalizer';
import { QRCode } from '@/components/QRCode';
import { T } from '@/components/Text';
import { toast } from '@/components/Toast';
import { TopBar } from '@/components/TopBar';
import { useLocale } from '@/i18n';
import { personName, profileUrl } from '@/lib/people';
import { qk, useFriends, useSocialApi } from '@/social/hooks';
import { colors } from '@/theme';

/** /u/{username} (docs/04): avatar, name, Add friend, share link and QR. No private data. */
export function PublicProfileScreen() {
  const { username: raw } = useLocalSearchParams<{ username: string }>();
  const username = String(raw ?? '')
    .replace(/^@/, '')
    .toLowerCase();
  const { t } = useLocale();
  const { me, status } = useSession();
  const requireAuth = useRequireAuth();
  const social = useSocialApi();
  const queryClient = useQueryClient();
  const friends = useFriends();
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [showQr, setShowQr] = useState(false);

  const profile = useQuery({
    queryKey: qk.profile(username),
    queryFn: () => social.publicProfile(username),
    retry: (count, err) => !(err instanceof ApiError && err.status === 404) && count < 1,
  });

  if (profile.isLoading)
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <TopBar back />
        <View style={{ alignItems: 'center', paddingTop: 96 }}>
          <Equalizer size={48} />
        </View>
      </View>
    );
  if (profile.isError || !profile.data) {
    const missing = profile.error instanceof ApiError && profile.error.status === 404;
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <TopBar back />
        <EmptyState
          image={missing ? 'no-results' : 'error'}
          title={missing ? t('profile.notFound') : t('error.title')}
          sentence={missing ? undefined : errorMessage(profile.error)}
          action={
            missing ? undefined : (
              <Button label={t('action.retry')} onPress={() => void profile.refetch()} />
            )
          }
        />
      </View>
    );
  }

  const p = profile.data;
  const name = personName(p, t('user.someone'));
  const isMe = me?.username === p.username;
  const isFriend = friends.data?.friends.some((f) => f.username === p.username) ?? false;
  const pending =
    sent ||
    (friends.data?.outgoing.some((r) => r.user.username === p.username) ?? false) ||
    (friends.data?.requests.some((r) => r.user.username === p.username) ?? false);

  const add = async () => {
    if (!requireAuth('friends') || sending) return;
    setSending(true);
    try {
      const res = await social.sendRequest(p.username);
      setSent(true);
      toast(t(requestResultKey(res.status)));
      void queryClient.invalidateQueries({ queryKey: qk.friends });
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopBar back />
      <ScrollView
        contentContainerStyle={{ alignItems: 'center', gap: 12, padding: 24, paddingBottom: 48 }}
      >
        <Avatar uri={p.avatarUrl} name={name} id={p.username} size={96} />
        <T variant="h1" accessibilityRole="header" style={{ textAlign: 'center' }}>
          {name}
        </T>
        <T variant="body" color={colors.text2}>
          @{p.username}
        </T>
        <View style={{ gap: 8, alignSelf: 'stretch', paddingTop: 12 }}>
          {isMe ? (
            <T variant="meta" color={colors.text2} style={{ textAlign: 'center' }}>
              {t('profile.itsYou')}
            </T>
          ) : isFriend ? (
            <T variant="meta" color={colors.accent} style={{ textAlign: 'center' }}>
              {t('profile.friends')}
            </T>
          ) : (
            <Button
              label={pending ? t('friends.requestSent') : t('friends.addFriend')}
              onPress={() => void add()}
              loading={sending}
              disabled={pending && status === 'ready'}
            />
          )}
          <Button
            kind="secondary"
            label={t('profile.share')}
            onPress={() => void Share.share({ message: `${name}\n${profileUrl(p.username)}` })}
          />
          <Button
            kind="text"
            label={showQr ? t('profile.hideQr') : t('profile.showQr')}
            onPress={() => setShowQr((v) => !v)}
          />
        </View>
        {showQr ? <QRCode value={profileUrl(p.username)} /> : null}
      </ScrollView>
    </View>
  );
}
