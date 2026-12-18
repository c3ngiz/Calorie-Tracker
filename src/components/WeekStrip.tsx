import { IconCheck, IconFlame } from '@/components/Icons';
import { useColorScheme } from 'nativewind';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { UI_CLASSES, getCardShadowStyle, getThemeColors } from '@/constants/theme';
import type { WeekDayStatus } from '@/types/models';

interface WeekStripProps {
  streak: number;
  days: ReadonlyArray<WeekDayStatus>;
  onSelectDay?: (dateISO: string) => void;
}

/**
 * Figma 7-day rolling Logging streak section with pill badge and check-circle row.
 */
export function WeekStrip({ streak, days, onSelectDay }: WeekStripProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between">
        <Text className="text-[22px] font-bold tracking-tight text-[#141822] dark:text-slate-50">
          Logging streak
        </Text>

        <View className="flex-row items-center gap-1 rounded-[15px] bg-[#EAF0FF] px-2.5 py-1 dark:bg-[#2954E8]/20">
          <IconFlame size={13} color={colors.primary} strokeWidth={2} />
          <Text className="text-[11px] font-bold text-[#2954E8] tabular-nums dark:text-[#6B8CFF]">
            {streak} {streak === 1 ? 'day' : 'days'}
          </Text>
        </View>
      </View>

      <View
        style={getCardShadowStyle(colorScheme)}
        className={`flex-row items-center gap-1 rounded-[16px] p-2.5 ${UI_CLASSES.card}`}
      >
        {days.map((day) => {
          const isTodayLogged = day.isToday && day.hasEntries;
          const isPastLogged = !day.isToday && day.hasEntries;

          return (
            <Pressable
              key={day.date}
              onPress={() => onSelectDay?.(day.date)}
              className="flex-1 items-center gap-1 active:opacity-75"
            >
              <View
                className={`h-[26px] w-[26px] items-center justify-center rounded-full ${
                  isTodayLogged
                    ? 'bg-[#2954E8] dark:bg-[#4F75FF]'
                    : isPastLogged
                      ? 'bg-[#EAF0FF] dark:bg-[#2954E8]/20'
                      : day.isToday
                        ? 'border-[1.5px] border-[#2954E8] bg-[#EAF0FF]/60 dark:border-[#4F75FF] dark:bg-[#2954E8]/15'
                        : 'bg-[#F2F4F8] dark:bg-[#1D2333]'
                }`}
              >
                {isTodayLogged ? (
                  <IconCheck size={13} color="#FFFFFF" strokeWidth={2.4} />
                ) : isPastLogged ? (
                  <IconCheck size={13} color={colors.primary} strokeWidth={2.4} />
                ) : day.isToday ? (
                  <View className="h-1.5 w-1.5 rounded-full bg-[#2954E8] dark:bg-[#6B8CFF]" />
                ) : null}
              </View>

              <Text className="text-[10px] font-semibold text-[#575F70] dark:text-slate-400">
                {day.weekdayLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
