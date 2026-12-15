import React from 'react';
import { View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';
import {
  KeyboardAwareScrollView,
  type KeyboardAwareScrollViewMode,
} from 'react-native-keyboard-controller';
import { Z_CLASS, getLayerStyle } from '@/constants/zIndex';

interface FormContainerProps extends Omit<ScrollViewProps, 'style' | 'contentContainerStyle'> {
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  bottomOffset?: number;
  extraKeyboardSpace?: number;
  mode?: KeyboardAwareScrollViewMode;
}

/**
 * Keyboard-aware scrollable container staying at base layer (z-0) so child dropdowns are not trapped
 * and lower inputs/CTAs automatically scroll cleanly above the soft keyboard.
 */
export function FormContainer({
  children,
  className = '',
  contentClassName = '',
  style,
  contentContainerStyle,
  bottomOffset = 48,
  extraKeyboardSpace = 24,
  mode = 'insets',
  ...scrollProps
}: FormContainerProps) {
  return (
    <KeyboardAwareScrollView
      mode={mode}
      bottomOffset={bottomOffset}
      extraKeyboardSpace={extraKeyboardSpace}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      style={[getLayerStyle('base'), { flex: 1 }, style]}
      contentContainerStyle={[{ flexGrow: 1 }, contentContainerStyle]}
      {...scrollProps}
    >
      <View className={`flex-1 pb-6 ${Z_CLASS.base} ${className} ${contentClassName}`.trim()}>
        {children}
      </View>
    </KeyboardAwareScrollView>
  );
}
