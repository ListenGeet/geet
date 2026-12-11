import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useLocale, type StringKey } from '@/i18n';
import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { TopBar } from './TopBar';
import { colors } from '@/theme';

/**
 * Library, Friends and Ask open a gate screen for guests rather than being hidden, so people
 * see what they get by signing in (doc 02/05). Signed-in users see the "later build" empty state
 * until their phase lands.
 */
export function GateScreen({
  title,
  gateKey,
  signedIn,
}: {
  title: string;
  gateKey: StringKey;
  signedIn: boolean;
}) {
  const { t } = useLocale();
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopBar title={title} />
      {signedIn ? (
        <EmptyState title={title} sentence={t('tab.comingLater')} />
      ) : (
        <EmptyState
          image="no-downloads"
          title={t(gateKey)}
          sentence={t('gate.body')}
          action={
            <View style={{ gap: 8, alignItems: 'stretch' }}>
              <Button
                label={t('action.signin')}
                onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'in' } })}
              />
              <Button
                label={t('action.createAccount')}
                kind="secondary"
                onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'up' } })}
              />
            </View>
          }
        />
      )}
    </View>
  );
}
