import { useColorScheme } from 'nativewind';
import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { BarChart, LineChart } from 'react-native-gifted-charts';

import { getThemeColors } from '@/constants/theme';

export interface ChartDatum {
  label: string;
  value: number;
}

interface SimpleChartProps {
  type: 'bar' | 'line';
  data: ReadonlyArray<ChartDatum>;
  emptyMessage?: string;
  targetValue?: number;
}

/**
 * Chart wrapper around react-native-gifted-charts matching Figma light & dark chart tokens.
 */
export function SimpleChart({
  type,
  data,
  emptyMessage = 'No data logged for this timeframe yet.',
  targetValue,
}: SimpleChartProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);
  const isDark = colorScheme === 'dark';
  const [containerWidth, setContainerWidth] = useState(310);

  const chartWidth = Math.max(220, containerWidth);

  const barBounds = useMemo(() => {
    const values = data.map((d) => d.value);
    const maxData = values.length > 0 ? Math.max(...values) : 0;
    const ceiling = Math.max(maxData, targetValue ?? 0, 100);
    return {
      maxValue: Math.ceil((ceiling * 1.12) / 100) * 100,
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

  const barChartData = useMemo(
    () =>
      data.map((item, idx) => ({
        value: item.value,
        label: item.label,
        frontColor:
          idx === data.length - 1 ? colors.chartPrimary : colors.chartSecondaryBar,
      })),
    [data, colors.chartPrimary, colors.chartSecondaryBar]
  );

  const lineChartData = useMemo(
    () =>
      data.map((item, idx) => {
        const isLast = idx === data.length - 1;
        return {
          value: item.value,
          label: item.label,
          customDataPoint: () => (
            <View
              style={{
                width: isLast ? 10 : 8,
                height: isLast ? 10 : 8,
                borderRadius: 5,
                borderWidth: 2,
                borderColor: colors.chartPrimary,
                backgroundColor: isLast ? colors.chartPrimary : colors.chartDotFill,
              }}
            />
          ),
        };
      }),
    [data, colors.chartPrimary, colors.chartDotFill]
  );

  const barWidth = useMemo(() => {
    if (data.length === 0) {
      return 22;
    }
    return Math.max(14, Math.min(26, Math.floor((chartWidth - 20) / (data.length * 1.85))));
  }, [data.length, chartWidth]);

  const barSpacing = useMemo(() => {
    if (data.length <= 1) {
      return 20;
    }
    return Math.max(12, Math.min(22, Math.floor((chartWidth - data.length * barWidth) / Math.max(1, data.length))));
  }, [data.length, barWidth, chartWidth]);

  const lineSpacing = useMemo(() => {
    if (data.length <= 1) {
      return 48;
    }
    return Math.max(30, Math.min(54, Math.floor((chartWidth - 34) / (data.length - 1))));
  }, [data.length, chartWidth]);

  const barContentWidth = Math.max(chartWidth, 24 + data.length * (barWidth + barSpacing));
  const lineContentWidth = Math.max(chartWidth, 32 + Math.max(0, data.length - 1) * lineSpacing);

  return (
    <View
      onLayout={(event) => {
        const width = Math.round(event.nativeEvent.layout.width);
        if (width > 0 && width !== containerWidth) {
          setContainerWidth(width);
        }
      }}
    >
      {data.length === 0 ? (
        <View className="items-center justify-center rounded-[12px] bg-[#F2F4F8] py-8 dark:bg-[#373D4B]">
          <Text className="text-[12px] font-medium text-[#575F70] dark:text-[#B6C2D7]">
            {emptyMessage}
          </Text>
        </View>
      ) : type === 'bar' ? (
        <View className="pt-1">
          <BarChart
            data={barChartData}
            width={chartWidth}
            scrollToEnd={barContentWidth > chartWidth}
            height={118}
            barWidth={barWidth}
            spacing={barSpacing}
            initialSpacing={10}
            endSpacing={10}
            barBorderRadius={5}
            maxValue={barBounds.maxValue}
            noOfSections={3}
            rulesType="solid"
            rulesColor={colors.chartGrid}
            xAxisColor={colors.chartGrid}
            yAxisThickness={0}
            hideYAxisText
            xAxisThickness={1}
            xAxisLabelTextStyle={{
              color: colors.chartAxis,
              fontSize: 10,
              fontWeight: '600',
            }}
            showReferenceLine1={typeof targetValue === 'number' && targetValue > 0}
            referenceLine1Position={targetValue}
            referenceLine1Config={{
              color: colors.chartGoalLine,
              dashWidth: 4,
              dashGap: 4,
              thickness: 1.2,
            }}
            isAnimated
          />
        </View>
      ) : (
        <View className="pt-1">
          <LineChart
            data={lineChartData}
            width={chartWidth}
            scrollToEnd={lineContentWidth > chartWidth}
            height={102}
            spacing={lineSpacing}
            initialSpacing={18}
            endSpacing={18}
            color={colors.chartPrimary}
            thickness={2.5}
            areaChart
            startFillColor={colors.chartAreaFill}
            endFillColor={colors.chartAreaFill}
            startOpacity={isDark ? 0.85 : 0.14}
            endOpacity={isDark ? 0.65 : 0.01}
            yAxisOffset={lineBounds.yAxisOffset}
            maxValue={lineBounds.maxValue}
            noOfSections={3}
            rulesType="solid"
            rulesColor={colors.chartGrid}
            xAxisColor={colors.chartGrid}
            yAxisThickness={0}
            hideYAxisText
            xAxisThickness={1}
            xAxisLabelTextStyle={{
              color: colors.chartAxis,
              fontSize: 10,
              fontWeight: '600',
            }}
            isAnimated
          />
        </View>
      )}
    </View>
  );
}
