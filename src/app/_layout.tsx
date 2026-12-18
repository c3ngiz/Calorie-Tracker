import '../global.css';

import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'nativewind';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { THEME_COLORS } from '@/constants/theme';
import { Z_CLASS, getLayerStyle } from '@/constants/zIndex';
import { initDatabase } from '@/db/database';
import { getUserGoals } from '@/db/progressQueries';

export default function RootLayout() {
  const { colorScheme, setColorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [dbReady, setDbReady] = useState(() => {
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      return false;
    }
    initDatabase();
    return true;
  });

  useEffect(() => {
    if (!dbReady) {
      initDatabase();
      setDbReady(true);
    }
  }, [dbReady]);

  useEffect(() => {
    if (!dbReady) {
      return;
    }
    const goals = getUserGoals();
    setColorScheme(goals.theme_preference);
  }, [dbReady, setColorScheme]);

  const navigationTheme = isDark
    ? {
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          background: THEME_COLORS.dark.canvas,
          card: THEME_COLORS.dark.surface,
          text: THEME_COLORS.dark.textPrimary,
          border: THEME_COLORS.dark.border,
          primary: THEME_COLORS.dark.primary,
        },
      }
    : {
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          background: THEME_COLORS.light.canvas,
          card: THEME_COLORS.light.surface,
          text: THEME_COLORS.light.textPrimary,
          border: THEME_COLORS.light.border,
          primary: THEME_COLORS.light.primary,
        },
      };

  return (
    <SafeAreaProvider>
      <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
        <ThemeProvider value={navigationTheme}>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          {!dbReady ? (
            <View
              className={`flex-1 items-center justify-center bg-[#FCFCFE] dark:bg-[#21242C] ${Z_CLASS.system}`}
              style={getLayerStyle('system')}
            >
              <ActivityIndicator size="large" color={THEME_COLORS.light.primary} />
            </View>
          ) : (
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="modals/add-food" options={{ presentation: 'modal' }} />
              <Stack.Screen name="modals/create-food" options={{ presentation: 'modal' }} />
              <Stack.Screen name="modals/create-recipe" options={{ presentation: 'modal' }} />
            </Stack>
          )}
        </ThemeProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
