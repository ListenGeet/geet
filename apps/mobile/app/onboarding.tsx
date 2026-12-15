import { useEffect, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { catalogueApi, meApi, errorMessage } from '@/api';
import { useSession } from '@/auth';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { T } from '@/components/Text';
import { toast } from '@/components/Toast';
import { normalizeUsername, usernameProblem, USERNAME_PROBLEM_TEXT } from '@/shared/profile';
import { colors, layout, radii } from '@/theme';

const MUSIC_LANGUAGES = [
  { code: 'pa', label: 'Punjabi' },
  { code: 'hi', label: 'Hindi' },
  { code: 'en', label: 'English' },
] as const;

export default function Onboarding() {
  const { me, api, setMe, status } = useSession();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [username, setUsername] = useState(me?.username ?? '');
  const [languages, setLanguages] = useState<string[]>(me?.musicLanguages ?? []);
  const [artists, setArtists] = useState<string[]>(me?.favouriteArtists ?? []);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (status === 'ready' && me?.onboarded) router.replace('/(tabs)');
  }, [me?.onboarded, router, status]);

  const topArtists = useQuery({
    queryKey: ['onboarding-artists', languages],
    queryFn: () => catalogueApi(api).topArtists(languages, 24),
    enabled: step === 2 && status === 'ready',
  });

  const normalized = normalizeUsername(username);
  const problem = usernameProblem(normalized);
  const saveUsername = async () => {
    if (problem) return toast(USERNAME_PROBLEM_TEXT[problem]);
    setSaving(true);
    try {
      const result = await meApi(api).setUsername(normalized);
      const next = await meApi(api).get();
      setMe({ ...next, username: result.username });
      setStep(1);
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const next = await meApi(api).patch({
        musicLanguages: languages,
        favouriteArtists: artists,
        onboarded: true,
      });
      setMe(next);
      router.replace('/(tabs)');
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: layout.gutter, gap: 16, paddingTop: 32 }}>
        <T variant="h1">
          {step === 0
            ? 'Choose a username'
            : step === 1
              ? 'Your music languages'
              : 'Artists you like'}
        </T>
        {step === 0 ? (
          <>
            <Avatar
              uri={me?.avatarUrl}
              name={me?.displayName ?? normalized}
              id={me?.id}
              size={80}
            />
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
            {username && problem ? (
              <T variant="caption" color={colors.danger}>
                {USERNAME_PROBLEM_TEXT[problem]}
              </T>
            ) : null}
            <Button
              label="Continue"
              disabled={!!problem || saving}
              loading={saving}
              onPress={() => void saveUsername()}
            />
          </>
        ) : null}
        {step === 1 ? (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {MUSIC_LANGUAGES.map((item) => (
                <Chip
                  key={item.code}
                  label={item.label}
                  selected={languages.includes(item.code)}
                  onPress={() =>
                    setLanguages((old) =>
                      old.includes(item.code)
                        ? old.filter((x) => x !== item.code)
                        : [...old, item.code],
                    )
                  }
                />
              ))}
            </View>
            <Button label="Continue" disabled={languages.length === 0} onPress={() => setStep(2)} />
          </>
        ) : null}
        {step === 2 ? (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {topArtists.data?.items.map((item) => {
                const selected = artists.includes(item.artist);
                return (
                  <Chip
                    key={item.artistKey}
                    label={item.artist}
                    selected={selected}
                    onPress={() =>
                      setArtists((old) =>
                        selected
                          ? old.filter((x) => x !== item.artist)
                          : [...old, item.artist].slice(0, 50),
                      )
                    }
                  />
                );
              })}
            </View>
            <Button label="Finish" loading={saving} onPress={() => void save()} />
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}
