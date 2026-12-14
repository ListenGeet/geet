import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { errorMessage } from '@/api';
import { useSession } from '@/auth';
import { Button } from '@/components/Button';
import { GateScreen } from '@/components/GateScreen';
import { T } from '@/components/Text';
import { toast } from '@/components/Toast';
import { TopBar } from '@/components/TopBar';
import { useJamActions } from '@/jam/actions';
import { selectInJam, useJamStore } from '@/jam/store';
import { useLocale } from '@/i18n';
import { usePlayerStore } from '@/player/store';
import { cleanCodeInput } from '@/jam/state';
import { MAX_JAM_MEMBERS, isValidJamCode } from '@/shared/social';
import { colors, radii } from '@/theme';

/** /jam: start a jam or join with a code (docs/07). Jams are signed-in only. */
export function JamHubScreen() {
  const { status } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  const jams = useJamActions();
  const inJam = useJamStore(selectInJam);
  const jamId = useJamStore((s) => s.jamId);
  const current = usePlayerStore((s) => s.queue.current);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'start' | 'join' | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (status !== 'ready')
    return <GateScreen title={t('jam.title')} gateKey="gate.friends" signedIn={false} />;

  const start = async () => {
    setBusy('start');
    try {
      const snap = await jams.create(current?.id);
      router.replace(`/jam/${snap.id}`);
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };
  const join = async () => {
    if (!isValidJamCode(code)) return setError(t('jam.codeInvalid'));
    setBusy('join');
    setError(null);
    try {
      const snap = await jams.join(code);
      router.replace(`/jam/${snap.id}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopBar back title={t('jam.title')} />
      <ScrollView
        contentContainerStyle={{ padding: 24, gap: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <T variant="body" color={colors.text2}>
          {t('jam.intro', { n: MAX_JAM_MEMBERS })}
        </T>
        {inJam && jamId ? (
          <Button label={t('jam.return')} onPress={() => router.replace(`/jam/${jamId}`)} />
        ) : (
          <Button
            label={current ? t('jam.startWith', { title: current.title }) : t('jam.start')}
            onPress={() => void start()}
            loading={busy === 'start'}
          />
        )}
        <View style={{ gap: 8 }}>
          <T variant="rowTitle">{t('jam.joinWithCode')}</T>
          <TextInput
            value={code}
            onChangeText={(v) => {
              setCode(cleanCodeInput(v));
              setError(null);
            }}
            placeholder="ABC234"
            placeholderTextColor={colors.text3}
            accessibilityLabel={t('jam.joinWithCode')}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={6}
            returnKeyType="go"
            onSubmitEditing={() => void join()}
            style={{
              height: 56,
              borderRadius: radii.pill,
              backgroundColor: colors.raised,
              color: colors.text,
              textAlign: 'center',
              letterSpacing: 8,
              fontFamily: 'Outfit-700',
              fontSize: 24,
            }}
          />
          {error ? (
            <T variant="meta" color={colors.danger} accessibilityRole="alert">
              {error}
            </T>
          ) : null}
          <Button
            kind="secondary"
            label={t('jam.join')}
            onPress={() => void join()}
            loading={busy === 'join'}
            disabled={code.length < 6 || inJam}
          />
        </View>
      </ScrollView>
    </View>
  );
}
