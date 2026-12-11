import { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';
import { create } from 'zustand';
import { useLocale } from '@/i18n';
import { cleanPlaylistName, PLAYLIST_NAME_MAX } from '@/lib/playlist';
import { colors, radii } from '@/theme';
import { Button } from './Button';
import { Sheet } from './Sheet';
import { T } from './Text';

interface ConfirmState {
  open: boolean;
  title: string;
  confirmLabel: string;
  destructive: boolean;
  run: (() => void) | null;
  ask: (o: { title: string; confirmLabel: string; destructive?: boolean; run: () => void }) => void;
  close: () => void;
}
export const useConfirm = create<ConfirmState>((set) => ({
  open: false,
  title: '',
  confirmLabel: '',
  destructive: true,
  run: null,
  ask: (o) =>
    set({
      open: true,
      title: o.title,
      confirmLabel: o.confirmLabel,
      destructive: o.destructive ?? true,
      run: o.run,
    }),
  close: () => set({ open: false }),
}));

interface NameState {
  open: boolean;
  title: string;
  initial: string;
  submitLabel: string;
  run: ((name: string) => void) | null;
  ask: (o: {
    title: string;
    initial?: string;
    submitLabel: string;
    run: (name: string) => void;
  }) => void;
  close: () => void;
}
export const useNamePrompt = create<NameState>((set) => ({
  open: false,
  title: '',
  initial: '',
  submitLabel: '',
  run: null,
  ask: (o) =>
    set({
      open: true,
      title: o.title,
      initial: o.initial ?? '',
      submitLabel: o.submitLabel,
      run: o.run,
    }),
  close: () => set({ open: false }),
}));

/** Confirm sheet for destructive actions (clear history, remove all, delete playlist). */
export function ConfirmHost() {
  const { open, title, confirmLabel, destructive, run, close } = useConfirm();
  const { t } = useLocale();
  return (
    <Sheet open={open} onClose={close} label={title}>
      <View style={{ paddingHorizontal: 24, gap: 16 }}>
        <T variant="h2">{title}</T>
        <View style={{ gap: 8 }}>
          <Button
            label={confirmLabel}
            kind={destructive ? 'destructive' : 'primary'}
            onPress={() => {
              close();
              run?.();
            }}
          />
          <Button label={t('action.cancel')} kind="text" onPress={close} />
        </View>
      </View>
    </Sheet>
  );
}

/** Single text field sheet, used to create and rename playlists (1 to 100 characters, like the API). */
export function NamePromptHost() {
  const { open, title, initial, submitLabel, run, close } = useNamePrompt();
  const { t } = useLocale();
  const [value, setValue] = useState(initial);
  useEffect(() => {
    if (open) setValue(initial);
  }, [open, initial]);
  const clean = cleanPlaylistName(value);
  return (
    <Sheet open={open} onClose={close} label={title}>
      <View style={{ paddingHorizontal: 24, gap: 16 }}>
        <T variant="h2">{title}</T>
        <TextInput
          autoFocus
          value={value}
          onChangeText={setValue}
          maxLength={PLAYLIST_NAME_MAX}
          accessibilityLabel={t('lib.playlistName')}
          placeholder={t('lib.playlistName')}
          placeholderTextColor={colors.text3}
          selectionColor={colors.accent}
          returnKeyType="done"
          onSubmitEditing={() => clean && (close(), run?.(clean))}
          style={{
            height: 48,
            borderRadius: radii.input,
            backgroundColor: colors.raised,
            borderWidth: 1,
            borderColor: colors.line,
            color: colors.text,
            paddingHorizontal: 14,
            fontFamily: 'Inter-400',
            fontSize: 15,
          }}
        />
        <View style={{ gap: 8 }}>
          <Button
            label={submitLabel}
            disabled={!clean}
            onPress={() => clean && (close(), run?.(clean))}
          />
          <Button label={t('action.cancel')} kind="text" onPress={close} />
        </View>
      </View>
    </Sheet>
  );
}
