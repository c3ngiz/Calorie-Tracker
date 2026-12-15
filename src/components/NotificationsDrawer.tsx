import { Bell, Droplets, Flame, X } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getThemeColors } from '@/constants/theme';
import { Z_CLASS, getLayerStyle } from '@/constants/zIndex';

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
 * Figma top-opening Notifications drawer showing streak and daily check-in updates.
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
  const insets = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const streakTitle =
    streak > 0 ? `${streak}-day logging streak` : 'Start your logging streak';
  const streakBody =
    streak >= 7
      ? 'You logged a meal every day this week.'
      : streak > 0
        ? 'Keep logging today to extend your streak.'
        : 'Log a meal today to begin building your streak.';

  const weightTitle = hasWeightToday ? "Today's weigh-in logged" : 'Weight check-in';
  const weightBody = hasWeightToday
    ? `Recorded ${latestWeightKg?.toFixed(1) ?? '--'} kg for today.`
    : 'Add a weigh-in to keep your trend up to date.';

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
              Notifications
            </Text>

            <Pressable
              onPress={onClose}
              hitSlop={8}
              accessibilityLabel="Close notifications"
              className="h-[38px] w-[38px] items-center justify-center rounded-[12px] bg-[#F2F4F8] active:opacity-80 dark:bg-[#1D2333]"
            >
              <X size={18} color={colors.textPrimary} />
            </Pressable>
          </View>

          <View className="gap-2.5">
            <Pressable
              onPress={() => {
                onClose();
                onOpenDiary();
              }}
              className="flex-row items-center gap-2.5 rounded-[13px] bg-[#F2F4F8] px-2.5 py-2.5 active:opacity-85 dark:bg-[#1D2333]"
            >
              <View className="h-[34px] w-[34px] items-center justify-center rounded-[12px] bg-white dark:bg-[#141824]">
                <Flame size={17} color={colors.primary} />
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="text-[13px] font-bold text-[#141822] dark:text-slate-50">
                  {streakTitle}
                </Text>
                <Text className="text-[12px] font-medium text-[#575F70] dark:text-slate-400">
                  {streakBody}
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => {
                onClose();
                onOpenProgress();
              }}
              className="flex-row items-center gap-2.5 rounded-[13px] bg-[#F2F4F8] px-2.5 py-2.5 active:opacity-85 dark:bg-[#1D2333]"
            >
              <View className="h-[34px] w-[34px] items-center justify-center rounded-[12px] bg-white dark:bg-[#141824]">
                <Bell size={17} color={colors.primary} />
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="text-[13px] font-bold text-[#141822] dark:text-slate-50">
                  {weightTitle}
                </Text>
                <Text className="text-[12px] font-medium text-[#575F70] dark:text-slate-400">
                  {weightBody}
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => {
                onClose();
                onOpenDiary();
              }}
              className="flex-row items-center gap-2.5 rounded-[13px] bg-[#F2F4F8] px-2.5 py-2.5 active:opacity-85 dark:bg-[#1D2333]"
            >
              <View className="h-[34px] w-[34px] items-center justify-center rounded-[12px] bg-white dark:bg-[#141824]">
                <Droplets size={17} color={colors.primary} />
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="text-[13px] font-bold text-[#141822] dark:text-slate-50">
                  Daily balance
                </Text>
                <Text className="text-[12px] font-medium text-[#575F70] dark:text-slate-400">
                  {remainingKcal >= 0
                    ? `${remainingKcal.toLocaleString('en-US')} kcal left`
                    : `${Math.abs(remainingKcal).toLocaleString('en-US')} kcal over target`}
                  {remainingWaterMl > 0
                    ? ` · ${remainingWaterMl} ml water left`
                    : ' · Water goal reached'}
                </Text>
              </View>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
