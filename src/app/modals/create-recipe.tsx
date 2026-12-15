import { useFocusEffect, useRouter } from 'expo-router';
import { Check, ChevronLeft, FileText, Minus, Plus, Search, X } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FormContainer } from '@/components/FormContainer';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { UI_CLASSES, getInputBorderClass, getThemeColors } from '@/constants/theme';
import { Z_CLASS, getLayerStyle } from '@/constants/zIndex';
import { createRecipe, getAllFoods } from '@/db/foodQueries';
import type { Food } from '@/types/models';
import {
  calculateCalories,
  calculateMacrosForPortion,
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
  const insets = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const [recipeName, setRecipeName] = useState('');
  const [servingsText, setServingsText] = useState('1');
  const [focusedField, setFocusedField] = useState<string | null>(null);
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
    const parsedItems = selectedIngredients.map((item) => {
      const baseGrams =
        item.food.default_portion_grams && item.food.default_portion_grams > 0
          ? item.food.default_portion_grams
          : 100;
      return {
        food: item.food,
        grams: baseGrams * item.multiplier,
      };
    });
    return normalizeRecipeTo100g(parsedItems);
  }, [selectedIngredients]);

  const perServingMacros = useMemo(() => {
    return {
      calories: Math.round(normalizedPreview.totalMacros.calories / servings),
      carbs: roundMacro(normalizedPreview.totalMacros.carbs / servings, 0),
      protein: roundMacro(normalizedPreview.totalMacros.protein / servings, 0),
      fat: roundMacro(normalizedPreview.totalMacros.fat / servings, 0),
    };
  }, [normalizedPreview, servings]);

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
          item.food.id === foodId ? { ...item, multiplier: roundMacro(item.multiplier + delta, 1) } : item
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

    const parsedIngredients = selectedIngredients.map((item) => {
      const baseGrams =
        item.food.default_portion_grams && item.food.default_portion_grams > 0
          ? item.food.default_portion_grams
          : 100;
      return {
        food: item.food,
        grams: baseGrams * item.multiplier,
      };
    });

    createRecipe(trimmedName, parsedIngredients, parsedServings);
    router.back();
  };

  const selectedIds = new Set(selectedIngredients.map((i) => i.food.id));

  return (
    <ScreenWrapper edges={['top', 'bottom', 'left', 'right']}>
      <FormContainer contentClassName="px-5 pt-2 pb-6 gap-4">
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          className="flex-row items-center gap-1 self-start py-1 active:opacity-75"
        >
          <ChevronLeft size={17} color={colors.textSecondary} />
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
          <View className="gap-1.5">
            <Text className="text-[13px] font-semibold text-[#141822] dark:text-slate-100">
              Recipe name
            </Text>
            <TextInput
              value={recipeName}
              onChangeText={(text) => {
                setRecipeName(text);
                setError(null);
              }}
              onFocus={() => setFocusedField('name')}
              onBlur={() => setFocusedField(null)}
              placeholder="e.g., Chicken grain bowl"
              placeholderTextColor={colors.textSecondary}
              className={`rounded-[13px] border bg-white px-3.5 py-3.5 text-[15px] font-medium text-[#141822] dark:bg-[#141824] dark:text-slate-50 ${getInputBorderClass(
                focusedField === 'name'
              )}`}
            />
          </View>

          <View className="gap-1.5">
            <Text className="text-[13px] font-semibold text-[#141822] dark:text-slate-100">
              Servings
            </Text>
            <View
              className={`flex-row items-center justify-between rounded-[13px] border bg-white px-3.5 py-3.5 dark:bg-[#141824] ${getInputBorderClass(
                focusedField === 'servings'
              )}`}
            >
              <TextInput
                value={servingsText}
                onChangeText={(text) => {
                  setServingsText(text);
                  setError(null);
                }}
                onFocus={() => setFocusedField('servings')}
                onBlur={() => setFocusedField(null)}
                keyboardType="decimal-pad"
                placeholder="1"
                placeholderTextColor={colors.textSecondary}
                className="flex-1 py-0 text-[15px] font-medium text-[#141822] tabular-nums dark:text-slate-50"
              />
              <Text className="text-[13px] font-medium text-[#575F70] dark:text-slate-400">
                serving
              </Text>
            </View>
          </View>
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
                const baseGrams =
                  item.food.default_portion_grams && item.food.default_portion_grams > 0
                    ? item.food.default_portion_grams
                    : 100;
                const portion = calculateMacrosForPortion(
                  item.food,
                  baseGrams * item.multiplier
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
                        <FileText size={15} color={colors.primary} />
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
                          <Minus size={14} color={colors.textPrimary} />
                        </Pressable>

                        <Text className="min-w-[26px] text-center text-[12px] font-semibold text-[#141822] tabular-nums dark:text-slate-50">
                          {item.multiplier}×
                        </Text>

                        <Pressable
                          onPress={() => handleStepMultiplier(item.food.id, 0.5)}
                          hitSlop={6}
                          accessibilityLabel={`Increase ${item.food.name}`}
                          className="h-8 w-8 items-center justify-center rounded-[12px] bg-[#FCFCFE] active:opacity-75 dark:bg-[#1D2333]"
                        >
                          <Plus size={14} color={colors.textPrimary} />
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
            <Plus size={17} color={colors.textPrimary} strokeWidth={2.2} />
            <Text className="text-[14px] font-semibold text-[#141822] dark:text-slate-50">
              Add ingredient
            </Text>
          </Pressable>
        </View>

        <View className="gap-2 rounded-[20px] bg-[#2954E8] p-4 dark:bg-[#4F75FF]">
          <View className="flex-row items-center justify-between">
            <Text className="text-[10px] font-bold tracking-[1.35px] text-[#F0F5FF] uppercase">
              PER SERVING
            </Text>
            <Text className="text-[21px] font-semibold tracking-tight text-white tabular-nums">
              {perServingMacros.calories} kcal
            </Text>
          </View>

          <View className="h-[1px] bg-[#87A0FF]" />

          <View className="flex-row justify-between">
            <View className="gap-0.5">
              <Text className="text-[11px] font-semibold text-[#EAF0FF]">Carbohydrates</Text>
              <Text className="text-[15px] font-semibold text-white tabular-nums">
                {perServingMacros.carbs} g
              </Text>
            </View>
            <View className="gap-0.5">
              <Text className="text-[11px] font-semibold text-[#BACBFF]">Protein</Text>
              <Text className="text-[15px] font-semibold text-white tabular-nums">
                {perServingMacros.protein} g
              </Text>
            </View>
            <View className="gap-0.5">
              <Text className="text-[11px] font-semibold text-[#B9D9FF]">Fat</Text>
              <Text className="text-[15px] font-semibold text-white tabular-nums">
                {perServingMacros.fat} g
              </Text>
            </View>
          </View>
        </View>

        {error ? (
          <Text className="text-[13px] font-medium text-rose-600 dark:text-rose-400">{error}</Text>
        ) : null}
      </FormContainer>

      <View className="border-t border-[#E8EBF2] bg-[#FCFCFE] px-5 py-3 dark:border-[#252D40] dark:bg-[#0B0E17]">
        <Pressable
          onPress={handleSave}
          className="items-center justify-center rounded-[15px] bg-[#2954E8] py-3.5 active:opacity-90 dark:bg-[#4F75FF]"
        >
          <Text className="text-[14px] font-semibold text-white">Save recipe</Text>
        </Pressable>
      </View>

      <Modal
        visible={pickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerOpen(false)}
      >
        <View className="flex-1 justify-end">
          <Pressable
            onPress={() => setPickerOpen(false)}
            className={`absolute inset-0 ${Z_CLASS.backdrop}`}
            style={[getLayerStyle('backdrop'), { backgroundColor: colors.backdrop }]}
          />

          <View
            className={`max-h-[75%] rounded-t-[23px] bg-white px-5 pt-3.5 dark:bg-[#141824] ${Z_CLASS.modal}`}
            style={[getLayerStyle('modal'), { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}
          >
            <View className="mb-3 items-center">
              <View className="h-1 w-8 rounded-full bg-[#C5CDDC] dark:bg-slate-600" />
            </View>

            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-[22px] font-bold tracking-tight text-[#141822] dark:text-slate-50">
                Add ingredient
              </Text>
              <Pressable
                onPress={() => setPickerOpen(false)}
                className="h-9 w-9 items-center justify-center rounded-[12px] bg-[#F2F4F8] dark:bg-[#1D2333]"
              >
                <X size={17} color={colors.textPrimary} />
              </Pressable>
            </View>

            <View className="mb-3 flex-row items-center gap-2 rounded-[12px] bg-[#F2F4F8] px-3 py-2.5 dark:bg-[#1D2333]">
              <Search size={16} color={colors.textSecondary} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search saved foods"
                placeholderTextColor={colors.textSecondary}
                className="flex-1 py-0 text-[13px] text-[#141822] dark:text-slate-50"
              />
            </View>

            <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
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
                    const baseGrams =
                      food.default_portion_grams && food.default_portion_grams > 0
                        ? food.default_portion_grams
                        : 100;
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
                            {kcal} kcal · 1 portion
                          </Text>
                        </View>
                        {isAdded ? (
                          <Check size={16} color={colors.primary} />
                        ) : (
                          <Plus size={17} color={colors.primary} />
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}
