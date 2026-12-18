import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  IconAdjustmentsHorizontal,
  IconBell,
  IconChevronRight,
  IconDownload,
  IconFileText,
  IconShieldCheck,
  IconTarget,
} from '@/components/Icons';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Share, Text, View } from 'react-native';

import { MoreSheets, type ActiveSheet, type GoalFormValues } from '@/components/MoreSheets';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { UI_CLASSES, getCardShadowStyle, getThemeColors } from '@/constants/theme';
import { exportTrackingSnapshot, getUserGoals, updateUserGoals } from '@/db/progressQueries';
import type { ThemePreference, UserGoals } from '@/types/models';
import { calculateCalories, parseNumericInput } from '@/utils/macros';

const DEFAULT_AVATAR = require('../../../assets/images/default-avatar.png');

interface SettingsRowProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onPress: () => void;
}

function SettingsRow({ icon, title, subtitle, onPress }: SettingsRowProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-2.5 px-3 py-3 active:bg-[#F2F4F8] dark:active:bg-[#1D2333]"
    >
      <View className="h-[34px] w-[34px] items-center justify-center rounded-[13px] bg-[#EAF0FF] dark:bg-[#2954E8]/20">
        {icon}
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="text-[13px] font-bold text-[#141822] dark:text-slate-50">{title}</Text>
        <Text className="text-[11px] font-medium text-[#575F70] dark:text-slate-400">
          {subtitle}
        </Text>
      </View>
      <IconChevronRight size={15} color={colors.textSecondary} strokeWidth={1.8} />
    </Pressable>
  );
}

export default function MoreScreen() {
  const router = useRouter();
  const { colorScheme, setColorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const [goals, setGoals] = useState<UserGoals | null>(null);
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);

  const [firstNameText, setFirstNameText] = useState('Alex');
  const [lastNameText, setLastNameText] = useState('Morgan');
  const [themePref, setThemePref] = useState<ThemePreference>('system');
  const [profileError, setProfileError] = useState<string | null>(null);

  const [goalValues, setGoalValues] = useState<GoalFormValues>({
    calorieText: '2000',
    carbsText: '250',
    proteinText: '160',
    fatText: '65',
    waterText: '2000',
  });
  const [targetError, setTargetError] = useState<string | null>(null);

  const [mealReminders, setMealReminders] = useState(true);
  const [weightReminders, setWeightReminders] = useState(true);

  const loadGoals = useCallback(() => {
    const loaded = getUserGoals();
    setGoals(loaded);
    setFirstNameText(loaded.first_name);
    setLastNameText(loaded.last_name);
    setThemePref(loaded.theme_preference);
    setGoalValues({
      calorieText: String(loaded.calorie_target),
      carbsText: String(loaded.carbs_target),
      proteinText: String(loaded.protein_target),
      fatText: String(loaded.fat_target),
      waterText: String(loaded.water_target_ml),
    });
    setMealReminders(loaded.meal_reminders_enabled === 1);
    setWeightReminders(loaded.weight_reminders_enabled === 1);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadGoals();
    }, [loadGoals])
  );

  const handleSelectTheme = (pref: ThemePreference) => {
    setThemePref(pref);
    setColorScheme(pref);
    updateUserGoals({ theme_preference: pref });
    loadGoals();
  };

  const handleSaveProfile = () => {
    const first = firstNameText.trim();
    const last = lastNameText.trim();
    if (!first || !last) {
      setProfileError('Enter both first and last name.');
      return;
    }
    setProfileError(null);
    updateUserGoals({ first_name: first, last_name: last });
    loadGoals();
    setActiveSheet(null);
  };

  const handleSaveGoals = () => {
    const cal = parseNumericInput(goalValues.calorieText);
    const carbs = parseNumericInput(goalValues.carbsText);
    const protein = parseNumericInput(goalValues.proteinText);
    const fat = parseNumericInput(goalValues.fatText);
    const water = parseNumericInput(goalValues.waterText);

    if (
      cal === null ||
      carbs === null ||
      protein === null ||
      fat === null ||
      water === null ||
      cal <= 0 ||
      carbs < 0 ||
      protein < 0 ||
      fat < 0 ||
      water <= 0
    ) {
      setTargetError('Enter valid positive numbers for daily goals.');
      return;
    }

    setTargetError(null);
    updateUserGoals({
      calorie_target: Math.round(cal),
      carbs_target: Math.round(carbs),
      protein_target: Math.round(protein),
      fat_target: Math.round(fat),
      water_target_ml: Math.round(water),
    });
    loadGoals();
    setActiveSheet(null);
  };

  const handleToggleMealReminders = (value: boolean) => {
    setMealReminders(value);
    updateUserGoals({ meal_reminders_enabled: value ? 1 : 0 });
  };

  const handleToggleWeightReminders = (value: boolean) => {
    setWeightReminders(value);
    updateUserGoals({ weight_reminders_enabled: value ? 1 : 0 });
  };

  const handleExportData = async () => {
    try {
      const payload = exportTrackingSnapshot();
      await Share.share({
        title: 'Calorie Tracker Export',
        message: payload,
      });
    } catch {
      Alert.alert('Export unavailable', 'Could not open the system share sheet on this device.');
    }
  };

  const macroCaloriesEstimate = Math.round(
    calculateCalories(
      parseNumericInput(goalValues.carbsText) ?? 0,
      parseNumericInput(goalValues.proteinText) ?? 0,
      parseNumericInput(goalValues.fatText) ?? 0
    )
  );

  const firstName = goals?.first_name ?? 'Alex';
  const lastName = goals?.last_name ?? 'Morgan';

  const trackingRows: SettingsRowProps[] = [
    {
      icon: <IconFileText size={17} color={colors.primary} strokeWidth={1.8} />,
      title: 'Food & recipes',
      subtitle: 'Manage your reusable foods and recipes',
      onPress: () => router.push('/(tabs)/food-library'),
    },
    {
      icon: <IconTarget size={17} color={colors.primary} strokeWidth={1.8} />,
      title: 'Daily goals',
      subtitle: 'Calories, macros and water',
      onPress: () => {
        setTargetError(null);
        setActiveSheet('goals');
      },
    },
    {
      icon: <IconAdjustmentsHorizontal size={17} color={colors.primary} strokeWidth={1.8} />,
      title: 'Units',
      subtitle: 'Kilograms and milliliters',
      onPress: () => setActiveSheet('units'),
    },
  ];

  const appRows: SettingsRowProps[] = [
    {
      icon: <IconBell size={17} color={colors.primary} strokeWidth={1.8} />,
      title: 'Reminders',
      subtitle: 'Meal logging and weigh-ins',
      onPress: () => setActiveSheet('reminders'),
    },
    {
      icon: <IconDownload size={17} color={colors.primary} strokeWidth={1.8} />,
      title: 'Export data',
      subtitle: 'Save a copy of your tracking history',
      onPress: handleExportData,
    },
  ];

  return (
    <ScreenWrapper>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 justify-between gap-4 px-5 pt-3 pb-4">
          <View className="gap-3.5">
            <View className="gap-1">
              <Text className="text-[35px] leading-[40px] font-bold tracking-tight text-[#141822] dark:text-slate-50">
                More
              </Text>
              <Text className="text-[14px] font-medium text-[#575F70] dark:text-slate-400">
                Manage your library and tracking preferences.
              </Text>
            </View>

            <Pressable
              onPress={() => {
                setProfileError(null);
                setActiveSheet('profile');
              }}
              style={getCardShadowStyle(colorScheme)}
              className={`flex-row items-center gap-3 rounded-[17px] p-3 active:opacity-85 ${UI_CLASSES.card}`}
            >
              <Image
                source={goals?.avatar_uri ? { uri: goals.avatar_uri } : DEFAULT_AVATAR}
                className="h-11 w-11 rounded-full bg-[#EAF0FF]"
                contentFit="cover"
              />
              <View className="flex-1 gap-0.5">
                <Text
                  className="text-[16px] font-bold text-[#141822] dark:text-slate-50"
                  numberOfLines={1}
                >
                  {firstName} {lastName}
                </Text>
                <Text className="text-[12px] font-medium text-[#575F70] dark:text-slate-400">
                  On-device profile
                </Text>
              </View>
              <IconShieldCheck size={20} color={colors.primary} strokeWidth={1.8} />
            </Pressable>
          </View>

          <View className="gap-2.5">
            <Text className="text-[22px] font-bold tracking-tight text-[#141822] dark:text-slate-50">
              Tracking
            </Text>

            <View
              style={getCardShadowStyle(colorScheme)}
              className={`overflow-hidden rounded-[16px] ${UI_CLASSES.card}`}
            >
              {trackingRows.map((row, idx) => (
                <View key={row.title}>
                  {idx > 0 ? <View className="h-[1px] bg-[#E8EBF2] dark:bg-[#252D40]" /> : null}
                  <SettingsRow {...row} />
                </View>
              ))}
            </View>
          </View>

          <View className="gap-2.5">
            <Text className="text-[22px] font-bold tracking-tight text-[#141822] dark:text-slate-50">
              App
            </Text>

            <View
              style={getCardShadowStyle(colorScheme)}
              className={`overflow-hidden rounded-[16px] ${UI_CLASSES.card}`}
            >
              {appRows.map((row, idx) => (
                <View key={row.title}>
                  {idx > 0 ? <View className="h-[1px] bg-[#E8EBF2] dark:bg-[#252D40]" /> : null}
                  <SettingsRow {...row} />
                </View>
              ))}
            </View>
          </View>

          <View className="flex-row items-center gap-2.5 rounded-[16px] bg-[#EAF0FF] p-3 dark:bg-[#2954E8]/20">
            <View className="h-[34px] w-[34px] items-center justify-center rounded-[13px] bg-white dark:bg-[#141824]">
              <IconShieldCheck size={18} color={colors.primary} strokeWidth={1.8} />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-[13px] font-bold text-[#141822] dark:text-slate-50">
                Your data stays on this device
              </Text>
              <Text className="text-[11px] font-medium text-[#575F70] dark:text-slate-300">
                No account or connection required.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <MoreSheets
        activeSheet={activeSheet}
        onClose={() => setActiveSheet(null)}
        firstNameText={firstNameText}
        lastNameText={lastNameText}
        onChangeFirstName={(t) => {
          setFirstNameText(t);
          setProfileError(null);
        }}
        onChangeLastName={(t) => {
          setLastNameText(t);
          setProfileError(null);
        }}
        themePref={themePref}
        onSelectTheme={handleSelectTheme}
        profileError={profileError}
        onSaveProfile={handleSaveProfile}
        goalValues={goalValues}
        onChangeGoalValue={(field, value) => {
          setGoalValues((prev) => ({ ...prev, [field]: value }));
          setTargetError(null);
        }}
        macroCaloriesEstimate={macroCaloriesEstimate}
        targetError={targetError}
        onSaveGoals={handleSaveGoals}
        mealReminders={mealReminders}
        weightReminders={weightReminders}
        onToggleMealReminders={handleToggleMealReminders}
        onToggleWeightReminders={handleToggleWeightReminders}
      />
    </ScreenWrapper>
  );
}
