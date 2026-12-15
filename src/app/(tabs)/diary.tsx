import React from 'react';
import { Text, View } from 'react-native';

import { ScreenWrapper } from '@/components/ScreenWrapper';

export default function DiaryScreen() {
  return (
    <ScreenWrapper>
      <View className="flex-1 px-4 pt-6">
        <Text className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Diary</Text>
        <Text className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Breakfast, Lunch, Evening, and Snacks
        </Text>
      </View>
    </ScreenWrapper>
  );
}
