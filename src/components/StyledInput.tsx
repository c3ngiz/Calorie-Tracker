import { IconX } from '@/components/Icons';
import { useColorScheme } from 'nativewind';
import React, { useState } from 'react';
import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';

import { UI_CLASSES, getInputBorderClass, getThemeColors } from '@/constants/theme';

interface StyledInputProps extends TextInputProps {
  label?: string;
  labelClassName?: string;
  suffix?: string;
  leadingIcon?: React.ReactNode;
  variant?: 'outlined' | 'filled';
  clearable?: boolean;
  containerClassName?: string;
  inputWrapperClassName?: string;
  tabular?: boolean;
}

/**
 * Theme-aware TextInput with cobalt focus border, optional label, leading icon, clear button, and suffix.
 */
export function StyledInput({
  label,
  labelClassName = 'text-[#141822] dark:text-slate-100',
  suffix,
  leadingIcon,
  variant = 'outlined',
  clearable = false,
  containerClassName = '',
  inputWrapperClassName,
  className = '',
  tabular = false,
  value,
  onChangeText,
  onFocus,
  onBlur,
  ...inputProps
}: StyledInputProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);
  const [focused, setFocused] = useState(false);

  const wrapperSurface =
    inputWrapperClassName ??
    (variant === 'filled' ? 'bg-[#F2F4F8] dark:bg-[#1D2333]' : 'bg-white dark:bg-[#141824]');

  const borderClass =
    variant === 'filled' && !focused ? 'border-transparent' : getInputBorderClass(focused);

  const showClear = clearable && typeof value === 'string' && value.length > 0;

  return (
    <View className={containerClassName}>
      {label ? (
        <Text className={`mb-1.5 text-[13px] font-semibold ${labelClassName}`}>{label}</Text>
      ) : null}

      <View
        className={`flex-row items-center rounded-[13px] border px-3.5 ${wrapperSurface} ${borderClass}`}
      >
        {leadingIcon ? <View className="mr-2.5">{leadingIcon}</View> : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholderTextColor={colors.textSecondary}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className={`flex-1 py-3 text-[15px] font-medium text-[#141822] dark:text-slate-50 ${
            tabular ? 'tabular-nums' : ''
          } ${className}`.trim()}
          {...inputProps}
        />
        {showClear ? (
          <Pressable
            onPress={() => onChangeText?.('')}
            hitSlop={8}
            accessibilityLabel="Clear text"
            className="ml-1.5 p-0.5 active:opacity-70"
          >
            <IconX size={15} color={colors.textSecondary} strokeWidth={1.8} />
          </Pressable>
        ) : null}
        {suffix ? (
          <Text className="ml-2 text-[13px] font-medium text-[#575F70] dark:text-slate-400">
            {suffix}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export { UI_CLASSES };
