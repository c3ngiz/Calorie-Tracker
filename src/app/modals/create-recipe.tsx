import { useFocusEffect, useRouter } from 'expo-router';
import {
  IconCheck,
  IconChevronLeft,
  IconFileText,
  IconMinus,
  IconPlus,
  IconSearch,
} from '@/components/Icons';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { FormContainer } from '@/components/FormContainer';
import { MacroSummaryCard } from '@/components/MacroSummaryCard';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { SheetModal } from '@/components/SheetModal';
import { StyledInput } from '@/components/StyledInput';
import { UI_CLASSES, getThemeColors } from '@/constants/theme';
import { createRecipe, getAllFoods } from '@/db/foodQueries';
import type { Food } from '@/types/models';
import {
  calculateCalories,
  calculateMacrosForPortion,
  getDefaultPortionGrams,
  normalizeRecipeTo100g,
  parseNumericInput,
  roundMacro,
} from '@/utils/macros';

interface SelectedIngredient {
  food: Food;
  multiplier: number;
}

export default function CreateRecipeModal() {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const [recipeName, setRecipeName] = useState('');
  const [servingsText, setServingsText] = useState('1');
  const [searchQuery, setSearchQuery] = useState('');
  const [availableFoods, setAvailableFoods] = useState<Food[]>([]);
  const [selectedIngredients, setSelectedIngredients] = useState<SelectedIngredient[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      setAvailableFoods(getAllFoods(searchQuery));
    }, [searchQuery])
  );

  const servings = Math.max(1, parseNumericInput(servingsText) ?? 1);

  const normalizedPreview = useMemo(() => {
    const parsedItems = selectedIngredients.map((item) => ({
      food: item.food,
      grams: getDefaultPortionGrams(item.food) * item.multiplier,
    }));
    return normalizeRecipeTo100g(parsedItems);
  }, [selectedIngredients]);

  const perServingMacros = useMemo(
    () => ({
      calories: Math.round(normalizedPreview.totalMacros.calories / servings),
      carbs: roundMacro(normalizedPreview.totalMacros.carbs / servings, 0),
      protein: roundMacro(normalizedPreview.totalMacros.protein / servings, 0),
      fat: roundMacro(normalizedPreview.totalMacros.fat / servings, 0),
    }),
    [normalizedPreview, servings]
  );

  const handleAddIngredient = (food: Food) => {
    setError(null);
    setSelectedIngredients((prev) => {
      if (prev.some((item) => item.food.id === food.id)) {
        return prev;
      }
      return [...prev, { food, multiplier: 1 }];
    });
    setPickerOpen(false);
  };

  const handleStepMultiplier = (foodId: number, delta: number) => {
    setError(null);
    setSelectedIngredients((prev) =>
      prev
        .map((item) =>
          item.food.id === foodId
            ? { ...item, multiplier: roundMacro(item.multiplier + delta, 1) }
            : item
        )
        .filter((item) => item.multiplier > 0)
    );
  };

  const handleSave = () => {
    const trimmedName = recipeName.trim();
    if (!trimmedName) {
      setError('Enter a recipe name.');
      return;
    }

    if (selectedIngredients.length === 0) {
      setError('Add at least one ingredient.');
      return;
    }

    const parsedServings = parseNumericInput(servingsText);
    if (parsedServings === null || parsedServings <= 0) {
      setError('Enter a valid number of servings.');
      return;
    }

    const parsedIngredients = selectedIngredients.map((item) => ({
      food: item.food,
      grams: getDefaultPortionGrams(item.food) * item.multiplier,
    }));

    createRecipe(trimmedName, parsedIngredients, parsedServings);
    router.back();
  };

  const selectedIds = new Set(selectedIngredients.map((i) => i.food.id));

  return (
    <ScreenWrapper edges={['top', 'bottom', 'left', 'right']}>
      <FormContainer mode="layout" contentClassName="px-5 pt-2 pb-4 justify-between gap-5">
        <View className="gap-4">
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            className="flex-row items-center gap-1 self-start py-1 active:opacity-75"
          >
            <IconChevronLeft size={17} color={colors.textSecondary} strokeWidth={1.8} />
            <Text className="text-[13px] font-semibold text-[#575F70] dark:text-slate-400">
              Library
            </Text>
          </Pressable>

          <View className="gap-1.5">
            <Text className="text-[10px] font-bold tracking-[1.35px] text-[#575F70] uppercase dark:text-slate-400">
              RECIPE BUILDER
            </Text>
            <Text className="text-[40px] leading-[44px] font-semibold tracking-tight text-[#141822] dark:text-slate-50">
              New recipe
            </Text>
            <Text className="text-[14px] text-[#575F70] dark:text-slate-400">
              Combine saved foods into a recipe you can log again.
            </Text>
          </View>

          <View className="gap-3">
            <StyledInput
              label="Recipe name"
              value={recipeName}
              onChangeText={(text) => {
                setRecipeName(text);
                setError(null);
              }}
              placeholder="e.g., Chicken grain bowl"
            />

            <StyledInput
              label="Servings"
              value={servingsText}
              onChangeText={(text) => {
                setServingsText(text);
                setError(null);
              }}
              keyboardType="decimal-pad"
              placeholder="1"
              suffix="serving"
              tabular
            />
          </View>

          <View className="gap-2.5">
            <View className="flex-row items-baseline justify-between">
              <Text className="text-[23px] font-semibold tracking-tight text-[#141822] dark:text-slate-50">
                Ingredients
              </Text>
              <Text className="text-[12px] font-semibold text-[#575F70] tabular-nums dark:text-slate-400">
                {selectedIngredients.length}{' '}
                {selectedIngredients.length === 1 ? 'food' : 'foods'}
              </Text>
            </View>

            {selectedIngredients.length === 0 ? (
              <View className={`items-center rounded-[18px] px-4 py-5 ${UI_CLASSES.card}`}>
                <Text className="text-[13px] font-medium text-[#575F70] dark:text-slate-400">
                  No ingredients added yet. Tap Add ingredient below.
                </Text>
              </View>
            ) : (
              <View className={`overflow-hidden rounded-[18px] ${UI_CLASSES.card}`}>
                {selectedIngredients.map((item, idx) => {
                  const portion = calculateMacrosForPortion(
                    item.food,
                    getDefaultPortionGrams(item.food) * item.multiplier
                  );

                  return (
                    <View key={item.food.id}>
                      {idx > 0 ? (
                        <View className="h-[1px] bg-[#E8EBF2] dark:bg-[#252D40]" />
                      ) : null}
                      <View className="flex-row items-center gap-2.5 px-2.5 py-2.5">
                        <View
                          className={`h-8 w-8 items-center justify-center rounded-[12px] ${
                            idx === 0
                              ? 'bg-[#F2F4F8] dark:bg-[#1D2333]'
                              : 'bg-[#EAF0FF] dark:bg-[#2954E8]/20'
                          }`}
                        >
                          <IconFileText size={15} color={colors.primary} strokeWidth={1.8} />
                        </View>

                        <View className="flex-1 gap-0.5">
                          <Text
                            className="text-[13px] font-semibold text-[#141822] dark:text-slate-50"
                            numberOfLines={1}
                          >
                            {item.food.name}
                          </Text>
                          <Text className="text-[11px] text-[#575F70] tabular-nums dark:text-slate-400">
                            {portion.calories} kcal
                          </Text>
                        </View>

                        <View className="flex-row items-center gap-1.5">
                          <Pressable
                            onPress={() => handleStepMultiplier(item.food.id, -0.5)}
                            hitSlop={6}
                            accessibilityLabel={`Decrease ${item.food.name}`}
                            className="h-8 w-8 items-center justify-center rounded-[12px] bg-[#FCFCFE] active:opacity-75 dark:bg-[#1D2333]"
                          >
                            <IconMinus size={14} color={colors.textPrimary} strokeWidth={1.8} />
                          </Pressable>

                          <Text className="min-w-[26px] text-center text-[12px] font-semibold text-[#141822] tabular-nums dark:text-slate-50">
                            {item.multiplier}Ã—
                          </Text>

                          <Pressable
                            onPress={() => handleStepMultiplier(item.food.id, 0.5)}
                            hitSlop={6}
                            accessibilityLabel={`Increase ${item.food.name}`}
                            className="h-8 w-8 items-center justify-center rounded-[12px] bg-[#FCFCFE] active:opacity-75 dark:bg-[#1D2333]"
                          >
                            <IconPlus size={14} color={colors.textPrimary} strokeWidth={1.8} />
                          </Pressable>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            <Pressable
              onPress={() => setPickerOpen(true)}
              className="flex-row items-center justify-center gap-2 rounded-[15px] bg-[#EAF0FF] py-3.5 active:opacity-85 dark:bg-[#2954E8]/20"
            >
              <IconPlus size={17} color={colors.textPrimary} strokeWidth={2.2} />
              <Text className="text-[14px] font-semibold text-[#141822] dark:text-slate-50">
                Add ingredient
              </Text>
            </Pressable>
          </View>

          <MacroSummaryCard
            eyebrow="PER SERVING"
            calories={perServingMacros.calories}
            carbs={perServingMacros.carbs}
            protein={perServingMacros.protein}
            fat={perServingMacros.fat}
          />

          {error ? (
            <Text className="text-[13px] font-medium text-rose-600 dark:text-rose-400">
              {error}
            </Text>
          ) : null}
        </View>

        <Pressable
          onPress={handleSave}
          className="items-center justify-center rounded-[15px] bg-[#2954E8] py-3.5 active:opacity-90 dark:bg-[#4F75FF]"
        >
          <Text className="text-[14px] font-semibold text-white">Save recipe</Text>
        </Pressable>
      </FormContainer>

      <SheetModal
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Add ingredient"
        keyboardAvoiding
        closeAccessibilityLabel="Close ingredient picker"
      >
        <StyledInput
          variant="filled"
          clearable
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search saved foods"
          leadingIcon={<IconSearch size={16} color={colors.textSecondary} strokeWidth={1.8} />}
          containerClassName="mb-3"
          className="py-2.5 text-[13px]"
        />

        <ScrollView
          style={{ maxHeight: 280, flexShrink: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {availableFoods.length === 0 ? (
            <View className="items-center py-6">
              <Text className="text-[13px] text-[#575F70] dark:text-slate-400">
                No saved foods found.
              </Text>
              <Pressable
                onPress={() => {
                  setPickerOpen(false);
                  router.push('/modals/create-food');
                }}
                className="mt-3 rounded-[12px] bg-[#2954E8] px-4 py-2 dark:bg-[#4F75FF]"
              >
                <Text className="text-[12px] font-bold text-white">+ New food</Text>
              </Pressable>
            </View>
          ) : (
            <View className="gap-1.5">
              {availableFoods.map((food) => {
                const isAdded = selectedIds.has(food.id);
                const baseGrams = getDefaultPortionGrams(food);
                const kcal = Math.round(
                  (calculateCalories(
                    food.carbs_per_100g,
                    food.protein_per_100g,
                    food.fat_per_100g
                  ) *
                    baseGrams) /
                    100
                );

                return (
                  <Pressable
                    key={food.id}
                    onPress={() => handleAddIngredient(food)}
                    disabled={isAdded}
                    className={`flex-row items-center justify-between rounded-[12px] border px-3 py-2.5 ${
                      isAdded
                        ? 'border-[#E8EBF2] bg-[#EAF0FF] dark:border-[#252D40] dark:bg-[#2954E8]/20'
                        : 'border-[#E8EBF2] bg-white dark:border-[#252D40] dark:bg-[#141824]'
                    }`}
                  >
                    <View className="flex-1 pr-2">
                      <Text
                        className="text-[13px] font-semibold text-[#141822] dark:text-slate-50"
                        numberOfLines={1}
                      >
                        {food.name}
                      </Text>
                      <Text className="text-[11px] text-[#575F70] tabular-nums dark:text-slate-400">
                        {kcal} kcal Â· 1 portion
                      </Text>
                    </View>
                    {isAdded ? (
                      <IconCheck size={16} color={colors.primary} strokeWidth={2.2} />
                    ) : (
                      <IconPlus size={17} color={colors.primary} strokeWidth={2} />
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}
        </ScrollView>
      </SheetModal>
    </ScreenWrapper>
  );
}
