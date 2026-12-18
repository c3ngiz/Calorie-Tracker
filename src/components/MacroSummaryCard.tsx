import { useColorScheme } from 'nativewind';
import React from 'react';
import { Text, View } from 'react-native';

import { getThemeColors } from '@/constants/theme';

interface MacroSummaryCardProps {
  eyebrow: string;
  calories: number;
  carbs: number;
  protein: number;
  fat: number;
  rounded?: string;
}

/**
 * Cobalt/indigo summary card displaying calories and Carbohydrates / Protein / Fat columns.
 */
export function MacroSummaryCard({
  eyebrow,
  calories,
  carbs,
  protein,
  fat,
  rounded = 'rounded-[20px]',
}: MacroSummaryCardProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const columns = [
    { label: 'Carbohydrates', value: carbs, labelClass: 'text-[#EAF0FF]' },
    { label: 'Protein', value: protein, labelClass: 'text-[#BACBFF]' },
    { label: 'Fat', value: fat, labelClass: 'text-[#B9D9FF]' },
  ] as const;

  return (
    <View style={{ backgroundColor: colors.summaryCardBg }} className={`gap-2.5 p-4 ${rounded}`}>
      <View className="flex-row items-center justify-between">
        <Text className="text-[10px] font-bold tracking-[1.35px] text-[#F0F5FF] uppercase">
          {eyebrow}
        </Text>
        <Text className="text-[20px] font-bold tracking-tight text-white tabular-nums">
          {calories} kcal
        </Text>
      </View>

      <View className="h-[1px]" style={{ backgroundColor: colors.summaryDivider }} />

      <View className="flex-row justify-between">
        {columns.map((col) => (
          <View key={col.label} className="gap-0.5">
            <Text className={`text-[11px] font-semibold ${col.labelClass}`}>{col.label}</Text>
            <Text className="text-[15px] font-semibold text-white tabular-nums">
              {col.value} g
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
