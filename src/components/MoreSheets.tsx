import { useColorScheme } from 'nativewind';
import React from 'react';
import { Pressable, Switch, Text, View } from 'react-native';

import { SegmentedControl, type SegmentedOption } from '@/components/SegmentedControl';
import { SheetModal } from '@/components/SheetModal';
import { StyledInput } from '@/components/StyledInput';
import { getThemeColors } from '@/constants/theme';
import type { ThemePreference } from '@/types/models';

export type ActiveSheet = 'profile' | 'goals' | 'units' | 'reminders' | null;

export interface GoalFormValues {
  calorieText: string;
  carbsText: string;
  proteinText: string;
  fatText: string;
  waterText: string;
}

const THEME_OPTIONS: ReadonlyArray<SegmentedOption<ThemePreference>> = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const UNIT_ROWS = [
  { label: 'Energy', value: 'Kilocalories (kcal)' },
  { label: 'Body weight', value: 'Kilograms (kg)' },
  { label: 'Water & food', value: 'Milliliters (ml) · Grams (g)' },
] as const;

interface MoreSheetsProps {
  activeSheet: ActiveSheet;
  onClose: () => void;
  firstNameText: string;
  lastNameText: string;
  onChangeFirstName: (text: string) => void;
  onChangeLastName: (text: string) => void;
  themePref: ThemePreference;
  onSelectTheme: (pref: ThemePreference) => void;
  profileError: string | null;
  onSaveProfile: () => void;
  goalValues: GoalFormValues;
  onChangeGoalValue: (field: keyof GoalFormValues, value: string) => void;
  macroCaloriesEstimate: number;
  targetError: string | null;
  onSaveGoals: () => void;
  mealReminders: boolean;
  weightReminders: boolean;
  onToggleMealReminders: (value: boolean) => void;
  onToggleWeightReminders: (value: boolean) => void;
}

const SHEET_META: Record<
  Exclude<ActiveSheet, null>,
  { title: string; keyboardAvoiding?: boolean; scrollable?: boolean }
> = {
  profile: { title: 'On-device profile', keyboardAvoiding: true, scrollable: true },
  goals: { title: 'Daily goals', keyboardAvoiding: true, scrollable: true },
  units: { title: 'Units & appearance' },
  reminders: { title: 'Reminders' },
};

/**
 * Settings modal sheets (Profile, Daily goals, Units & appearance, Reminders) wrapped in SheetModal.
 */
export function MoreSheets({
  activeSheet,
  onClose,
  firstNameText,
  lastNameText,
  onChangeFirstName,
  onChangeLastName,
  themePref,
  onSelectTheme,
  profileError,
  onSaveProfile,
  goalValues,
  onChangeGoalValue,
  macroCaloriesEstimate,
  targetError,
  onSaveGoals,
  mealReminders,
  weightReminders,
  onToggleMealReminders,
  onToggleWeightReminders,
}: MoreSheetsProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const meta = activeSheet ? SHEET_META[activeSheet] : undefined;
  const subtitle =
    activeSheet === 'goals' ? `Macros sum: ${macroCaloriesEstimate} kcal` : undefined;

  return (
    <SheetModal
      visible={activeSheet !== null}
      onClose={onClose}
      title={meta?.title}
      subtitle={subtitle}
      keyboardAvoiding={meta?.keyboardAvoiding}
      scrollable={meta?.scrollable}
    >
      {activeSheet === 'profile' ? (
        <View className="gap-3.5">
          <View className="flex-row gap-2.5">
            <StyledInput
              variant="filled"
              label="First name"
              value={firstNameText}
              onChangeText={onChangeFirstName}
              placeholder="Alex"
              containerClassName="flex-1"
            />
            <StyledInput
              variant="filled"
              label="Last name"
              value={lastNameText}
              onChangeText={onChangeLastName}
              placeholder="Morgan"
              containerClassName="flex-1"
            />
          </View>

          <View className="gap-1.5">
            <Text className="text-[13px] font-semibold text-[#141822] dark:text-slate-100">
              Appearance
            </Text>
            <SegmentedControl
              options={THEME_OPTIONS}
              value={themePref}
              onChange={onSelectTheme}
              variant="track"
            />
          </View>

          {profileError ? (
            <Text className="text-[12px] font-medium text-rose-600 dark:text-rose-400">
              {profileError}
            </Text>
          ) : null}

          <Pressable
            onPress={onSaveProfile}
            className="h-[48px] items-center justify-center rounded-[14px] bg-[#2954E8] active:opacity-90 dark:bg-[#4F75FF]"
          >
            <Text className="text-[14px] font-bold text-white">Save profile</Text>
          </Pressable>
        </View>
      ) : null}

      {activeSheet === 'goals' ? (
        <View className="gap-3 pb-1">
          <View className="flex-row gap-2.5">
            <StyledInput
              variant="filled"
              label="Calories (kcal)"
              value={goalValues.calorieText}
              onChangeText={(t) => onChangeGoalValue('calorieText', t)}
              keyboardType="number-pad"
              tabular
              containerClassName="flex-1"
            />
            <StyledInput
              variant="filled"
              label="Carbohydrates (g)"
              value={goalValues.carbsText}
              onChangeText={(t) => onChangeGoalValue('carbsText', t)}
              keyboardType="number-pad"
              tabular
              containerClassName="flex-1"
            />
          </View>

          <View className="flex-row gap-2.5">
            <StyledInput
              variant="filled"
              label="Protein (g)"
              value={goalValues.proteinText}
              onChangeText={(t) => onChangeGoalValue('proteinText', t)}
              keyboardType="number-pad"
              tabular
              containerClassName="flex-1"
            />
            <StyledInput
              variant="filled"
              label="Fat (g)"
              value={goalValues.fatText}
              onChangeText={(t) => onChangeGoalValue('fatText', t)}
              keyboardType="number-pad"
              tabular
              containerClassName="flex-1"
            />
          </View>

          <StyledInput
            variant="filled"
            label="Water target"
            value={goalValues.waterText}
            onChangeText={(t) => onChangeGoalValue('waterText', t)}
            keyboardType="number-pad"
            suffix="ml"
            tabular
          />

          {targetError ? (
            <Text className="text-[12px] font-medium text-rose-600 dark:text-rose-400">
              {targetError}
            </Text>
          ) : null}

          <Pressable
            onPress={onSaveGoals}
            className="mt-1 h-[48px] items-center justify-center rounded-[14px] bg-[#2954E8] active:opacity-90 dark:bg-[#4F75FF]"
          >
            <Text className="text-[14px] font-bold text-white">Save goals</Text>
          </Pressable>
        </View>
      ) : null}

      {activeSheet === 'units' ? (
        <View className="gap-3.5">
          <View className="gap-2 rounded-[14px] bg-[#F2F4F8] p-3.5 dark:bg-[#1D2333]">
            {UNIT_ROWS.map((row) => (
              <View key={row.label} className="flex-row justify-between">
                <Text className="text-[13px] font-medium text-[#575F70] dark:text-slate-400">
                  {row.label}
                </Text>
                <Text className="text-[13px] font-bold text-[#141822] dark:text-slate-50">
                  {row.value}
                </Text>
              </View>
            ))}
          </View>

          <View className="gap-1.5">
            <Text className="text-[13px] font-semibold text-[#141822] dark:text-slate-100">
              Color theme
            </Text>
            <SegmentedControl
              options={THEME_OPTIONS}
              value={themePref}
              onChange={onSelectTheme}
              variant="track"
            />
          </View>
        </View>
      ) : null}

      {activeSheet === 'reminders' ? (
        <View className="gap-2.5">
          {[
            {
              title: 'Meal logging check-ins',
              body: 'Show daily streak & meal reminders in Notifications',
              value: mealReminders,
              onChange: onToggleMealReminders,
            },
            {
              title: 'Weight check-in prompts',
              body: "Remind you when today's weigh-in is missing",
              value: weightReminders,
              onChange: onToggleWeightReminders,
            },
          ].map((item) => (
            <View
              key={item.title}
              className="flex-row items-center justify-between rounded-[14px] bg-[#F2F4F8] px-3.5 py-3 dark:bg-[#1D2333]"
            >
              <View className="flex-1 pr-3">
                <Text className="text-[14px] font-bold text-[#141822] dark:text-slate-50">
                  {item.title}
                </Text>
                <Text className="text-[12px] text-[#575F70] dark:text-slate-400">
                  {item.body}
                </Text>
              </View>
              <Switch
                value={item.value}
                onValueChange={item.onChange}
                trackColor={{ false: '#CBD5E1', true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          ))}
        </View>
      ) : null}
    </SheetModal>
  );
}
