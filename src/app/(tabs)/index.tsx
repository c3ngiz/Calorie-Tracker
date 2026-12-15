import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { Beef, Bell, Droplet, Droplets, Flame, Minus, Plus, Utensils, Wheat, X } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

import { CalorieRing } from '@/components/CalorieRing';
import { ProgressBar } from '@/components/ProgressBar';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { WeekStrip } from '@/components/WeekStrip';
import { getThemeColors } from '@/constants/theme';
import { Z_CLASS, getLayerStyle } from '@/constants/zIndex';
import {
  getDailyCaloriesMapForRange,
  getDailyTotalsForDate,
  getDistinctLoggedDates,
  getRecentEntriesForDate,
} from '@/db/diaryQueries';
import { addWaterForDate, getUserGoals, getWaterForDate } from '@/db/progressQueries';
import {
  MEAL_LABELS,
  type DiaryEntryWithFood,
  type MacroBreakdown,
  type UserGoals,
  type WeekDayStatus,
} from '@/types/models';
import {
  calculateStreak,
  getDayNumber,
  getDefaultMealTypeForHour,
  getMonthYearLabel,
  getTodayISO,
  getWeekDatesISO,
  getWeekdayShort,
} from '@/utils/date';
import { calculateMacrosForPortion } from '@/utils/macros';

function getGreetingForHour(hour = new Date().getHours()): string {
  if (hour < 12) {
    return 'Good morning';
  }
  if (hour < 17) {
    return 'Good afternoon';
  }
  return 'Good evening';
}

function getInitials(firstName: string, lastName: string): string {
  const first = firstName.trim().charAt(0).toUpperCase();
  const last = lastName.trim().charAt(0).toUpperCase();
  return `${first}${last}` || 'U';
}

export default function DashboardScreen() {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const [totals, setTotals] = useState<MacroBreakdown>({
    calories: 0,
    carbs: 0,
    protein: 0,
    fat: 0,
  });
  const [goals, setGoals] = useState<UserGoals | null>(null);
  const [streak, setStreak] = useState(0);
  const [waterMl, setWaterMl] = useState(0);
  const [recentMeals, setRecentMeals] = useState<DiaryEntryWithFood[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [weekCaloriesMap, setWeekCaloriesMap] = useState<
    Map<string, { calories: number; entryCount: number }>
  >(() => new Map());

  const todayISO = getTodayISO();

  const loadDashboard = useCallback(() => {
    const currentToday = getTodayISO();
    const weekDates = getWeekDatesISO(currentToday);
    const startISO = weekDates[0];
    const endISO = weekDates[weekDates.length - 1];

    setTotals(getDailyTotalsForDate(currentToday));
    setGoals(getUserGoals());
    setStreak(calculateStreak(getDistinctLoggedDates(), currentToday));
    setWaterMl(getWaterForDate(currentToday));
    setRecentMeals(getRecentEntriesForDate(currentToday, 6));
    setWeekCaloriesMap(getDailyCaloriesMapForRange(startISO, endISO));
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const calorieTarget = goals?.calorie_target ?? 2200;
  const carbsTarget = goals?.carbs_target ?? 250;
  const proteinTarget = goals?.protein_target ?? 160;
  const fatTarget = goals?.fat_target ?? 65;
  const waterTargetMl = goals?.water_target_ml ?? 2500;
  const firstName = goals?.first_name ?? 'Alex';
  const lastName = goals?.last_name ?? 'Morgan';

  const weekDays: WeekDayStatus[] = useMemo(() => {
    const dates = getWeekDatesISO(todayISO);
    return dates.map((date) => {
      const info = weekCaloriesMap.get(date);
      const calories = info?.calories ?? 0;
      const hasEntries = (info?.entryCount ?? 0) > 0;
      return {
        date,
        weekdayLabel: getWeekdayShort(date),
        dayNumber: getDayNumber(date),
        isToday: date === todayISO,
        isFuture: date > todayISO,
        calories,
        hasEntries,
        metGoal: hasEntries && calories <= calorieTarget,
      };
    });
  }, [todayISO, weekCaloriesMap, calorieTarget]);

  const handleQuickLogFood = () => {
    router.push({
      pathname: '/modals/add-food',
      params: {
        date: todayISO,
        mealType: getDefaultMealTypeForHour(),
      },
    });
  };

  const handleAdjustWater = (deltaMl: number) => {
    const next = addWaterForDate(todayISO, deltaMl);
    setWaterMl(next);
  };

  const handleNotificationsPress = () => {
    setNotificationsOpen(true);
  };

  const remainingKcal = calorieTarget - totals.calories;
  const remainingWater = Math.max(0, waterTargetMl - waterMl);
  const hasPendingDailyAction = totals.calories === 0 || remainingWater > 0;

  const handleSelectWeekDay = (dateISO: string) => {
    router.push({
      pathname: '/(tabs)/diary',
      params: { date: dateISO },
    });
  };

  return (
    <ScreenWrapper>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 gap-3 px-4 pt-4 pb-4">
          <View className="flex-row items-center justify-between gap-3">
            <Pressable
              onPress={() => router.push('/(tabs)/more')}
              className="flex-1 flex-row items-center gap-3 active:opacity-85"
            >
              {goals?.avatar_uri ? (
                <Image
                  source={{ uri: goals.avatar_uri }}
                  className="h-11 w-11 rounded-full bg-zinc-200 dark:bg-zinc-800"
                  contentFit="cover"
                />
              ) : (
                <View className="h-11 w-11 items-center justify-center rounded-full border-2 border-emerald-600/30 bg-emerald-500/15 dark:border-emerald-500/35 dark:bg-emerald-500/20">
                  <Text className="text-sm font-bold tracking-tight text-emerald-700 dark:text-emerald-300">
                    {getInitials(firstName, lastName)}
                  </Text>
                </View>
              )}

              <View className="flex-1">
                <Text className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  {getGreetingForHour()}
                </Text>
                <Text
                  className="text-[19px] font-bold tracking-tight text-zinc-900 dark:text-zinc-50"
                  numberOfLines={1}
                >
                  {firstName} {lastName}
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={handleNotificationsPress}
              hitSlop={8}
              accessibilityLabel="Notifications"
              className="relative h-10 w-10 items-center justify-center rounded-full border border-zinc-200/90 bg-white shadow-sm shadow-zinc-900/5 active:opacity-80 dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-none"
            >
              <Bell size={18} color={colors.textPrimary} />
              {hasPendingDailyAction ? (
                <View className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-emerald-500" />
              ) : null}
            </Pressable>
          </View>

          <WeekStrip
            monthLabel={getMonthYearLabel(todayISO)}
            streak={streak}
            days={weekDays}
            onSelectDay={handleSelectWeekDay}
          />

          <CalorieRing
            consumed={totals.calories}
            target={calorieTarget}
            onLogFood={handleQuickLogFood}
          />

          <View className="gap-3.5 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <Text className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              Macros & Hydration
            </Text>

            <ProgressBar
              label="Protein"
              current={totals.protein}
              target={proteinTarget}
              unit="g"
              accent="violet"
              icon={<Beef size={15} color={colors.protein} />}
            />

            <ProgressBar
              label="Carbs"
              current={totals.carbs}
              target={carbsTarget}
              unit="g"
              accent="sky"
              icon={<Wheat size={15} color={colors.carbs} />}
            />

            <ProgressBar
              label="Fat"
              current={totals.fat}
              target={fatTarget}
              unit="g"
              accent="amber"
              icon={<Droplet size={15} color={colors.fat} />}
            />

            <ProgressBar
              label="Water"
              current={waterMl}
              target={waterTargetMl}
              unit="ml"
              accent="water"
              icon={<Droplets size={15} color={colors.water} />}
              rightAction={
                <View className="flex-row items-center gap-1">
                  <Pressable
                    onPress={() => handleAdjustWater(-250)}
                    hitSlop={6}
                    accessibilityLabel="Subtract 250 ml water"
                    className="h-6 w-6 items-center justify-center rounded-full bg-zinc-100 active:opacity-80 dark:bg-zinc-800"
                  >
                    <Minus size={12} color={colors.textSecondary} />
                  </Pressable>
                  <Pressable
                    onPress={() => handleAdjustWater(250)}
                    hitSlop={6}
                    accessibilityLabel="Add 250 ml water"
                    className="h-6 flex-row items-center gap-0.5 rounded-full bg-blue-800/10 px-2 active:opacity-80 dark:bg-blue-600/20"
                  >
                    <Plus size={11} color={colors.water} />
                    <Text className="text-[11px] font-bold text-blue-800 tabular-nums dark:text-blue-400">
                      250
                    </Text>
                  </Pressable>
                </View>
              }
            />
          </View>

          <View className="flex-1 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <View className="mb-3 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Utensils size={16} color={colors.emerald} />
                <Text className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                  Recent Meals
                </Text>
              </View>
              <Pressable onPress={() => router.push('/(tabs)/diary')} hitSlop={8}>
                <Text className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  View Diary
                </Text>
              </Pressable>
            </View>

            {recentMeals.length === 0 ? (
              <View className="flex-1 items-center justify-center rounded-xl bg-zinc-50 px-4 py-6 dark:bg-zinc-950">
                <Text className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                  No meals tracked today
                </Text>
                <Text className="mt-1 text-center text-xs text-zinc-500 dark:text-zinc-400">
                  Tap below to log your first meal and start today&apos;s macro summary.
                </Text>
                <Pressable
                  onPress={handleQuickLogFood}
                  className="mt-3.5 rounded-full bg-emerald-500/10 px-4 py-2 active:opacity-80 dark:bg-emerald-500/15"
                >
                  <Text className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    + Log First Meal
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View className="flex-1 justify-start gap-2">
                {recentMeals.map((entry) => {
                  const macros = calculateMacrosForPortion(entry, entry.grams);
                  return (
                    <View
                      key={entry.id}
                      className="flex-row items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2.5 dark:bg-zinc-950"
                    >
                      <View className="flex-1">
                        <View className="flex-row items-center gap-2">
                          <Text
                            className="shrink text-sm font-semibold text-zinc-900 dark:text-zinc-50"
                            numberOfLines={1}
                          >
                            {entry.food_name}
                          </Text>
                          <View className="rounded-full bg-zinc-200 px-2 py-0.5 dark:bg-zinc-800">
                            <Text className="text-[10px] font-semibold text-zinc-600 dark:text-zinc-400">
                              {MEAL_LABELS[entry.meal_type]}
                            </Text>
                          </View>
                        </View>
                        <Text className="mt-0.5 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                          {entry.grams}g · P {macros.protein}g · C {macros.carbs}g · F {macros.fat}g
                        </Text>
                      </View>

                      <Text className="text-sm font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
                        {macros.calories} kcal
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={notificationsOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setNotificationsOpen(false)}
      >
        <View className="flex-1 items-center justify-center px-6">
          <Pressable
            onPress={() => setNotificationsOpen(false)}
            className={`absolute inset-0 bg-black/50 ${Z_CLASS.backdrop}`}
            style={getLayerStyle('backdrop')}
          />

          <View
            className={`w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 ${Z_CLASS.dialog}`}
            style={getLayerStyle('dialog')}
          >
            <View className="mb-3 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <View className="h-8 w-8 items-center justify-center rounded-full bg-emerald-500/15">
                  <Bell size={16} color={colors.emerald} />
                </View>
                <Text className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                  Today&apos;s Check-In
                </Text>
              </View>
              <Pressable
                onPress={() => setNotificationsOpen(false)}
                hitSlop={8}
                className="h-8 w-8 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800"
              >
                <X size={16} color={colors.textPrimary} />
              </Pressable>
            </View>

            <View className="gap-2.5">
              <View className="flex-row items-center justify-between rounded-xl bg-zinc-100 px-3.5 py-2.5 dark:bg-zinc-800">
                <View className="flex-row items-center gap-2">
                  <Flame size={15} color={colors.emerald} />
                  <Text className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    Active Streak
                  </Text>
                </View>
                <Text className="text-sm font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
                  {streak} {streak === 1 ? 'day' : 'days'}
                </Text>
              </View>

              <View className="flex-row items-center justify-between rounded-xl bg-zinc-100 px-3.5 py-2.5 dark:bg-zinc-800">
                <Text className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Calories
                </Text>
                <Text
                  className={`text-sm font-bold tabular-nums ${
                    remainingKcal < 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {remainingKcal >= 0
                    ? `${remainingKcal} kcal left`
                    : `${Math.abs(remainingKcal)} kcal over`}
                </Text>
              </View>

              <View className="flex-row items-center justify-between rounded-xl bg-zinc-100 px-3.5 py-2.5 dark:bg-zinc-800">
                <Text className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Hydration
                </Text>
                <Text className="text-sm font-bold text-blue-800 tabular-nums dark:text-blue-400">
                  {remainingWater > 0 ? `${remainingWater} ml left` : 'Goal reached!'}
                </Text>
              </View>
            </View>

            <View className="mt-4 flex-row gap-2.5">
              <Pressable
                onPress={() => {
                  setNotificationsOpen(false);
                  handleQuickLogFood();
                }}
                className="flex-1 items-center rounded-xl bg-emerald-600 py-2.5 active:opacity-90 dark:bg-emerald-500"
              >
                <Text className="text-sm font-semibold text-white dark:text-zinc-950">
                  Log Food
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setNotificationsOpen(false)}
                className="flex-1 items-center rounded-xl bg-zinc-100 py-2.5 active:opacity-80 dark:bg-zinc-800"
              >
                <Text className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                  Dismiss
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}
