import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Check, Plus, Search, X } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { FormContainer } from '@/components/FormContainer';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { StyledInput } from '@/components/StyledInput';
import { UI_CLASSES, getThemeColors } from '@/constants/theme';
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
      setFoods(getAllFoods(searchQuery));
    }, [searchQuery])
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
      <View className="flex-row items-center justify-between border-b border-[#E8EBF2] bg-white px-5 py-3.5 dark:border-[#252D40] dark:bg-[#141824]">
        <View>
          <Text className="text-[18px] font-bold text-[#141822] dark:text-slate-50">
            Log food (custom grams)
          </Text>
          <Text className="text-[12px] text-[#575F70] tabular-nums dark:text-slate-400">
            {targetDate} · {MEAL_LABELS[mealType]}
          </Text>
        </View>
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          accessibilityLabel="Close log food modal"
          className="h-9 w-9 items-center justify-center rounded-[12px] bg-[#F2F4F8] dark:bg-[#1D2333]"
        >
          <X size={18} color={colors.textPrimary} />
        </Pressable>
      </View>

      <FormContainer contentClassName="p-5 gap-4">
        <View className="flex-row gap-1.5">
          {MEAL_TYPES.map((type) => {
            const active = mealType === type;
            return (
              <Pressable
                key={type}
                onPress={() => setMealType(type)}
                className={`flex-1 items-center rounded-[11px] py-2.5 ${
                  active ? 'bg-[#2954E8] dark:bg-[#4F75FF]' : 'bg-[#F2F4F8] dark:bg-[#1D2333]'
                }`}
              >
                <Text
                  className={`text-[12px] font-semibold ${
                    active ? 'text-white' : 'text-[#575F70] dark:text-slate-300'
                  }`}
                >
                  {MEAL_LABELS[type]}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {selectedFood ? (
          <View className="gap-3 rounded-[18px] border border-[#2954E8] bg-white p-4 dark:border-[#4F75FF] dark:bg-[#141824]">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-2">
                <Text className="text-[10px] font-bold tracking-[1.2px] text-[#2954E8] uppercase dark:text-[#6B8CFF]">
                  Selected {selectedFood.is_recipe === 1 ? 'Recipe' : 'Food'}
                </Text>
                <Text className="mt-0.5 text-[18px] font-bold text-[#141822] dark:text-slate-50">
                  {selectedFood.name}
                </Text>
              </View>
              <Text className="text-[22px] font-bold text-[#141822] tabular-nums dark:text-slate-50">
                {portionPreview.calories} kcal
              </Text>
            </View>

            <View className="flex-row gap-2">
              <View className="flex-1 rounded-[10px] bg-[#F2F4F8] px-3 py-2 dark:bg-[#1D2333]">
                <Text className="text-[10px] font-semibold text-[#575F70] dark:text-slate-400">
                  Carbs
                </Text>
                <Text className="mt-0.5 text-[14px] font-bold text-[#141822] tabular-nums dark:text-slate-50">
                  {portionPreview.carbs} g
                </Text>
              </View>
              <View className="flex-1 rounded-[10px] bg-[#F2F4F8] px-3 py-2 dark:bg-[#1D2333]">
                <Text className="text-[10px] font-semibold text-[#575F70] dark:text-slate-400">
                  Protein
                </Text>
                <Text className="mt-0.5 text-[14px] font-bold text-[#141822] tabular-nums dark:text-slate-50">
                  {portionPreview.protein} g
                </Text>
              </View>
              <View className="flex-1 rounded-[10px] bg-[#F2F4F8] px-3 py-2 dark:bg-[#1D2333]">
                <Text className="text-[10px] font-semibold text-[#575F70] dark:text-slate-400">
                  Fat
                </Text>
                <Text className="mt-0.5 text-[14px] font-bold text-[#141822] tabular-nums dark:text-slate-50">
                  {portionPreview.fat} g
                </Text>
              </View>
            </View>

            <View className="flex-row items-center gap-3">
              <View className="flex-1">
                <Text className="mb-1 text-[12px] font-medium text-[#575F70] dark:text-slate-400">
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
                  className="rounded-[12px] border border-[#2954E8] bg-[#F2F4F8] px-3.5 py-2.5 text-[16px] font-bold text-[#141822] tabular-nums dark:border-[#4F75FF] dark:bg-[#1D2333] dark:text-slate-50"
                />
              </View>

              <Pressable
                onPress={handleLogFood}
                className="mt-5 rounded-[12px] bg-[#2954E8] px-5 py-3 active:opacity-90 dark:bg-[#4F75FF]"
              >
                <Text className="text-[14px] font-bold text-white">Add entry</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {error ? (
          <Text className="px-1 text-[13px] font-medium text-rose-600 dark:text-rose-400">
            {error}
          </Text>
        ) : null}

        <View className={`gap-3 p-4 ${UI_CLASSES.card}`}>
          <View className="flex-row items-center justify-between">
            <Text className="text-[15px] font-bold tracking-tight text-[#141822] dark:text-slate-50">
              Foods &amp; Recipes
            </Text>
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => router.push('/modals/create-food')}
                className="flex-row items-center gap-1 rounded-full bg-[#EAF0FF] px-2.5 py-1 dark:bg-[#2954E8]/20"
              >
                <Plus size={12} color={colors.primary} />
                <Text className="text-[11px] font-bold text-[#2954E8] dark:text-[#6B8CFF]">
                  New food
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/modals/create-recipe')}
                className="flex-row items-center gap-1 rounded-full bg-[#EAF0FF] px-2.5 py-1 dark:bg-[#2954E8]/20"
              >
                <Plus size={12} color={colors.primary} />
                <Text className="text-[11px] font-bold text-[#2954E8] dark:text-[#6B8CFF]">
                  New recipe
                </Text>
              </Pressable>
            </View>
          </View>

          <StyledInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search foods or recipes..."
            leadingIcon={<Search size={16} color={colors.textSecondary} />}
            inputWrapperClassName="bg-[#F2F4F8] dark:bg-[#1D2333]"
            className="text-[14px] font-normal"
          />

          {foods.length === 0 ? (
            <Text className="py-5 text-center text-[13px] text-[#575F70] dark:text-slate-400">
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
                      setGramsText(
                        String(
                          food.default_portion_grams && food.default_portion_grams > 0
                            ? Math.round(food.default_portion_grams)
                            : 100
                        )
                      );
                      setError(null);
                    }}
                    className={`flex-row items-center justify-between rounded-[12px] border px-3 py-2.5 ${
                      isSelected
                        ? 'border-[#2954E8] bg-[#EAF0FF] dark:border-[#4F75FF] dark:bg-[#2954E8]/20'
                        : 'border-[#E8EBF2] bg-white dark:border-[#252D40] dark:bg-[#141824]'
                    }`}
                  >
                    <View className="flex-1 pr-2">
                      <View className="flex-row items-center gap-2">
                        <Text
                          className="shrink text-[13px] font-bold text-[#141822] dark:text-slate-50"
                          numberOfLines={1}
                        >
                          {food.name}
                        </Text>
                        {food.is_recipe === 1 ? (
                          <View className="rounded-full bg-[#EAF0FF] px-2 py-0.5 dark:bg-[#2954E8]/20">
                            <Text className="text-[10px] font-bold text-[#2954E8] dark:text-[#6B8CFF]">
                              Recipe
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text className="mt-0.5 text-[11px] text-[#575F70] tabular-nums dark:text-slate-400">
                        {kcalPer100} kcal/100g · C {food.carbs_per_100g}g · P{' '}
                        {food.protein_per_100g}g · F {food.fat_per_100g}g
                      </Text>
                    </View>
                    {isSelected ? <Check size={17} color={colors.primary} /> : null}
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
