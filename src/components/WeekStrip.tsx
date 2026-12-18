import { useColorScheme } from 'nativewind';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { IconCheck, IconFlame } from '@/components/Icons';
import { UI_CLASSES, getCardShadowStyle, getThemeColors } from '@/constants/theme';
import type { WeekDayStatus } from '@/types/models';

interface WeekStripProps {
  streak: number;
  days: ReadonlyArray<WeekDayStatus>;
  onSelectDay?: (dateISO: string) => void;
}

/**
 * 7-day rolling Logging streak section with pill badge and check-circle row.
 */
export function WeekStrip({ streak, days, onSelectDay }: WeekStripProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between">
        <Text className="text-[22px] font-bold tracking-tight text-[#141822] dark:text-[#F2F5FC]">
          Logging streak
        </Text>

        <View className="flex-row items-center gap-1 rounded-[15px] bg-[#EAF0FF] px-2.5 py-1 dark:bg-[#3B4368]">
          <IconFlame size={13} color={colors.primaryAccent} strokeWidth={2} />
          <Text className="text-[11px] font-bold text-[#2954E8] tabular-nums dark:text-[#ADB9FF]">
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
                    ? 'bg-[#2954E8] dark:bg-[#5969C7]'
                    : isPastLogged
                      ? 'bg-[#EAF0FF] dark:bg-[#3B4368]'
                      : day.isToday
                        ? 'border-[1.5px] border-[#2954E8] bg-[#EAF0FF]/60 dark:border-[#ADB9FF] dark:bg-[#3B4368]/60'
                        : 'bg-[#F2F4F8] dark:bg-[#373D4B]'
                }`}
              >
                {isTodayLogged ? (
                  <IconCheck size={13} color="#FFFFFF" strokeWidth={2.4} />
                ) : isPastLogged ? (
                  <IconCheck size={13} color={colors.primaryAccent} strokeWidth={2.4} />
                ) : day.isToday ? (
                  <View className="h-1.5 w-1.5 rounded-full bg-[#2954E8] dark:bg-[#ADB9FF]" />
                ) : null}
              </View>

              <Text className="text-[10px] font-semibold text-[#575F70] dark:text-[#B6C2D7]">
                {day.weekdayLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
