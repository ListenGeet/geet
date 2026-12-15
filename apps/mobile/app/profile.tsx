import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { meApi, errorMessage, type SignInDeviceItem, type UserSummary } from '@/api';
import { useSession } from '@/auth';
import { socialApi } from '@/api/social';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { NotificationSettings } from '@/components/NotificationSettings';
import { T } from '@/components/Text';
import { toast } from '@/components/Toast';
import { LANGUAGE_NAMES, useLocale, type Language } from '@/i18n';
import {
  normalizeUsername,
  usernameProblem,
  USERNAME_PROBLEM_TEXT,
  type ProfilePatch,
} from '@/shared/profile';
import { colors, layout, radii } from '@/theme';

const MUSIC_LANGUAGES = [
  { code: 'pa', label: 'Punjabi' },
  { code: 'hi', label: 'Hindi' },
  { code: 'en', label: 'English' },
] as const;

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { me, api, setMe, status } = useSession();
  const { language, setLanguage } = useLocale();
  const [username, setUsername] = useState(me?.username ?? '');
  const [devices, setDevices] = useState<SignInDeviceItem[]>([]);
  const [blocked, setBlocked] = useState<UserSummary[]>([]);
  const [working, setWorking] = useState(false);

  useEffect(() => {
    if (status !== 'ready') return;
    const social = socialApi(api);
    void social
      .devices()
      .then((x) => setDevices(x.items))
      .catch(() => undefined);
    void social
      .blocks()
      .then((x) => setBlocked(x.items))
      .catch(() => undefined);
  }, [api, status]);

  const patch = async (body: ProfilePatch) => {
    setWorking(true);
    try {
      setMe(await meApi(api).patch(body));
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setWorking(false);
    }
  };

  const saveUsername = async () => {
    const normalized = normalizeUsername(username);
    const problem = usernameProblem(normalized);
    if (problem) return toast(USERNAME_PROBLEM_TEXT[problem]);
    setWorking(true);
    try {
      await meApi(api).setUsername(normalized);
      setMe(await meApi(api).get());
      toast('Username updated.');
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setWorking(false);
    }
  };

  const openLegal = (url: string) => void WebBrowser.openBrowserAsync(url);

  if (!me) return null;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <ScrollView
        contentContainerStyle={{
          padding: layout.gutter,
          gap: 24,
          paddingBottom: insets.bottom + 24,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar uri={me.avatarUrl} name={me.displayName ?? me.username} id={me.id} size={72} />
          <View style={{ flex: 1 }}>
            <T variant="h1">{me.displayName ?? me.username ?? 'Geet listener'}</T>
            {me.username ? (
              <T variant="caption" color={colors.text2}>
                @{me.username}
              </T>
            ) : null}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <T variant="h2">Username</T>
          <TextInput
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            maxLength={20}
            accessibilityLabel="Username"
            placeholder="username"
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
            }}
          />
          <Button label="Save username" loading={working} onPress={() => void saveUsername()} />
        </View>

        <View style={{ gap: 12 }}>
          <T variant="h2">Language</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(Object.keys(LANGUAGE_NAMES) as Language[]).map((code) => (
              <Chip
                key={code}
                label={LANGUAGE_NAMES[code]}
                selected={language === code}
                onPress={() => {
                  setLanguage(code);
                  void patch({ language: code });
                }}
              />
            ))}
          </View>
          <T variant="caption" color={colors.text2}>
            Music languages
          </T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {MUSIC_LANGUAGES.map((item) => (
              <Chip
                key={item.code}
                label={item.label}
                selected={me.musicLanguages.includes(item.code)}
                onPress={() =>
                  void patch({
                    musicLanguages: me.musicLanguages.includes(item.code)
                      ? me.musicLanguages.filter((x) => x !== item.code)
                      : [...me.musicLanguages, item.code],
                  })
                }
              />
            ))}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <T variant="h2">Privacy</T>
          {(
            [
              ['showListening', 'Who can see what you listen to', ['friends', 'nobody']],
              ['acceptRequests', 'Who can send friend requests', ['everyone', 'nobody']],
            ] as const
          ).map(([key, label, values]) => (
            <View key={key} style={{ gap: 6 }}>
              <T variant="caption" color={colors.text2}>
                {label}
              </T>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {values.map((value) => (
                  <Chip
                    key={value}
                    label={value}
                    selected={me[key] === value}
                    onPress={() => void patch({ [key]: value } as never)}
                  />
                ))}
              </View>
            </View>
          ))}
          {(
            [
              ['emailNews', 'Email news'],
              ['autoplaySimilar', 'Autoplay similar songs'],
              ['showLyrics', 'Show lyrics'],
              ['keepScreenAwake', 'Keep screen awake'],
            ] as const
          ).map(([key, label]) => (
            <View
              key={key}
              style={{
                minHeight: 48,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <T variant="body">{label}</T>
              <Switch
                value={me[key]}
                onValueChange={(value) => void patch({ [key]: value } as never)}
                disabled={working}
                accessibilityLabel={label}
                trackColor={{ false: colors.lineStrong, true: colors.accent }}
                thumbColor={colors.text}
              />
            </View>
          ))}
        </View>

        <NotificationSettings />

        <View style={{ gap: 8 }}>
          <T variant="h2">Blocked people</T>
          {blocked.length === 0 ? (
            <T variant="caption" color={colors.text2}>
              No blocked users.
            </T>
          ) : (
            blocked.map((user) => (
              <View
                key={user.id}
                style={{
                  minHeight: 48,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <T variant="body">{user.displayName ?? user.username ?? 'User'}</T>
                <Button
                  small
                  kind="secondary"
                  label="Unblock"
                  onPress={() => {
                    void socialApi(api)
                      .unblock(user.id)
                      .then(() => setBlocked((old) => old.filter((x) => x.id !== user.id)))
                      .catch((err) => toast(errorMessage(err)));
                  }}
                />
              </View>
            ))
          )}
        </View>

        <View style={{ gap: 8 }}>
          <T variant="h2">Signed-in devices</T>
          {devices.map((device) => (
            <View key={device.id} style={{ paddingVertical: 8 }}>
              <T variant="rowTitle">{device.label ?? 'Android'}</T>
              <T variant="caption" color={colors.text2}>
                {[device.city, device.country].filter(Boolean).join(', ') || 'Unknown location'} ·{' '}
                {device.isCurrent
                  ? 'This device'
                  : 'Last seen ' + new Date(device.lastSeen).toLocaleDateString()}
              </T>
            </View>
          ))}
          {devices.length > 1 ? (
            <Button
              kind="secondary"
              label="Sign out other devices"
              onPress={() => {
                void socialApi(api)
                  .signOutOthers()
                  .then((result) =>
                    toast(
                      `${result.revokedCount} device${result.revokedCount === 1 ? '' : 's'} signed out.`,
                    ),
                  )
                  .catch((err) => toast(errorMessage(err)));
              }}
            />
          ) : null}
        </View>

        <View style={{ gap: 8 }}>
          <T variant="h2">Legal</T>
          {(
            [
              ['About', 'https://listengeet.com/about'],
              ['Privacy', 'https://listengeet.com/privacy'],
              ['Terms', 'https://listengeet.com/terms'],
              ['Copyright', 'https://listengeet.com/copyright'],
            ] as const
          ).map(([label, url]) => (
            <Pressable
              key={label}
              accessibilityRole="link"
              onPress={() => openLegal(url)}
              style={({ pressed }) => ({
                minHeight: 48,
                justifyContent: 'center',
                backgroundColor: pressed ? colors.raised : 'transparent',
              })}
            >
              <T variant="rowTitle">{label}</T>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
