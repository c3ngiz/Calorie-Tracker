import { useFocusEffect } from 'expo-router';
import { IconChevronLeft, IconChevronRight, IconPlus, IconTrash } from '@/components/Icons';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ScreenWrapper } from '@/components/ScreenWrapper';
import { SegmentedControl, type SegmentedOption } from '@/components/SegmentedControl';
import { SheetModal } from '@/components/SheetModal';
import { SimpleChart } from '@/components/SimpleChart';
import { StyledInput } from '@/components/StyledInput';
import { UI_CLASSES, getCardShadowStyle, getThemeColors } from '@/constants/theme';
import {
  deleteWeightLog,
  getDailyCalorieHistory,
  getUserGoals,
  getWeightLogs,
  upsertWeightLog,
} from '@/db/progressQueries';
import type { DailyCalorieSummary, UnitSystem, UserGoals, WeightLog } from '@/types/models';
import {
  formatDashboardDate,
  formatShortChartDate,
  getSingleWeekdayLetter,
  getTodayISO,
  shiftDateISO,
} from '@/utils/date';
import { parseNumericInput, roundMacro } from '@/utils/macros';
import {
  fromWeightInputToKg,
  getWeightUnitLabel,
  toWeightDisplay,
} from '@/utils/units';

type TimeframeOption = '7d' | '30d' | '90d';

const TIMEFRAME_DAYS: Record<TimeframeOption, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
};

const TIMEFRAME_OPTIONS: ReadonlyArray<SegmentedOption<TimeframeOption>> = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
];

export default function ProgressScreen() {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const [timeframe, setTimeframe] = useState<TimeframeOption>('7d');
  const [calorieHistory, setCalorieHistory] = useState<DailyCalorieSummary[]>([]);
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
  const [allWeightLogs, setAllWeightLogs] = useState<WeightLog[]>([]);
  const [goals, setGoals] = useState<UserGoals | null>(null);

  const [weightModalOpen, setWeightModalOpen] = useState(false);
  const [selectedLogDate, setSelectedLogDate] = useState(() => getTodayISO());
  const [weightText, setWeightText] = useState('');
  const [weightError, setWeightError] = useState<string | null>(null);

  const unitSystem: UnitSystem = goals?.unit_system ?? 'metric';
  const weightUnit = getWeightUnitLabel(unitSystem);

  const loadProgress = useCallback(() => {
    const daysLimit = TIMEFRAME_DAYS[timeframe];
    const loadedCalories = getDailyCalorieHistory(daysLimit);
    const loadedWeights = getWeightLogs(daysLimit);
    const loadedAllWeights = getWeightLogs();
    const loadedGoals = getUserGoals();

    setCalorieHistory(loadedCalories);
    setWeightLogs(loadedWeights);
    setAllWeightLogs(loadedAllWeights);
    setGoals(loadedGoals);
  }, [timeframe]);

  useFocusEffect(
    useCallback(() => {
      loadProgress();
    }, [loadProgress])
  );

  const existingLogForDate = useMemo(
    () => allWeightLogs.find((entry) => entry.date === selectedLogDate) ?? null,
    [allWeightLogs, selectedLogDate]
  );

  const openWeightModal = () => {
    const today = getTodayISO();
    setSelectedLogDate(today);
    setWeightError(null);

    const todayEntry = allWeightLogs.find((entry) => entry.date === today);
    if (todayEntry) {
      setWeightText(String(toWeightDisplay(todayEntry.weight_kg, unitSystem)));
    } else if (allWeightLogs.length > 0) {
      setWeightText(
        String(toWeightDisplay(allWeightLogs[allWeightLogs.length - 1].weight_kg, unitSystem))
      );
    } else {
      setWeightText('');
    }
    setWeightModalOpen(true);
  };

  const todayISO = getTodayISO();
  const canStepForward = selectedLogDate < todayISO;

  const handleStepLogDate = (deltaDays: number) => {
    const nextDate = shiftDateISO(selectedLogDate, deltaDays);
    if (nextDate > todayISO) {
      return;
    }
    setSelectedLogDate(nextDate);
    setWeightError(null);

    const existing = allWeightLogs.find((entry) => entry.date === nextDate);
    if (existing) {
      setWeightText(String(toWeightDisplay(existing.weight_kg, unitSystem)));
    } else {
      setWeightText('');
    }
  };

  const handleSaveWeight = () => {
    const parsedWeight = parseNumericInput(weightText);
    const weightKg =
      parsedWeight !== null ? fromWeightInputToKg(parsedWeight, unitSystem) : null;

    if (parsedWeight === null || weightKg === null || weightKg <= 0 || weightKg > 500) {
      setWeightError(`Enter a valid weight in ${weightUnit}.`);
      return;
    }

    setWeightError(null);
    upsertWeightLog(selectedLogDate, weightKg);
    setWeightModalOpen(false);
    loadProgress();
  };

  const handleDeleteWeight = () => {
    if (!existingLogForDate) {
      return;
    }
    deleteWeightLog(existingLogForDate.id);
    setWeightModalOpen(false);
    loadProgress();
  };

  const formatChartLabel = useCallback(
    (date: string) => (timeframe === '7d' ? getSingleWeekdayLetter(date) : formatShortChartDate(date)),
    [timeframe]
  );

  const calorieChartData = useMemo(
    () => calorieHistory.map((item) => ({ label: formatChartLabel(item.date), value: item.calories })),
    [calorieHistory, formatChartLabel]
  );

  const weightChartData = useMemo(
    () =>
      weightLogs.map((item) => ({
        label: formatChartLabel(item.date),
        value: toWeightDisplay(item.weight_kg, unitSystem),
      })),
    [weightLogs, formatChartLabel, unitSystem]
  );

  const averageCalories = useMemo(() => {
    if (calorieHistory.length === 0) {
      return 0;
    }
    const sum = calorieHistory.reduce((acc, item) => acc + item.calories, 0);
    return Math.round(sum / calorieHistory.length);
  }, [calorieHistory]);

  const latestWeight =
    weightLogs.length > 0
      ? toWeightDisplay(weightLogs[weightLogs.length - 1].weight_kg, unitSystem)
      : null;

  const weightDeltaBadge = useMemo(() => {
    if (weightLogs.length === 0) {
      return 'No entries yet';
    }
    if (weightLogs.length === 1) {
      return 'First weigh-in';
    }
    const first = weightLogs[0];
    const latest = weightLogs[weightLogs.length - 1];
    const firstDisplay = toWeightDisplay(first.weight_kg, unitSystem);
    const latestDisplay = toWeightDisplay(latest.weight_kg, unitSystem);
    const diff = roundMacro(latestDisplay - firstDisplay, 1);
    const formatted =
      diff < 0 ? `−${Math.abs(diff).toFixed(1)}` : diff > 0 ? `+${diff.toFixed(1)}` : '0.0';
    const suffix = timeframe === '7d' ? 'this week' : `in ${timeframe}`;
    return `${formatted} ${weightUnit} ${suffix}`;
  }, [weightLogs, timeframe, unitSystem, weightUnit]);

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
              <Text className="text-[10px] font-bold tracking-[1.35px] text-[#575F70] uppercase dark:text-[#B6C2D7]">
                YOUR TRENDS
              </Text>
              <Text className="text-[40px] leading-[44px] font-semibold tracking-tight text-[#141822] dark:text-[#F2F5FC]">
                Progress
              </Text>
              <Text className="text-[14px] text-[#575F70] dark:text-[#B6C2D7]">
                See calorie intake and body weight side by side.
              </Text>
            </View>

            <SegmentedControl
              options={TIMEFRAME_OPTIONS}
              value={timeframe}
              onChange={setTimeframe}
            />
          </View>

          <View
            style={getCardShadowStyle(colorScheme)}
            className={`gap-2.5 rounded-[20px] p-4 ${UI_CLASSES.card}`}
          >
            <Text className="text-[10px] font-bold tracking-[1.35px] text-[#575F70] uppercase dark:text-[#B6C2D7]">
              CALORIE INTAKE
            </Text>

            <View className="flex-row items-baseline justify-between gap-2">
              <View className="flex-row items-baseline gap-1.5">
                <Text className="text-[34px] leading-[38px] font-semibold tracking-tight text-[#141822] tabular-nums dark:text-[#F2F5FC]">
                  {averageCalories.toLocaleString('en-US')}
                </Text>
                <Text className="text-[12px] font-medium text-[#575F70] dark:text-[#B6C2D7]">
                  kcal / day
                </Text>
              </View>

              <Text className="text-[11px] font-semibold text-[#575F70] tabular-nums dark:text-[#B6C2D7]">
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
            <View
              style={getCardShadowStyle(colorScheme)}
              className={`gap-2.5 rounded-[20px] p-4 ${UI_CLASSES.card}`}
            >
              <Text className="text-[10px] font-bold tracking-[1.35px] text-[#575F70] uppercase dark:text-[#B6C2D7]">
                BODY WEIGHT
              </Text>

              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-row items-baseline gap-1.5">
                  <Text className="text-[34px] leading-[38px] font-semibold tracking-tight text-[#141822] tabular-nums dark:text-[#F2F5FC]">
                    {latestWeight !== null ? latestWeight.toFixed(1) : '--'}
                  </Text>
                  <Text className="text-[12px] font-semibold text-[#575F70] dark:text-[#B6C2D7]">
                    {weightUnit}
                  </Text>
                </View>

                <View className="rounded-full bg-[#EAF0FF] px-2.5 py-1 dark:bg-[#3B4368]">
                  <Text className="text-[10px] font-bold text-[#141822] tabular-nums dark:text-[#F2F5FC]">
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
              onPress={openWeightModal}
              className="flex-row items-center justify-center gap-2 rounded-[15px] bg-[#2954E8] py-3.5 active:opacity-90 dark:bg-[#5969C7]"
            >
              <IconPlus size={18} color="#FFFFFF" strokeWidth={2.2} />
              <Text className="text-[14px] font-semibold text-white">Log weight</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <SheetModal
        visible={weightModalOpen}
        onClose={() => setWeightModalOpen(false)}
        title="Log weight"
        keyboardAvoiding
        closeAccessibilityLabel="Close log weight sheet"
      >
        <View className="mb-3 flex-row items-center justify-between gap-2">
          <Pressable
            onPress={() => handleStepLogDate(-1)}
            hitSlop={8}
            accessibilityLabel="Previous day"
            className="h-[38px] w-[38px] items-center justify-center rounded-[11px] bg-[#F2F4F8] active:opacity-80 dark:bg-[#373D4B]"
          >
            <IconChevronLeft size={17} color={colors.textPrimary} strokeWidth={1.8} />
          </Pressable>

          <View className="h-[38px] flex-1 items-center justify-center rounded-[11px] bg-[#F2F4F8] px-3 dark:bg-[#373D4B]">
            <Text
              className="text-[13px] font-bold text-[#141822] dark:text-[#F2F5FC]"
              numberOfLines={1}
            >
              {formatDashboardDate(selectedLogDate)}
            </Text>
          </View>

          <Pressable
            onPress={() => handleStepLogDate(1)}
            disabled={!canStepForward}
            hitSlop={8}
            accessibilityLabel="Next day"
            style={{ opacity: canStepForward ? 1 : 0.4 }}
            className="h-[38px] w-[38px] items-center justify-center rounded-[11px] bg-[#F2F4F8] active:opacity-80 dark:bg-[#373D4B]"
          >
            <IconChevronRight size={17} color={colors.textPrimary} strokeWidth={1.8} />
          </Pressable>
        </View>

        <StyledInput
          variant="filled"
          label="Body weight"
          value={weightText}
          onChangeText={(text) => {
            setWeightText(text);
            setWeightError(null);
          }}
          placeholder={unitSystem === 'imperial' ? 'e.g., 159.6' : 'e.g., 72.4'}
          keyboardType="decimal-pad"
          suffix={weightUnit}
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
          className="mt-4 h-[48px] items-center justify-center rounded-[14px] bg-[#2954E8] active:opacity-90 dark:bg-[#5969C7]"
        >
          <Text className="text-[14px] font-bold text-white">Save weight</Text>
        </Pressable>

        {existingLogForDate ? (
          <Pressable
            onPress={handleDeleteWeight}
            className="mt-2.5 h-[44px] flex-row items-center justify-center gap-1.5 rounded-[14px] border border-rose-200 bg-rose-50 active:opacity-85 dark:border-rose-500/30 dark:bg-rose-950/40"
          >
            <IconTrash size={15} color={colors.danger} strokeWidth={1.8} />
            <Text className="text-[13px] font-bold text-rose-600 dark:text-rose-400">
              Delete entry
            </Text>
          </Pressable>
        ) : null}
      </SheetModal>
    </ScreenWrapper>
  );
}
