import { Tabs } from 'expo-router';
import { IconCalendar, IconDots, IconHome, IconTrendingUp } from '@/components/Icons';
import { useColorScheme } from 'nativewind';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { getThemeColors } from '@/constants/theme';
import { Z_ELEVATION, Z_INDEX } from '@/constants/zIndex';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

const VISIBLE_TABS = new Set(['index', 'diary', 'progress', 'more']);

const TAB_CONFIG: Record<string, { label: string }> = {
  index: { label: 'Dashboard' },
  diary: { label: 'Diary' },
  progress: { label: 'Progress' },
  more: { label: 'More' },
};

function renderTabIcon(routeName: string, color: string) {
  switch (routeName) {
    case 'index':
      return <IconHome size={19} color={color} strokeWidth={1.8} />;
    case 'diary':
      return <IconCalendar size={19} color={color} strokeWidth={1.8} />;
    case 'progress':
      return <IconTrendingUp size={19} color={color} strokeWidth={1.8} />;
    default:
      return <IconDots size={19} color={color} strokeWidth={1.8} />;
  }
}

function PillTabBar({ state, emitter, navigateToTab, insets }: TabBarProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);
  const bottomPadding = Math.max(insets.bottom, 10);
  const currentRouteName = state.routes[state.index]?.name ?? 'index';
  const visibleRoutes = state.routes.filter((route) => VISIBLE_TABS.has(route.name));

  return (
    <View
      style={{
        backgroundColor: colors.tabBarBg,
        borderTopColor: colors.tabBarBorder,
        borderTopWidth: 1,
        paddingBottom: bottomPadding,
        paddingTop: 6,
        paddingHorizontal: 13,
        zIndex: Z_INDEX.fab,
        elevation: Z_ELEVATION.fab,
      }}
    >
      <View className="flex-row items-center gap-1">
        {visibleRoutes.map((route) => {
          const isFocused =
            currentRouteName === route.name ||
            (route.name === 'more' && currentRouteName === 'food-library');
          const config = TAB_CONFIG[route.name] ?? { label: route.name };
          const tint = isFocused ? colors.tabBarActive : colors.tabBarInactive;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!event.defaultPrevented && currentRouteName !== route.name) {
              navigateToTab(route.key);
            }
          };

          const onLongPress = () => {
            emitter.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={config.label}
              onPress={onPress}
              onLongPress={onLongPress}
              style={{
                flex: 1,
                height: 46,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                backgroundColor: isFocused ? colors.tabBarActiveBg : 'transparent',
              }}
            >
              {renderTabIcon(route.name, tint)}
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: isFocused ? '700' : '500',
                  color: tint,
                }}
                numberOfLines={1}
              >
                {config.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <PillTabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Dashboard' }} />
      <Tabs.Screen name="diary" options={{ title: 'Diary' }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress' }} />
      <Tabs.Screen name="more" options={{ title: 'More' }} />
      <Tabs.Screen name="food-library" options={{ href: null, title: 'Food library' }} />
    </Tabs>
  );
}
