import React from 'react';
import { Text, View } from 'react-native';

interface MacroSummaryCardProps {
  eyebrow: string;
  calories: number;
  carbs: number;
  protein: number;
  fat: number;
  rounded?: string;
}

/**
 * Cobalt summary card displaying calories and Carbohydrates / Protein / Fat columns.
 */
export function MacroSummaryCard({
  eyebrow,
  calories,
  carbs,
  protein,
  fat,
  rounded = 'rounded-[20px]',
}: MacroSummaryCardProps) {
  const columns = [
    { label: 'Carbohydrates', value: carbs, labelClass: 'text-[#EAF0FF]' },
    { label: 'Protein', value: protein, labelClass: 'text-[#BACBFF]' },
    { label: 'Fat', value: fat, labelClass: 'text-[#B9D9FF]' },
  ] as const;

  return (
    <View className={`gap-2.5 bg-[#2954E8] p-4 dark:bg-[#4F75FF] ${rounded}`}>
      <View className="flex-row items-center justify-between">
        <Text className="text-[10px] font-bold tracking-[1.35px] text-[#F0F5FF] uppercase">
          {eyebrow}
        </Text>
        <Text className="text-[20px] font-bold tracking-tight text-white tabular-nums">
          {calories} kcal
        </Text>
      </View>

      <View className="h-[1px] bg-[#87A0FF]" />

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
