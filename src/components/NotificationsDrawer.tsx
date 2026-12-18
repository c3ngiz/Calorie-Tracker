import { IconBell, IconDroplet, IconFlame } from '@/components/Icons';
import { useColorScheme } from 'nativewind';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { SheetModal } from '@/components/SheetModal';
import { getThemeColors } from '@/constants/theme';
import type { UnitSystem } from '@/types/models';
import {
  getWaterUnitLabel,
  getWeightUnitLabel,
  toWaterDisplay,
  toWeightDisplay,
} from '@/utils/units';

interface NotificationsDrawerProps {
  visible: boolean;
  streak: number;
  hasWeightToday: boolean;
  latestWeightKg: number | null;
  remainingKcal: number;
  remainingWaterMl: number;
  mealRemindersEnabled?: boolean;
  weightRemindersEnabled?: boolean;
  unitSystem?: UnitSystem;
  onClose: () => void;
  onOpenProgress: () => void;
  onOpenDiary: () => void;
}

/**
 * Top-opening Notifications drawer showing streak and daily check-in updates.
 */
export function NotificationsDrawer({
  visible,
  streak,
  hasWeightToday,
  latestWeightKg,
  remainingKcal,
  remainingWaterMl,
  mealRemindersEnabled = true,
  weightRemindersEnabled = true,
  unitSystem = 'metric',
  onClose,
  onOpenProgress,
  onOpenDiary,
}: NotificationsDrawerProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const weightUnit = getWeightUnitLabel(unitSystem);
  const waterUnit = getWaterUnitLabel(unitSystem);
  const formattedWeight =
    latestWeightKg !== null ? toWeightDisplay(latestWeightKg, unitSystem).toFixed(1) : '--';
  const displayRemainingWater = toWaterDisplay(remainingWaterMl, unitSystem);

  const items: Array<{
    title: string;
    body: string;
    icon: React.ReactNode;
    onPress: () => void;
  }> = [];

  if (mealRemindersEnabled) {
    items.push({
      title: streak > 0 ? `${streak}-day logging streak` : 'Start your logging streak',
      body:
        streak >= 7
          ? 'You logged a meal every day this week.'
          : streak > 0
            ? 'Keep logging today to extend your streak.'
            : 'Log a meal today to begin building your streak.',
      icon: <IconFlame size={17} color={colors.primaryAccent} strokeWidth={1.8} />,
      onPress: onOpenDiary,
    });
  }

  if (weightRemindersEnabled) {
    items.push({
      title: hasWeightToday ? "Today's weigh-in logged" : 'Weight check-in',
      body: hasWeightToday
        ? `Recorded ${formattedWeight} ${weightUnit} for today.`
        : 'Add a weigh-in to keep your trend up to date.',
      icon: <IconBell size={17} color={colors.primaryAccent} strokeWidth={1.8} />,
      onPress: onOpenProgress,
    });
  }

  if (mealRemindersEnabled) {
    items.push({
      title: 'Daily balance',
      body: `${
        remainingKcal >= 0
          ? `${remainingKcal.toLocaleString('en-US')} kcal left`
          : `${Math.abs(remainingKcal).toLocaleString('en-US')} kcal over target`
      }${
        remainingWaterMl > 0
          ? ` \u00b7 ${displayRemainingWater} ${waterUnit} water left`
          : ' \u00b7 Water goal reached'
      }`,
      icon: <IconDroplet size={17} color={colors.primaryAccent} strokeWidth={1.8} />,
      onPress: onOpenDiary,
    });
  }

  return (
    <SheetModal
      visible={visible}
      onClose={onClose}
      position="top"
      title="Notifications"
      closeAccessibilityLabel="Close notifications"
    >
      <View className="gap-2.5">
        {items.length === 0 ? (
          <View className="flex-row items-center gap-2.5 rounded-[13px] bg-[#F2F4F8] px-2.5 py-2.5 dark:bg-[#373D4B]">
            <View className="h-[34px] w-[34px] items-center justify-center rounded-[12px] bg-white dark:bg-[#2C313C]">
              <IconBell size={17} color={colors.primaryAccent} strokeWidth={1.8} />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-[13px] font-bold text-[#141822] dark:text-[#F2F5FC]">
                All reminders paused
              </Text>
              <Text className="text-[12px] font-medium text-[#575F70] dark:text-[#B6C2D7]">
                Re-enable meal or weight check-ins in More -&gt; Reminders.
              </Text>
            </View>
          </View>
        ) : (
          items.map((item) => (
            <Pressable
              key={item.title}
              onPress={() => {
                onClose();
                item.onPress();
              }}
              className="flex-row items-center gap-2.5 rounded-[13px] bg-[#F2F4F8] px-2.5 py-2.5 active:opacity-85 dark:bg-[#373D4B]"
            >
              <View className="h-[34px] w-[34px] items-center justify-center rounded-[12px] bg-white dark:bg-[#2C313C]">
                {item.icon}
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="text-[13px] font-bold text-[#141822] dark:text-[#F2F5FC]">
                  {item.title}
                </Text>
                <Text className="text-[12px] font-medium text-[#575F70] dark:text-[#B6C2D7]">
                  {item.body}
                </Text>
              </View>
            </Pressable>
          ))
        )}
      </View>
    </SheetModal>
  );
}
