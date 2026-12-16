import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser } from '@clerk/clerk-expo';
import * as DocumentPicker from 'expo-document-picker';
import { meApi, errorMessage, type SignInDeviceItem, type UserSummary } from '@/api';
import { hasClerk, useSession } from '@/auth';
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

function ProfilePhotoControl({
  api,
  setMe,
}: {
  api: ReturnType<typeof useSession>['api'];
  setMe: ReturnType<typeof useSession>['setMe'];
}) {
  const { isLoaded, user } = useUser();
  const [changing, setChanging] = useState(false);

  const changePhoto = async () => {
    if (!isLoaded || !user) return;
    setChanging(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'image/*',
        copyToCacheDirectory: true,
        multiple: false,
      });
      const image = result.canceled ? null : result.assets[0];
      if (!image) return;
      if (image.mimeType && !image.mimeType.startsWith('image/')) {
        toast('Choose an image file for your profile photo.');
        return;
      }

      const response = await fetch(image.uri);
      if (!response.ok) throw new Error('The selected image could not be read.');
      await user.setProfileImage({ file: await response.blob() });
      await user.reload();
      setMe(await meApi(api).get());
      toast('Profile photo updated.');
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setChanging(false);
    }
  };

  return (
    <Button
      small
      kind="secondary"
      label="Change profile photo"
      loading={changing}
      disabled={!isLoaded || !user || changing}
      onPress={() => void changePhoto()}
    />
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { me, api, setMe, status } = useSession();
  const { language, setLanguage } = useLocale();
  const [username, setUsername] = useState(me?.username ?? '');
  const [displayName, setDisplayName] = useState(me?.displayName ?? '');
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

  const openLegal = (path: 'about' | 'privacy' | 'terms' | 'copyright') => router.push(`/${path}`);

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
            {hasClerk ? <ProfilePhotoControl api={api} setMe={setMe} /> : null}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <T variant="h2">Display name</T>
          <TextInput
            value={displayName}
            onChangeText={setDisplayName}
            maxLength={60}
            accessibilityLabel="Display name"
            placeholder="Your name"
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
          <Button
            label="Save display name"
            loading={working}
            disabled={!displayName.trim() || displayName.trim() === (me.displayName ?? '')}
            onPress={() => void patch({ displayName: displayName.trim() })}
          />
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
              ['About', 'about'],
              ['Privacy', 'privacy'],
              ['Terms', 'terms'],
              ['Copyright', 'copyright'],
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
