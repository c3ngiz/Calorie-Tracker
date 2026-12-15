import React from 'react';
import { Text, View } from 'react-native';

export type ProgressAccent = 'emerald' | 'sky' | 'violet' | 'amber' | 'water';

interface ProgressBarProps {
  label: string;
  current: number;
  target: number;
  unit?: string;
  accent?: ProgressAccent;
  icon?: React.ReactNode;
  labelAction?: React.ReactNode;
}

const ACCENT_FILL_CLASSES: Record<ProgressAccent, string> = {
  emerald: 'bg-emerald-600 dark:bg-emerald-500',
  sky: 'bg-sky-500',
  violet: 'bg-violet-500',
  amber: 'bg-amber-500',
  water: 'bg-blue-800 dark:bg-blue-500',
};

const ACCENT_LABEL_CLASSES: Record<ProgressAccent, string> = {
  emerald: 'text-emerald-700 dark:text-emerald-400',
  sky: 'text-sky-600 dark:text-sky-400',
  violet: 'text-violet-600 dark:text-violet-400',
  amber: 'text-amber-600 dark:text-amber-400',
  water: 'text-blue-800 dark:text-blue-400',
};

/**
 * Reusable progress bar keeping all right-hand value readouts aligned on the exact same edge.
 */
export function ProgressBar({
  label,
  current,
  target,
  unit = 'g',
  accent = 'emerald',
  icon,
  labelAction,
}: ProgressBarProps) {
  const safeCurrent = Number.isFinite(current) && current > 0 ? current : 0;
  const safeTarget = Number.isFinite(target) && target > 0 ? target : 0;
  const percentage =
    safeTarget > 0 ? Math.min(100, Math.max(0, (safeCurrent / safeTarget) * 100)) : 0;

  return (
    <View className="gap-1.5">
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2">
          <View className="flex-row items-center gap-1.5">
            {icon}
            <Text className={`text-[13px] font-semibold ${ACCENT_LABEL_CLASSES[accent]}`}>
              {label}
            </Text>
          </View>
          {labelAction}
        </View>

        <Text className="text-[13px] font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
          {safeCurrent}{' '}
          <Text className="font-normal text-zinc-500 dark:text-zinc-400">
            / {safeTarget} {unit}
          </Text>
        </Text>
      </View>

      <View className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
        <View
          className={`h-full rounded-full ${ACCENT_FILL_CLASSES[accent]}`}
          style={{ width: `${percentage}%` }}
        />
      </View>
    </View>
  );
}
