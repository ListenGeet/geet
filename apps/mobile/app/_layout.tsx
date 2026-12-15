import { useEffect } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import * as WebBrowser from 'expo-web-browser';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider, useSession } from '@/auth';
import { PlayerBridge } from '@/player/PlayerBridge';
import { JamBridge } from '@/jam/JamBridge';
import { PresenceBridge } from '@/social/presence';
import { PushBridge } from '@/push/PushBridge';
import { wireQueryManagers } from '@/lib/queryWiring';
import { LocaleProvider } from '@/i18n';
import { TabBar } from '@/components/TabBar';
import { AccountSheetHost } from '@/components/AccountSheet';
import { SignInGateHost } from '@/components/SignInGate';
import { ToastHost } from '@/components/Toast';
import { TrackMenuHost } from '@/components/TrackMenu';
import { ConfirmHost, NamePromptHost } from '@/components/Dialogs';
import { PlaylistPickerHost } from '@/components/PlaylistPicker';
import { AddFriendHost } from '@/components/AddFriendSheet';
import { FriendSheetHost } from '@/components/FriendSheet';
import { NotificationsHost } from '@/components/NotificationsSheet';
import { ReportSheetHost } from '@/components/ReportSheet';
import { SongPickerHost } from '@/components/SongPickerSheet';
import { SuggestSheetHost } from '@/components/SuggestSheet';
import { colors, fontFiles } from '@/theme';

wireQueryManagers();
void SplashScreen.preventAutoHideAsync();
// Completes a pending auth session when the app is re-opened by the sign-in return link.
WebBrowser.maybeCompleteAuthSession();

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000, refetchOnReconnect: true } },
});

function Shell() {
  const { me } = useSession();
  const router = useRouter();
  const segments = useSegments();
  useEffect(() => {
    if (me && !me.onboarded && segments[0] !== 'onboarding') {
      router.replace('/onboarding');
    }
  }, [me, router, segments]);
  return (
    <LocaleProvider profileLanguage={me?.language}>
      <StatusBar style="light" />
      <View style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>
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
        </View>
        <TabBar />
      </View>
      <PlayerBridge />
      <JamBridge />
      <PresenceBridge />
      <PushBridge />
      <SignInGateHost />
      <AccountSheetHost />
      <TrackMenuHost />
      <PlaylistPickerHost />
      <SongPickerHost />
      <AddFriendHost />
      <FriendSheetHost />
      <SuggestSheetHost />
      <ReportSheetHost />
      <NotificationsHost />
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
