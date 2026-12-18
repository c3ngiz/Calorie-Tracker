import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { IconCamera, IconDownload, IconRefresh, IconUpload } from '@/components/Icons';
import { useColorScheme } from 'nativewind';
import React from 'react';
import { Alert, Pressable, Switch, Text, View } from 'react-native';

import { SegmentedControl, type SegmentedOption } from '@/components/SegmentedControl';
import { SheetModal } from '@/components/SheetModal';
import { StyledInput } from '@/components/StyledInput';
import { getThemeColors } from '@/constants/theme';
import type { ThemePreference, UnitSystem } from '@/types/models';
import { getWaterUnitLabel } from '@/utils/units';

const DEFAULT_AVATAR = require('../../assets/images/default-avatar.png');

export type ActiveSheet = 'profile' | 'goals' | 'units' | 'reminders' | 'backup' | null;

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

const UNIT_SYSTEM_OPTIONS: ReadonlyArray<SegmentedOption<UnitSystem>> = [
  { value: 'metric', label: 'Metric (kg, ml)' },
  { value: 'imperial', label: 'Imperial (lb, fl oz)' },
];

interface MoreSheetsProps {
  activeSheet: ActiveSheet;
  onClose: () => void;
  firstNameText: string;
  lastNameText: string;
  avatarUri: string | null;
  onChangeFirstName: (text: string) => void;
  onChangeLastName: (text: string) => void;
  onChangeAvatarUri: (uri: string | null) => void;
  themePref: ThemePreference;
  onSelectTheme: (pref: ThemePreference) => void;
  unitSystem: UnitSystem;
  onSelectUnitSystem: (unit: UnitSystem) => void;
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
  backupJsonText: string;
  onChangeBackupJson: (text: string) => void;
  backupError: string | null;
  onRestoreBackup: () => void;
  onExportData: () => void;
  onResetAllData: () => void;
}

const SHEET_META: Record<
  Exclude<ActiveSheet, null>,
  { title: string; keyboardAvoiding?: boolean; scrollable?: boolean }
> = {
  profile: { title: 'On-device profile', keyboardAvoiding: true, scrollable: true },
  goals: { title: 'Daily goals', keyboardAvoiding: true, scrollable: true },
  units: { title: 'Units & appearance' },
  reminders: { title: 'Reminders' },
  backup: { title: 'Backup & reset', keyboardAvoiding: true, scrollable: true },
};

/**
 * Settings modal sheets (Profile, Daily goals, Units & appearance, Reminders, Backup & reset) wrapped in SheetModal.
 */
export function MoreSheets({
  activeSheet,
  onClose,
  firstNameText,
  lastNameText,
  avatarUri,
  onChangeFirstName,
  onChangeLastName,
  onChangeAvatarUri,
  themePref,
  onSelectTheme,
  unitSystem,
  onSelectUnitSystem,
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
  backupJsonText,
  onChangeBackupJson,
  backupError,
  onRestoreBackup,
  onExportData,
  onResetAllData,
}: MoreSheetsProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const meta = activeSheet ? SHEET_META[activeSheet] : undefined;
  const subtitle =
    activeSheet === 'goals' ? `Macros sum: ${macroCaloriesEstimate} kcal` : undefined;

  const waterUnit = getWaterUnitLabel(unitSystem);
  const unitRows = [
    { label: 'Energy', value: 'Kilocalories (kcal)' },
    {
      label: 'Body weight',
      value: unitSystem === 'imperial' ? 'Pounds (lb)' : 'Kilograms (kg)',
    },
    {
      label: 'Water & food',
      value:
        unitSystem === 'imperial'
          ? 'Fluid oz (fl oz) · Grams (g)'
          : 'Milliliters (ml) · Grams (g)',
    },
  ] as const;

  const handlePickAvatar = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Photo permission needed',
          'Please allow photo library access in your device settings to choose a profile photo.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (!result.canceled && result.assets[0]?.uri) {
        onChangeAvatarUri(result.assets[0].uri);
      }
    } catch {
      Alert.alert('Photo picker unavailable', 'Could not open your photo library on this device.');
    }
  };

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
          <View className="flex-row items-center gap-3 rounded-[14px] bg-[#F2F4F8] p-3 dark:bg-[#373D4B]">
            <Image
              source={avatarUri ? { uri: avatarUri } : DEFAULT_AVATAR}
              className="h-14 w-14 rounded-full bg-[#EAF0FF] dark:bg-[#3B4368]"
              contentFit="cover"
            />
            <View className="flex-1 gap-1.5">
              <Text className="text-[12px] font-semibold text-[#575F70] dark:text-[#B6C2D7]">
                Profile photo
              </Text>
              <View className="flex-row items-center gap-2">
                <Pressable
                  onPress={handlePickAvatar}
                  className="flex-row items-center gap-1.5 rounded-[10px] bg-[#EAF0FF] px-3 py-1.5 active:opacity-80 dark:bg-[#3B4368]"
                >
                  <IconCamera size={14} color={colors.primaryAccent} strokeWidth={1.8} />
                  <Text className="text-[12px] font-bold text-[#2954E8] dark:text-[#ADB9FF]">
                    Choose photo
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => onChangeAvatarUri(null)}
                  disabled={!avatarUri}
                  style={{ opacity: avatarUri ? 1 : 0.45 }}
                  className="flex-row items-center gap-1 rounded-[10px] bg-white px-2.5 py-1.5 active:opacity-80 dark:bg-[#2C313C]"
                >
                  <IconRefresh size={13} color={colors.textSecondary} strokeWidth={1.8} />
                  <Text className="text-[12px] font-semibold text-[#575F70] dark:text-[#B6C2D7]">
                    Reset
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>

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
            <Text className="text-[13px] font-semibold text-[#141822] dark:text-[#F2F5FC]">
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
            className="h-[48px] items-center justify-center rounded-[14px] bg-[#2954E8] active:opacity-90 dark:bg-[#5969C7]"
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
            suffix={waterUnit}
            tabular
          />

          {targetError ? (
            <Text className="text-[12px] font-medium text-rose-600 dark:text-rose-400">
              {targetError}
            </Text>
          ) : null}

          <Pressable
            onPress={onSaveGoals}
            className="mt-1 h-[48px] items-center justify-center rounded-[14px] bg-[#2954E8] active:opacity-90 dark:bg-[#5969C7]"
          >
            <Text className="text-[14px] font-bold text-white">Save goals</Text>
          </Pressable>
        </View>
      ) : null}

      {activeSheet === 'units' ? (
        <View className="gap-3.5">
          <View className="gap-1.5">
            <Text className="text-[13px] font-semibold text-[#141822] dark:text-[#F2F5FC]">
              Measurement system
            </Text>
            <SegmentedControl
              options={UNIT_SYSTEM_OPTIONS}
              value={unitSystem}
              onChange={onSelectUnitSystem}
              variant="track"
            />
          </View>

          <View className="gap-2 rounded-[14px] bg-[#F2F4F8] p-3.5 dark:bg-[#373D4B]">
            {unitRows.map((row) => (
              <View key={row.label} className="flex-row justify-between gap-3">
                <Text className="text-[13px] font-medium text-[#575F70] dark:text-[#B6C2D7]">
                  {row.label}
                </Text>
                <Text className="text-[13px] font-bold text-[#141822] dark:text-[#F2F5FC]">
                  {row.value}
                </Text>
              </View>
            ))}
          </View>

          <View className="gap-1.5">
            <Text className="text-[13px] font-semibold text-[#141822] dark:text-[#F2F5FC]">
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
              className="flex-row items-center justify-between rounded-[14px] bg-[#F2F4F8] px-3.5 py-3 dark:bg-[#373D4B]"
            >
              <View className="flex-1 pr-3">
                <Text className="text-[14px] font-bold text-[#141822] dark:text-[#F2F5FC]">
                  {item.title}
                </Text>
                <Text className="text-[12px] text-[#575F70] dark:text-[#B6C2D7]">
                  {item.body}
                </Text>
              </View>
              <Switch
                value={item.value}
                onValueChange={item.onChange}
                trackColor={{
                  false: colorScheme === 'dark' ? '#606A80' : '#CBD5E1',
                  true: colors.primary,
                }}
                thumbColor="#FFFFFF"
              />
            </View>
          ))}
        </View>
      ) : null}

      {activeSheet === 'backup' ? (
        <View className="gap-3 pb-1">
          <Text className="text-[13px] leading-[18px] text-[#575F70] dark:text-[#B6C2D7]">
            Paste an exported JSON snapshot to restore your foods, diary, weight, water, and goals.
          </Text>

          <StyledInput
            variant="filled"
            label="Backup JSON"
            value={backupJsonText}
            onChangeText={onChangeBackupJson}
            placeholder='Paste exported JSON here (e.g. {"foods": ...})'
            multiline
            numberOfLines={5}
            textAlignVertical="top"
            className="min-h-[112px] text-[13px]"
          />

          {backupError ? (
            <Text className="text-[12px] font-medium text-rose-600 dark:text-rose-400">
              {backupError}
            </Text>
          ) : null}

          <Pressable
            onPress={onRestoreBackup}
            className="h-[48px] flex-row items-center justify-center gap-2 rounded-[14px] bg-[#2954E8] active:opacity-90 dark:bg-[#5969C7]"
          >
            <IconUpload size={17} color="#FFFFFF" strokeWidth={2} />
            <Text className="text-[14px] font-bold text-white">Restore backup</Text>
          </Pressable>

          <View className="flex-row gap-2.5">
            <Pressable
              onPress={onExportData}
              className="h-[44px] flex-1 flex-row items-center justify-center gap-1.5 rounded-[14px] bg-[#EAF0FF] active:opacity-85 dark:bg-[#3B4368]"
            >
              <IconDownload size={16} color={colors.primaryAccent} strokeWidth={1.8} />
              <Text className="text-[13px] font-bold text-[#2954E8] dark:text-[#ADB9FF]">
                Export JSON
              </Text>
            </Pressable>

            <Pressable
              onPress={onResetAllData}
              className="h-[44px] flex-1 flex-row items-center justify-center gap-1.5 rounded-[14px] border border-rose-200 bg-rose-50 active:opacity-85 dark:border-rose-500/30 dark:bg-rose-950/40"
            >
              <IconRefresh size={15} color={colors.danger} strokeWidth={1.8} />
              <Text className="text-[13px] font-bold text-rose-600 dark:text-rose-400">
                Reset all data
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </SheetModal>
  );
}
