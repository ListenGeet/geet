import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useLocale } from '@/i18n';
import { useOnline } from '@/lib/useOnline';
import { colors, layout } from '@/theme';
import { T } from './Text';

/** 28 px coral strip under the top bar when offline (doc 02/10). */
export function OfflineBanner() {
  const online = useOnline();
  const { t } = useLocale();
  if (online) return null;
  return (
    <View
      accessibilityRole="alert"
      style={{
        height: layout.offlineStrip,
        backgroundColor: colors.danger,
        justifyContent: 'center',
        paddingHorizontal: layout.gutter,
      }}
    >
      <T variant="meta" color={colors.onAccent} style={{ fontFamily: 'Inter-600' }}>
        {t('offline.banner')}
      </T>
    </View>
  );
}

/** Midnight guest strip on Home: 40 s previews notice and a Sign in link. */
export function GuestStrip() {
  const { t } = useLocale();
  const router = useRouter();
  return (
    <View
      style={{
        minHeight: 36,
        backgroundColor: colors.midnight,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: layout.gutter,
        paddingVertical: 6,
        gap: 12,
      }}
    >
      <T variant="meta" color={colors.text} style={{ flex: 1 }}>
        {t('guest.strip')}
      </T>
      <Pressable
        accessibilityRole="button"
        hitSlop={10}
        onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'in' } })}
      >
        <T variant="meta" color={colors.accent} style={{ fontFamily: 'Inter-600' }}>
          {t('action.signin')}
        </T>
      </Pressable>
    </View>
  );
}
