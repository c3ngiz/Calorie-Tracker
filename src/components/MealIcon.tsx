import { Cookie, Moon, Sun, Sunrise } from 'lucide-react-native';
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

const MEAL_TINT_CLASSES: Record<MealType, string> = {
  breakfast: 'bg-emerald-500/10 dark:bg-emerald-500/15',
  lunch: 'bg-amber-500/10 dark:bg-amber-500/15',
  evening: 'bg-violet-500/10 dark:bg-violet-500/15',
  snacks: 'bg-sky-500/10 dark:bg-sky-500/15',
};

/**
 * Tinted meal-time icon badge shared between Diary sections and MealPickerDrawer.
 */
export function MealIcon({
  mealType,
  size = 16,
  containerClassName = 'h-8 w-8 rounded-xl',
}: MealIconProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const renderIcon = () => {
    switch (mealType) {
      case 'breakfast':
        return <Sunrise size={size} color={colors.emerald} />;
      case 'lunch':
        return <Sun size={size} color={colors.fat} />;
      case 'evening':
        return <Moon size={size} color={colors.protein} />;
      case 'snacks':
        return <Cookie size={size} color={colors.carbs} />;
    }
  };

  return (
    <View className={`items-center justify-center ${MEAL_TINT_CLASSES[mealType]} ${containerClassName}`}>
      {renderIcon()}
    </View>
  );
}
