import { Pressable, View } from 'react-native';
import { Check } from 'phosphor-react-native';
import { useLocale } from '@/i18n';
import * as engine from '@/player/engine';
import { SLEEP_OPTIONS, type SleepOption } from '@/player/sleepTimer';
import { usePlayerStore } from '@/player/store';
import { colors } from '@/theme';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { T } from './Text';

/** Sleep timer sheet: Off, 15, 30, 45, 60 minutes, End of this song (doc 06). */
export function SleepSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useLocale();
  const current = usePlayerStore((s) => s.sleep.option);
  const label = (o: SleepOption) =>
    o === 'off'
      ? t('player.sleepOff')
      : o === 'end'
        ? t('player.sleepEnd')
        : t('player.sleepMin', { n: o });
  return (
    <Sheet open={open} onClose={onClose} label={t('player.sleep')}>
      <T variant="h2" style={{ paddingHorizontal: 24, paddingBottom: 8 }}>
        {t('player.sleep')}
      </T>
      {SLEEP_OPTIONS.map((o) => (
        <Pressable
          key={String(o)}
          accessibilityRole="radio"
          accessibilityState={{ selected: current === o }}
          onPress={() => {
            engine.setSleep(o);
            onClose();
          }}
          style={({ pressed }) => ({
            height: 48,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 24,
            backgroundColor: pressed ? colors.raised : 'transparent',
          })}
        >
          <T variant="rowTitle" color={current === o ? colors.accent : colors.text}>
            {label(o)}
          </T>
          {current === o ? <Icon as={Check} color={colors.accent} /> : <View />}
        </Pressable>
      ))}
    </Sheet>
  );
}
