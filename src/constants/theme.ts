export type ColorSchemeMode = 'light' | 'dark';

export interface ThemePalette {
  canvas: string;
  surface: string;
  elevated: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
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
  tabBarInactive: string;
  chartGrid: string;
  chartAxis: string;
}

export const THEME_COLORS: Record<ColorSchemeMode, ThemePalette> = {
  light: {
    canvas: '#FAFAFA', // zinc-50
    surface: '#FFFFFF', // white
    elevated: '#F4F4F5', // zinc-100
    border: '#E4E4E7', // zinc-200
    textPrimary: '#18181B', // zinc-900
    textSecondary: '#71717A', // zinc-500
    emerald: '#059669', // emerald-600
    emeraldTint: 'rgba(16, 185, 129, 0.10)',
    carbs: '#0EA5E9', // sky-500
    protein: '#8B5CF6', // violet-500
    fat: '#F59E0B', // amber-500
    water: '#1E40AF', // blue-800 (deep blue)
    danger: '#E11D48', // rose-600
    tabBarBg: '#FFFFFF',
    tabBarBorder: '#E4E4E7',
    tabBarActive: '#059669',
    tabBarInactive: '#71717A',
    chartGrid: '#E4E4E7',
    chartAxis: '#71717A',
  },
  dark: {
    canvas: '#09090B', // zinc-950
    surface: '#18181B', // zinc-900
    elevated: '#27272A', // zinc-800
    border: '#27272A', // zinc-800
    textPrimary: '#FAFAFA', // zinc-50
    textSecondary: '#A1A1AA', // zinc-400
    emerald: '#10B981', // emerald-500
    emeraldTint: 'rgba(16, 185, 129, 0.15)',
    carbs: '#38BDF8', // sky-400
    protein: '#A78BFA', // violet-400
    fat: '#FBBF24', // amber-400
    water: '#2563EB', // blue-600 (deep blue)
    danger: '#FB7185', // rose-400
    tabBarBg: '#18181B',
    tabBarBorder: '#27272A',
    tabBarActive: '#10B981',
    tabBarInactive: '#A1A1AA',
    chartGrid: '#27272A',
    chartAxis: '#A1A1AA',
  },
};

export function getThemeColors(scheme: 'light' | 'dark' | null | undefined): ThemePalette {
  return scheme === 'dark' ? THEME_COLORS.dark : THEME_COLORS.light;
}
