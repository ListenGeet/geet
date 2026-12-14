import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { errorMessage } from '@/api';
import { useSession } from '@/auth';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { GateScreen } from '@/components/GateScreen';
import { T } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { useJamActions } from '@/jam/actions';
import { useLocale } from '@/i18n';
import { isValidJamCode } from '@/shared/social';
import { colors } from '@/theme';

/** https://listengeet.com/j/{code} and jam-invite notifications land here. Joining is one tap, never automatic. */
export function JamJoinScreen() {
  const { code: raw } = useLocalSearchParams<{ code: string }>();
  const code = String(raw ?? '').toUpperCase();
  const { status } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  const jams = useJamActions();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status !== 'ready')
    return <GateScreen title={t('jam.title')} gateKey="gate.friends" signedIn={false} />;
  if (!isValidJamCode(code))
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <TopBar back />
        <EmptyState image="no-results" title={t('jam.codeInvalid')} />
      </View>
    );

  const join = async () => {
    setBusy(true);
    setError(null);
    try {
      const snap = await jams.join(code);
      router.replace(`/jam/${snap.id}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopBar back title={t('jam.title')} />
      <View style={{ alignItems: 'center', gap: 16, padding: 32, paddingTop: 64 }}>
        <T variant="meta" color={colors.text2}>
          {t('jam.invitedTo')}
        </T>
        <T variant="display" style={{ letterSpacing: 6 }}>
          {code}
        </T>
        {error ? (
          <T
            variant="body"
            color={colors.danger}
            accessibilityRole="alert"
            style={{ textAlign: 'center' }}
          >
            {error}
          </T>
        ) : null}
        <Button
          label={t('jam.join')}
          onPress={() => void join()}
          loading={busy}
          style={{ alignSelf: 'stretch' }}
        />
      </View>
    </View>
  );
}
