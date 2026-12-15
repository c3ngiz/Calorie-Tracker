import { useFocusEffect, useRouter } from 'expo-router';
import { ChevronDown, ChevronUp, Plus, Search, Trash2 } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { FormContainer } from '@/components/FormContainer';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { StyledInput } from '@/components/StyledInput';
import { UI_CLASSES, getThemeColors } from '@/constants/theme';
import { deleteFood, getAllFoods, getRecipeDetails } from '@/db/foodQueries';
import { getUserGoals, updateUserGoals } from '@/db/progressQueries';
import type { Food, RecipeIngredientWithFood, ThemePreference } from '@/types/models';
import { calculateCalories, parseNumericInput } from '@/utils/macros';

const THEME_OPTIONS: ReadonlyArray<{ value: ThemePreference; label: string }> = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function MoreScreen() {
  const router = useRouter();
  const { colorScheme, setColorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const [themePref, setThemePref] = useState<ThemePreference>('system');
  const [firstNameText, setFirstNameText] = useState('Alex');
  const [lastNameText, setLastNameText] = useState('Morgan');
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [calorieText, setCalorieText] = useState('2200');
  const [carbsText, setCarbsText] = useState('250');
  const [proteinText, setProteinText] = useState('160');
  const [fatText, setFatText] = useState('65');
  const [waterText, setWaterText] = useState('2500');
  const [targetsSaved, setTargetsSaved] = useState(false);
  const [targetError, setTargetError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [foods, setFoods] = useState<Food[]>([]);
  const [expandedRecipeId, setExpandedRecipeId] = useState<number | null>(null);
  const [recipeDetails, setRecipeDetails] = useState<RecipeIngredientWithFood[]>([]);

  const loadGoals = useCallback(() => {
    const goals = getUserGoals();
    setThemePref(goals.theme_preference);
    setFirstNameText(goals.first_name);
    setLastNameText(goals.last_name);
    setCalorieText(String(goals.calorie_target));
    setCarbsText(String(goals.carbs_target));
    setProteinText(String(goals.protein_target));
    setFatText(String(goals.fat_target));
    setWaterText(String(goals.water_target_ml));
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadGoals();
    }, [loadGoals])
  );

  useFocusEffect(
    useCallback(() => {
      setFoods(getAllFoods(searchQuery));
    }, [searchQuery])
  );

  const handleSelectTheme = (pref: ThemePreference) => {
    setThemePref(pref);
    setColorScheme(pref);
    updateUserGoals({ theme_preference: pref });
  };

  const handleSaveProfile = () => {
    const first = firstNameText.trim();
    const last = lastNameText.trim();
    if (!first || !last) {
      setProfileError('Enter both first and last name.');
      return;
    }

    setProfileError(null);
    updateUserGoals({
      first_name: first,
      last_name: last,
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 1800);
  };

  const handleSaveTargets = () => {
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
      setTargetError('Enter valid positive numbers for daily targets.');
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
    setTargetsSaved(true);
    setTimeout(() => setTargetsSaved(false), 1800);
  };

  const handleToggleRecipeDetails = (food: Food) => {
    if (food.is_recipe !== 1) {
      return;
    }
    if (expandedRecipeId === food.id) {
      setExpandedRecipeId(null);
      setRecipeDetails([]);
      return;
    }
    setExpandedRecipeId(food.id);
    setRecipeDetails(getRecipeDetails(food.id));
  };

  const handleDeleteFood = (food: Food) => {
    const kind = food.is_recipe === 1 ? 'recipe' : 'food';
    Alert.alert(
      `Delete ${food.name}?`,
      `This will also remove diary entries using this ${kind}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const result = deleteFood(food.id);
            if (!result.deleted) {
              Alert.alert('Cannot Delete', result.reason ?? 'Item is currently in use.');
              return;
            }
            if (expandedRecipeId === food.id) {
              setExpandedRecipeId(null);
              setRecipeDetails([]);
            }
            setFoods(getAllFoods(searchQuery));
          },
        },
      ]
    );
  };

  const macroCaloriesEstimate = Math.round(
    calculateCalories(
      parseNumericInput(carbsText) ?? 0,
      parseNumericInput(proteinText) ?? 0,
      parseNumericInput(fatText) ?? 0
    )
  );

  return (
    <ScreenWrapper>
      <FormContainer contentClassName="px-4 pt-4 pb-10 gap-4">
        <View className="pt-1">
          <Text className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            More
          </Text>
          <Text className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
            Profile, appearance, targets, and food library
          </Text>
        </View>

        <View className={`gap-3 p-4 ${UI_CLASSES.card}`}>
          <Text className="text-[15px] font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Profile
          </Text>

          <View className="flex-row gap-3">
            <StyledInput
              label="First Name"
              value={firstNameText}
              onChangeText={(text) => {
                setFirstNameText(text);
                setProfileError(null);
              }}
              placeholder="Alex"
              containerClassName="flex-1"
            />
            <StyledInput
              label="Last Name"
              value={lastNameText}
              onChangeText={(text) => {
                setLastNameText(text);
                setProfileError(null);
              }}
              placeholder="Morgan"
              containerClassName="flex-1"
            />
          </View>

          {profileError ? (
            <Text className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {profileError}
            </Text>
          ) : null}

          <Pressable
            onPress={handleSaveProfile}
            className="items-center rounded-xl bg-zinc-900 py-2.5 active:opacity-90 dark:bg-zinc-100"
          >
            <Text className="text-sm font-semibold text-white dark:text-zinc-950">
              {profileSaved ? 'Profile Saved' : 'Save Profile'}
            </Text>
          </Pressable>
        </View>

        <View className={`p-4 ${UI_CLASSES.card}`}>
          <Text className="text-[15px] font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Appearance
          </Text>
          <View className="mt-3 flex-row rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
            {THEME_OPTIONS.map((option) => {
              const active = themePref === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => handleSelectTheme(option.value)}
                  className={`flex-1 items-center rounded-lg py-2 ${
                    active ? 'bg-white dark:bg-zinc-900' : ''
                  }`}
                >
                  <Text
                    className={`text-sm font-semibold ${
                      active
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className={`gap-3 p-4 ${UI_CLASSES.card}`}>
          <View className="flex-row items-center justify-between">
            <Text className="text-[15px] font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              Daily Targets
            </Text>
            <Text className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
              Macros sum: {macroCaloriesEstimate} kcal
            </Text>
          </View>

          <View className="flex-row gap-3">
            <StyledInput
              label="Calories (kcal)"
              value={calorieText}
              onChangeText={(text) => {
                setCalorieText(text);
                setTargetError(null);
              }}
              keyboardType="number-pad"
              tabular
              containerClassName="flex-1"
            />
            <StyledInput
              label="Carbs (g)"
              labelClassName="text-sky-600 dark:text-sky-400"
              value={carbsText}
              onChangeText={(text) => {
                setCarbsText(text);
                setTargetError(null);
              }}
              keyboardType="number-pad"
              tabular
              containerClassName="flex-1"
            />
          </View>

          <View className="flex-row gap-3">
            <StyledInput
              label="Protein (g)"
              labelClassName="text-violet-600 dark:text-violet-400"
              value={proteinText}
              onChangeText={(text) => {
                setProteinText(text);
                setTargetError(null);
              }}
              keyboardType="number-pad"
              tabular
              containerClassName="flex-1"
            />
            <StyledInput
              label="Fat (g)"
              labelClassName="text-amber-600 dark:text-amber-400"
              value={fatText}
              onChangeText={(text) => {
                setFatText(text);
                setTargetError(null);
              }}
              keyboardType="number-pad"
              tabular
              containerClassName="flex-1"
            />
          </View>

          <StyledInput
            label="Water Target (ml)"
            labelClassName="text-blue-800 dark:text-blue-400"
            value={waterText}
            onChangeText={(text) => {
              setWaterText(text);
              setTargetError(null);
            }}
            keyboardType="number-pad"
            suffix="ml"
            tabular
          />

          {targetError ? (
            <Text className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {targetError}
            </Text>
          ) : null}

          <Pressable
            onPress={handleSaveTargets}
            className="items-center rounded-xl bg-emerald-600 py-3 active:opacity-90 dark:bg-emerald-500"
          >
            <Text className="text-sm font-semibold text-white dark:text-zinc-950">
              {targetsSaved ? 'Targets Saved' : 'Save Targets'}
            </Text>
          </Pressable>
        </View>

        <View className={`gap-3 p-4 ${UI_CLASSES.card}`}>
          <View className="flex-row items-center justify-between">
            <Text className="text-[15px] font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              Food & Recipe Library
            </Text>
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => router.push('/modals/create-food')}
                className="flex-row items-center gap-1 rounded-full bg-emerald-500/10 px-3 py-1.5 dark:bg-emerald-500/15"
              >
                <Plus size={14} color={colors.emerald} />
                <Text className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Food
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/modals/create-recipe')}
                className="flex-row items-center gap-1 rounded-full bg-emerald-500/10 px-3 py-1.5 dark:bg-emerald-500/15"
              >
                <Plus size={14} color={colors.emerald} />
                <Text className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Recipe
                </Text>
              </Pressable>
            </View>
          </View>

          <StyledInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search foods and recipes..."
            leadingIcon={<Search size={16} color={colors.textSecondary} />}
            className="text-sm font-normal"
          />

          {foods.length === 0 ? (
            <Text className="py-4 text-center text-sm text-zinc-500 dark:text-zinc-400">
              {searchQuery.trim()
                ? 'No matching foods or recipes.'
                : 'Your library is empty. Create a food or recipe to get started.'}
            </Text>
          ) : (
            <View className="gap-2">
              {foods.map((food) => {
                const isRecipe = food.is_recipe === 1;
                const isExpanded = expandedRecipeId === food.id;
                const kcalPer100 = Math.round(
                  calculateCalories(food.carbs_per_100g, food.protein_per_100g, food.fat_per_100g)
                );

                return (
                  <View
                    key={food.id}
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-950"
                  >
                    <View className="flex-row items-center justify-between gap-2">
                      <Pressable
                        onPress={() => handleToggleRecipeDetails(food)}
                        className="flex-1"
                        disabled={!isRecipe}
                      >
                        <View className="flex-row items-center gap-2">
                          <Text
                            className="shrink text-sm font-semibold text-zinc-900 dark:text-zinc-50"
                            numberOfLines={1}
                          >
                            {food.name}
                          </Text>
                          <View
                            className={`rounded-full px-2 py-0.5 ${
                              isRecipe
                                ? 'bg-emerald-500/10 dark:bg-emerald-500/15'
                                : 'bg-zinc-200 dark:bg-zinc-800'
                            }`}
                          >
                            <Text
                              className={`text-[11px] font-semibold ${
                                isRecipe
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-zinc-600 dark:text-zinc-400'
                              }`}
                            >
                              {isRecipe ? 'Recipe' : 'Food'}
                            </Text>
                          </View>
                          {isRecipe ? (
                            isExpanded ? (
                              <ChevronUp size={14} color={colors.textSecondary} />
                            ) : (
                              <ChevronDown size={14} color={colors.textSecondary} />
                            )
                          ) : null}
                        </View>
                        <Text className="mt-1 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                          {kcalPer100} kcal/100g · C {food.carbs_per_100g}g · P{' '}
                          {food.protein_per_100g}g · F {food.fat_per_100g}g
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => handleDeleteFood(food)}
                        hitSlop={10}
                        accessibilityLabel={`Delete ${food.name}`}
                        className="p-1.5"
                      >
                        <Trash2 size={16} color={colors.danger} />
                      </Pressable>
                    </View>

                    {isRecipe && isExpanded ? (
                      <View className="mt-2.5 border-t border-zinc-200 pt-2 dark:border-zinc-800">
                        <Text className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          Ingredients
                        </Text>
                        {recipeDetails.map((ing) => (
                          <Text
                            key={ing.id}
                            className="text-xs text-zinc-600 tabular-nums dark:text-zinc-400"
                          >
                            • {ing.ingredient_name}: {ing.grams}g
                          </Text>
                        ))}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </FormContainer>
    </ScreenWrapper>
  );
}
