import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { Bell, ChevronRight } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { AddMealDrawer } from '@/components/AddMealDrawer';
import { CalorieRing } from '@/components/CalorieRing';
import { MealIcon } from '@/components/MealIcon';
import { NotificationsDrawer } from '@/components/NotificationsDrawer';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { WeekStrip } from '@/components/WeekStrip';
import { UI_CLASSES, getCardShadowStyle, getThemeColors } from '@/constants/theme';
import {
  getDailyCaloriesMapForRange,
  getDailyTotalsForDate,
  getDistinctLoggedDates,
  getEntriesForDate,
} from '@/db/diaryQueries';
import {
  getLatestWeightLog,
  getUserGoals,
  getWaterForDate,
} from '@/db/progressQueries';
import {
  MEAL_LABELS,
  MEAL_TYPES,
  type DiaryEntryWithFood,
  type MacroBreakdown,
  type MealType,
  type UserGoals,
  type WeekDayStatus,
  type WeightLog,
} from '@/types/models';
import {
  calculateStreak,
  formatDashboardDate,
  getDayNumber,
  getRollingDatesISO,
  getTodayISO,
  getWeekdayShort,
} from '@/utils/date';
import { calculateMacrosForPortion, sumMacros } from '@/utils/macros';

const DEFAULT_AVATAR = require('../../../assets/images/default-avatar.png');

function getGreetingForHour(hour = new Date().getHours()): string {
  if (hour < 12) {
    return 'Good morning,';
  }
  if (hour < 17) {
    return 'Good afternoon,';
  }
  return 'Good evening,';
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
  const [todayEntries, setTodayEntries] = useState<DiaryEntryWithFood[]>([]);
  const [latestWeight, setLatestWeight] = useState<WeightLog | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [addMealOpen, setAddMealOpen] = useState(false);
  const [addMealType, setAddMealType] = useState<MealType>('breakfast');
  const [weekCaloriesMap, setWeekCaloriesMap] = useState<
    Map<string, { calories: number; entryCount: number }>
  >(() => new Map());

  const todayISO = getTodayISO();

  const loadDashboard = useCallback(() => {
    const currentToday = getTodayISO();
    const rollingDates = getRollingDatesISO(currentToday, 7);
    const startISO = rollingDates[0];
    const endISO = rollingDates[rollingDates.length - 1];

    setTotals(getDailyTotalsForDate(currentToday));
    setGoals(getUserGoals());
    setStreak(calculateStreak(getDistinctLoggedDates(), currentToday));
    setWaterMl(getWaterForDate(currentToday));
    setTodayEntries(getEntriesForDate(currentToday));
    setLatestWeight(getLatestWeightLog());
    setWeekCaloriesMap(getDailyCaloriesMapForRange(startISO, endISO));
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const calorieTarget = goals?.calorie_target ?? 2000;
  const waterTargetMl = goals?.water_target_ml ?? 2000;
  const firstName = goals?.first_name ?? 'Alex';
  const lastName = goals?.last_name ?? 'Morgan';

  const weekDays: WeekDayStatus[] = useMemo(() => {
    const dates = getRollingDatesISO(todayISO, 7);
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

  const mealSummaries = useMemo(() => {
    const map: Record<MealType, { calories: number; summary: string }> = {
      breakfast: { calories: 0, summary: 'Tap to log' },
      lunch: { calories: 0, summary: 'Tap to log' },
      evening: { calories: 0, summary: 'Tap to log' },
      snacks: { calories: 0, summary: 'Tap to log' },
    };

    for (const mealType of MEAL_TYPES) {
      const list = todayEntries.filter((e) => e.meal_type === mealType);
      if (list.length > 0) {
        const mealTotals = sumMacros(
          list.map((entry) => calculateMacrosForPortion(entry, entry.grams))
        );
        const uniqueNames = Array.from(new Set(list.map((e) => e.food_name)));
        map[mealType] = {
          calories: mealTotals.calories,
          summary: uniqueNames.join(' · '),
        };
      }
    }
    return map;
  }, [todayEntries]);

  const handleOpenMealLogger = (mealType: MealType) => {
    setAddMealType(mealType);
    setAddMealOpen(true);
  };

  const handleSelectWeekDay = (dateISO: string) => {
    router.push({
      pathname: '/(tabs)/diary',
      params: { date: dateISO },
    });
  };

  const remainingKcal = calorieTarget - totals.calories;
  const remainingWaterMl = Math.max(0, waterTargetMl - waterMl);
  const hasWeightToday = latestWeight?.date === todayISO;
  const hasUnreadNotification = !hasWeightToday || totals.calories === 0 || remainingWaterMl > 0;

  return (
    <ScreenWrapper>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 justify-between gap-4 px-5 pt-3 pb-4">
          <View className="flex-row items-center justify-between gap-3">
            <Pressable
              onPress={() => router.push('/(tabs)/more')}
              className="flex-1 flex-row items-center gap-3 active:opacity-85"
            >
              <Image
                source={goals?.avatar_uri ? { uri: goals.avatar_uri } : DEFAULT_AVATAR}
                className="h-12 w-12 rounded-full bg-[#EAF0FF]"
                contentFit="cover"
              />

              <View className="flex-1 gap-0.5">
                <Text className="text-[12px] font-medium text-[#575F70] dark:text-slate-400">
                  {getGreetingForHour()}
                </Text>
                <Text
                  className="text-[19px] font-bold tracking-tight text-[#141822] dark:text-slate-50"
                  numberOfLines={1}
                >
                  {firstName} {lastName}
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => setNotificationsOpen(true)}
              hitSlop={8}
              accessibilityLabel="Open notifications"
              style={getCardShadowStyle(colorScheme)}
              className="relative h-[45px] w-[45px] items-center justify-center rounded-[13px] border border-[#E8EBF2] bg-white active:opacity-80 dark:border-[#252D40] dark:bg-[#141824]"
            >
              <Bell size={19} color={colors.textPrimary} strokeWidth={2} />
              {hasUnreadNotification ? (
                <View className="absolute top-2 right-2.5 h-[7px] w-[7px] rounded-full bg-[#2954E8] dark:bg-[#4F75FF]" />
              ) : null}
            </Pressable>
          </View>

          <View className="gap-2.5">
            <View className="flex-row items-center justify-between">
              <Text className="text-[22px] font-bold tracking-tight text-[#141822] dark:text-slate-50">
                Today
              </Text>
              <Text className="text-[12px] font-semibold text-[#575F70] dark:text-slate-400">
                {formatDashboardDate(todayISO)}
              </Text>
            </View>

            <CalorieRing
              consumed={totals.calories}
              target={calorieTarget}
              carbs={totals.carbs}
              protein={totals.protein}
              fat={totals.fat}
              onPress={() => router.push('/(tabs)/diary')}
            />
          </View>

          <View className="gap-2.5">
            <View className="flex-row items-center justify-between">
              <Text className="text-[22px] font-bold tracking-tight text-[#141822] dark:text-slate-50">
                Meal log
              </Text>
              <Pressable
                onPress={() => router.push('/(tabs)/diary')}
                hitSlop={8}
                className="flex-row items-center gap-0.5 py-1 active:opacity-75"
              >
                <Text className="text-[12px] font-bold text-[#2954E8] dark:text-[#6B8CFF]">
                  View diary
                </Text>
                <ChevronRight size={13} color={colors.primary} strokeWidth={2.5} />
              </Pressable>
            </View>

            <View className="gap-2.5">
              <View className="flex-row gap-2.5">
                {(['breakfast', 'lunch'] as const).map((mealType) => {
                  const info = mealSummaries[mealType];
                  return (
                    <Pressable
                      key={mealType}
                      onPress={() => handleOpenMealLogger(mealType)}
                      style={getCardShadowStyle(colorScheme)}
                      className={`flex-1 gap-1.5 rounded-[16px] p-3 active:opacity-85 ${UI_CLASSES.card}`}
                    >
                      <View className="flex-row items-center justify-between">
                        <MealIcon
                          mealType={mealType}
                          size={14}
                          containerClassName="h-[29px] w-[29px] rounded-[13px]"
                        />
                        <Text className="text-[11px] font-semibold text-[#575F70] tabular-nums dark:text-slate-400">
                          {info.calories} kcal
                        </Text>
                      </View>
                      <Text className="text-[14px] font-bold text-[#141822] dark:text-slate-50">
                        {MEAL_LABELS[mealType]}
                      </Text>
                      <Text
                        className="text-[11px] font-medium text-[#575F70] dark:text-slate-400"
                        numberOfLines={1}
                      >
                        {info.summary}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View className="flex-row gap-2.5">
                {(['evening', 'snacks'] as const).map((mealType) => {
                  const info = mealSummaries[mealType];
                  return (
                    <Pressable
                      key={mealType}
                      onPress={() => handleOpenMealLogger(mealType)}
                      style={getCardShadowStyle(colorScheme)}
                      className={`flex-1 gap-1.5 rounded-[16px] p-3 active:opacity-85 ${UI_CLASSES.card}`}
                    >
                      <View className="flex-row items-center justify-between">
                        <MealIcon
                          mealType={mealType}
                          size={14}
                          containerClassName="h-[29px] w-[29px] rounded-[13px]"
                        />
                        <Text className="text-[11px] font-semibold text-[#575F70] tabular-nums dark:text-slate-400">
                          {info.calories} kcal
                        </Text>
                      </View>
                      <Text className="text-[14px] font-bold text-[#141822] dark:text-slate-50">
                        {MEAL_LABELS[mealType]}
                      </Text>
                      <Text
                        className="text-[11px] font-medium text-[#575F70] dark:text-slate-400"
                        numberOfLines={1}
                      >
                        {info.summary}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          <WeekStrip
            streak={streak}
            days={weekDays}
            onSelectDay={handleSelectWeekDay}
          />
        </View>
      </ScrollView>

      <NotificationsDrawer
        visible={notificationsOpen}
        streak={streak}
        hasWeightToday={hasWeightToday}
        latestWeightKg={latestWeight?.weight_kg ?? null}
        remainingKcal={remainingKcal}
        remainingWaterMl={remainingWaterMl}
        onClose={() => setNotificationsOpen(false)}
        onOpenProgress={() => router.push('/(tabs)/progress')}
        onOpenDiary={() => router.push('/(tabs)/diary')}
      />

      <AddMealDrawer
        visible={addMealOpen}
        dateISO={todayISO}
        initialMealType={addMealType}
        onLogged={loadDashboard}
        onClose={() => setAddMealOpen(false)}
      />
    </ScreenWrapper>
  );
}
