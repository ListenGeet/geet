import { create } from 'zustand';
import { useEffect, useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { ShareNetwork, SignOut, UserCircle } from 'phosphor-react-native';
import { useRouter } from 'expo-router';
import { useSession } from '@/auth';
import { meApi } from '@/api';
import { LANGUAGE_NAMES, useLocale, type Language } from '@/i18n';
import { colors } from '@/theme';
import { Avatar } from './Avatar';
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

/**
 * Account menu (doc 02): identity header, language switcher, push settings (when the build has push), sign out.
 * Profile, Upload, Settings and Admin rows arrive with Profile and Library phases.
 */
export function AccountSheetHost() {
  const { open, hide } = useAccountSheet();
  const { me, api, status, signOut, setMe } = useSession();
  const { language, setLanguage, t } = useLocale();
  const router = useRouter();
  const [connected, setConnected] = useState<
    { id: string; client_name: string; scope: string[] }[]
  >([]);
  useEffect(() => {
    if (status !== 'ready') return;
    void api<{ grants: { id: string; client_name: string; scope: string[] }[] }>(
      '/api/mcp/connected',
    )
      .then((result) => setConnected(result.grants))
      .catch(() => setConnected([]));
  }, [api, status]);
  const choose = (next: Language) => {
    setLanguage(next);
    if (status === 'ready')
      void meApi(api)
        .patch({ language: next })
        .then(setMe)
        .catch(() => toast("Couldn't save that. Try again."));
  };
  return (
    <Sheet open={open} onClose={hide} label={t('account.sheetTitle')}>
      <View style={{ paddingHorizontal: 24, gap: 16 }}>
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
        {status === 'ready' ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              hide();
              router.push('/profile');
            }}
            style={({ pressed }) => ({
              height: 48,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 16,
              backgroundColor: pressed ? colors.raised : 'transparent',
            })}
          >
            <Icon as={UserCircle} color={colors.text} />
            <T variant="rowTitle">Profile and settings</T>
          </Pressable>
        ) : null}
        {status === 'ready' ? <NotificationSettings /> : null}
        {status === 'ready' ? (
          <View style={{ gap: 8 }}>
            <T variant="caption" color={colors.text2}>
              Connected AI apps
            </T>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                void Clipboard.setStringAsync('https://mcp.listengeet.com/mcp').then(() =>
                  toast('MCP URL copied'),
                );
              }}
              style={{ height: 48, justifyContent: 'center' }}
            >
              <T variant="rowTitle">Copy MCP URL</T>
            </Pressable>
            {connected.map((app) => (
              <View
                key={app.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <T variant="rowTitle" style={{ flex: 1 }}>
                  {app.client_name}
                </T>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    void api('/api/mcp/connected', {
                      method: 'POST',
                      body: { grantId: app.id },
                    }).then(() => setConnected((rows) => rows.filter((row) => row.id !== app.id)));
                  }}
                >
                  <T variant="meta" color={colors.text2}>
                    Revoke
                  </T>
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            hide();
            void Share.share({ message: 'Get Geet for Android: https://listengeet.com/download' });
          }}
          style={({ pressed }) => ({
            height: 48,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 16,
            backgroundColor: pressed ? colors.raised : 'transparent',
          })}
        >
          <Icon as={ShareNetwork} color={colors.text} />
          <T variant="rowTitle">Share Geet app</T>
        </Pressable>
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
      </View>
    </Sheet>
  );
}
