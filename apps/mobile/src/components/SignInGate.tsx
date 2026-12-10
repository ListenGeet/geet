import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useGateStore, type GateReason } from '@/auth';
import { useLocale, type StringKey } from '@/i18n';
import { colors } from '@/theme';
import { Button } from './Button';
import { Equalizer } from './Equalizer';
import { Sheet } from './Sheet';
import { T } from './Text';

const TITLES: Record<GateReason, StringKey> = {
  preview: 'gate.title',
  favourite: 'gate.favourite',
  playlist: 'gate.playlist',
  friends: 'gate.friends',
  ask: 'gate.ask',
  library: 'gate.library',
  download: 'dl.signIn',
};

/** The sign-in gate sheet (docs/05). Mounted once at the root and opened with useRequireAuth(). */
export function SignInGateHost() {
  const { reason, close } = useGateStore();
  const { t } = useLocale();
  const router = useRouter();
  const go = (mode: 'in' | 'up') => {
    close();
    router.push({ pathname: '/sign-in', params: { mode } });
  };
  return (
    <Sheet open={reason !== null} onClose={close} label={t(TITLES[reason ?? 'preview'])}>
      <View style={{ alignItems: 'center', paddingHorizontal: 24, gap: 12 }}>
        <Equalizer size={40} />
        <T variant="h2" style={{ textAlign: 'center' }}>
          {t(TITLES[reason ?? 'preview'])}
        </T>
        <T variant="body" color={colors.text2} style={{ textAlign: 'center' }}>
          {t('gate.body')}
        </T>
        <View style={{ alignSelf: 'stretch', gap: 8, marginTop: 8 }}>
          <Button label={t('action.signin')} onPress={() => go('in')} />
          <Button label={t('action.createAccount')} kind="secondary" onPress={() => go('up')} />
          <Button label={t('gate.keep')} kind="text" onPress={close} />
        </View>
      </View>
    </Sheet>
  );
}
