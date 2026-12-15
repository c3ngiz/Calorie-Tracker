import { Flame } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { getThemeColors } from '@/constants/theme';
import type { WeekDayStatus } from '@/types/models';

interface WeekStripProps {
  monthLabel: string;
  streak: number;
  days: ReadonlyArray<WeekDayStatus>;
  onSelectDay?: (dateISO: string) => void;
}

/**
 * 7-day Monday-to-Sunday strip with month header, current-day highlight, and tracked/goal status.
 */
export function WeekStrip({ monthLabel, streak, days, onSelectDay }: WeekStripProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  return (
    <View className="gap-3 rounded-2xl border border-zinc-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{monthLabel}</Text>

        <View className="flex-row items-center gap-3">
          <View className="flex-row items-center gap-2">
            <View className="flex-row items-center gap-1">
              <View className="h-2 w-2 rounded-full bg-emerald-500" />
              <Text className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                On goal
              </Text>
            </View>
            <View className="flex-row items-center gap-1">
              <View className="h-2 w-2 rounded-full bg-amber-500" />
              <Text className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                Over
              </Text>
            </View>
            <View className="flex-row items-center gap-1">
              <View className="h-2 w-2 rounded-full border border-rose-500" />
              <Text className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                Missed
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 dark:bg-emerald-500/15">
            <Flame size={12} color={colors.emerald} />
            <Text className="text-[11px] font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
              {streak}d
            </Text>
          </View>
        </View>
      </View>

      <View className="flex-row justify-between">
        {days.map((day) => {
          const isMissed = !day.isToday && !day.isFuture && !day.hasEntries;
          const isGoalMet = day.hasEntries && day.metGoal;
          const isOverGoal = day.hasEntries && !day.metGoal;

          return (
            <Pressable
              key={day.date}
              onPress={() => onSelectDay?.(day.date)}
              className="flex-1 items-center gap-1.5"
            >
              <Text
                className={`text-[11px] font-semibold ${
                  day.isToday
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {day.weekdayLabel}
              </Text>

              <View
                className={`h-9 w-9 items-center justify-center rounded-full ${
                  day.isToday
                    ? 'bg-emerald-600 dark:bg-emerald-500'
                    : isGoalMet
                      ? 'bg-emerald-500/10 dark:bg-emerald-500/15'
                      : isOverGoal
                        ? 'bg-amber-500/15 dark:bg-amber-500/20'
                        : isMissed
                          ? 'border border-dashed border-rose-400/70 dark:border-rose-500/50'
                          : 'bg-zinc-100 dark:bg-zinc-800/70'
                }`}
              >
                <Text
                  className={`text-sm font-bold tabular-nums ${
                    day.isToday
                      ? 'text-white dark:text-zinc-950'
                      : day.isFuture
                        ? 'text-zinc-400 dark:text-zinc-600'
                        : isMissed
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-zinc-900 dark:text-zinc-50'
                  }`}
                >
                  {day.dayNumber}
                </Text>
              </View>

              <View className="h-2 items-center justify-center">
                {isGoalMet ? (
                  <View className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                ) : isOverGoal ? (
                  <View className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                ) : isMissed ? (
                  <View className="h-1.5 w-1.5 rounded-full border border-rose-500" />
                ) : day.isToday ? (
                  <View className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
