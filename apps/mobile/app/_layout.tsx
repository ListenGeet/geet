import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider, useSession } from '@/auth';
import { PlayerBridge } from '@/player/PlayerBridge';
import { LocaleProvider } from '@/i18n';
import { AccountSheetHost } from '@/components/AccountSheet';
import { SignInGateHost } from '@/components/SignInGate';
import { ToastHost } from '@/components/Toast';
import { TrackMenuHost } from '@/components/TrackMenu';
import { ConfirmHost, NamePromptHost } from '@/components/Dialogs';
import { PlaylistPickerHost } from '@/components/PlaylistPicker';
import { colors, fontFiles } from '@/theme';

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000, refetchOnReconnect: true } },
});

function Shell() {
  const { me } = useSession();
  return (
    <LocaleProvider profileLanguage={me?.language}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'none',
        }}
      >
        <Stack.Screen
          name="sign-in"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="player"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="upload"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
      </Stack>
      <PlayerBridge />
      <SignInGateHost />
      <AccountSheetHost />
      <TrackMenuHost />
      <PlaylistPickerHost />
      <NamePromptHost />
      <ConfirmHost />
      <ToastHost />
    </LocaleProvider>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts(fontFiles);
  useEffect(() => {
    if (loaded || error) void SplashScreen.hideAsync();
  }, [loaded, error]);
  if (!loaded && !error) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <SessionProvider>
            <Shell />
          </SessionProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
