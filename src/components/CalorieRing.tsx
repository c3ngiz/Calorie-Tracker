import { useColorScheme } from 'nativewind';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { getThemeColors } from '@/constants/theme';

interface CalorieRingProps {
  consumed: number;
  target: number;
  onLogFood: () => void;
}

const SIZE = 136;
const STROKE_WIDTH = 12;
const RADIUS = (SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * Circular daily calorie goal gauge replacing the horizontal calorie bar on Dashboard.
 */
export function CalorieRing({ consumed, target, onLogFood }: CalorieRingProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const safeConsumed = Number.isFinite(consumed) && consumed > 0 ? Math.round(consumed) : 0;
  const safeTarget = Number.isFinite(target) && target > 0 ? Math.round(target) : 2200;
  const delta = safeTarget - safeConsumed;
  const isOver = delta < 0;

  const ratio = safeTarget > 0 ? Math.min(1, Math.max(0, safeConsumed / safeTarget)) : 0;
  const strokeDashoffset = CIRCUMFERENCE * (1 - ratio);
  const progressColor = isOver ? colors.danger : colors.emerald;
  const percent = safeTarget > 0 ? Math.round((safeConsumed / safeTarget) * 100) : 0;

  return (
    <View className="flex-row items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <View className="relative items-center justify-center" style={{ width: SIZE, height: SIZE }}>
        <Svg width={SIZE} height={SIZE}>
          <G rotation="-90" origin={`${SIZE / 2}, ${SIZE / 2}`}>
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              stroke={colors.elevated}
              strokeWidth={STROKE_WIDTH}
              fill="transparent"
            />
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              stroke={progressColor}
              strokeWidth={STROKE_WIDTH}
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
              fill="transparent"
            />
          </G>
        </Svg>

        <View className="absolute items-center justify-center px-2">
          <Text
            className={`text-2xl font-bold tabular-nums ${
              isOver ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-900 dark:text-zinc-50'
            }`}
          >
            {Math.abs(delta)}
          </Text>
          <Text className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            {isOver ? 'kcal over' : 'kcal left'}
          </Text>
        </View>
      </View>

      <View className="flex-1 gap-2.5">
        <View className="flex-row items-center justify-between">
          <Text className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Daily Goal
          </Text>
          <Text className="text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
            {percent}%
          </Text>
        </View>

        <View className="flex-row gap-3">
          <View className="flex-1 rounded-xl bg-zinc-100 px-3 py-2 dark:bg-zinc-800">
            <Text className="text-[11px] text-zinc-500 dark:text-zinc-400">Consumed</Text>
            <Text className="mt-0.5 text-sm font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
              {safeConsumed}
            </Text>
          </View>
          <View className="flex-1 rounded-xl bg-zinc-100 px-3 py-2 dark:bg-zinc-800">
            <Text className="text-[11px] text-zinc-500 dark:text-zinc-400">Target</Text>
            <Text className="mt-0.5 text-sm font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
              {safeTarget}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={onLogFood}
          className="items-center rounded-xl bg-emerald-600 py-2.5 active:opacity-90 dark:bg-emerald-500"
        >
          <Text className="text-xs font-semibold text-white dark:text-zinc-950">+ Log Food</Text>
        </Pressable>
      </View>
    </View>
  );
}
