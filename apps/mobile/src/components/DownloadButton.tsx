import { View } from 'react-native';
import { ArrowCircleDown, CheckCircle } from 'phosphor-react-native';
import Svg, { Circle } from 'react-native-svg';
import type { Track } from '@/api';
import { useLocale } from '@/i18n';
import { useDownload } from '@/offline/useDownload';
import { colors } from '@/theme';
import { Icon } from './Icon';
import { IconButton } from './IconButton';

/** Arrow when idle, a progress ring while saving, a yellow check once saved (doc 06). */
export function DownloadButton({ track, size = 24 }: { track: Track | null; size?: number }) {
  const { state, pct, toggle } = useDownload(track);
  const { t } = useLocale();
  const r = size / 2 - 2;
  const c = 2 * Math.PI * r;
  const label =
    state === 'saved'
      ? t('dl.saved')
      : state === 'saving'
        ? t('dl.saving', { pct })
        : t('dl.download');
  return (
    <IconButton label={label} onPress={() => void toggle()} disabled={state === 'saving'}>
      {state === 'saving' ? (
        <View style={{ width: size, height: size }}>
          <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={colors.lineStrong}
              strokeWidth={2}
              fill="none"
            />
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={colors.accent}
              strokeWidth={2}
              fill="none"
              strokeDasharray={`${(c * pct) / 100} ${c}`}
              strokeLinecap="round"
            />
          </Svg>
        </View>
      ) : state === 'saved' ? (
        <Icon as={CheckCircle} active color={colors.accent} size={size} />
      ) : (
        <Icon
          as={ArrowCircleDown}
          color={state === 'failed' ? colors.danger : colors.text}
          size={size}
        />
      )}
    </IconButton>
  );
}
