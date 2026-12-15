import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Check, Plus, Search, X } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { FormContainer } from '@/components/FormContainer';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { getThemeColors } from '@/constants/theme';
import { addDiaryEntry } from '@/db/diaryQueries';
import { getAllFoods } from '@/db/foodQueries';
import { MEAL_LABELS, MEAL_TYPES, type Food, type MealType } from '@/types/models';
import { getDefaultMealTypeForHour, getTodayISO } from '@/utils/date';
import {
  calculateCalories,
  calculateMacrosForPortion,
  parseNumericInput,
} from '@/utils/macros';

function isMealType(value: string | undefined): value is MealType {
  return value === 'breakfast' || value === 'lunch' || value === 'evening' || value === 'snacks';
}

export default function AddFoodModal() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string; mealType?: string }>();
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const targetDate = typeof params.date === 'string' && params.date ? params.date : getTodayISO();
  const initialMeal: MealType = isMealType(params.mealType)
    ? params.mealType
    : getDefaultMealTypeForHour();

  const [mealType, setMealType] = useState<MealType>(initialMeal);
  const [searchQuery, setSearchQuery] = useState('');
  const [foods, setFoods] = useState<Food[]>([]);
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [gramsText, setGramsText] = useState('100');
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      const loaded = getAllFoods(searchQuery);
      setFoods(loaded);
      if (selectedFood) {
        const stillExists = loaded.find((f) => f.id === selectedFood.id) ?? null;
        setSelectedFood(stillExists);
      }
    }, [searchQuery, selectedFood])
  );

  const grams = parseNumericInput(gramsText) ?? 0;

  const portionPreview = useMemo(() => {
    if (!selectedFood) {
      return { calories: 0, carbs: 0, protein: 0, fat: 0 };
    }
    return calculateMacrosForPortion(selectedFood, grams);
  }, [selectedFood, grams]);

  const handleLogFood = () => {
    if (!selectedFood) {
      setError('Select a food or recipe first.');
      return;
    }

    const parsedGrams = parseNumericInput(gramsText);
    if (parsedGrams === null || parsedGrams <= 0) {
      setError('Enter a valid portion weight greater than 0g.');
      return;
    }

    addDiaryEntry({
      date: targetDate,
      mealType,
      foodId: selectedFood.id,
      grams: parsedGrams,
    });

    router.back();
  };

  return (
    <ScreenWrapper edges={['top', 'bottom', 'left', 'right']}>
      <View className="flex-row items-center justify-between border-b border-zinc-200 bg-white px-4 py-3.5 dark:border-zinc-800 dark:bg-zinc-900">
        <View>
          <Text className="text-lg font-bold text-zinc-900 dark:text-zinc-50">Log Food</Text>
          <Text className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
            {targetDate} · {MEAL_LABELS[mealType]}
          </Text>
        </View>
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          accessibilityLabel="Close log food modal"
          className="h-9 w-9 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800"
        >
          <X size={18} color={colors.textPrimary} />
        </Pressable>
      </View>

      <FormContainer contentClassName="p-4 gap-4">
        <View className="flex-row gap-1.5 rounded-xl bg-zinc-200/70 p-1 dark:bg-zinc-900">
          {MEAL_TYPES.map((type) => {
            const active = mealType === type;
            return (
              <Pressable
                key={type}
                onPress={() => setMealType(type)}
                className={`flex-1 items-center rounded-lg py-2 ${
                  active ? 'bg-white dark:bg-zinc-800' : ''
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    active
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {MEAL_LABELS[type]}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {selectedFood ? (
          <View className="gap-3 rounded-2xl border border-emerald-600 bg-white p-4 dark:border-emerald-500 dark:bg-zinc-900">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-2">
                <Text className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Selected {selectedFood.is_recipe === 1 ? 'Recipe' : 'Food'}
                </Text>
                <Text className="mt-0.5 text-lg font-bold text-zinc-900 dark:text-zinc-50">
                  {selectedFood.name}
                </Text>
              </View>
              <Text className="text-2xl font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
                {portionPreview.calories} kcal
              </Text>
            </View>

            <View className="flex-row gap-2">
              <View className="flex-1 rounded-xl bg-zinc-100 px-3 py-2 dark:bg-zinc-800">
                <Text className="text-xs font-medium text-sky-600 dark:text-sky-400">Carbs</Text>
                <Text className="mt-0.5 text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                  {portionPreview.carbs}g
                </Text>
              </View>
              <View className="flex-1 rounded-xl bg-zinc-100 px-3 py-2 dark:bg-zinc-800">
                <Text className="text-xs font-medium text-violet-600 dark:text-violet-400">
                  Protein
                </Text>
                <Text className="mt-0.5 text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                  {portionPreview.protein}g
                </Text>
              </View>
              <View className="flex-1 rounded-xl bg-zinc-100 px-3 py-2 dark:bg-zinc-800">
                <Text className="text-xs font-medium text-amber-600 dark:text-amber-400">Fat</Text>
                <Text className="mt-0.5 text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                  {portionPreview.fat}g
                </Text>
              </View>
            </View>

            <View className="flex-row items-center gap-3">
              <View className="flex-1">
                <Text className="mb-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Portion (grams)
                </Text>
                <TextInput
                  value={gramsText}
                  onChangeText={(text) => {
                    setGramsText(text);
                    setError(null);
                  }}
                  keyboardType="decimal-pad"
                  placeholder="100"
                  placeholderTextColor={colors.textSecondary}
                  className="rounded-xl border border-emerald-600 bg-zinc-100 px-3.5 py-2.5 text-base font-bold text-zinc-900 tabular-nums dark:border-emerald-500 dark:bg-zinc-800 dark:text-zinc-50"
                />
              </View>

              <Pressable
                onPress={handleLogFood}
                className="mt-5 rounded-xl bg-emerald-600 px-5 py-3 active:opacity-90 dark:bg-emerald-500"
              >
                <Text className="text-sm font-semibold text-white dark:text-zinc-950">
                  Add Entry
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {error ? (
          <Text className="px-1 text-sm font-medium text-rose-600 dark:text-rose-400">
            {error}
          </Text>
        ) : null}

        <View className="gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              Foods & Recipes
            </Text>
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => router.push('/modals/create-food')}
                className="flex-row items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 dark:bg-emerald-500/15"
              >
                <Plus size={12} color={colors.emerald} />
                <Text className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  New Food
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/modals/create-recipe')}
                className="flex-row items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 dark:bg-emerald-500/15"
              >
                <Plus size={12} color={colors.emerald} />
                <Text className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  New Recipe
                </Text>
              </Pressable>
            </View>
          </View>

          <View className="flex-row items-center rounded-xl bg-zinc-100 px-3 py-2.5 dark:bg-zinc-800">
            <Search size={16} color={colors.textSecondary} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search foods or recipes..."
              placeholderTextColor={colors.textSecondary}
              className="ml-2 flex-1 text-sm text-zinc-900 dark:text-zinc-50"
            />
          </View>

          {foods.length === 0 ? (
            <Text className="py-5 text-center text-sm text-zinc-500 dark:text-zinc-400">
              No foods found. Create a food or recipe using the shortcuts above.
            </Text>
          ) : (
            <View className="gap-2">
              {foods.map((food) => {
                const isSelected = selectedFood?.id === food.id;
                const kcalPer100 = Math.round(
                  calculateCalories(food.carbs_per_100g, food.protein_per_100g, food.fat_per_100g)
                );

                return (
                  <Pressable
                    key={food.id}
                    onPress={() => {
                      setSelectedFood(food);
                      setError(null);
                    }}
                    className={`flex-row items-center justify-between rounded-xl border px-3 py-2.5 ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-500/10 dark:border-emerald-500 dark:bg-emerald-500/15'
                        : 'border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950'
                    }`}
                  >
                    <View className="flex-1 pr-2">
                      <View className="flex-row items-center gap-2">
                        <Text
                          className="shrink text-sm font-semibold text-zinc-900 dark:text-zinc-50"
                          numberOfLines={1}
                        >
                          {food.name}
                        </Text>
                        {food.is_recipe === 1 ? (
                          <View className="rounded-full bg-emerald-500/10 px-2 py-0.5 dark:bg-emerald-500/15">
                            <Text className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                              Recipe
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text className="mt-0.5 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                        {kcalPer100} kcal/100g · C {food.carbs_per_100g}g · P{' '}
                        {food.protein_per_100g}g · F {food.fat_per_100g}g
                      </Text>
                    </View>
                    {isSelected ? <Check size={18} color={colors.emerald} /> : null}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </FormContainer>
    </ScreenWrapper>
  );
}
