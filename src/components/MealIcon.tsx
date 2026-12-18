import { useColorScheme } from 'nativewind';
import React from 'react';
import { View } from 'react-native';

import { IconApple, IconMoon, IconSoup, IconSunrise } from '@/components/Icons';
import { getThemeColors } from '@/constants/theme';
import type { MealType } from '@/types/models';

interface MealIconProps {
  mealType: MealType;
  size?: number;
  containerClassName?: string;
}

/**
 * Tinted meal icon badge matching Figma's `#EAF0FF` / `#3B4368` meal cards.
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
        return <IconSunrise size={size} color={colors.primaryAccent} strokeWidth={1.8} />;
      case 'lunch':
        return <IconSoup size={size} color={colors.primaryAccent} strokeWidth={1.8} />;
      case 'evening':
        return <IconMoon size={size} color={colors.primaryAccent} strokeWidth={1.8} />;
      case 'snacks':
        return <IconApple size={size} color={colors.primaryAccent} strokeWidth={1.8} />;
    }
  };

  return (
    <View
      className={`items-center justify-center bg-[#EAF0FF] dark:bg-[#3B4368] ${containerClassName}`}
    >
      {renderIcon()}
    </View>
  );
}
