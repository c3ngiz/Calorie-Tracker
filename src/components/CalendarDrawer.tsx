import { ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getThemeColors } from '@/constants/theme';
import { Z_CLASS, getLayerStyle } from '@/constants/zIndex';
import {
  MON_FIRST_WEEKDAYS,
  getMonthCalendarGrid,
  getMonthYearLabel,
  getTodayISO,
  shiftMonthISO,
} from '@/utils/date';

interface CalendarDrawerProps {
  visible: boolean;
  selectedDate: string;
  onSelectDate: (dateISO: string) => void;
  onClose: () => void;
}

/**
 * Top-opening month calendar drawer allowing users to switch months and pick any day.
 */
export function CalendarDrawer({
  visible,
  selectedDate,
  onSelectDate,
  onClose,
}: CalendarDrawerProps) {
  const insets = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const [monthAnchor, setMonthAnchor] = useState(selectedDate);

  useEffect(() => {
    if (visible) {
      setMonthAnchor(selectedDate);
    }
  }, [visible, selectedDate]);

  const todayISO = getTodayISO();
  const cells = useMemo(() => getMonthCalendarGrid(monthAnchor), [monthAnchor]);
  const monthLabel = useMemo(() => getMonthYearLabel(monthAnchor), [monthAnchor]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-start">
        <Pressable
          onPress={onClose}
          className={`absolute inset-0 bg-black/50 ${Z_CLASS.backdrop}`}
          style={getLayerStyle('backdrop')}
        />

        <View
          className={`rounded-b-3xl border-b border-zinc-200/90 bg-white px-4 pb-5 dark:border-zinc-800 dark:bg-zinc-900 ${Z_CLASS.modal}`}
          style={[getLayerStyle('modal'), { paddingTop: Math.max(insets.top, 12) + 8 }]}
        >
          <View className="mb-3 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={() => setMonthAnchor((prev) => shiftMonthISO(prev, -1))}
                hitSlop={8}
                accessibilityLabel="Previous month"
                className="h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800"
              >
                <ChevronLeft size={18} color={colors.textPrimary} />
              </Pressable>

              <Text className="min-w-[140px] text-center text-base font-bold text-zinc-900 dark:text-zinc-50">
                {monthLabel}
              </Text>

              <Pressable
                onPress={() => setMonthAnchor((prev) => shiftMonthISO(prev, 1))}
                hitSlop={8}
                accessibilityLabel="Next month"
                className="h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800"
              >
                <ChevronRight size={18} color={colors.textPrimary} />
              </Pressable>
            </View>

            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={() => {
                  onSelectDate(todayISO);
                  onClose();
                }}
                className="rounded-full bg-emerald-500/10 px-3 py-1.5 dark:bg-emerald-500/15"
              >
                <Text className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Today
                </Text>
              </Pressable>

              <Pressable
                onPress={onClose}
                hitSlop={8}
                accessibilityLabel="Close calendar"
                className="h-9 w-9 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800"
              >
                <X size={18} color={colors.textPrimary} />
              </Pressable>
            </View>
          </View>

          <View className="mb-2 flex-row">
            {MON_FIRST_WEEKDAYS.map((weekday) => (
              <View key={weekday} className="flex-1 items-center py-1">
                <Text className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                  {weekday}
                </Text>
              </View>
            ))}
          </View>

          <View className="flex-row flex-wrap">
            {cells.map((cell) => {
              const isSelected = cell.dateISO === selectedDate;
              const isToday = cell.dateISO === todayISO;

              return (
                <Pressable
                  key={cell.dateISO}
                  onPress={() => {
                    onSelectDate(cell.dateISO);
                    onClose();
                  }}
                  style={{ width: '14.2857%' }}
                  className="items-center py-1"
                >
                  <View
                    className={`h-9 w-9 items-center justify-center rounded-full ${
                      isSelected
                        ? 'bg-emerald-600 dark:bg-emerald-500'
                        : isToday
                          ? 'border border-emerald-600 dark:border-emerald-500'
                          : ''
                    }`}
                  >
                    <Text
                      className={`text-sm font-semibold tabular-nums ${
                        isSelected
                          ? 'text-white dark:text-zinc-950'
                          : cell.inCurrentMonth
                            ? 'text-zinc-900 dark:text-zinc-50'
                            : 'text-zinc-400 dark:text-zinc-600'
                      }`}
                    >
                      {cell.dayNumber}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}
