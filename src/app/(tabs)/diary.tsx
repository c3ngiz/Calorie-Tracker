import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, GlassWater, Plus } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { AddMealDrawer } from '@/components/AddMealDrawer';
import { CalendarDrawer } from '@/components/CalendarDrawer';
import { MealSection } from '@/components/MealSection';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { UI_CLASSES, getCardShadowStyle, getThemeColors } from '@/constants/theme';
import { deleteDiaryEntry, getEntriesForDate } from '@/db/diaryQueries';
import { getUserGoals, getWaterForDate, setWaterForDate } from '@/db/progressQueries';
import { MEAL_TYPES, type DiaryEntryWithFood, type MealType, type UserGoals } from '@/types/models';
import {
  formatDiaryPillDate,
  getDefaultMealTypeForHour,
  getTodayISO,
  shiftDateISO,
} from '@/utils/date';
import { calculateMacrosForPortion, sumMacros } from '@/utils/macros';

const ML_PER_GLASS = 250;

export default function DiaryScreen() {
  const params = useLocalSearchParams<{ date?: string }>();
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const [selectedDate, setSelectedDate] = useState(() =>
    typeof params.date === 'string' && params.date ? params.date : getTodayISO()
  );
  const [entries, setEntries] = useState<DiaryEntryWithFood[]>([]);
  const [goals, setGoals] = useState<UserGoals | null>(null);
  const [waterMl, setWaterMl] = useState(0);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [addMealOpen, setAddMealOpen] = useState(false);
  const [addMealInitialType, setAddMealInitialType] = useState<MealType>(() =>
    getDefaultMealTypeForHour()
  );

  useEffect(() => {
    if (typeof params.date === 'string' && params.date) {
      setSelectedDate(params.date);
    }
  }, [params.date]);

  const loadDiary = useCallback(() => {
    setEntries(getEntriesForDate(selectedDate));
    setGoals(getUserGoals());
    setWaterMl(getWaterForDate(selectedDate));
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

  const handleOpenAddMeal = (mealType?: MealType) => {
    setAddMealInitialType(mealType ?? getDefaultMealTypeForHour());
    setAddMealOpen(true);
  };

  const handleDeleteEntry = (entryId: number) => {
    deleteDiaryEntry(entryId);
    loadDiary();
  };

  const todayISO = getTodayISO();
  const isToday = selectedDate === todayISO;
  const calorieTarget = goals?.calorie_target ?? 2000;
  const waterTargetMl = goals?.water_target_ml ?? 2000;

  const totalGlasses = Math.max(4, Math.min(10, Math.round(waterTargetMl / ML_PER_GLASS)));
  const filledGlasses = Math.min(totalGlasses, Math.round(waterMl / ML_PER_GLASS));

  const handleGlassPress = (index: number) => {
    const targetGlassCount = index + 1 === filledGlasses ? index : index + 1;
    const nextMl = targetGlassCount * ML_PER_GLASS;
    setWaterForDate(selectedDate, nextMl);
    setWaterMl(nextMl);
  };

  return (
    <ScreenWrapper>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 justify-between gap-4 px-5 pt-3 pb-4">
          <View className="flex-row items-center justify-between gap-2">
            <Pressable
              onPress={() => setSelectedDate((prev) => shiftDateISO(prev, -1))}
              hitSlop={8}
              accessibilityLabel="Previous day"
              className="h-[44px] w-[44px] items-center justify-center rounded-[13px] bg-[#F2F4F8] active:opacity-80 dark:bg-[#1D2333]"
            >
              <ChevronLeft size={19} color={colors.textPrimary} />
            </Pressable>

            <Pressable
              onPress={() => setCalendarOpen(true)}
              accessibilityLabel="Open month calendar"
              className="h-[44px] flex-1 flex-row items-center justify-center gap-2 rounded-[15px] bg-[#F2F4F8] px-3 active:opacity-80 dark:bg-[#1D2333]"
            >
              <Calendar size={16} color={colors.primary} />
              <Text
                className="text-[14px] font-bold text-[#141822] dark:text-slate-50"
                numberOfLines={1}
              >
                {formatDiaryPillDate(selectedDate)}
              </Text>
              <ChevronDown size={13} color={colors.textSecondary} />
            </Pressable>

            <Pressable
              onPress={() => setSelectedDate((prev) => shiftDateISO(prev, 1))}
              hitSlop={8}
              accessibilityLabel="Next day"
              style={{ opacity: isToday ? 0.68 : 1 }}
              className="h-[44px] w-[44px] items-center justify-center rounded-[13px] bg-[#F2F4F8] active:opacity-80 dark:bg-[#1D2333]"
            >
              <ChevronRight size={19} color={colors.textPrimary} />
            </Pressable>
          </View>

          <View className="gap-2.5">
            <Text className="text-[22px] font-bold tracking-tight text-[#141822] dark:text-slate-50">
              Daily summary
            </Text>

            <View
              style={getCardShadowStyle(colorScheme)}
              className={`gap-3 rounded-[18px] px-3.5 py-3.5 ${UI_CLASSES.card}`}
            >
              <View className="flex-row items-baseline justify-between">
                <View className="flex-row items-baseline gap-1.5">
                  <Text className="text-[30px] leading-[34px] font-bold tracking-tight text-[#141822] tabular-nums dark:text-slate-50">
                    {dailyTotals.calories.toLocaleString('en-US')}
                  </Text>
                  <Text className="text-[13px] font-semibold text-[#575F70] dark:text-slate-400">
                    kcal
                  </Text>
                </View>

                <Text className="text-[12px] font-semibold text-[#575F70] tabular-nums dark:text-slate-400">
                  of {calorieTarget.toLocaleString('en-US')} kcal
                </Text>
              </View>

              <View className="flex-row gap-1.5">
                <View className="flex-1 gap-0.5 rounded-[10px] bg-[#F2F4F8] px-2.5 py-2 dark:bg-[#1D2333]">
                  <Text className="text-[10px] font-semibold text-[#575F70] dark:text-slate-400">
                    Carbohydrates
                  </Text>
                  <Text className="text-[14px] font-bold text-[#141822] tabular-nums dark:text-slate-50">
                    {Math.round(dailyTotals.carbs)} g
                  </Text>
                </View>

                <View className="flex-1 gap-0.5 rounded-[10px] bg-[#F2F4F8] px-2.5 py-2 dark:bg-[#1D2333]">
                  <Text className="text-[10px] font-semibold text-[#575F70] dark:text-slate-400">
                    Protein
                  </Text>
                  <Text className="text-[14px] font-bold text-[#141822] tabular-nums dark:text-slate-50">
                    {Math.round(dailyTotals.protein)} g
                  </Text>
                </View>

                <View className="flex-1 gap-0.5 rounded-[10px] bg-[#F2F4F8] px-2.5 py-2 dark:bg-[#1D2333]">
                  <Text className="text-[10px] font-semibold text-[#575F70] dark:text-slate-400">
                    Fat
                  </Text>
                  <Text className="text-[14px] font-bold text-[#141822] tabular-nums dark:text-slate-50">
                    {Math.round(dailyTotals.fat)} g
                  </Text>
                </View>
              </View>
            </View>

            <View className={`gap-2 rounded-[15px] px-3.5 py-3 ${UI_CLASSES.card}`}>
              <View className="flex-row items-center justify-between">
                <Text className="text-[13px] font-bold text-[#141822] dark:text-slate-50">
                  Water
                </Text>
                <Text className="text-[11px] font-semibold text-[#575F70] tabular-nums dark:text-slate-400">
                  {filledGlasses} of {totalGlasses} glasses
                </Text>
              </View>

              <View className="flex-row items-center justify-between">
                {Array.from({ length: totalGlasses }).map((_, idx) => {
                  const isFilled = idx < filledGlasses;
                  return (
                    <Pressable
                      key={idx}
                      onPress={() => handleGlassPress(idx)}
                      hitSlop={4}
                      accessibilityLabel={`Log ${idx + 1} glasses of water`}
                      className={`h-[26px] w-[26px] items-center justify-center rounded-full active:opacity-75 ${
                        isFilled
                          ? 'bg-[#EAF0FF] dark:bg-[#2954E8]/20'
                          : 'bg-[#F2F4F8] dark:bg-[#1D2333]'
                      }`}
                    >
                      <GlassWater
                        size={13}
                        color={isFilled ? colors.primary : colors.textSecondary}
                      />
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          <View className="gap-2">
            <Text className="text-[22px] font-bold tracking-tight text-[#141822] dark:text-slate-50">
              Meals
            </Text>

            <View className="gap-2">
              {MEAL_TYPES.map((mealType) => (
                <MealSection
                  key={mealType}
                  mealType={mealType}
                  entries={entriesByMeal[mealType]}
                  onDeleteEntry={handleDeleteEntry}
                  onAddMealPress={handleOpenAddMeal}
                />
              ))}
            </View>
          </View>

          {isToday ? (
            <Pressable
              onPress={() => handleOpenAddMeal()}
              className="h-[50px] flex-row items-center justify-center gap-2 rounded-[15px] bg-[#2954E8] active:opacity-90 dark:bg-[#4F75FF]"
            >
              <Plus size={18} color="#FFFFFF" strokeWidth={2.3} />
              <Text className="text-[14px] font-bold text-white">Add meal</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => setSelectedDate(todayISO)}
              className="h-[50px] flex-row items-center justify-center rounded-[15px] bg-[#2954E8] active:opacity-90 dark:bg-[#4F75FF]"
            >
              <Text className="text-[14px] font-bold text-white">Back to today</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      <CalendarDrawer
        visible={calendarOpen}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        onClose={() => setCalendarOpen(false)}
      />

      <AddMealDrawer
        visible={addMealOpen}
        dateISO={selectedDate}
        initialMealType={addMealInitialType}
        onLogged={loadDiary}
        onClose={() => setAddMealOpen(false)}
      />
    </ScreenWrapper>
  );
}
