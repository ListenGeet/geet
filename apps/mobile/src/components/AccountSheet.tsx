import { create } from 'zustand';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { SignOut } from 'phosphor-react-native';
import { useSession } from '@/auth';
import { errorMessage, meApi } from '@/api';
import { LANGUAGE_NAMES, useLocale, type Language } from '@/i18n';
import { colors, radii } from '@/theme';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { Chip } from './Chip';
import { Icon } from './Icon';
import { NotificationSettings } from './NotificationSettings';
import { unregisterBeforeSignOut } from '@/push/usePush';
import { Sheet } from './Sheet';
import { T } from './Text';
import { toast } from './Toast';

export const useAccountSheet = create<{ open: boolean; show: () => void; hide: () => void }>(
  (set) => ({
    open: false,
    show: () => set({ open: true }),
    hide: () => set({ open: false }),
  }),
);

/** Account menu (doc 02): identity, username, language, push settings, sign out and account deletion. */
export function AccountSheetHost() {
  const { open, hide } = useAccountSheet();
  const { me, api, status, signOut, setMe } = useSession();
  const { language, setLanguage, t } = useLocale();
  const { height } = useWindowDimensions();
  const [username, setUsername] = useState(me?.username ?? '');
  const [savingUsername, setSavingUsername] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [usernameError, setUsernameError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteText, setDeleteText] = useState('');

  useEffect(() => {
    setUsername(me?.username ?? '');
  }, [me?.username]);

  useEffect(() => {
    if (!open) {
      setConfirmingDelete(false);
      setDeleteText('');
      setUsernameError('');
      setDeleteError('');
    }
  }, [open]);

  const choose = (next: Language) => {
    setLanguage(next);
    if (status === 'ready')
      void meApi(api)
        .patch({ language: next })
        .then(setMe)
        .catch(() => toast("Couldn't save that. Try again."));
  };

  const changeUsername = async () => {
    setSavingUsername(true);
    setUsernameError('');
    try {
      const result = await meApi(api).username(username.trim());
      if (me) setMe({ ...me, username: result.username });
      setUsername(result.username);
      toast(t('account.usernameSaved'));
    } catch (error) {
      setUsernameError(errorMessage(error));
    } finally {
      setSavingUsername(false);
    }
  };

  const deleteAccount = async (deleteUploads: boolean) => {
    setDeletingAccount(true);
    setDeleteError('');
    try {
      await meApi(api).deleteAccount(deleteUploads);
    } catch (error) {
      setDeleteError(errorMessage(error));
      setDeletingAccount(false);
      return;
    }
    setDeletingAccount(false);
    hide();
    await signOut();
  };

  const confirmDelete = () => {
    if (deleteText !== 'DELETE') return;
    Alert.alert(t('account.deleteTitle'), t('account.deleteUploadsPrompt'), [
      { text: t('action.cancel'), style: 'cancel' },
      { text: t('account.keepUploads'), onPress: () => void deleteAccount(false) },
      {
        text: t('account.deleteUploads'),
        style: 'destructive',
        onPress: () => void deleteAccount(true),
      },
    ]);
  };

  return (
    <Sheet open={open} onClose={hide} label={t('account.sheetTitle')}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={{ maxHeight: height * 0.8 }}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 16, gap: 16 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar
            uri={me?.avatarUrl}
            name={me?.displayName ?? me?.username}
            id={me?.id}
            size={48}
          />
          <View style={{ flex: 1 }}>
            <T variant="rowTitle" numberOfLines={1}>
              {me?.displayName ?? me?.username ?? 'Geet'}
            </T>
            {me?.username ? (
              <T variant="meta" color={colors.text2}>
                @{me.username}
              </T>
            ) : null}
          </View>
        </View>
        {status === 'ready' ? (
          <View style={{ gap: 8 }}>
            <T variant="caption" color={colors.text2}>
              {t('account.username')}
            </T>
            <TextInput
              value={username}
              onChangeText={(value) => {
                setUsername(value);
                setUsernameError('');
              }}
              accessibilityLabel={t('account.username')}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={20}
              placeholder={t('account.username')}
              placeholderTextColor={colors.text3}
              selectionColor={colors.accent}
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
            <T variant="meta" color={colors.text2}>
              {t('account.usernameHint')}
            </T>
            {usernameError ? (
              <T variant="meta" color={colors.danger} accessibilityRole="alert">
                {usernameError}
              </T>
            ) : null}
            <Button
              kind="secondary"
              label={t('account.changeUsername')}
              onPress={() => void changeUsername()}
              loading={savingUsername}
              disabled={!username.trim()}
            />
          </View>
        ) : null}
        <View style={{ gap: 8 }}>
          <T variant="caption" color={colors.text2}>
            {t('account.language')}
          </T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(Object.keys(LANGUAGE_NAMES) as Language[]).map((code) => (
              <Chip
                key={code}
                label={LANGUAGE_NAMES[code]}
                selected={language === code}
                onPress={() => choose(code)}
              />
            ))}
          </View>
        </View>
        {status === 'ready' ? <NotificationSettings /> : null}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            hide();
            // Stop this phone's notifications for the account first: the token call needs the session.
            void unregisterBeforeSignOut(api).finally(() => void signOut());
          }}
          style={({ pressed }) => ({
            height: 48,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 16,
            backgroundColor: pressed ? colors.raised : 'transparent',
          })}
        >
          <Icon as={SignOut} color={colors.danger} />
          <T variant="rowTitle" color={colors.danger}>
            {t('action.signout')}
          </T>
        </Pressable>
        {status === 'ready' ? (
          <View style={{ gap: 12 }}>
            {confirmingDelete ? (
              <>
                <T variant="meta" color={colors.text2}>
                  {t('account.deleteConfirm')}
                </T>
                <TextInput
                  value={deleteText}
                  onChangeText={setDeleteText}
                  accessibilityLabel={t('account.deleteConfirm')}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  placeholder="DELETE"
                  placeholderTextColor={colors.text3}
                  selectionColor={colors.accent}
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
                <Button
                  kind="destructive"
                  label={t('account.deleteContinue')}
                  onPress={confirmDelete}
                  loading={deletingAccount}
                  disabled={deleteText !== 'DELETE'}
                />
                <Button
                  kind="text"
                  label={t('action.cancel')}
                  onPress={() => {
                    setConfirmingDelete(false);
                    setDeleteText('');
                    setDeleteError('');
                  }}
                />
              </>
            ) : (
              <Button
                kind="destructive"
                label={t('account.deleteAccount')}
                onPress={() => {
                  setConfirmingDelete(true);
                  setDeleteError('');
                }}
              />
            )}
            {deleteError ? (
              <T variant="meta" color={colors.danger} accessibilityRole="alert">
                {deleteError}
              </T>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </Sheet>
  );
}
