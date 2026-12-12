import type { ReactNode } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CaretLeft } from 'phosphor-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '@/auth';
import { useLocale } from '@/i18n';
import { cdnAsset } from '@/shared/cdn';
import { colors, layout } from '@/theme';
import { useAccountSheet } from './AccountSheet';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { IconButton } from './IconButton';
import { T } from './Text';

const logo = { uri: cdnAsset('/brand/geet-wordmark-white-bars.png') };

/**
 * Phone top bar, 56 high, solid black (doc 02). Home: bars+wordmark 20 high. Other tabs: title.
 * Detail pages: back button. Signed in: avatar (account sheet). Guest: Sign in text + Sign up pill.
 * The bell and notifications sheet arrive with the social phase.
 */
export function TopBar({
  title,
  back,
  home,
  right,
}: {
  title?: string;
  back?: boolean;
  home?: boolean;
  right?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { status, me } = useSession();
  const { t } = useLocale();
  const showAccount = useAccountSheet((s) => s.show);
  return (
    <View style={{ paddingTop: insets.top, backgroundColor: colors.bg }}>
      <View
        style={{
          height: layout.topBar,
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: back ? 4 : layout.gutter,
          paddingRight: layout.gutter - 4,
          gap: 4,
        }}
      >
        {back ? (
          <IconButton
            icon={CaretLeft}
            label={t('a11y.back')}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          />
        ) : null}
        <View style={{ flex: 1 }}>
          {home ? (
            <Image
              source={logo}
              accessibilityLabel="Geet"
              style={{ height: 20, width: (20 * 1168) / 381 }}
              resizeMode="contain"
            />
          ) : (
            <T
              variant="h1"
              accessibilityRole="header"
              numberOfLines={1}
              style={{ fontSize: 22, lineHeight: 28 }}
            >
              {title ?? ''}
            </T>
          )}
        </View>
        {right}
        {status === 'ready' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('a11y.account')}
            onPress={showAccount}
            style={{
              width: layout.minTouch,
              height: layout.minTouch,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Avatar
              uri={me?.avatarUrl}
              name={me?.displayName ?? me?.username}
              id={me?.id}
              size={32}
            />
          </Pressable>
        ) : status === 'guest' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Button
              label={t('action.signin')}
              kind="text"
              small
              onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'in' } })}
            />
            <Button
              label={t('action.signup')}
              small
              onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'up' } })}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}
