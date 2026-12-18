import { IconPlus, IconTrash } from '@/components/Icons';
import { useColorScheme } from 'nativewind';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { MealIcon } from '@/components/MealIcon';
import { UI_CLASSES, getCardShadowStyle, getThemeColors } from '@/constants/theme';
import { MEAL_LABELS, type DiaryEntryWithFood, type MealType } from '@/types/models';
import { formatEntryTime } from '@/utils/date';
import { calculateMacrosForPortion, sumMacros } from '@/utils/macros';

interface MealSectionProps {
  mealType: MealType;
  entries: ReadonlyArray<DiaryEntryWithFood>;
  onDeleteEntry: (entryId: number) => void;
  onAddMealPress: (mealType: MealType) => void;
}

/**
 * Figma-styled meal card showing MealIcon, food summary, total kcal, and timestamp,
 * with inline expand to inspect or remove individual entries.
 */
export function MealSection({
  mealType,
  entries,
  onDeleteEntry,
  onAddMealPress,
}: MealSectionProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);
  const [expanded, setExpanded] = useState(false);

  const entryMacros = entries.map((entry) => ({
    entry,
    macros: calculateMacrosForPortion(entry, entry.grams),
  }));

  const sectionTotals = sumMacros(entryMacros.map((item) => item.macros));
  const summaryNames = Array.from(new Set(entries.map((e) => e.food_name))).join(' Â· ');
  const latestTimestamp =
    entries.length > 0 ? formatEntryTime(entries[entries.length - 1].created_at) : '';

  const handleCardPress = () => {
    if (entries.length === 0) {
      onAddMealPress(mealType);
      return;
    }
    setExpanded((prev) => !prev);
  };

  return (
    <View
      style={getCardShadowStyle(colorScheme)}
      className={`rounded-[14px] ${UI_CLASSES.card}`}
    >
      <Pressable
        onPress={handleCardPress}
        className="flex-row items-center gap-2.5 px-2.5 py-3 active:opacity-85"
      >
        <MealIcon mealType={mealType} size={16} containerClassName="h-[33px] w-[33px] rounded-[13px]" />

        <View className="flex-1 gap-0.5">
          <Text className="text-[13px] font-bold text-[#141822] dark:text-slate-50">
            {MEAL_LABELS[mealType]}
          </Text>
          <Text
            className="text-[11px] font-medium text-[#575F70] dark:text-slate-400"
            numberOfLines={1}
          >
            {entries.length > 0 ? summaryNames : 'Tap to log'}
          </Text>
        </View>

        <View className="items-end gap-0.5">
          <Text className="text-[12px] font-bold text-[#141822] tabular-nums dark:text-slate-50">
            {sectionTotals.calories} kcal
          </Text>
          {latestTimestamp ? (
            <Text className="text-[10px] font-medium text-[#575F70] tabular-nums dark:text-slate-400">
              {latestTimestamp}
            </Text>
          ) : null}
        </View>
      </Pressable>

      {expanded && entryMacros.length > 0 ? (
        <View className="gap-1.5 border-t border-[#E8EBF2] px-2.5 py-2.5 dark:border-[#252D40]">
          {entryMacros.map(({ entry, macros }) => (
            <View
              key={entry.id}
              className="flex-row items-center justify-between gap-2 rounded-[10px] bg-[#F2F4F8] px-2.5 py-2 dark:bg-[#1D2333]"
            >
              <View className="flex-1">
                <Text
                  className="text-[12px] font-semibold text-[#141822] dark:text-slate-50"
                  numberOfLines={1}
                >
                  {entry.food_name}
                </Text>
                <Text className="text-[10px] font-medium text-[#575F70] tabular-nums dark:text-slate-400">
                  {Math.round(entry.grams)}g Â· C {macros.carbs}g Â· P {macros.protein}g Â· F{' '}
                  {macros.fat}g
                </Text>
              </View>

              <View className="flex-row items-center gap-2">
                <Text className="text-[12px] font-bold text-[#141822] tabular-nums dark:text-slate-50">
                  {macros.calories} kcal
                </Text>
                <Pressable
                  onPress={() => onDeleteEntry(entry.id)}
                  hitSlop={8}
                  accessibilityLabel={`Delete ${entry.food_name}`}
                  className="p-1"
                >
                  <IconTrash size={14} color={colors.danger} strokeWidth={1.8} />
                </Pressable>
              </View>
            </View>
          ))}

          <Pressable
            onPress={() => onAddMealPress(mealType)}
            className="mt-0.5 flex-row items-center justify-center gap-1 rounded-[10px] bg-[#EAF0FF] py-1.5 active:opacity-80 dark:bg-[#2954E8]/20"
          >
            <IconPlus size={13} color={colors.primary} strokeWidth={2} />
            <Text className="text-[11px] font-bold text-[#2954E8] dark:text-[#6B8CFF]">
              Add to {MEAL_LABELS[mealType].toLowerCase()}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
