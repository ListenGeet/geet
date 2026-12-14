import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CaretRight, Waveform } from 'phosphor-react-native';
import { useLocale } from '@/i18n';
import { selectInJam, useJamStore } from '@/jam/store';
import { colors, layout } from '@/theme';
import { Icon } from './Icon';
import { T } from './Text';

/**
 * 36 px strip above the mini player while the person is in a jam (doc 02/07). Tapping it returns
 * to the room. It also tells people the transport belongs to the room, not to them.
 */
export function JamStrip() {
  const inJam = useJamStore(selectInJam);
  const jamId = useJamStore((s) => s.jamId);
  const code = useJamStore((s) => s.jam?.code);
  const members = useJamStore((s) => s.jam?.members.length ?? 0);
  const reconnecting = useJamStore((s) => s.connection === 'reconnecting');
  const { t } = useLocale();
  const router = useRouter();
  if (!inJam || !jamId) return null;
  const label = `${t('jam.strip', { code: code ?? '' })} · ${t('jam.listening', { n: members })}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={t('jam.stripHint')}
      onPress={() => router.push(`/jam/${jamId}`)}
      style={{
        height: layout.jamStrip,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: layout.gutter,
        backgroundColor: colors.accentTint,
        borderTopWidth: 1,
        borderTopColor: colors.line,
      }}
    >
      <Icon as={Waveform} size={18} color={colors.accent} />
      <View style={{ flex: 1 }}>
        <T
          variant="meta"
          color={colors.accent}
          numberOfLines={1}
          style={{ fontFamily: 'Inter-600' }}
        >
          {reconnecting ? t('jam.reconnecting') : label}
        </T>
      </View>
      <Icon as={CaretRight} size={16} color={colors.accent} />
    </Pressable>
  );
}
