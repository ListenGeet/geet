import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';
import { Button } from '@/components/Button';
import { T } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { colors, layout } from '@/theme';

export function StaticPage({ title, path }: { title: string; path: string }) {
  const router = useRouter();
  const started = useRef(false);
  const [failed, setFailed] = useState(false);
  const url = `https://listengeet.com/${path}`;

  const open = useCallback(async () => {
    setFailed(false);
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      setFailed(true);
    }
  }, [url]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void open();
  }, [open]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopBar title={title} back />
      <View style={{ flex: 1, padding: layout.gutter, justifyContent: 'center', gap: 16 }}>
        <T variant="h2">{title}</T>
        <T variant="body" color={colors.text2}>
          {failed
            ? 'The page could not be opened. Check your connection and try again.'
            : 'This page opens in Geet’s secure in-app browser.'}
        </T>
        {failed ? <Button label="Try again" onPress={() => void open()} /> : null}
        <Button
          kind="secondary"
          label="Back to Geet"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
        />
      </View>
    </View>
  );
}
