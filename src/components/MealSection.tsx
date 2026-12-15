import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { getThemeColors } from '@/constants/theme';
import { MEAL_LABELS, type DiaryEntryWithFood, type MealType } from '@/types/models';
import { calculateMacrosForPortion, sumMacros } from '@/utils/macros';

interface MealSectionProps {
  mealType: MealType;
  entries: ReadonlyArray<DiaryEntryWithFood>;
  onDeleteEntry: (entryId: number) => void;
  showDivider?: boolean;
}

/**
 * Cardless collapsible daily meal section separated by horizontal dividers (MyFitnessPal style).
 */
export function MealSection({
  mealType,
  entries,
  onDeleteEntry,
  showDivider = true,
}: MealSectionProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);
  const [collapsed, setCollapsed] = useState(false);

  const entryMacros = entries.map((entry) => ({
    entry,
    macros: calculateMacrosForPortion(entry, entry.grams),
  }));

  const sectionTotals = sumMacros(entryMacros.map((item) => item.macros));

  return (
    <View
      className={
        showDivider ? 'border-b border-zinc-200 pb-3 dark:border-zinc-800' : 'pb-1'
      }
    >
      <Pressable
        onPress={() => setCollapsed((prev) => !prev)}
        className="flex-row items-center justify-between py-2.5"
      >
        <View className="flex-row items-center gap-2">
          <Text className="text-base font-bold text-zinc-900 dark:text-zinc-50">
            {MEAL_LABELS[mealType]}
          </Text>
          {collapsed ? (
            <ChevronDown size={16} color={colors.textSecondary} />
          ) : (
            <ChevronUp size={16} color={colors.textSecondary} />
          )}
        </View>

        <Text className="text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
          {sectionTotals.calories} kcal
        </Text>
      </Pressable>

      {!collapsed ? (
        <View className="pt-1">
          {entryMacros.length === 0 ? (
            <Text className="py-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              No foods logged for {MEAL_LABELS[mealType].toLowerCase()}.
            </Text>
          ) : (
            <View className="gap-2">
              {entryMacros.map(({ entry, macros }) => (
                <View
                  key={entry.id}
                  className="flex-row items-center justify-between gap-2 rounded-xl bg-zinc-100/80 px-3 py-2.5 dark:bg-zinc-900"
                >
                  <View className="flex-1">
                    <View className="flex-row items-center gap-2">
                      <Text
                        className="shrink text-sm font-semibold text-zinc-900 dark:text-zinc-50"
                        numberOfLines={1}
                      >
                        {entry.food_name}
                      </Text>
                      {entry.is_recipe === 1 ? (
                        <View className="rounded-full bg-emerald-500/10 px-2 py-0.5 dark:bg-emerald-500/15">
                          <Text className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                            Recipe
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text className="mt-0.5 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                      {entry.grams}g · C {macros.carbs}g · P {macros.protein}g · F {macros.fat}g
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-2.5">
                    <Text className="text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                      {macros.calories} kcal
                    </Text>
                    <Pressable
                      onPress={() => onDeleteEntry(entry.id)}
                      hitSlop={8}
                      accessibilityLabel={`Delete ${entry.food_name}`}
                      className="p-1"
                    >
                      <Trash2 size={15} color={colors.danger} />
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}
