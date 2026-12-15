import type { ViewStyle } from 'react-native';

export type ColorSchemeMode = 'light' | 'dark';

export interface ThemePalette {
  canvas: string;
  surface: string;
  elevated: string;
  border: string;
  trackBg: string;
  textPrimary: string;
  textSecondary: string;
  primary: string;
  primarySoft: string;
  heroGradientStart: string;
  heroGradientEnd: string;
  heroTileBg: string;
  backdrop: string;
  emerald: string;
  emeraldTint: string;
  carbs: string;
  protein: string;
  fat: string;
  water: string;
  danger: string;
  tabBarBg: string;
  tabBarBorder: string;
  tabBarActive: string;
  tabBarActiveBg: string;
  tabBarInactive: string;
  chartGrid: string;
  chartAxis: string;
  chartSecondaryBar: string;
}

export const THEME_COLORS: Record<ColorSchemeMode, ThemePalette> = {
  light: {
    canvas: '#FCFCFE',
    surface: '#FFFFFF',
    elevated: '#F2F4F8',
    border: '#E8EBF2',
    trackBg: '#E8EBF2',
    textPrimary: '#141822',
    textSecondary: '#575F70',
    primary: '#2954E8',
    primarySoft: '#EAF0FF',
    heroGradientStart: '#2F60F7',
    heroGradientEnd: '#213BB5',
    heroTileBg: '#2448C8',
    backdrop: 'rgba(17, 27, 53, 0.42)',
    emerald: '#2954E8',
    emeraldTint: '#EAF0FF',
    carbs: '#2954E8',
    protein: '#587AF2',
    fat: '#7E9CF8',
    water: '#2954E8',
    danger: '#E11D48',
    tabBarBg: '#FFFFFF',
    tabBarBorder: '#E8EBF2',
    tabBarActive: '#2954E8',
    tabBarActiveBg: '#EAF0FF',
    tabBarInactive: '#575F70',
    chartGrid: '#E8EBF2',
    chartAxis: '#575F70',
    chartSecondaryBar: '#BACBFF',
  },
  dark: {
    canvas: '#0B0E17',
    surface: '#141824',
    elevated: '#1D2333',
    border: '#252D40',
    trackBg: '#252D40',
    textPrimary: '#F8FAFC',
    textSecondary: '#94A3B8',
    primary: '#4F75FF',
    primarySoft: 'rgba(79, 117, 255, 0.18)',
    heroGradientStart: '#345EF5',
    heroGradientEnd: '#1E34A3',
    heroTileBg: 'rgba(15, 29, 92, 0.48)',
    backdrop: 'rgba(5, 8, 18, 0.65)',
    emerald: '#4F75FF',
    emeraldTint: 'rgba(79, 117, 255, 0.18)',
    carbs: '#60A5FA',
    protein: '#818CF8',
    fat: '#93C5FD',
    water: '#4F75FF',
    danger: '#FB7185',
    tabBarBg: '#141824',
    tabBarBorder: '#252D40',
    tabBarActive: '#6B8CFF',
    tabBarActiveBg: 'rgba(79, 117, 255, 0.18)',
    tabBarInactive: '#94A3B8',
    chartGrid: '#252D40',
    chartAxis: '#94A3B8',
    chartSecondaryBar: '#3B56A8',
  },
};

export function getThemeColors(scheme: 'light' | 'dark' | null | undefined): ThemePalette {
  return scheme === 'dark' ? THEME_COLORS.dark : THEME_COLORS.light;
}

/**
 * Figma card shadow matching `0px 3px 10px rgba(26, 38, 79, 0.07)` in light mode.
 */
export function getCardShadowStyle(scheme: 'light' | 'dark' | null | undefined): ViewStyle {
  if (scheme === 'dark') {
    return {};
  }
  return {
    shadowColor: '#1A264F',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 2,
  };
}

/**
 * Shared Tailwind surface and focus-ring classes matching Figma tokens.
 */
export const UI_CLASSES = {
  card: 'rounded-[18px] border border-[#E8EBF2] bg-white dark:border-[#252D40] dark:bg-[#141824]',
  inputBase:
    'rounded-[13px] border bg-white px-3.5 py-2.5 text-[#141822] dark:bg-[#1D2333] dark:text-slate-50',
  inputFocused: 'border-[#2954E8] dark:border-[#4F75FF]',
  inputUnfocused: 'border-[#E8EBF2] dark:border-[#252D40]',
} as const;

export function getInputBorderClass(focused: boolean): string {
  return focused ? UI_CLASSES.inputFocused : UI_CLASSES.inputUnfocused;
}
