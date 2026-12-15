import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Calendar, ChevronLeft, ChevronRight, Plus } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { CalendarDrawer } from '@/components/CalendarDrawer';
import { MealPickerDrawer } from '@/components/MealPickerDrawer';
import { MealSection } from '@/components/MealSection';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { getThemeColors } from '@/constants/theme';
import { Z_CLASS, getLayerStyle } from '@/constants/zIndex';
import { deleteDiaryEntry, getEntriesForDate } from '@/db/diaryQueries';
import { getUserGoals } from '@/db/progressQueries';
import { MEAL_TYPES, type DiaryEntryWithFood, type MealType, type UserGoals } from '@/types/models';
import { formatDateSubtitle, formatDisplayDate, getTodayISO, shiftDateISO } from '@/utils/date';
import { calculateMacrosForPortion, sumMacros } from '@/utils/macros';

export default function DiaryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string }>();
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const [selectedDate, setSelectedDate] = useState(() =>
    typeof params.date === 'string' && params.date ? params.date : getTodayISO()
  );
  const [entries, setEntries] = useState<DiaryEntryWithFood[]>([]);
  const [goals, setGoals] = useState<UserGoals | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [mealPickerOpen, setMealPickerOpen] = useState(false);

  useEffect(() => {
    if (typeof params.date === 'string' && params.date) {
      setSelectedDate(params.date);
    }
  }, [params.date]);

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

  const handleSelectMealForAdd = (mealType: MealType) => {
    setMealPickerOpen(false);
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
  const dateSubtitle = formatDateSubtitle(selectedDate, todayISO);
  const calorieTarget = goals?.calorie_target ?? 2200;
  const carbsTarget = goals?.carbs_target ?? 250;
  const proteinTarget = goals?.protein_target ?? 160;
  const fatTarget = goals?.fat_target ?? 65;

  const caloriePercent =
    calorieTarget > 0 ? Math.min(100, (dailyTotals.calories / calorieTarget) * 100) : 0;
  const isOverCalories = dailyTotals.calories > calorieTarget;
  const carbsPercent =
    carbsTarget > 0 ? Math.min(100, (dailyTotals.carbs / carbsTarget) * 100) : 0;
  const proteinPercent =
    proteinTarget > 0 ? Math.min(100, (dailyTotals.protein / proteinTarget) * 100) : 0;
  const fatPercent = fatTarget > 0 ? Math.min(100, (dailyTotals.fat / fatTarget) * 100) : 0;

  return (
    <ScreenWrapper>
      <View
        className={`flex-row items-center justify-between border-b border-zinc-200/80 bg-white px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900 ${Z_CLASS.sticky}`}
        style={getLayerStyle('sticky')}
      >
        <Pressable
          onPress={() => setSelectedDate((prev) => shiftDateISO(prev, -1))}
          hitSlop={10}
          accessibilityLabel="Previous day"
          className="h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 active:opacity-80 dark:bg-zinc-800"
        >
          <ChevronLeft size={18} color={colors.textPrimary} />
        </Pressable>

        <Pressable
          onPress={() => setCalendarOpen(true)}
          hitSlop={6}
          accessibilityLabel="Open month calendar"
          className="flex-1 items-center px-3 py-1 active:opacity-80"
        >
          <View className="flex-row items-center gap-1.5">
            <Text className="text-[17px] font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              {displayDate}
            </Text>
            <Calendar size={14} color={colors.emerald} />
          </View>
          <Text className="mt-0.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {dateSubtitle}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setSelectedDate((prev) => shiftDateISO(prev, 1))}
          hitSlop={10}
          accessibilityLabel="Next day"
          className="h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 active:opacity-80 dark:bg-zinc-800"
        >
          <ChevronRight size={18} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 px-4 pt-3.5 pb-4">
          <View className="border-b border-zinc-200/90 pb-4 dark:border-zinc-800">
              <View className="flex-row items-baseline justify-between">
                <Text className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Daily Summary
                </Text>
                <Text
                  className={`text-sm font-bold tabular-nums ${
                    isOverCalories
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-zinc-900 dark:text-zinc-50'
                  }`}
                >
                  {dailyTotals.calories}{' '}
                  <Text className="font-normal text-zinc-500 dark:text-zinc-400">
                    / {calorieTarget} kcal
                  </Text>
                </Text>
              </View>

              <View className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
                <View
                  className={`h-full rounded-full ${
                    isOverCalories
                      ? 'bg-rose-600 dark:bg-rose-500'
                      : 'bg-emerald-600 dark:bg-emerald-500'
                  }`}
                  style={{ width: `${caloriePercent}%` }}
                />
              </View>

              <View className="mt-3.5 flex-row gap-3">
                <View className="flex-1 gap-1">
                  <View className="flex-row items-baseline justify-between">
                    <Text className="text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                      Carbs
                    </Text>
                    <Text className="text-[11px] font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                      {dailyTotals.carbs}
                      <Text className="font-normal text-zinc-500 dark:text-zinc-400">
                        /{carbsTarget}g
                      </Text>
                    </Text>
                  </View>
                  <View className="h-1 w-full overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
                    <View
                      className="h-full rounded-full bg-sky-500"
                      style={{ width: `${carbsPercent}%` }}
                    />
                  </View>
                </View>

                <View className="flex-1 gap-1">
                  <View className="flex-row items-baseline justify-between">
                    <Text className="text-[11px] font-semibold text-violet-600 dark:text-violet-400">
                      Protein
                    </Text>
                    <Text className="text-[11px] font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                      {dailyTotals.protein}
                      <Text className="font-normal text-zinc-500 dark:text-zinc-400">
                        /{proteinTarget}g
                      </Text>
                    </Text>
                  </View>
                  <View className="h-1 w-full overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
                    <View
                      className="h-full rounded-full bg-violet-500"
                      style={{ width: `${proteinPercent}%` }}
                    />
                  </View>
                </View>

                <View className="flex-1 gap-1">
                  <View className="flex-row items-baseline justify-between">
                    <Text className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                      Fat
                    </Text>
                    <Text className="text-[11px] font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                      {dailyTotals.fat}
                      <Text className="font-normal text-zinc-500 dark:text-zinc-400">
                        /{fatTarget}g
                      </Text>
                    </Text>
                  </View>
                  <View className="h-1 w-full overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
                    <View
                      className="h-full rounded-full bg-amber-500"
                      style={{ width: `${fatPercent}%` }}
                    />
                  </View>
                </View>
              </View>
            </View>

            <View className="flex-1 justify-between pt-1">
              <View>
                {MEAL_TYPES.map((mealType, index) => (
                  <MealSection
                    key={mealType}
                    mealType={mealType}
                    entries={entriesByMeal[mealType]}
                    onDeleteEntry={handleDeleteEntry}
                    showDivider={index < MEAL_TYPES.length - 1}
                  />
                ))}
              </View>

              {entries.length === 0 ? (
                <View className="mt-4 items-center justify-center rounded-2xl border border-dashed border-zinc-200 px-4 py-5 dark:border-zinc-800">
                  <Text className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    No meals logged for {displayDate.toLowerCase()}
                  </Text>
                  <Text className="mt-1 text-center text-xs text-zinc-500 dark:text-zinc-400">
                    Tap + Add Meal below to choose a meal time and add foods.
                  </Text>
                </View>
              ) : null}
            </View>
        </View>
      </ScrollView>

      <View
        className={`border-t border-zinc-200/80 bg-white/95 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900/95 ${Z_CLASS.fab}`}
        style={getLayerStyle('fab')}
      >
        <Pressable
          onPress={() => setMealPickerOpen(true)}
          className="flex-row items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 active:opacity-90 dark:bg-emerald-500"
        >
          <Plus size={18} color={colorScheme === 'dark' ? '#09090B' : '#FFFFFF'} />
          <Text className="text-base font-semibold text-white dark:text-zinc-950">Add Meal</Text>
        </Pressable>
      </View>

      <CalendarDrawer
        visible={calendarOpen}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        onClose={() => setCalendarOpen(false)}
      />

      <MealPickerDrawer
        visible={mealPickerOpen}
        dateLabel={`${displayDate} · ${dateSubtitle}`}
        onSelectMeal={handleSelectMealForAdd}
        onClose={() => setMealPickerOpen(false)}
      />
    </ScreenWrapper>
  );
}
