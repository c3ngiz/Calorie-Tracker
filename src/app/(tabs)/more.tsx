import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  Bell,
  ChevronRight,
  Download,
  FileText,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  X,
} from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Share, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FormContainer } from '@/components/FormContainer';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { StyledInput } from '@/components/StyledInput';
import { UI_CLASSES, getCardShadowStyle, getThemeColors } from '@/constants/theme';
import { Z_CLASS, getLayerStyle } from '@/constants/zIndex';
import { exportTrackingSnapshot, getUserGoals, updateUserGoals } from '@/db/progressQueries';
import type { ThemePreference, UserGoals } from '@/types/models';
import { calculateCalories, parseNumericInput } from '@/utils/macros';

const DEFAULT_AVATAR = require('../../../assets/images/default-avatar.png');

const THEME_OPTIONS: ReadonlyArray<{ value: ThemePreference; label: string }> = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

type ActiveSheet = 'profile' | 'goals' | 'units' | 'reminders' | null;

export default function MoreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colorScheme, setColorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const [goals, setGoals] = useState<UserGoals | null>(null);
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);

  const [firstNameText, setFirstNameText] = useState('Alex');
  const [lastNameText, setLastNameText] = useState('Morgan');
  const [themePref, setThemePref] = useState<ThemePreference>('system');
  const [profileError, setProfileError] = useState<string | null>(null);

  const [calorieText, setCalorieText] = useState('2000');
  const [carbsText, setCarbsText] = useState('250');
  const [proteinText, setProteinText] = useState('160');
  const [fatText, setFatText] = useState('65');
  const [waterText, setWaterText] = useState('2000');
  const [targetError, setTargetError] = useState<string | null>(null);

  const [mealReminders, setMealReminders] = useState(true);
  const [weightReminders, setWeightReminders] = useState(true);

  const loadGoals = useCallback(() => {
    const loaded = getUserGoals();
    setGoals(loaded);
    setFirstNameText(loaded.first_name);
    setLastNameText(loaded.last_name);
    setThemePref(loaded.theme_preference);
    setCalorieText(String(loaded.calorie_target));
    setCarbsText(String(loaded.carbs_target));
    setProteinText(String(loaded.protein_target));
    setFatText(String(loaded.fat_target));
    setWaterText(String(loaded.water_target_ml));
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
    const cal = parseNumericInput(calorieText);
    const carbs = parseNumericInput(carbsText);
    const protein = parseNumericInput(proteinText);
    const fat = parseNumericInput(fatText);
    const water = parseNumericInput(waterText);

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
      parseNumericInput(carbsText) ?? 0,
      parseNumericInput(proteinText) ?? 0,
      parseNumericInput(fatText) ?? 0
    )
  );

  const firstName = goals?.first_name ?? 'Alex';
  const lastName = goals?.last_name ?? 'Morgan';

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
              <ShieldCheck size={20} color={colors.primary} />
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
              <Pressable
                onPress={() => router.push('/(tabs)/food-library')}
                className="flex-row items-center gap-2.5 px-3 py-3 active:bg-[#F2F4F8] dark:active:bg-[#1D2333]"
              >
                <View className="h-[34px] w-[34px] items-center justify-center rounded-[13px] bg-[#EAF0FF] dark:bg-[#2954E8]/20">
                  <FileText size={17} color={colors.primary} />
                </View>
                <View className="flex-1 gap-0.5">
                  <Text className="text-[13px] font-bold text-[#141822] dark:text-slate-50">
                    Food &amp; recipes
                  </Text>
                  <Text className="text-[11px] font-medium text-[#575F70] dark:text-slate-400">
                    Manage your reusable foods and recipes
                  </Text>
                </View>
                <ChevronRight size={15} color={colors.textSecondary} />
              </Pressable>

              <View className="h-[1px] bg-[#E8EBF2] dark:bg-[#252D40]" />

              <Pressable
                onPress={() => {
                  setTargetError(null);
                  setActiveSheet('goals');
                }}
                className="flex-row items-center gap-2.5 px-3 py-3 active:bg-[#F2F4F8] dark:active:bg-[#1D2333]"
              >
                <View className="h-[34px] w-[34px] items-center justify-center rounded-[13px] bg-[#EAF0FF] dark:bg-[#2954E8]/20">
                  <Target size={17} color={colors.primary} />
                </View>
                <View className="flex-1 gap-0.5">
                  <Text className="text-[13px] font-bold text-[#141822] dark:text-slate-50">
                    Daily goals
                  </Text>
                  <Text className="text-[11px] font-medium text-[#575F70] dark:text-slate-400">
                    Calories, macros and water
                  </Text>
                </View>
                <ChevronRight size={15} color={colors.textSecondary} />
              </Pressable>

              <View className="h-[1px] bg-[#E8EBF2] dark:bg-[#252D40]" />

              <Pressable
                onPress={() => setActiveSheet('units')}
                className="flex-row items-center gap-2.5 px-3 py-3 active:bg-[#F2F4F8] dark:active:bg-[#1D2333]"
              >
                <View className="h-[34px] w-[34px] items-center justify-center rounded-[13px] bg-[#EAF0FF] dark:bg-[#2954E8]/20">
                  <SlidersHorizontal size={17} color={colors.primary} />
                </View>
                <View className="flex-1 gap-0.5">
                  <Text className="text-[13px] font-bold text-[#141822] dark:text-slate-50">
                    Units
                  </Text>
                  <Text className="text-[11px] font-medium text-[#575F70] dark:text-slate-400">
                    Kilograms and milliliters
                  </Text>
                </View>
                <ChevronRight size={15} color={colors.textSecondary} />
              </Pressable>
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
              <Pressable
                onPress={() => setActiveSheet('reminders')}
                className="flex-row items-center gap-2.5 px-3 py-3 active:bg-[#F2F4F8] dark:active:bg-[#1D2333]"
              >
                <View className="h-[34px] w-[34px] items-center justify-center rounded-[13px] bg-[#EAF0FF] dark:bg-[#2954E8]/20">
                  <Bell size={17} color={colors.primary} />
                </View>
                <View className="flex-1 gap-0.5">
                  <Text className="text-[13px] font-bold text-[#141822] dark:text-slate-50">
                    Reminders
                  </Text>
                  <Text className="text-[11px] font-medium text-[#575F70] dark:text-slate-400">
                    Meal logging and weigh-ins
                  </Text>
                </View>
                <ChevronRight size={15} color={colors.textSecondary} />
              </Pressable>

              <View className="h-[1px] bg-[#E8EBF2] dark:bg-[#252D40]" />

              <Pressable
                onPress={handleExportData}
                className="flex-row items-center gap-2.5 px-3 py-3 active:bg-[#F2F4F8] dark:active:bg-[#1D2333]"
              >
                <View className="h-[34px] w-[34px] items-center justify-center rounded-[13px] bg-[#EAF0FF] dark:bg-[#2954E8]/20">
                  <Download size={17} color={colors.primary} />
                </View>
                <View className="flex-1 gap-0.5">
                  <Text className="text-[13px] font-bold text-[#141822] dark:text-slate-50">
                    Export data
                  </Text>
                  <Text className="text-[11px] font-medium text-[#575F70] dark:text-slate-400">
                    Save a copy of your tracking history
                  </Text>
                </View>
                <ChevronRight size={15} color={colors.textSecondary} />
              </Pressable>
            </View>
          </View>

          <View className="flex-row items-center gap-2.5 rounded-[16px] bg-[#EAF0FF] p-3 dark:bg-[#2954E8]/20">
            <View className="h-[34px] w-[34px] items-center justify-center rounded-[13px] bg-white dark:bg-[#141824]">
              <ShieldCheck size={18} color={colors.primary} />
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

      <Modal
        visible={activeSheet !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveSheet(null)}
      >
        <View className="flex-1 justify-end">
          <Pressable
            onPress={() => setActiveSheet(null)}
            className={`absolute inset-0 ${Z_CLASS.backdrop}`}
            style={[getLayerStyle('backdrop'), { backgroundColor: colors.backdrop }]}
          />

          <View
            className={`max-h-[85%] rounded-t-[23px] bg-white px-5 pt-3.5 dark:bg-[#141824] ${Z_CLASS.modal}`}
            style={[getLayerStyle('modal'), { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}
          >
            <View className="mb-3 items-center">
              <View className="h-1 w-8 rounded-full bg-[#C5CDDC] dark:bg-slate-600" />
            </View>

            {activeSheet === 'profile' ? (
              <View className="gap-3.5">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[22px] font-bold tracking-tight text-[#141822] dark:text-slate-50">
                    On-device profile
                  </Text>
                  <Pressable
                    onPress={() => setActiveSheet(null)}
                    className="h-9 w-9 items-center justify-center rounded-[12px] bg-[#F2F4F8] dark:bg-[#1D2333]"
                  >
                    <X size={17} color={colors.textPrimary} />
                  </Pressable>
                </View>

                <View className="flex-row gap-2.5">
                  <StyledInput
                    label="First name"
                    value={firstNameText}
                    onChangeText={(t) => {
                      setFirstNameText(t);
                      setProfileError(null);
                    }}
                    placeholder="Alex"
                    containerClassName="flex-1"
                    inputWrapperClassName="bg-[#F2F4F8] dark:bg-[#1D2333]"
                  />
                  <StyledInput
                    label="Last name"
                    value={lastNameText}
                    onChangeText={(t) => {
                      setLastNameText(t);
                      setProfileError(null);
                    }}
                    placeholder="Morgan"
                    containerClassName="flex-1"
                    inputWrapperClassName="bg-[#F2F4F8] dark:bg-[#1D2333]"
                  />
                </View>

                <View className="gap-1.5">
                  <Text className="text-[13px] font-semibold text-[#141822] dark:text-slate-100">
                    Appearance
                  </Text>
                  <View className="flex-row gap-1.5 rounded-[12px] bg-[#F2F4F8] p-1 dark:bg-[#1D2333]">
                    {THEME_OPTIONS.map((option) => {
                      const active = themePref === option.value;
                      return (
                        <Pressable
                          key={option.value}
                          onPress={() => handleSelectTheme(option.value)}
                          className={`flex-1 items-center rounded-[10px] py-2 ${
                            active ? 'bg-[#2954E8] dark:bg-[#4F75FF]' : ''
                          }`}
                        >
                          <Text
                            className={`text-[12px] font-semibold ${
                              active ? 'text-white' : 'text-[#575F70] dark:text-slate-300'
                            }`}
                          >
                            {option.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {profileError ? (
                  <Text className="text-[12px] font-medium text-rose-600 dark:text-rose-400">
                    {profileError}
                  </Text>
                ) : null}

                <Pressable
                  onPress={handleSaveProfile}
                  className="h-[48px] items-center justify-center rounded-[14px] bg-[#2954E8] active:opacity-90 dark:bg-[#4F75FF]"
                >
                  <Text className="text-[14px] font-bold text-white">Save profile</Text>
                </Pressable>
              </View>
            ) : null}

            {activeSheet === 'goals' ? (
              <FormContainer contentClassName="gap-3 pb-2">
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-[22px] font-bold tracking-tight text-[#141822] dark:text-slate-50">
                      Daily goals
                    </Text>
                    <Text className="text-[12px] font-medium text-[#575F70] tabular-nums dark:text-slate-400">
                      Macros sum: {macroCaloriesEstimate} kcal
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setActiveSheet(null)}
                    className="h-9 w-9 items-center justify-center rounded-[12px] bg-[#F2F4F8] dark:bg-[#1D2333]"
                  >
                    <X size={17} color={colors.textPrimary} />
                  </Pressable>
                </View>

                <View className="flex-row gap-2.5">
                  <StyledInput
                    label="Calories (kcal)"
                    value={calorieText}
                    onChangeText={(t) => {
                      setCalorieText(t);
                      setTargetError(null);
                    }}
                    keyboardType="number-pad"
                    tabular
                    containerClassName="flex-1"
                    inputWrapperClassName="bg-[#F2F4F8] dark:bg-[#1D2333]"
                  />
                  <StyledInput
                    label="Carbohydrates (g)"
                    value={carbsText}
                    onChangeText={(t) => {
                      setCarbsText(t);
                      setTargetError(null);
                    }}
                    keyboardType="number-pad"
                    tabular
                    containerClassName="flex-1"
                    inputWrapperClassName="bg-[#F2F4F8] dark:bg-[#1D2333]"
                  />
                </View>

                <View className="flex-row gap-2.5">
                  <StyledInput
                    label="Protein (g)"
                    value={proteinText}
                    onChangeText={(t) => {
                      setProteinText(t);
                      setTargetError(null);
                    }}
                    keyboardType="number-pad"
                    tabular
                    containerClassName="flex-1"
                    inputWrapperClassName="bg-[#F2F4F8] dark:bg-[#1D2333]"
                  />
                  <StyledInput
                    label="Fat (g)"
                    value={fatText}
                    onChangeText={(t) => {
                      setFatText(t);
                      setTargetError(null);
                    }}
                    keyboardType="number-pad"
                    tabular
                    containerClassName="flex-1"
                    inputWrapperClassName="bg-[#F2F4F8] dark:bg-[#1D2333]"
                  />
                </View>

                <StyledInput
                  label="Water target"
                  value={waterText}
                  onChangeText={(t) => {
                    setWaterText(t);
                    setTargetError(null);
                  }}
                  keyboardType="number-pad"
                  suffix="ml"
                  tabular
                  inputWrapperClassName="bg-[#F2F4F8] dark:bg-[#1D2333]"
                />

                {targetError ? (
                  <Text className="text-[12px] font-medium text-rose-600 dark:text-rose-400">
                    {targetError}
                  </Text>
                ) : null}

                <Pressable
                  onPress={handleSaveGoals}
                  className="mt-1 h-[48px] items-center justify-center rounded-[14px] bg-[#2954E8] active:opacity-90 dark:bg-[#4F75FF]"
                >
                  <Text className="text-[14px] font-bold text-white">Save goals</Text>
                </Pressable>
              </FormContainer>
            ) : null}

            {activeSheet === 'units' ? (
              <View className="gap-3.5">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[22px] font-bold tracking-tight text-[#141822] dark:text-slate-50">
                    Units &amp; appearance
                  </Text>
                  <Pressable
                    onPress={() => setActiveSheet(null)}
                    className="h-9 w-9 items-center justify-center rounded-[12px] bg-[#F2F4F8] dark:bg-[#1D2333]"
                  >
                    <X size={17} color={colors.textPrimary} />
                  </Pressable>
                </View>

                <View className="gap-2 rounded-[14px] bg-[#F2F4F8] p-3.5 dark:bg-[#1D2333]">
                  <View className="flex-row justify-between">
                    <Text className="text-[13px] font-medium text-[#575F70] dark:text-slate-400">
                      Energy
                    </Text>
                    <Text className="text-[13px] font-bold text-[#141822] dark:text-slate-50">
                      Kilocalories (kcal)
                    </Text>
                  </View>
                  <View className="flex-row justify-between">
                    <Text className="text-[13px] font-medium text-[#575F70] dark:text-slate-400">
                      Body weight
                    </Text>
                    <Text className="text-[13px] font-bold text-[#141822] dark:text-slate-50">
                      Kilograms (kg)
                    </Text>
                  </View>
                  <View className="flex-row justify-between">
                    <Text className="text-[13px] font-medium text-[#575F70] dark:text-slate-400">
                      Water &amp; food
                    </Text>
                    <Text className="text-[13px] font-bold text-[#141822] dark:text-slate-50">
                      Milliliters (ml) · Grams (g)
                    </Text>
                  </View>
                </View>

                <View className="gap-1.5">
                  <Text className="text-[13px] font-semibold text-[#141822] dark:text-slate-100">
                    Color theme
                  </Text>
                  <View className="flex-row gap-1.5 rounded-[12px] bg-[#F2F4F8] p-1 dark:bg-[#1D2333]">
                    {THEME_OPTIONS.map((option) => {
                      const active = themePref === option.value;
                      return (
                        <Pressable
                          key={option.value}
                          onPress={() => handleSelectTheme(option.value)}
                          className={`flex-1 items-center rounded-[10px] py-2 ${
                            active ? 'bg-[#2954E8] dark:bg-[#4F75FF]' : ''
                          }`}
                        >
                          <Text
                            className={`text-[12px] font-semibold ${
                              active ? 'text-white' : 'text-[#575F70] dark:text-slate-300'
                            }`}
                          >
                            {option.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </View>
            ) : null}

            {activeSheet === 'reminders' ? (
              <View className="gap-3.5">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[22px] font-bold tracking-tight text-[#141822] dark:text-slate-50">
                    Reminders
                  </Text>
                  <Pressable
                    onPress={() => setActiveSheet(null)}
                    className="h-9 w-9 items-center justify-center rounded-[12px] bg-[#F2F4F8] dark:bg-[#1D2333]"
                  >
                    <X size={17} color={colors.textPrimary} />
                  </Pressable>
                </View>

                <View className="gap-2.5">
                  <View className="flex-row items-center justify-between rounded-[14px] bg-[#F2F4F8] px-3.5 py-3 dark:bg-[#1D2333]">
                    <View className="flex-1 pr-3">
                      <Text className="text-[14px] font-bold text-[#141822] dark:text-slate-50">
                        Meal logging check-ins
                      </Text>
                      <Text className="text-[12px] text-[#575F70] dark:text-slate-400">
                        Show daily streak &amp; meal reminders in Notifications
                      </Text>
                    </View>
                    <Switch
                      value={mealReminders}
                      onValueChange={handleToggleMealReminders}
                      trackColor={{ false: '#CBD5E1', true: colors.primary }}
                      thumbColor="#FFFFFF"
                    />
                  </View>

                  <View className="flex-row items-center justify-between rounded-[14px] bg-[#F2F4F8] px-3.5 py-3 dark:bg-[#1D2333]">
                    <View className="flex-1 pr-3">
                      <Text className="text-[14px] font-bold text-[#141822] dark:text-slate-50">
                        Weight check-in prompts
                      </Text>
                      <Text className="text-[12px] text-[#575F70] dark:text-slate-400">
                        Remind you when today&apos;s weigh-in is missing
                      </Text>
                    </View>
                    <Switch
                      value={weightReminders}
                      onValueChange={handleToggleWeightReminders}
                      trackColor={{ false: '#CBD5E1', true: colors.primary }}
                      thumbColor="#FFFFFF"
                    />
                  </View>
                </View>
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}
