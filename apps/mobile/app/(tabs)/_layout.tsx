import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return (
    <Tabs
      // The bottom nav is drawn by the root layout so it also shows outside the tabs.
      tabBar={() => null}
      screenOptions={{ headerShown: false, lazy: true, sceneStyle: { backgroundColor: '#000000' } }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="library" />
      <Tabs.Screen name="friends" />
      <Tabs.Screen name="assistant" />
    </Tabs>
  );
}
