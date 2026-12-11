import { Heart } from 'phosphor-react-native';
import { useFavourite } from '@/player/useFavourite';
import { useLocale } from '@/i18n';
import { colors } from '@/theme';
import type { Track } from '@/api';
import { IconButton } from './IconButton';

export function HeartButton({ track, size = 24 }: { track: Track | null; size?: number }) {
  const { on, toggle } = useFavourite(track);
  const { t } = useLocale();
  return (
    <IconButton
      icon={Heart}
      size={size}
      active={on}
      color={on ? colors.accent : colors.text}
      label={on ? t('player.unfavourite') : t('player.favourite')}
      onPress={() => void toggle()}
    />
  );
}
