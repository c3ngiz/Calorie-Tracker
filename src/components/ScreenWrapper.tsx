import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { Z_CLASS, getLayerStyle } from '@/constants/zIndex';

interface ScreenWrapperProps {
  children: React.ReactNode;
  edges?: readonly Edge[];
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Neutral SafeAreaView wrapper enforcing canvas background at the base z-index layer (z-0).
 */
export function ScreenWrapper({
  children,
  edges = ['top', 'left', 'right'],
  className = '',
  style,
}: ScreenWrapperProps) {
  return (
    <SafeAreaView
      edges={edges}
      className={`flex-1 bg-zinc-50 dark:bg-zinc-950 ${Z_CLASS.base} ${className}`.trim()}
      style={[getLayerStyle('base'), style]}
    >
      {children}
    </SafeAreaView>
  );
}
