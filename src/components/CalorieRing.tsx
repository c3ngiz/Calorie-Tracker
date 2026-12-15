import { LinearGradient } from 'expo-linear-gradient';
import { useColorScheme } from 'nativewind';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { getCardShadowStyle, getThemeColors } from '@/constants/theme';

interface CalorieRingProps {
  consumed: number;
  target: number;
  carbs: number;
  protein: number;
  fat: number;
  onPress?: () => void;
}

const SIZE = 87;
const STROKE_WIDTH = 7;
const RADIUS = (SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function formatNumber(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

/**
 * Figma hero cobalt-gradient card showing eaten calories, circular progress ring, and macro tiles.
 */
export function CalorieRing({
  consumed,
  target,
  carbs,
  protein,
  fat,
  onPress,
}: CalorieRingProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const safeConsumed = Number.isFinite(consumed) && consumed > 0 ? Math.round(consumed) : 0;
  const safeTarget = Number.isFinite(target) && target > 0 ? Math.round(target) : 2000;
  const delta = safeTarget - safeConsumed;
  const isOver = delta < 0;

  const ratio = safeTarget > 0 ? Math.min(1, Math.max(0, safeConsumed / safeTarget)) : 0;
  const strokeDashoffset = CIRCUMFERENCE * (1 - ratio);
  const percent = safeTarget > 0 ? Math.round((safeConsumed / safeTarget) * 100) : 0;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={[
        {
          borderRadius: 23,
          overflow: 'hidden',
        },
        getCardShadowStyle(colorScheme),
      ]}
      className="active:opacity-95"
    >
      <LinearGradient
        colors={[colors.heroGradientStart, colors.heroGradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.9, y: 0.65 }}
        style={{
          padding: 17,
          gap: 14,
        }}
      >
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1 gap-1">
            <Text className="text-[13px] font-semibold text-white">Calories eaten</Text>

            <View className="flex-row items-baseline gap-1.5">
              <Text
                className="text-[42px] leading-[48px] font-bold tracking-tight text-white tabular-nums"
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {formatNumber(safeConsumed)}
              </Text>
              <Text className="text-[14px] font-semibold text-white">kcal</Text>
            </View>

            <Text className="text-[12px] font-medium text-[#F1F5FF] tabular-nums">
              {isOver
                ? `${formatNumber(Math.abs(delta))} kcal over ${formatNumber(safeTarget)}`
                : `${formatNumber(delta)} kcal left of ${formatNumber(safeTarget)}`}
            </Text>
          </View>

          <View
            className="relative items-center justify-center"
            style={{ width: SIZE, height: SIZE }}
          >
            <Svg width={SIZE} height={SIZE}>
              <G rotation="-90" origin={`${SIZE / 2}, ${SIZE / 2}`}>
                <Circle
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  stroke="rgba(255, 255, 255, 0.24)"
                  strokeWidth={STROKE_WIDTH}
                  fill="transparent"
                />
                {ratio > 0 ? (
                  <Circle
                    cx={SIZE / 2}
                    cy={SIZE / 2}
                    r={RADIUS}
                    stroke="#FFFFFF"
                    strokeWidth={STROKE_WIDTH}
                    strokeLinecap="round"
                    strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                    strokeDashoffset={strokeDashoffset}
                    fill="transparent"
                  />
                ) : null}
              </G>
            </Svg>
            <View className="absolute inset-0 items-center justify-center">
              <Text className="text-[15px] font-bold text-white tabular-nums">{percent}%</Text>
            </View>
          </View>
        </View>

        <View className="flex-row items-center gap-1.5">
          <View
            className="flex-1 rounded-[11px] p-2"
            style={{ backgroundColor: colors.heroTileBg }}
          >
            <Text className="text-[10px] font-semibold text-white">Carbohydrates</Text>
            <Text className="mt-1 text-[15px] font-bold text-white tabular-nums">
              {Math.round(carbs)} g
            </Text>
          </View>

          <View
            className="flex-1 rounded-[11px] p-2"
            style={{ backgroundColor: colors.heroTileBg }}
          >
            <Text className="text-[10px] font-semibold text-white">Protein</Text>
            <Text className="mt-1 text-[15px] font-bold text-[#C1F0EE] tabular-nums">
              {Math.round(protein)} g
            </Text>
          </View>

          <View
            className="flex-1 rounded-[11px] p-2"
            style={{ backgroundColor: colors.heroTileBg }}
          >
            <Text className="text-[10px] font-semibold text-white">Fat</Text>
            <Text className="mt-1 text-[15px] font-bold text-[#B9D9FF] tabular-nums">
              {Math.round(fat)} g
            </Text>
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
}
