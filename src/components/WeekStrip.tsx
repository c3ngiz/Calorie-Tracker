import { Flame } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { UI_CLASSES, getThemeColors } from '@/constants/theme';
import type { WeekDayStatus } from '@/types/models';

interface WeekStripProps {
  monthLabel: string;
  streak: number;
  days: ReadonlyArray<WeekDayStatus>;
  onSelectDay?: (dateISO: string) => void;
}

/**
 * 7-day Monday-to-Sunday strip with uncrowded month header, single indicator per day, and legend.
 */
export function WeekStrip({ monthLabel, streak, days, onSelectDay }: WeekStripProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  return (
    <View className={`gap-2.5 p-3.5 ${UI_CLASSES.card}`}>
      <View className="flex-row items-center justify-between">
        <Text className="text-[15px] font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          {monthLabel}
        </Text>

        <View className="flex-row items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 dark:bg-emerald-500/15">
          <Flame size={12} color={colors.emerald} />
          <Text className="text-[11px] font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
            {streak} {streak === 1 ? 'day' : 'days'}
          </Text>
        </View>
      </View>

      <View className="flex-row justify-between pt-0.5">
        {days.map((day) => {
          const isMissed = !day.isToday && !day.isFuture && !day.hasEntries;
          const isGoalMet = !day.isToday && day.hasEntries && day.metGoal;
          const isOverGoal = !day.isToday && day.hasEntries && !day.metGoal;

          return (
            <Pressable
              key={day.date}
              onPress={() => onSelectDay?.(day.date)}
              className="flex-1 items-center gap-1"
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
                      ? 'bg-emerald-500/15 dark:bg-emerald-500/20'
                      : isOverGoal
                        ? 'bg-amber-500/15 dark:bg-amber-500/20'
                        : isMissed
                          ? 'bg-rose-500/10 dark:bg-rose-500/15'
                          : 'bg-zinc-100/90 dark:bg-zinc-800/60'
                }`}
              >
                <Text
                  className={`text-[13px] font-bold tabular-nums ${
                    day.isToday
                      ? 'text-white dark:text-zinc-950'
                      : day.isFuture
                        ? 'text-zinc-400 dark:text-zinc-600'
                        : isGoalMet
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : isOverGoal
                            ? 'text-amber-700 dark:text-amber-300'
                            : isMissed
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-zinc-900 dark:text-zinc-50'
                  }`}
                >
                  {day.dayNumber}
                </Text>
              </View>

              <View className="h-1.5 items-center justify-center">
                {isGoalMet ? (
                  <View className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                ) : isOverGoal ? (
                  <View className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                ) : isMissed ? (
                  <View className="h-1.5 w-1.5 rounded-full border border-rose-500" />
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View className="flex-row items-center justify-center gap-4 border-t border-zinc-100 pt-2 dark:border-zinc-800/80">
        <View className="flex-row items-center gap-1.5">
          <View className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <Text className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">On goal</Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <View className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          <Text className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">Over</Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <View className="h-1.5 w-1.5 rounded-full border border-rose-500" />
          <Text className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">Missed</Text>
        </View>
      </View>
    </View>
  );
}
