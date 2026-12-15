import { useFocusEffect, useRouter } from 'expo-router';
import { Flame, Plus, Scale } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ProgressBar } from '@/components/ProgressBar';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { getThemeColors } from '@/constants/theme';
import { getDailyTotalsForDate, getDistinctLoggedDates } from '@/db/diaryQueries';
import { getLatestWeightLog, getUserGoals } from '@/db/progressQueries';
import type { MacroBreakdown, UserGoals, WeightLog } from '@/types/models';
import { calculateStreak, getDefaultMealTypeForHour, getTodayISO } from '@/utils/date';

function getGreetingForHour(hour = new Date().getHours()): string {
  if (hour < 12) {
    return 'Good morning';
  }
  if (hour < 17) {
    return 'Good afternoon';
  }
  return 'Good evening';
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
  const [latestWeight, setLatestWeight] = useState<WeightLog | null>(null);

  useFocusEffect(
    useCallback(() => {
      const todayISO = getTodayISO();
      setTotals(getDailyTotalsForDate(todayISO));
      setGoals(getUserGoals());
      setStreak(calculateStreak(getDistinctLoggedDates(), todayISO));
      setLatestWeight(getLatestWeightLog());
    }, [])
  );

  const todayISO = getTodayISO();
  const calorieTarget = goals?.calorie_target ?? 2200;
  const carbsTarget = goals?.carbs_target ?? 250;
  const proteinTarget = goals?.protein_target ?? 160;
  const fatTarget = goals?.fat_target ?? 65;

  const deltaCalories = calorieTarget - totals.calories;
  const isOverTarget = deltaCalories < 0;

  const handleQuickLogFood = () => {
    router.push({
      pathname: '/modals/add-food',
      params: {
        date: todayISO,
        mealType: getDefaultMealTypeForHour(),
      },
    });
  };

  return (
    <ScreenWrapper>
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 pt-4 pb-10 gap-4"
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <Text className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
              {getGreetingForHour()}
            </Text>
            <Text className="mt-0.5 text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
              {todayISO}
            </Text>
          </View>

          <View className="flex-row items-center gap-1.5 rounded-full bg-emerald-500/10 px-3.5 py-1.5 dark:bg-emerald-500/15">
            <Flame size={15} color={colors.emerald} />
            <Text className="text-xs font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
              {streak} {streak === 1 ? 'Day' : 'Days'} Streak
            </Text>
          </View>
        </View>

        <View className="gap-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <View className="flex-row items-baseline justify-between">
            <View>
              <Text className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {isOverTarget ? 'Calories Over Target' : 'Calories Remaining'}
              </Text>
              <Text
                className={`mt-1 text-4xl font-bold tabular-nums ${
                  isOverTarget
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-zinc-900 dark:text-zinc-50'
                }`}
              >
                {Math.abs(deltaCalories)}
                <Text className="text-lg font-medium text-zinc-500 dark:text-zinc-400"> kcal</Text>
              </Text>
            </View>

            <View className="items-end">
              <Text className="text-xs text-zinc-500 dark:text-zinc-400">Consumed</Text>
              <Text className="mt-0.5 text-lg font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
                {totals.calories} kcal
              </Text>
            </View>
          </View>

          <ProgressBar
            label="Daily Calories"
            current={totals.calories}
            target={calorieTarget}
            unit="kcal"
            accent="emerald"
          />
        </View>

        <View className="gap-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <Text className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            Macro Breakdown
          </Text>

          <ProgressBar
            label="Carbohydrates"
            current={totals.carbs}
            target={carbsTarget}
            unit="g"
            accent="sky"
          />
          <ProgressBar
            label="Protein"
            current={totals.protein}
            target={proteinTarget}
            unit="g"
            accent="violet"
          />
          <ProgressBar
            label="Fat"
            current={totals.fat}
            target={fatTarget}
            unit="g"
            accent="amber"
          />
        </View>

        <View className="gap-3">
          <Pressable
            onPress={handleQuickLogFood}
            className="flex-row items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 active:opacity-90 dark:bg-emerald-500"
          >
            <Plus size={18} color={colorScheme === 'dark' ? '#09090B' : '#FFFFFF'} />
            <Text className="text-base font-semibold text-white dark:text-zinc-950">
              Log Food
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/(tabs)/progress')}
            className="flex-row items-center justify-between rounded-xl border border-zinc-200 bg-white px-4 py-3.5 active:opacity-90 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <View className="flex-row items-center gap-2.5">
              <Scale size={18} color={colors.emerald} />
              <Text className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                Log Weight
              </Text>
            </View>
            <Text className="text-xs font-medium text-zinc-500 tabular-nums dark:text-zinc-400">
              {latestWeight ? `Last: ${latestWeight.weight_kg.toFixed(1)} kg` : 'No weight yet'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}
