import { IconApple, IconMoon, IconSoup, IconSunrise } from '@/components/Icons';
import { useColorScheme } from 'nativewind';
import React from 'react';
import { View } from 'react-native';

import { getThemeColors } from '@/constants/theme';
import type { MealType } from '@/types/models';

interface MealIconProps {
  mealType: MealType;
  size?: number;
  containerClassName?: string;
}

/**
 * Cobalt-tinted meal icon badge matching Figma's `#EAF0FF` / `#2954E8` meal cards.
 */
export function MealIcon({
  mealType,
  size = 15,
  containerClassName = 'h-8 w-8 rounded-[13px]',
}: MealIconProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const renderIcon = () => {
    switch (mealType) {
      case 'breakfast':
        return <IconSunrise size={size} color={colors.primary} strokeWidth={1.8} />;
      case 'lunch':
        return <IconSoup size={size} color={colors.primary} strokeWidth={1.8} />;
      case 'evening':
        return <IconMoon size={size} color={colors.primary} strokeWidth={1.8} />;
      case 'snacks':
        return <IconApple size={size} color={colors.primary} strokeWidth={1.8} />;
    }
  };

  return (
    <View
      className={`items-center justify-center bg-[#EAF0FF] dark:bg-[#2954E8]/20 ${containerClassName}`}
    >
      {renderIcon()}
    </View>
  );
}
