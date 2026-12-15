import type { ViewStyle } from 'react-native';

/**
 * Global 10-tier z-index scale.
 * All z-index values in the app must be imported from this file.
 */
export const Z_INDEX = {
  base: 0,
  raised: 10,
  sticky: 20,
  fab: 30,
  dropdown: 40,
  backdrop: 50,
  modal: 60,
  dialog: 70,
  toast: 80,
  system: 90,
} as const;

/**
 * Matching Android elevation values so native shadows match visual stacking.
 */
export const Z_ELEVATION = {
  base: 0,
  raised: 2,
  sticky: 4,
  fab: 6,
  dropdown: 8,
  backdrop: 10,
  modal: 12,
  dialog: 16,
  toast: 20,
  system: 24,
} as const;

/**
 * NativeWind class names corresponding to each layer.
 */
export const Z_CLASS = {
  base: 'z-0',
  raised: 'z-10',
  sticky: 'z-20',
  fab: 'z-30',
  dropdown: 'z-40',
  backdrop: 'z-50',
  modal: 'z-[60]',
  dialog: 'z-[70]',
  toast: 'z-[80]',
  system: 'z-[90]',
} as const;

export type ZLayer = keyof typeof Z_INDEX;

/**
 * Returns synced zIndex + elevation style object for a given layer.
 */
export function getLayerStyle(layer: ZLayer): Pick<ViewStyle, 'zIndex' | 'elevation'> {
  return {
    zIndex: Z_INDEX[layer],
    elevation: Z_ELEVATION[layer],
  };
}
