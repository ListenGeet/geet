import type { ComponentProps, ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Books, House, MagnifyingGlass, Users } from 'phosphor-react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocale, type StringKey } from '@/i18n';
import { colors, layout, radii } from '@/theme';
import { AskGlyph, Icon } from './Icon';
import { useUnreadBadge } from '@/social/hooks';
import { JamStrip } from './JamStrip';
import { MiniPlayer } from './MiniPlayer';
import { T } from './Text';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const TABS: {
  name: string;
  label: StringKey;
  icon: (active: boolean, color: string) => ReactNode;
}[] = [
  { name: 'index', label: 'nav.home', icon: (a, c) => <Icon as={House} color={c} active={a} /> },
  {
    name: 'search',
    label: 'nav.search',
    icon: (a, c) => <Icon as={MagnifyingGlass} color={c} active={a} />,
  },
  {
    name: 'library',
    label: 'nav.library',
    icon: (a, c) => <Icon as={Books} color={c} active={a} />,
  },
  {
    name: 'friends',
    label: 'nav.friends',
    icon: (a, c) => <Icon as={Users} color={c} active={a} />,
  },
  { name: 'assistant', label: 'nav.ask', icon: (a, c) => <AskGlyph color={c} active={a} /> },
];

/** Friends unread count is wired in the social phase (messages + pending requests). */

/**
 * Bottom nav, 56 + safe area (doc 02). Active: filled icon, white label, 3x16 yellow pill above
 * the icon. Inactive: text-2. Guests still see all five tabs.
 */
export function TabBar({ state, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useLocale();
  const badge = useUnreadBadge();
  return (
    <View>
      <JamStrip />
      <MiniPlayer />
      <View
        style={{
          flexDirection: 'row',
          paddingBottom: insets.bottom,
          backgroundColor: colors.bg,
          borderTopWidth: 1,
          borderTopColor: colors.line,
        }}
      >
        {TABS.map((tab) => {
          const index = state.routes.findIndex((r) => r.name === tab.name);
          const route = state.routes[index];
          if (!route) return null;
          const active = state.index === index;
          const color = active ? colors.text : colors.text2;
          const onPress = () => {
            if (!active) navigateToTab(route.key);
          };
          return (
            <Pressable
              key={tab.name}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={
                tab.name === 'friends' && badge
                  ? `${t(tab.label)}, ${t('a11y.unread', { n: badge })}`
                  : t(tab.label)
              }
              onPress={onPress}
              style={{
                flex: 1,
                height: layout.tabBar,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
              }}
            >
              {active ? (
                <View
                  style={{
                    position: 'absolute',
                    top: 0,
                    width: 16,
                    height: 3,
                    borderRadius: radii.pill,
                    backgroundColor: colors.accent,
                  }}
                />
              ) : null}
              <View>
                {tab.icon(active, color)}
                {tab.name === 'friends' && badge > 0 ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: -4,
                      right: -10,
                      minWidth: 16,
                      height: 16,
                      borderRadius: 8,
                      backgroundColor: colors.accent,
                      alignItems: 'center',
                      justifyContent: 'center',
                      paddingHorizontal: 3,
                    }}
                  >
                    <T
                      variant="tab"
                      color={colors.onAccent}
                      style={{ fontFamily: 'Inter-600', fontSize: 10, lineHeight: 12 }}
                    >
                      {badge > 9 ? '9+' : String(badge)}
                    </T>
                  </View>
                ) : null}
              </View>
              <T variant="tab" color={color} numberOfLines={1}>
                {t(tab.label)}
              </T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
