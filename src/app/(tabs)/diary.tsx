import { useFocusEffect, useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { MealSection } from '@/components/MealSection';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { getThemeColors } from '@/constants/theme';
import { Z_CLASS, getLayerStyle } from '@/constants/zIndex';
import { deleteDiaryEntry, getEntriesForDate } from '@/db/diaryQueries';
import { getUserGoals } from '@/db/progressQueries';
import { MEAL_TYPES, type DiaryEntryWithFood, type MealType, type UserGoals } from '@/types/models';
import { formatDisplayDate, getTodayISO, shiftDateISO } from '@/utils/date';
import { calculateMacrosForPortion, sumMacros } from '@/utils/macros';

export default function DiaryScreen() {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const [selectedDate, setSelectedDate] = useState(getTodayISO);
  const [entries, setEntries] = useState<DiaryEntryWithFood[]>([]);
  const [goals, setGoals] = useState<UserGoals | null>(null);

  const loadDiary = useCallback(() => {
    setEntries(getEntriesForDate(selectedDate));
    setGoals(getUserGoals());
  }, [selectedDate]);

  useFocusEffect(
    useCallback(() => {
      loadDiary();
    }, [loadDiary])
  );

  const dailyTotals = useMemo(
    () => sumMacros(entries.map((entry) => calculateMacrosForPortion(entry, entry.grams))),
    [entries]
  );

  const entriesByMeal = useMemo(() => {
    const grouped: Record<MealType, DiaryEntryWithFood[]> = {
      breakfast: [],
      lunch: [],
      evening: [],
      snacks: [],
    };
    for (const entry of entries) {
      grouped[entry.meal_type].push(entry);
    }
    return grouped;
  }, [entries]);

  const handleOpenAddFood = (mealType: MealType) => {
    router.push({
      pathname: '/modals/add-food',
      params: { date: selectedDate, mealType },
    });
  };

  const handleDeleteEntry = (entryId: number) => {
    deleteDiaryEntry(entryId);
    loadDiary();
  };

  const todayISO = getTodayISO();
  const displayDate = formatDisplayDate(selectedDate, todayISO);
  const calorieTarget = goals?.calorie_target ?? 2200;

  return (
    <ScreenWrapper>
      <View
        className={`flex-row items-center justify-between border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900 ${Z_CLASS.sticky}`}
        style={getLayerStyle('sticky')}
      >
        <Pressable
          onPress={() => setSelectedDate((prev) => shiftDateISO(prev, -1))}
          hitSlop={10}
          accessibilityLabel="Previous day"
          className="h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800"
        >
          <ChevronLeft size={18} color={colors.textPrimary} />
        </Pressable>

        <Pressable
          onPress={() => setSelectedDate(todayISO)}
          className="items-center px-3 py-1"
        >
          <Text className="text-base font-bold text-zinc-900 dark:text-zinc-50">
            {displayDate}
          </Text>
          <Text className="text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
            {selectedDate}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setSelectedDate((prev) => shiftDateISO(prev, 1))}
          hitSlop={10}
          accessibilityLabel="Next day"
          className="h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800"
        >
          <ChevronRight size={18} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="p-4 gap-3.5 pb-10"
        showsVerticalScrollIndicator={false}
      >
        <View className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <View className="flex-row items-baseline justify-between">
            <Text className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Daily Summary
            </Text>
            <Text className="text-sm font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
              {dailyTotals.calories} / {calorieTarget} kcal
            </Text>
          </View>
          <View className="mt-3 flex-row gap-2">
            <View className="flex-1 rounded-xl bg-zinc-100 px-3 py-2 dark:bg-zinc-800">
              <Text className="text-xs font-medium text-sky-600 dark:text-sky-400">Carbs</Text>
              <Text className="mt-0.5 text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                {dailyTotals.carbs}g
              </Text>
            </View>
            <View className="flex-1 rounded-xl bg-zinc-100 px-3 py-2 dark:bg-zinc-800">
              <Text className="text-xs font-medium text-violet-600 dark:text-violet-400">
                Protein
              </Text>
              <Text className="mt-0.5 text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                {dailyTotals.protein}g
              </Text>
            </View>
            <View className="flex-1 rounded-xl bg-zinc-100 px-3 py-2 dark:bg-zinc-800">
              <Text className="text-xs font-medium text-amber-600 dark:text-amber-400">Fat</Text>
              <Text className="mt-0.5 text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                {dailyTotals.fat}g
              </Text>
            </View>
          </View>
        </View>

        {MEAL_TYPES.map((mealType) => (
          <MealSection
            key={mealType}
            mealType={mealType}
            entries={entriesByMeal[mealType]}
            onAddFood={handleOpenAddFood}
            onDeleteEntry={handleDeleteEntry}
          />
        ))}
      </ScrollView>
    </ScreenWrapper>
  );
}
