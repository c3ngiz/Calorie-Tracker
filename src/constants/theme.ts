import type { ViewStyle } from 'react-native';

export type ColorSchemeMode = 'light' | 'dark';

export interface ThemePalette {
  canvas: string;
  surface: string;
  elevated: string;
  drawerBg: string;
  border: string;
  inputBorder: string;
  trackBg: string;
  textPrimary: string;
  textSecondary: string;
  primary: string;
  primaryAccent: string;
  primarySoft: string;
  heroGradientStart: string;
  heroGradientEnd: string;
  heroTileBg: string;
  heroRingTrack: string;
  summaryCardBg: string;
  summaryDivider: string;
  backdrop: string;
  danger: string;
  tabBarBg: string;
  tabBarBorder: string;
  tabBarActive: string;
  tabBarActiveBg: string;
  tabBarInactive: string;
  chartGrid: string;
  chartAxis: string;
  chartPrimary: string;
  chartSecondaryBar: string;
  chartGoalLine: string;
  chartAreaFill: string;
  chartDotFill: string;
}

export const THEME_COLORS: Record<ColorSchemeMode, ThemePalette> = {
  light: {
    canvas: '#FCFCFE',
    surface: '#FFFFFF',
    elevated: '#F2F4F8',
    drawerBg: '#FFFFFF',
    border: '#E8EBF2',
    inputBorder: '#E8EBF2',
    trackBg: '#E8EBF2',
    textPrimary: '#141822',
    textSecondary: '#575F70',
    primary: '#2954E8',
    primaryAccent: '#2954E8',
    primarySoft: '#EAF0FF',
    heroGradientStart: '#2F60F7',
    heroGradientEnd: '#213BB5',
    heroTileBg: '#2448C8',
    heroRingTrack: 'rgba(255, 255, 255, 0.24)',
    summaryCardBg: '#2954E8',
    summaryDivider: '#87A0FF',
    backdrop: 'rgba(17, 27, 53, 0.42)',
    danger: '#E11D48',
    tabBarBg: '#FFFFFF',
    tabBarBorder: '#E8EBF2',
    tabBarActive: '#2954E8',
    tabBarActiveBg: '#EAF0FF',
    tabBarInactive: '#575F70',
    chartGrid: '#E8EBF2',
    chartAxis: '#575F70',
    chartPrimary: '#2954E8',
    chartSecondaryBar: '#BACBFF',
    chartGoalLine: '#575F70',
    chartAreaFill: '#2954E8',
    chartDotFill: '#FFFFFF',
  },
  dark: {
    canvas: '#21242C',
    surface: '#2C313C',
    elevated: '#373D4B',
    drawerBg: '#2E333F',
    border: '#414858',
    inputBorder: '#606A80',
    trackBg: '#414858',
    textPrimary: '#F2F5FC',
    textSecondary: '#B6C2D7',
    primary: '#5969C7',
    primaryAccent: '#ADB9FF',
    primarySoft: '#3B4368',
    heroGradientStart: '#4D5BAB',
    heroGradientEnd: '#333F7D',
    heroTileBg: '#4B58A3',
    heroRingTrack: '#8794DE',
    summaryCardBg: '#3E4C94',
    summaryDivider: '#A9B4F6',
    backdrop: 'rgba(26, 29, 38, 0.64)',
    danger: '#FB7185',
    tabBarBg: '#262A33',
    tabBarBorder: '#414858',
    tabBarActive: '#ADB9FF',
    tabBarActiveBg: '#3B4368',
    tabBarInactive: '#B6C2D7',
    chartGrid: '#414858',
    chartAxis: '#B6C2D7',
    chartPrimary: '#ADB9FF',
    chartSecondaryBar: '#7A88C9',
    chartGoalLine: '#9AAACB',
    chartAreaFill: '#3B4368',
    chartDotFill: '#2C313C',
  },
};

export function getThemeColors(scheme: 'light' | 'dark' | null | undefined): ThemePalette {
  return scheme === 'dark' ? THEME_COLORS.dark : THEME_COLORS.light;
}

/**
 * Figma card shadow matching `0px 3px 10px rgba(26, 38, 79, 0.07)`.
 */
export function getCardShadowStyle(scheme: 'light' | 'dark' | null | undefined): ViewStyle {
  if (scheme === 'dark') {
    return {
      shadowColor: '#1A264F',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.16,
      shadowRadius: 10,
      elevation: 2,
    };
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
 * Shared Tailwind surface and focus-ring classes matching Figma Light & Dark tokens.
 */
export const UI_CLASSES = {
  card: 'rounded-[18px] border border-[#E8EBF2] bg-white dark:border-[#414858] dark:bg-[#2C313C]',
  inputFocused: 'border-[#2954E8] dark:border-[#ADB9FF]',
  inputUnfocused: 'border-[#E8EBF2] dark:border-[#606A80]',
} as const;

export function getInputBorderClass(focused: boolean): string {
  return focused ? UI_CLASSES.inputFocused : UI_CLASSES.inputUnfocused;
}
