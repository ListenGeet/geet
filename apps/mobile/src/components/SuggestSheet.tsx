import { useEffect, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Check } from 'phosphor-react-native';
import { create } from 'zustand';
import { errorMessage, type Track } from '@/api';
import { useLocale } from '@/i18n';
import { MAX_SUGGESTION_NOTE_CHARS, MAX_SUGGESTION_RECIPIENTS } from '@/shared/social';
import { useFriends, useSocialApi } from '@/social/hooks';
import { colors, radii } from '@/theme';
import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { T } from './Text';
import { toast } from './Toast';
import { UserRow } from './UserRow';

interface State {
  track: Track | null;
  show: (track: Track) => void;
  close: () => void;
}
export const useSuggestSheet = create<State>((set) => ({
  track: null,
  show: (track) => set({ track }),
  close: () => set({ track: null }),
}));

/** "Suggest to a friend": pick friends (up to 20), optional 140-character note (doc 07). */
export function SuggestSheetHost() {
  const { track, close } = useSuggestSheet();
  const { t } = useLocale();
  const social = useSocialApi();
  const friends = useFriends();
  const [picked, setPicked] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (track) {
      setPicked([]);
      setNote('');
    }
  }, [track]);

  const toggle = (id: string) =>
    setPicked((cur) =>
      cur.includes(id)
        ? cur.filter((x) => x !== id)
        : cur.length >= MAX_SUGGESTION_RECIPIENTS
          ? cur
          : [...cur, id],
    );

  const send = async () => {
    if (!track || picked.length === 0) return;
    setBusy(true);
    try {
      const res = await social.suggest({
        toIds: picked,
        trackId: track.id,
        note: note.trim() || undefined,
      });
      toast(t('suggest.sent', { n: res.sentCount }));
      close();
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const list = friends.data?.friends ?? [];
  return (
    <Sheet open={track !== null} onClose={close} label={t('suggest.title')}>
      <View style={{ gap: 12, maxHeight: 560 }}>
        <View style={{ paddingHorizontal: 24 }}>
          <T variant="h2">{t('suggest.title')}</T>
          {track ? (
            <T variant="meta" color={colors.text2} numberOfLines={1}>
              {track.title} · {track.artist}
            </T>
          ) : null}
        </View>
        {list.length === 0 ? (
          <EmptyState title={t('suggest.noFriends')} />
        ) : (
          <ScrollView style={{ maxHeight: 280 }}>
            {list.map((f) => {
              const on = picked.includes(f.id);
              return (
                <Pressable
                  key={f.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => toggle(f.id)}
                >
                  <UserRow
                    user={f}
                    right={
                      <View
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                          borderWidth: 2,
                          borderColor: on ? colors.accent : colors.lineStrong,
                          backgroundColor: on ? colors.accent : 'transparent',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {on ? <Icon as={Check} size={16} color={colors.onAccent} /> : null}
                      </View>
                    }
                  />
                </Pressable>
              );
            })}
          </ScrollView>
        )}
        <View style={{ paddingHorizontal: 24, gap: 8 }}>
          <TextInput
            value={note}
            onChangeText={(v) => setNote(v.slice(0, MAX_SUGGESTION_NOTE_CHARS))}
            placeholder={t('suggest.notePlaceholder')}
            placeholderTextColor={colors.text3}
            accessibilityLabel={t('suggest.notePlaceholder')}
            style={{
              height: 44,
              borderRadius: radii.pill,
              backgroundColor: colors.raised,
              color: colors.text,
              paddingHorizontal: 16,
              fontFamily: 'Inter-400',
              fontSize: 16,
            }}
          />
          <Button
            label={picked.length > 0 ? t('suggest.sendN', { n: picked.length }) : t('suggest.send')}
            onPress={() => void send()}
            loading={busy}
            disabled={picked.length === 0}
          />
        </View>
      </View>
    </Sheet>
  );
}
