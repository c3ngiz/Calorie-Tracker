import { useFocusEffect } from 'expo-router';
import { Plus, X } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenWrapper } from '@/components/ScreenWrapper';
import { SimpleChart } from '@/components/SimpleChart';
import { StyledInput } from '@/components/StyledInput';
import { UI_CLASSES, getThemeColors } from '@/constants/theme';
import { Z_CLASS, getLayerStyle } from '@/constants/zIndex';
import {
  getDailyCalorieHistory,
  getUserGoals,
  getWeightLogs,
  upsertWeightLog,
} from '@/db/progressQueries';
import type { DailyCalorieSummary, UserGoals, WeightLog } from '@/types/models';
import {
  formatDashboardDate,
  formatShortChartDate,
  getSingleWeekdayLetter,
  getTodayISO,
} from '@/utils/date';
import { parseNumericInput, roundMacro } from '@/utils/macros';

type TimeframeOption = '7d' | '30d' | '90d';

const TIMEFRAME_ITEMS: ReadonlyArray<{ key: TimeframeOption; label: string; days: number }> = [
  { key: '7d', label: '7 days', days: 7 },
  { key: '30d', label: '30 days', days: 30 },
  { key: '90d', label: '90 days', days: 90 },
];

export default function ProgressScreen() {
  const insets = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const [timeframe, setTimeframe] = useState<TimeframeOption>('7d');
  const [calorieHistory, setCalorieHistory] = useState<DailyCalorieSummary[]>([]);
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
  const [goals, setGoals] = useState<UserGoals | null>(null);

  const [weightModalOpen, setWeightModalOpen] = useState(false);
  const [weightText, setWeightText] = useState('');
  const [weightError, setWeightError] = useState<string | null>(null);

  const loadProgress = useCallback(() => {
    const daysLimit = TIMEFRAME_ITEMS.find((t) => t.key === timeframe)?.days ?? 7;
    const loadedCalories = getDailyCalorieHistory(daysLimit);
    const loadedWeights = getWeightLogs(daysLimit);
    const loadedGoals = getUserGoals();

    setCalorieHistory(loadedCalories);
    setWeightLogs(loadedWeights);
    setGoals(loadedGoals);

    const todayISO = getTodayISO();
    const todayEntry = loadedWeights.find((entry) => entry.date === todayISO);
    if (todayEntry) {
      setWeightText(String(todayEntry.weight_kg));
    } else if (loadedWeights.length > 0) {
      setWeightText(String(loadedWeights[loadedWeights.length - 1].weight_kg));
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
    setWeightModalOpen(false);
    loadProgress();
  };

  const calorieChartData = useMemo(
    () =>
      calorieHistory.map((item) => ({
        label:
          timeframe === '7d'
            ? getSingleWeekdayLetter(item.date)
            : formatShortChartDate(item.date),
        value: item.calories,
      })),
    [calorieHistory, timeframe]
  );

  const weightChartData = useMemo(
    () =>
      weightLogs.map((item) => ({
        label:
          timeframe === '7d'
            ? getSingleWeekdayLetter(item.date)
            : formatShortChartDate(item.date),
        value: item.weight_kg,
      })),
    [weightLogs, timeframe]
  );

  const averageCalories = useMemo(() => {
    if (calorieHistory.length === 0) {
      return 0;
    }
    const sum = calorieHistory.reduce((acc, item) => acc + item.calories, 0);
    return Math.round(sum / calorieHistory.length);
  }, [calorieHistory]);

  const latestWeight =
    weightLogs.length > 0 ? weightLogs[weightLogs.length - 1].weight_kg : null;

  const weightDeltaBadge = useMemo(() => {
    if (weightLogs.length === 0) {
      return 'No entries yet';
    }
    if (weightLogs.length === 1) {
      return 'First weigh-in';
    }
    const first = weightLogs[0];
    const latest = weightLogs[weightLogs.length - 1];
    const diff = roundMacro(latest.weight_kg - first.weight_kg, 1);
    const formatted =
      diff < 0 ? `−${Math.abs(diff).toFixed(1)}` : diff > 0 ? `+${diff.toFixed(1)}` : '0.0';
    const suffix = timeframe === '7d' ? 'this week' : `in ${timeframe}`;
    return `${formatted} kg ${suffix}`;
  }, [weightLogs, timeframe]);

  const calorieTarget = goals?.calorie_target ?? 2000;

  return (
    <ScreenWrapper>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 justify-between gap-4 px-5 pt-3 pb-4">
          <View className="gap-3">
            <View className="gap-1.5">
              <Text className="text-[10px] font-bold tracking-[1.35px] text-[#575F70] uppercase dark:text-slate-400">
                YOUR TRENDS
              </Text>
              <Text className="text-[40px] leading-[44px] font-semibold tracking-tight text-[#141822] dark:text-slate-50">
                Progress
              </Text>
              <Text className="text-[14px] text-[#575F70] dark:text-slate-400">
                See calorie intake and body weight side by side.
              </Text>
            </View>

            <View className="flex-row items-center gap-2">
              {TIMEFRAME_ITEMS.map((option) => {
                const active = timeframe === option.key;
                return (
                  <Pressable
                    key={option.key}
                    onPress={() => setTimeframe(option.key)}
                    className={`flex-1 items-center justify-center rounded-[12px] py-2.5 ${
                      active
                        ? 'bg-[#2954E8] dark:bg-[#4F75FF]'
                        : 'border border-[#E8EBF2] bg-white dark:border-[#252D40] dark:bg-[#141824]'
                    }`}
                  >
                    <Text
                      className={`text-[12px] font-semibold ${
                        active ? 'text-white' : 'text-[#575F70] dark:text-slate-300'
                      }`}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View className={`gap-2.5 rounded-[20px] p-4 ${UI_CLASSES.card}`}>
            <Text className="text-[10px] font-bold tracking-[1.35px] text-[#575F70] uppercase dark:text-slate-400">
              CALORIE INTAKE
            </Text>

            <View className="flex-row items-baseline justify-between gap-2">
              <View className="flex-row items-baseline gap-1.5">
                <Text className="text-[34px] leading-[38px] font-semibold tracking-tight text-[#141822] tabular-nums dark:text-slate-50">
                  {averageCalories.toLocaleString('en-US')}
                </Text>
                <Text className="text-[12px] font-medium text-[#575F70] dark:text-slate-400">
                  kcal / day
                </Text>
              </View>

              <Text className="text-[11px] font-semibold text-[#575F70] tabular-nums dark:text-slate-400">
                Goal: {calorieTarget.toLocaleString('en-US')} kcal
              </Text>
            </View>

            <SimpleChart
              type="bar"
              data={calorieChartData}
              targetValue={calorieTarget}
              emptyMessage="Log meals in Diary to see your calorie trend."
            />
          </View>

          <View className="gap-3">
            <View className={`gap-2.5 rounded-[20px] p-4 ${UI_CLASSES.card}`}>
              <Text className="text-[10px] font-bold tracking-[1.35px] text-[#575F70] uppercase dark:text-slate-400">
                BODY WEIGHT
              </Text>

              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-row items-baseline gap-1.5">
                  <Text className="text-[34px] leading-[38px] font-semibold tracking-tight text-[#141822] tabular-nums dark:text-slate-50">
                    {latestWeight !== null ? latestWeight.toFixed(1) : '--'}
                  </Text>
                  <Text className="text-[12px] font-semibold text-[#575F70] dark:text-slate-400">
                    kg
                  </Text>
                </View>

                <View className="rounded-full bg-[#EAF0FF] px-2.5 py-1 dark:bg-[#2954E8]/20">
                  <Text className="text-[10px] font-bold text-[#141822] tabular-nums dark:text-slate-100">
                    {weightDeltaBadge}
                  </Text>
                </View>
              </View>

              <SimpleChart
                type="line"
                data={weightChartData}
                emptyMessage="Tap + Log weight below to start tracking."
              />
            </View>

            <Pressable
              onPress={() => {
                setWeightError(null);
                setWeightModalOpen(true);
              }}
              className="flex-row items-center justify-center gap-2 rounded-[15px] bg-[#2954E8] py-3.5 active:opacity-90 dark:bg-[#4F75FF]"
            >
              <Plus size={18} color="#FFFFFF" strokeWidth={2.3} />
              <Text className="text-[14px] font-semibold text-white">Log weight</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={weightModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setWeightModalOpen(false)}
      >
        <View className="flex-1 justify-end">
          <Pressable
            onPress={() => setWeightModalOpen(false)}
            className={`absolute inset-0 ${Z_CLASS.backdrop}`}
            style={[getLayerStyle('backdrop'), { backgroundColor: colors.backdrop }]}
          />

          <View
            className={`rounded-t-[23px] bg-white px-5 pt-3.5 dark:bg-[#141824] ${Z_CLASS.modal}`}
            style={[getLayerStyle('modal'), { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}
          >
            <View className="mb-3 items-center">
              <View className="h-1 w-8 rounded-full bg-[#C5CDDC] dark:bg-slate-600" />
            </View>

            <View className="mb-1 flex-row items-center justify-between">
              <Text className="text-[22px] font-bold tracking-tight text-[#141822] dark:text-slate-50">
                Log weight
              </Text>
              <Pressable
                onPress={() => setWeightModalOpen(false)}
                hitSlop={8}
                className="h-[36px] w-[36px] items-center justify-center rounded-[12px] bg-[#F2F4F8] dark:bg-[#1D2333]"
              >
                <X size={17} color={colors.textPrimary} />
              </Pressable>
            </View>

            <Text className="mb-4 text-[13px] font-medium text-[#575F70] dark:text-slate-400">
              {formatDashboardDate(getTodayISO())}
            </Text>

            <StyledInput
              label="Body weight"
              value={weightText}
              onChangeText={(text) => {
                setWeightText(text);
                setWeightError(null);
              }}
              placeholder="e.g., 72.4"
              keyboardType="decimal-pad"
              suffix="kg"
              tabular
              autoFocus
            />

            {weightError ? (
              <Text className="mt-2 text-[12px] font-medium text-rose-600 dark:text-rose-400">
                {weightError}
              </Text>
            ) : null}

            <Pressable
              onPress={handleSaveWeight}
              className="mt-4 h-[48px] items-center justify-center rounded-[14px] bg-[#2954E8] active:opacity-90 dark:bg-[#4F75FF]"
            >
              <Text className="text-[14px] font-bold text-white">Save weight</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}
