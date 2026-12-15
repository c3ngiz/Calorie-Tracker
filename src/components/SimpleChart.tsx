import { useColorScheme } from 'nativewind';
import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { BarChart, LineChart } from 'react-native-gifted-charts';

import { UI_CLASSES, getThemeColors } from '@/constants/theme';

export interface ChartDatum {
  label: string;
  value: number;
}

interface SimpleChartProps {
  title: string;
  subtitle?: string;
  type: 'bar' | 'line';
  data: ReadonlyArray<ChartDatum>;
  emptyMessage?: string;
  targetValue?: number;
  accentColor?: string;
}

/**
 * Theme-aware chart wrapper around react-native-gifted-charts adapting to Light and Dark mode.
 */
export function SimpleChart({
  title,
  subtitle,
  type,
  data,
  emptyMessage = 'No data logged for this timeframe yet.',
  targetValue,
  accentColor,
}: SimpleChartProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);
  const [containerWidth, setContainerWidth] = useState(280);

  const primaryColor = accentColor ?? colors.emerald;
  const chartWidth = Math.max(200, containerWidth - 52);

  const barBounds = useMemo(() => {
    const values = data.map((d) => d.value);
    const maxData = values.length > 0 ? Math.max(...values) : 0;
    const ceiling = Math.max(maxData, targetValue ?? 0, 100);
    return {
      maxValue: Math.ceil((ceiling * 1.15) / 100) * 100,
    };
  }, [data, targetValue]);

  const lineBounds = useMemo(() => {
    if (data.length === 0) {
      return { yAxisOffset: 0, maxValue: 100 };
    }
    const values = data.map((d) => d.value);
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const span = Math.max(2, maxVal - minVal);
    const offset = Math.max(0, Math.floor(minVal - span * 0.4));
    const maxOffsetValue = Math.ceil(maxVal - offset + span * 0.4);
    return {
      yAxisOffset: offset,
      maxValue: Math.max(4, maxOffsetValue),
    };
  }, [data]);

  const chartData = useMemo(
    () =>
      data.map((item) => ({
        value: item.value,
        label: item.label,
        frontColor: primaryColor,
      })),
    [data, primaryColor]
  );

  const lineSpacing = useMemo(() => {
    if (data.length <= 1) {
      return 48;
    }
    return Math.max(28, Math.min(56, Math.floor((chartWidth - 24) / (data.length - 1))));
  }, [data.length, chartWidth]);

  const barWidth = useMemo(() => {
    if (data.length === 0) {
      return 22;
    }
    return Math.max(12, Math.min(30, Math.floor((chartWidth - 24) / (data.length * 1.6))));
  }, [data.length, chartWidth]);

  const barSpacing = useMemo(() => {
    if (data.length <= 1) {
      return 20;
    }
    return Math.max(10, Math.min(24, Math.floor(barWidth * 0.65)));
  }, [data.length, barWidth]);

  const barContentWidth = Math.max(
    chartWidth,
    24 + data.length * (barWidth + barSpacing)
  );
  const lineContentWidth = Math.max(
    chartWidth,
    32 + Math.max(0, data.length - 1) * lineSpacing
  );

  return (
    <View
      onLayout={(event) => {
        const width = Math.round(event.nativeEvent.layout.width);
        if (width > 0 && width !== containerWidth) {
          setContainerWidth(width);
        }
      }}
      className={`p-4 ${UI_CLASSES.card}`}
    >
      <View className="mb-3 flex-row items-baseline justify-between gap-2">
        <Text className="text-[15px] font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-xs font-medium text-zinc-500 tabular-nums dark:text-zinc-400">
            {subtitle}
          </Text>
        ) : null}
      </View>

      {data.length === 0 ? (
        <View className="items-center justify-center rounded-xl bg-zinc-50 py-10 dark:bg-zinc-950">
          <Text className="text-sm text-zinc-500 dark:text-zinc-400">{emptyMessage}</Text>
        </View>
      ) : type === 'bar' ? (
        <View className="pt-2">
          <BarChart
            data={chartData}
            width={chartWidth}
            scrollToEnd={barContentWidth > chartWidth}
            height={180}
            barWidth={barWidth}
            spacing={barSpacing}
            initialSpacing={12}
            endSpacing={12}
            barBorderTopLeftRadius={6}
            barBorderTopRightRadius={6}
            frontColor={primaryColor}
            maxValue={barBounds.maxValue}
            noOfSections={4}
            rulesType="dashed"
            rulesColor={colors.chartGrid}
            xAxisColor={colors.chartAxis}
            yAxisColor={colors.chartAxis}
            xAxisThickness={1}
            yAxisThickness={0}
            yAxisTextStyle={{ color: colors.chartAxis, fontSize: 10 }}
            xAxisLabelTextStyle={{ color: colors.chartAxis, fontSize: 10 }}
            showReferenceLine1={typeof targetValue === 'number' && targetValue > 0}
            referenceLine1Position={targetValue}
            referenceLine1Config={{
              color: colors.textSecondary,
              dashWidth: 4,
              dashGap: 4,
              thickness: 1,
            }}
            isAnimated
          />
        </View>
      ) : (
        <View className="pt-2">
          <LineChart
            data={chartData}
            width={chartWidth}
            scrollToEnd={lineContentWidth > chartWidth}
            height={180}
            spacing={lineSpacing}
            initialSpacing={16}
            endSpacing={16}
            color={primaryColor}
            thickness={2.5}
            dataPointsColor={primaryColor}
            dataPointsRadius={4}
            areaChart
            startFillColor={primaryColor}
            endFillColor={primaryColor}
            startOpacity={0.2}
            endOpacity={0.01}
            yAxisOffset={lineBounds.yAxisOffset}
            maxValue={lineBounds.maxValue}
            noOfSections={4}
            rulesType="dashed"
            rulesColor={colors.chartGrid}
            xAxisColor={colors.chartAxis}
            yAxisColor={colors.chartAxis}
            xAxisThickness={1}
            yAxisThickness={0}
            yAxisTextStyle={{ color: colors.chartAxis, fontSize: 10 }}
            xAxisLabelTextStyle={{ color: colors.chartAxis, fontSize: 10 }}
            isAnimated
          />
        </View>
      )}
    </View>
  );
}
