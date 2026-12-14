import { useEffect, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { create } from 'zustand';
import {
  errorMessage,
  REPORT_NOTE_MAX,
  REPORT_REASONS,
  type ReportReason,
  type Track,
} from '@/api';
import { useLocale, type StringKey } from '@/i18n';
import { useSocialApi } from '@/social/hooks';
import { colors, radii } from '@/theme';
import { Button } from './Button';
import { Sheet } from './Sheet';
import { T } from './Text';
import { toast } from './Toast';

interface State {
  track: Track | null;
  show: (track: Track) => void;
  close: () => void;
}
export const useReportSheet = create<State>((set) => ({
  track: null,
  show: (track) => set({ track }),
  close: () => set({ track: null }),
}));

const REASON_KEYS: Record<ReportReason, StringKey> = {
  Copyright: 'report.reason.copyright',
  'Wrong or misleading info': 'report.reason.wrong',
  'Offensive or hateful': 'report.reason.offensive',
  Spam: 'report.reason.spam',
  Other: 'report.reason.other',
};

/** "Report this song": fixed reasons plus an optional note up to 500 characters (doc 03 / 11). */
export function ReportSheetHost() {
  const { track, close } = useReportSheet();
  const { t } = useLocale();
  const social = useSocialApi();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (track) {
      setReason(null);
      setNote('');
    }
  }, [track]);

  const submit = async () => {
    if (!track || !reason) return;
    setBusy(true);
    try {
      await social.reportSong({ trackId: track.id, reason, note: note.trim() || undefined });
      toast(t('report.thanks'));
      close();
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={track !== null} onClose={close} label={t('report.title')}>
      <View style={{ gap: 12, maxHeight: 580 }}>
        <View style={{ paddingHorizontal: 24 }}>
          <T variant="h2">{t('report.title')}</T>
          {track ? (
            <T variant="meta" color={colors.text2} numberOfLines={1}>
              {track.title} · {track.artist}
            </T>
          ) : null}
        </View>
        <ScrollView keyboardShouldPersistTaps="handled">
          {REPORT_REASONS.map((r) => (
            <Pressable
              key={r}
              accessibilityRole="radio"
              accessibilityState={{ selected: reason === r }}
              onPress={() => setReason(r)}
              style={({ pressed }) => ({
                height: 48,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 16,
                paddingHorizontal: 24,
                backgroundColor: pressed ? colors.raised : 'transparent',
              })}
            >
              <View
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  borderWidth: 2,
                  borderColor: reason === r ? colors.accent : colors.lineStrong,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {reason === r ? (
                  <View
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 5,
                      backgroundColor: colors.accent,
                    }}
                  />
                ) : null}
              </View>
              <T variant="body">{t(REASON_KEYS[r])}</T>
            </Pressable>
          ))}
          <View style={{ paddingHorizontal: 24, paddingTop: 8, gap: 4 }}>
            <TextInput
              value={note}
              onChangeText={(v) => setNote(v.slice(0, REPORT_NOTE_MAX))}
              placeholder={t('report.notePlaceholder')}
              placeholderTextColor={colors.text3}
              accessibilityLabel={t('report.notePlaceholder')}
              multiline
              style={{
                minHeight: 80,
                borderRadius: radii.input,
                backgroundColor: colors.raised,
                color: colors.text,
                padding: 12,
                textAlignVertical: 'top',
                fontFamily: 'Inter-400',
                fontSize: 16,
              }}
            />
            <T variant="caption" color={colors.text3} style={{ textAlign: 'right' }}>
              {note.length}/{REPORT_NOTE_MAX}
            </T>
          </View>
        </ScrollView>
        <View style={{ paddingHorizontal: 24 }}>
          <Button
            label={t('report.submit')}
            onPress={() => void submit()}
            loading={busy}
            disabled={!reason}
          />
        </View>
      </View>
    </Sheet>
  );
}
