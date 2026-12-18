import { IconBell, IconDroplet, IconFlame } from '@/components/Icons';
import { useColorScheme } from 'nativewind';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { SheetModal } from '@/components/SheetModal';
import { getThemeColors } from '@/constants/theme';

interface NotificationsDrawerProps {
  visible: boolean;
  streak: number;
  hasWeightToday: boolean;
  latestWeightKg: number | null;
  remainingKcal: number;
  remainingWaterMl: number;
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
  onClose,
  onOpenProgress,
  onOpenDiary,
}: NotificationsDrawerProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const items = [
    {
      title: streak > 0 ? `${streak}-day logging streak` : 'Start your logging streak',
      body:
        streak >= 7
          ? 'You logged a meal every day this week.'
          : streak > 0
            ? 'Keep logging today to extend your streak.'
            : 'Log a meal today to begin building your streak.',
      icon: <IconFlame size={17} color={colors.primary} strokeWidth={1.8} />,
      onPress: onOpenDiary,
    },
    {
      title: hasWeightToday ? "Today's weigh-in logged" : 'Weight check-in',
      body: hasWeightToday
        ? `Recorded ${latestWeightKg?.toFixed(1) ?? '--'} kg for today.`
        : 'Add a weigh-in to keep your trend up to date.',
      icon: <IconBell size={17} color={colors.primary} strokeWidth={1.8} />,
      onPress: onOpenProgress,
    },
    {
      title: 'Daily balance',
      body: `${
        remainingKcal >= 0
          ? `${remainingKcal.toLocaleString('en-US')} kcal left`
          : `${Math.abs(remainingKcal).toLocaleString('en-US')} kcal over target`
      }${remainingWaterMl > 0 ? ` Â· ${remainingWaterMl} ml water left` : ' Â· Water goal reached'}`,
      icon: <IconDroplet size={17} color={colors.primary} strokeWidth={1.8} />,
      onPress: onOpenDiary,
    },
  ];

  return (
    <SheetModal
      visible={visible}
      onClose={onClose}
      position="top"
      title="Notifications"
      closeAccessibilityLabel="Close notifications"
    >
      <View className="gap-2.5">
        {items.map((item) => (
          <Pressable
            key={item.title}
            onPress={() => {
              onClose();
              item.onPress();
            }}
            className="flex-row items-center gap-2.5 rounded-[13px] bg-[#F2F4F8] px-2.5 py-2.5 active:opacity-85 dark:bg-[#1D2333]"
          >
            <View className="h-[34px] w-[34px] items-center justify-center rounded-[12px] bg-white dark:bg-[#141824]">
              {item.icon}
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-[13px] font-bold text-[#141822] dark:text-slate-50">
                {item.title}
              </Text>
              <Text className="text-[12px] font-medium text-[#575F70] dark:text-slate-400">
                {item.body}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </SheetModal>
  );
}
