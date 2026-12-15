import { Plus } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { UI_CLASSES, getThemeColors } from '@/constants/theme';

interface CalorieRingProps {
  consumed: number;
  target: number;
  onLogFood: () => void;
}

const SIZE = 124;
const STROKE_WIDTH = 10;
const RADIUS = (SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const ARC_LENGTH = CIRCUMFERENCE * (260 / 360);

/**
 * 260-degree open-bottom arc gauge displaying daily calorie progress, stats, and primary CTA.
 */
export function CalorieRing({ consumed, target, onLogFood }: CalorieRingProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const safeConsumed = Number.isFinite(consumed) && consumed > 0 ? Math.round(consumed) : 0;
  const safeTarget = Number.isFinite(target) && target > 0 ? Math.round(target) : 2200;
  const delta = safeTarget - safeConsumed;
  const isOver = delta < 0;

  const ratio = safeTarget > 0 ? Math.min(1, Math.max(0, safeConsumed / safeTarget)) : 0;
  const strokeDashoffset = ARC_LENGTH * (1 - ratio);
  const progressColor = isOver ? colors.danger : colors.emerald;
  const percent = safeTarget > 0 ? Math.round((safeConsumed / safeTarget) * 100) : 0;

  return (
    <View className={`flex-row items-center gap-4 p-4 ${UI_CLASSES.card}`}>
      <View className="relative items-center justify-center" style={{ width: SIZE, height: SIZE }}>
        <Svg width={SIZE} height={SIZE}>
          <G rotation="140" origin={`${SIZE / 2}, ${SIZE / 2}`}>
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              stroke={colors.trackBg}
              strokeWidth={STROKE_WIDTH}
              strokeLinecap="round"
              strokeDasharray={`${ARC_LENGTH} ${CIRCUMFERENCE}`}
              fill="transparent"
            />
            {ratio > 0 ? (
              <Circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                stroke={progressColor}
                strokeWidth={STROKE_WIDTH}
                strokeLinecap="round"
                strokeDasharray={`${ARC_LENGTH} ${CIRCUMFERENCE}`}
                strokeDashoffset={strokeDashoffset}
                fill="transparent"
              />
            ) : null}
          </G>
        </Svg>

        <View className="absolute items-center justify-center pb-1">
          <Text
            className={`text-[26px] font-extrabold tracking-tight tabular-nums ${
              isOver ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-900 dark:text-zinc-50'
            }`}
          >
            {Math.abs(delta)}
          </Text>
          <Text className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            {isOver ? 'kcal over' : 'kcal left'}
          </Text>
        </View>

        <View
          className={`absolute bottom-0.5 rounded-full px-2 py-0.5 ${
            isOver ? 'bg-rose-500/15' : 'bg-emerald-500/10 dark:bg-emerald-500/15'
          }`}
        >
          <Text
            className={`text-[10px] font-bold tabular-nums ${
              isOver ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {percent}%
          </Text>
        </View>
      </View>

      <View className="flex-1 gap-2.5">
        <Text className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Daily Goal
        </Text>

        <View className="flex-row gap-2.5">
          <View className="flex-1 rounded-xl bg-zinc-100/90 px-3 py-2 dark:bg-zinc-800">
            <Text className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Consumed
            </Text>
            <Text className="mt-0.5 text-base font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
              {safeConsumed}
            </Text>
          </View>
          <View className="flex-1 rounded-xl bg-zinc-100/90 px-3 py-2 dark:bg-zinc-800">
            <Text className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Target
            </Text>
            <Text className="mt-0.5 text-base font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
              {safeTarget}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={onLogFood}
          className="flex-row items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 active:opacity-90 dark:bg-emerald-500"
        >
          <Plus size={15} color={colorScheme === 'dark' ? '#09090B' : '#FFFFFF'} />
          <Text className="text-[13px] font-semibold text-white dark:text-zinc-950">
            Log Food
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
