import { useColorScheme } from 'nativewind';
import React, { useState } from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';

import { UI_CLASSES, getInputBorderClass, getThemeColors } from '@/constants/theme';

interface StyledInputProps extends TextInputProps {
  label?: string;
  labelClassName?: string;
  suffix?: string;
  leadingIcon?: React.ReactNode;
  containerClassName?: string;
  tabular?: boolean;
}

/**
 * Theme-aware TextInput with emerald focus border, optional label, icon, and unit suffix.
 */
export function StyledInput({
  label,
  labelClassName = 'text-zinc-500 dark:text-zinc-400',
  suffix,
  leadingIcon,
  containerClassName = '',
  className = '',
  tabular = false,
  onFocus,
  onBlur,
  ...inputProps
}: StyledInputProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);
  const [focused, setFocused] = useState(false);

  return (
    <View className={containerClassName}>
      {label ? (
        <Text className={`mb-1.5 text-xs font-medium ${labelClassName}`}>{label}</Text>
      ) : null}

      <View
        className={`flex-row items-center rounded-xl border bg-zinc-100 px-3.5 dark:bg-zinc-800 ${getInputBorderClass(focused)}`}
      >
        {leadingIcon ? <View className="mr-2">{leadingIcon}</View> : null}
        <TextInput
          placeholderTextColor={colors.textSecondary}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className={`flex-1 py-2.5 text-base font-semibold text-zinc-900 dark:text-zinc-50 ${
            tabular ? 'tabular-nums' : ''
          } ${className}`.trim()}
          {...inputProps}
        />
        {suffix ? (
          <Text className="ml-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {suffix}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export { UI_CLASSES };
