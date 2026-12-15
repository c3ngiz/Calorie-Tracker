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
import { formatDisplayDate, getTodayISO, shiftDateISO } from '@/utils/date';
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

        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={() => setSelectedDate(todayISO)}
            className="items-center px-2 py-0.5"
          >
            <Text className="text-base font-bold text-zinc-900 dark:text-zinc-50">
              {displayDate}
            </Text>
            <Text className="text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
              {selectedDate}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setCalendarOpen(true)}
            hitSlop={8}
            accessibilityLabel="Open month calendar"
            className="h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15"
          >
            <Calendar size={17} color={colors.emerald} />
          </Pressable>
        </View>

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
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 justify-between px-4 pt-3 pb-4">
          <View>
            <View className="border-b border-zinc-200 pb-3.5 dark:border-zinc-800">
              <View className="flex-row items-baseline justify-between">
                <Text className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Daily Summary
                </Text>
                <Text className="text-sm font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
                  {dailyTotals.calories} / {calorieTarget} kcal
                </Text>
              </View>

              <View className="mt-2.5 flex-row justify-between gap-2">
                <View className="flex-1">
                  <Text className="text-xs font-medium text-sky-600 dark:text-sky-400">Carbs</Text>
                  <Text className="mt-0.5 text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                    {dailyTotals.carbs}g
                  </Text>
                </View>
                <View className="flex-1 items-center">
                  <Text className="text-xs font-medium text-violet-600 dark:text-violet-400">
                    Protein
                  </Text>
                  <Text className="mt-0.5 text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                    {dailyTotals.protein}g
                  </Text>
                </View>
                <View className="flex-1 items-end">
                  <Text className="text-xs font-medium text-amber-600 dark:text-amber-400">Fat</Text>
                  <Text className="mt-0.5 text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                    {dailyTotals.fat}g
                  </Text>
                </View>
              </View>
            </View>

            <View className="pt-1">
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
          </View>

          <View className="pt-4">
            <Pressable
              onPress={() => setMealPickerOpen(true)}
              className={`flex-row items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 active:opacity-90 dark:bg-emerald-500 ${Z_CLASS.fab}`}
              style={getLayerStyle('fab')}
            >
              <Plus size={18} color={colorScheme === 'dark' ? '#09090B' : '#FFFFFF'} />
              <Text className="text-base font-semibold text-white dark:text-zinc-950">
                Add Meal
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <CalendarDrawer
        visible={calendarOpen}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        onClose={() => setCalendarOpen(false)}
      />

      <MealPickerDrawer
        visible={mealPickerOpen}
        dateLabel={`${displayDate} · ${selectedDate}`}
        onSelectMeal={handleSelectMealForAdd}
        onClose={() => setMealPickerOpen(false)}
      />
    </ScreenWrapper>
  );
}
