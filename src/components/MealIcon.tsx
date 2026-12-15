import { Apple, Moon, Soup, Sunrise } from 'lucide-react-native';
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
        return <Sunrise size={size} color={colors.primary} strokeWidth={2} />;
      case 'lunch':
        return <Soup size={size} color={colors.primary} strokeWidth={2} />;
      case 'evening':
        return <Moon size={size} color={colors.primary} strokeWidth={2} />;
      case 'snacks':
        return <Apple size={size} color={colors.primary} strokeWidth={2} />;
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
