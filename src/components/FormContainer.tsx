import React from 'react';
import {
  Platform,
  ScrollView,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { Z_CLASS, getLayerStyle } from '@/constants/zIndex';

interface FormContainerProps extends Omit<ScrollViewProps, 'style' | 'contentContainerStyle'> {
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  keyboardVerticalOffset?: number;
}

/**
 * Keyboard-safe scrollable container staying at base layer (z-0) so child dropdowns are not trapped.
 */
export function FormContainer({
  children,
  className = '',
  contentClassName = '',
  style,
  contentContainerStyle,
  keyboardVerticalOffset = 0,
  ...scrollProps
}: FormContainerProps) {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      automaticOffset
      keyboardVerticalOffset={keyboardVerticalOffset}
      className={`flex-1 ${Z_CLASS.base} ${className}`.trim()}
      style={[getLayerStyle('base'), style]}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        className="flex-1"
        contentContainerClassName={`pb-10 ${contentClassName}`.trim()}
        contentContainerStyle={contentContainerStyle}
        {...scrollProps}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
