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
 * SafeAreaView wrapper enforcing the Figma canvas background (#FCFCFE / #21242C) at base layer.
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
      className={`flex-1 bg-[#FCFCFE] dark:bg-[#21242C] ${Z_CLASS.base} ${className}`.trim()}
      style={[getLayerStyle('base'), style]}
    >
      {children}
    </SafeAreaView>
  );
}
