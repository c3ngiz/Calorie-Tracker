import React from 'react';
import { Pressable, Text, View } from 'react-native';

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string | number> {
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  variant?: 'filled' | 'outlined' | 'track';
  className?: string;
}

/**
 * Reusable single-row segmented pill selector used for meal types, timeframes, library filters, and themes.
 */
export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  variant = 'outlined',
  className = '',
}: SegmentedControlProps<T>) {
  const isTrack = variant === 'track';

  return (
    <View
      className={`flex-row items-center ${
        isTrack
          ? 'gap-1.5 rounded-[12px] bg-[#F2F4F8] p-1 dark:bg-[#373D4B]'
          : variant === 'filled'
            ? 'gap-1.5'
            : 'gap-2'
      } ${className}`.trim()}
    >
      {options.map((option) => {
        const active = value === option.value;
        const inactiveClass = isTrack
          ? ''
          : variant === 'filled'
            ? 'bg-[#F2F4F8] dark:bg-[#373D4B]'
            : 'border border-[#E8EBF2] bg-white dark:border-[#606A80] dark:bg-[#2C313C]';

        return (
          <Pressable
            key={String(option.value)}
            onPress={() => onChange(option.value)}
            className={`flex-1 items-center justify-center ${
              isTrack
                ? 'rounded-[10px] py-2'
                : variant === 'filled'
                  ? 'h-9 rounded-[11px]'
                  : 'rounded-[12px] py-2.5'
            } ${active ? 'bg-[#2954E8] dark:bg-[#5969C7]' : inactiveClass}`}
          >
            <Text
              className={`${variant === 'filled' ? 'text-[11px]' : 'text-[12px]'} font-semibold ${
                active ? 'text-white' : 'text-[#575F70] dark:text-[#B6C2D7]'
              }`}
              numberOfLines={1}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
