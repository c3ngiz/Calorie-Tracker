import { useFocusEffect } from 'expo-router';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { FormContainer } from '@/components/FormContainer';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { SimpleChart } from '@/components/SimpleChart';
import { getThemeColors } from '@/constants/theme';
import {
  getDailyCalorieHistory,
  getUserGoals,
  getWeightLogs,
  upsertWeightLog,
} from '@/db/progressQueries';
import type { DailyCalorieSummary, UserGoals, WeightLog } from '@/types/models';
import { formatShortChartDate, getTodayISO } from '@/utils/date';
import { parseNumericInput, roundMacro } from '@/utils/macros';

type TimeframeOption = '7D' | '30D' | 'All';

const TIMEFRAME_DAYS: Record<TimeframeOption, number | undefined> = {
  '7D': 7,
  '30D': 30,
  All: undefined,
};

export default function ProgressScreen() {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const [timeframe, setTimeframe] = useState<TimeframeOption>('7D');
  const [calorieHistory, setCalorieHistory] = useState<DailyCalorieSummary[]>([]);
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
  const [goals, setGoals] = useState<UserGoals | null>(null);
  const [weightText, setWeightText] = useState('');
  const [weightError, setWeightError] = useState<string | null>(null);
  const [weightSaved, setWeightSaved] = useState(false);

  const loadProgress = useCallback(() => {
    const daysLimit = TIMEFRAME_DAYS[timeframe];
    const loadedCalories = getDailyCalorieHistory(daysLimit);
    const loadedWeights = getWeightLogs(daysLimit);
    const loadedGoals = getUserGoals();

    setCalorieHistory(loadedCalories);
    setWeightLogs(loadedWeights);
    setGoals(loadedGoals);

    const todayISO = getTodayISO();
    const todayEntry = loadedWeights.find((entry) => entry.date === todayISO);
    if (todayEntry) {
      setWeightText((prev) => (prev.trim() === '' ? String(todayEntry.weight_kg) : prev));
    }
  }, [timeframe]);

  useFocusEffect(
    useCallback(() => {
      loadProgress();
    }, [loadProgress])
  );

  const handleSaveWeight = () => {
    const parsedWeight = parseNumericInput(weightText);
    if (parsedWeight === null || parsedWeight <= 0 || parsedWeight > 500) {
      setWeightError('Enter a valid weight in kg.');
      return;
    }

    setWeightError(null);
    upsertWeightLog(getTodayISO(), roundMacro(parsedWeight, 1));
    loadProgress();
    setWeightSaved(true);
    setTimeout(() => setWeightSaved(false), 1800);
  };

  const calorieChartData = useMemo(
    () =>
      calorieHistory.map((item) => ({
        label: formatShortChartDate(item.date),
        value: item.calories,
      })),
    [calorieHistory]
  );

  const weightChartData = useMemo(
    () =>
      weightLogs.map((item) => ({
        label: formatShortChartDate(item.date),
        value: item.weight_kg,
      })),
    [weightLogs]
  );

  const averageCalories = useMemo(() => {
    if (calorieHistory.length === 0) {
      return 0;
    }
    const sum = calorieHistory.reduce((acc, item) => acc + item.calories, 0);
    return Math.round(sum / calorieHistory.length);
  }, [calorieHistory]);

  const weightSubtitle = useMemo(() => {
    if (weightLogs.length === 0) {
      return undefined;
    }
    const latest = weightLogs[weightLogs.length - 1];
    if (weightLogs.length === 1) {
      return `Latest: ${latest.weight_kg.toFixed(1)} kg`;
    }
    const first = weightLogs[0];
    const diff = roundMacro(latest.weight_kg - first.weight_kg, 1);
    const sign = diff > 0 ? '+' : '';
    return `${latest.weight_kg.toFixed(1)} kg (${sign}${diff.toFixed(1)} kg)`;
  }, [weightLogs]);

  const calorieTarget = goals?.calorie_target ?? 2200;

  return (
    <ScreenWrapper>
      <FormContainer contentClassName="px-4 pt-4 pb-10 gap-4">
        <View className="flex-row items-center justify-between gap-3">
          <View>
            <Text className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Progress</Text>
            <Text className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
              Calorie intake & weight trends
            </Text>
          </View>

          <View className="flex-row rounded-xl bg-zinc-200/70 p-1 dark:bg-zinc-900">
            {(['7D', '30D', 'All'] as const).map((option) => {
              const active = timeframe === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => setTimeframe(option)}
                  className={`rounded-lg px-3 py-1.5 ${
                    active ? 'bg-white dark:bg-zinc-800' : ''
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      active
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {option}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              Log Today&apos;s Weight
            </Text>
            <Text className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
              {getTodayISO()}
            </Text>
          </View>

          <View className="flex-row items-center gap-3">
            <View className="flex-1 flex-row items-center rounded-xl border border-zinc-200 bg-zinc-100 px-3.5 dark:border-zinc-800 dark:bg-zinc-800">
              <TextInput
                value={weightText}
                onChangeText={(text) => {
                  setWeightText(text);
                  setWeightError(null);
                }}
                placeholder="e.g., 74.5"
                placeholderTextColor={colors.textSecondary}
                keyboardType="decimal-pad"
                className="flex-1 py-3 text-base font-semibold text-zinc-900 tabular-nums dark:text-zinc-50"
              />
              <Text className="text-sm font-medium text-zinc-500 dark:text-zinc-400">kg</Text>
            </View>

            <Pressable
              onPress={handleSaveWeight}
              className="rounded-xl bg-emerald-600 px-5 py-3.5 active:opacity-90 dark:bg-emerald-500"
            >
              <Text className="text-sm font-semibold text-white dark:text-zinc-950">
                {weightSaved ? 'Saved' : 'Save'}
              </Text>
            </Pressable>
          </View>

          {weightError ? (
            <Text className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {weightError}
            </Text>
          ) : null}
        </View>

        <SimpleChart
          title="Calorie History"
          subtitle={
            calorieHistory.length > 0
              ? `Avg ${averageCalories} / ${calorieTarget} kcal`
              : `Target ${calorieTarget} kcal`
          }
          type="bar"
          data={calorieChartData}
          targetValue={calorieTarget}
          accentColor={colors.emerald}
          emptyMessage="Log meals in Diary to see your calorie history."
        />

        <SimpleChart
          title="Weight Trend"
          subtitle={weightSubtitle}
          type="line"
          data={weightChartData}
          accentColor={colors.carbs}
          emptyMessage="Save daily weights above to track your trend."
        />
      </FormContainer>
    </ScreenWrapper>
  );
}
