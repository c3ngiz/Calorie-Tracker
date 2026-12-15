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
  inputWrapperClassName?: string;
  tabular?: boolean;
}

/**
 * Theme-aware TextInput with cobalt focus border, optional label, leading icon, and unit suffix.
 */
export function StyledInput({
  label,
  labelClassName = 'text-[#141822] dark:text-slate-100',
  suffix,
  leadingIcon,
  containerClassName = '',
  inputWrapperClassName = 'bg-white dark:bg-[#141824]',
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
        <Text className={`mb-1.5 text-[13px] font-semibold ${labelClassName}`}>{label}</Text>
      ) : null}

      <View
        className={`flex-row items-center rounded-[13px] border px-3.5 ${inputWrapperClassName} ${getInputBorderClass(focused)}`}
      >
        {leadingIcon ? <View className="mr-2.5">{leadingIcon}</View> : null}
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
          className={`flex-1 py-3 text-[15px] font-medium text-[#141822] dark:text-slate-50 ${
            tabular ? 'tabular-nums' : ''
          } ${className}`.trim()}
          {...inputProps}
        />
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
