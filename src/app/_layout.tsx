import '../global.css';

import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'nativewind';
import React from 'react';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { THEME_COLORS } from '@/constants/theme';

export default function RootLayout() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const navigationTheme = isDark
    ? {
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          background: THEME_COLORS.dark.canvas,
          card: THEME_COLORS.dark.surface,
          text: THEME_COLORS.dark.textPrimary,
          border: THEME_COLORS.dark.border,
          primary: THEME_COLORS.dark.emerald,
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
          primary: THEME_COLORS.light.emerald,
        },
      };

  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <ThemeProvider value={navigationTheme}>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
          </Stack>
        </ThemeProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
