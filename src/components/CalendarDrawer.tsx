import { ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getThemeColors } from '@/constants/theme';
import { Z_CLASS, getLayerStyle } from '@/constants/zIndex';
import { getDistinctLoggedDates } from '@/db/diaryQueries';
import {
  MON_FIRST_SINGLE_WEEKDAYS,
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
 * Figma top-opening month calendar drawer with logged-day highlights and Jump to today button.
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
  const [loggedDateSet, setLoggedDateSet] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (visible) {
      setMonthAnchor(selectedDate);
      setLoggedDateSet(new Set(getDistinctLoggedDates()));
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
          className={`absolute inset-0 ${Z_CLASS.backdrop}`}
          style={[getLayerStyle('backdrop'), { backgroundColor: colors.backdrop }]}
        />

        <View
          className={`rounded-b-[23px] bg-white px-5 pb-4 dark:bg-[#141824] ${Z_CLASS.modal}`}
          style={[getLayerStyle('modal'), { paddingTop: Math.max(insets.top, 12) + 8 }]}
        >
          <View className="mb-3.5 flex-row items-center justify-between">
            <Text className="text-[25px] font-bold tracking-tight text-[#141822] dark:text-slate-50">
              Choose a date
            </Text>

            <Pressable
              onPress={onClose}
              hitSlop={8}
              accessibilityLabel="Close calendar"
              className="h-[38px] w-[38px] items-center justify-center rounded-[12px] bg-[#F2F4F8] active:opacity-80 dark:bg-[#1D2333]"
            >
              <X size={18} color={colors.textPrimary} />
            </Pressable>
          </View>

          <View className="mb-3 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={() => setMonthAnchor((prev) => shiftMonthISO(prev, -1))}
                hitSlop={8}
                accessibilityLabel="Previous month"
                className="h-7 w-7 items-center justify-center rounded-[9px] bg-[#F2F4F8] active:opacity-80 dark:bg-[#1D2333]"
              >
                <ChevronLeft size={15} color={colors.textPrimary} />
              </Pressable>

              <Text className="text-[16px] font-bold text-[#141822] dark:text-slate-50">
                {monthLabel}
              </Text>

              <Pressable
                onPress={() => setMonthAnchor((prev) => shiftMonthISO(prev, 1))}
                hitSlop={8}
                accessibilityLabel="Next month"
                className="h-7 w-7 items-center justify-center rounded-[9px] bg-[#F2F4F8] active:opacity-80 dark:bg-[#1D2333]"
              >
                <ChevronRight size={15} color={colors.textPrimary} />
              </Pressable>
            </View>

            <Text className="text-[12px] font-semibold text-[#575F70] dark:text-slate-400">
              Local diary
            </Text>
          </View>

          <View className="mb-1.5 flex-row">
            {MON_FIRST_SINGLE_WEEKDAYS.map((weekday, idx) => (
              <View key={`${weekday}-${idx}`} className="flex-1 items-center py-1">
                <Text className="text-[11px] font-bold text-[#575F70] dark:text-slate-400">
                  {weekday}
                </Text>
              </View>
            ))}
          </View>

          <View className="mb-3.5 flex-row flex-wrap">
            {cells.map((cell) => {
              if (!cell.inCurrentMonth) {
                return (
                  <View key={cell.dateISO} style={{ width: '14.2857%' }} className="py-0.5">
                    <View className="h-[35px]" />
                  </View>
                );
              }

              const isSelected = cell.dateISO === selectedDate;
              const isHighlighted = !isSelected && (loggedDateSet.has(cell.dateISO) || cell.dateISO === todayISO);

              return (
                <Pressable
                  key={cell.dateISO}
                  onPress={() => {
                    onSelectDate(cell.dateISO);
                    onClose();
                  }}
                  style={{ width: '14.2857%' }}
                  className="px-0.5 py-0.5"
                >
                  <View
                    className={`h-[35px] items-center justify-center rounded-[12px] ${
                      isSelected
                        ? 'bg-[#2954E8] dark:bg-[#4F75FF]'
                        : isHighlighted
                          ? 'bg-[#EAF0FF] dark:bg-[#2954E8]/20'
                          : ''
                    }`}
                  >
                    <Text
                      className={`text-[13px] tabular-nums ${
                        isSelected
                          ? 'font-bold text-white'
                          : isHighlighted
                            ? 'font-bold text-[#2954E8] dark:text-[#6B8CFF]'
                            : 'font-medium text-[#575F70] dark:text-slate-300'
                      }`}
                    >
                      {cell.dayNumber}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={() => {
              onSelectDate(todayISO);
              onClose();
            }}
            className="h-[48px] items-center justify-center rounded-[14px] bg-[#EAF0FF] active:opacity-80 dark:bg-[#2954E8]/20"
          >
            <Text className="text-[14px] font-bold text-[#2954E8] dark:text-[#6B8CFF]">
              Jump to today
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
