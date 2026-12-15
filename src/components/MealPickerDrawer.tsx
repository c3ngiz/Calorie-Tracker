import { Cookie, Moon, Sun, Sunrise, X } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getThemeColors } from '@/constants/theme';
import { Z_CLASS, getLayerStyle } from '@/constants/zIndex';
import { MEAL_LABELS, MEAL_TYPES, type MealType } from '@/types/models';

interface MealPickerDrawerProps {
  visible: boolean;
  dateLabel: string;
  onSelectMeal: (mealType: MealType) => void;
  onClose: () => void;
}

const MEAL_DESCRIPTIONS: Record<MealType, string> = {
  breakfast: 'Morning meal & coffee',
  lunch: 'Midday meal',
  evening: 'Dinner & evening food',
  snacks: 'Snacks & treats',
};

/**
 * Bottom drawer allowing the user to pick a meal time from the single Add Meal action.
 */
export function MealPickerDrawer({
  visible,
  dateLabel,
  onSelectMeal,
  onClose,
}: MealPickerDrawerProps) {
  const insets = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const renderMealIcon = (mealType: MealType) => {
    switch (mealType) {
      case 'breakfast':
        return <Sunrise size={18} color={colors.emerald} />;
      case 'lunch':
        return <Sun size={18} color={colors.fat} />;
      case 'evening':
        return <Moon size={18} color={colors.protein} />;
      case 'snacks':
        return <Cookie size={18} color={colors.carbs} />;
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        <Pressable
          onPress={onClose}
          className={`absolute inset-0 bg-black/50 ${Z_CLASS.backdrop}`}
          style={getLayerStyle('backdrop')}
        />

        <View
          className={`rounded-t-2xl border-t border-zinc-200 bg-white px-4 pt-4 dark:border-zinc-800 dark:bg-zinc-900 ${Z_CLASS.modal}`}
          style={[getLayerStyle('modal'), { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}
        >
          <View className="mb-3 flex-row items-center justify-between">
            <View>
              <Text className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                Choose Meal Time
              </Text>
              <Text className="text-xs text-zinc-500 dark:text-zinc-400">{dateLabel}</Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              accessibilityLabel="Close meal picker"
              className="h-9 w-9 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800"
            >
              <X size={18} color={colors.textPrimary} />
            </Pressable>
          </View>

          <View className="gap-2">
            {MEAL_TYPES.map((mealType) => (
              <Pressable
                key={mealType}
                onPress={() => onSelectMeal(mealType)}
                className="flex-row items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-3 active:opacity-80 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <View className="flex-row items-center gap-3">
                  <View className="h-9 w-9 items-center justify-center rounded-xl bg-white dark:bg-zinc-900">
                    {renderMealIcon(mealType)}
                  </View>
                  <View>
                    <Text className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                      {MEAL_LABELS[mealType]}
                    </Text>
                    <Text className="text-xs text-zinc-500 dark:text-zinc-400">
                      {MEAL_DESCRIPTIONS[mealType]}
                    </Text>
                  </View>
                </View>

                <Text className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Select
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}
