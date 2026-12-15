import { useFocusEffect, useRouter } from 'expo-router';
import { Plus, Search, Trash2, X } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { FormContainer } from '@/components/FormContainer';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { getThemeColors } from '@/constants/theme';
import { createRecipe, getAllFoods } from '@/db/foodQueries';
import type { Food } from '@/types/models';
import {
  calculateCalories,
  calculateMacrosForPortion,
  normalizeRecipeTo100g,
  parseNumericInput,
} from '@/utils/macros';

interface SelectedIngredient {
  food: Food;
  gramsText: string;
}

export default function CreateRecipeModal() {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const [recipeName, setRecipeName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [availableFoods, setAvailableFoods] = useState<Food[]>([]);
  const [selectedIngredients, setSelectedIngredients] = useState<SelectedIngredient[]>([]);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      setAvailableFoods(getAllFoods(searchQuery));
    }, [searchQuery])
  );

  const normalizedPreview = useMemo(() => {
    const parsedItems = selectedIngredients.map((item) => ({
      food: item.food,
      grams: parseNumericInput(item.gramsText) ?? 0,
    }));
    return normalizeRecipeTo100g(parsedItems);
  }, [selectedIngredients]);

  const handleAddIngredient = (food: Food) => {
    setError(null);
    setSelectedIngredients((prev) => {
      if (prev.some((item) => item.food.id === food.id)) {
        return prev;
      }
      return [...prev, { food, gramsText: '100' }];
    });
  };

  const handleUpdateGrams = (foodId: number, gramsText: string) => {
    setError(null);
    setSelectedIngredients((prev) =>
      prev.map((item) => (item.food.id === foodId ? { ...item, gramsText } : item))
    );
  };

  const handleRemoveIngredient = (foodId: number) => {
    setSelectedIngredients((prev) => prev.filter((item) => item.food.id !== foodId));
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

    const parsedIngredients = selectedIngredients.map((item) => ({
      food: item.food,
      grams: parseNumericInput(item.gramsText) ?? 0,
    }));

    if (parsedIngredients.some((item) => item.grams <= 0)) {
      setError('Every ingredient must have a weight greater than 0g.');
      return;
    }

    createRecipe(trimmedName, parsedIngredients);
    router.back();
  };

  const selectedIds = new Set(selectedIngredients.map((i) => i.food.id));

  return (
    <ScreenWrapper edges={['top', 'bottom', 'left', 'right']}>
      <View className="flex-row items-center justify-between border-b border-zinc-200 bg-white px-4 py-3.5 dark:border-zinc-800 dark:bg-zinc-900">
        <Text className="text-lg font-bold text-zinc-900 dark:text-zinc-50">Create Recipe</Text>
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          accessibilityLabel="Close create recipe modal"
          className="h-9 w-9 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800"
        >
          <X size={18} color={colors.textPrimary} />
        </Pressable>
      </View>

      <FormContainer contentClassName="p-4 gap-4">
        <View className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <Text className="mb-1.5 text-sm font-medium text-zinc-900 dark:text-zinc-50">
            Recipe Name
          </Text>
          <TextInput
            value={recipeName}
            onChangeText={(text) => {
              setRecipeName(text);
              setError(null);
            }}
            placeholder="e.g., Chicken Rice Bowl"
            placeholderTextColor={colors.textSecondary}
            className="rounded-xl border border-zinc-200 bg-zinc-100 px-3.5 py-3 text-base text-zinc-900 dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-50"
          />
        </View>

        <View className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <View className="flex-row items-center justify-between">
            <Text className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Normalized Per 100g
            </Text>
            <Text className="text-xs font-medium text-zinc-500 tabular-nums dark:text-zinc-400">
              Total batch: {normalizedPreview.totalGrams}g ({normalizedPreview.totalMacros.calories}{' '}
              kcal)
            </Text>
          </View>
          <Text className="mt-2 text-3xl font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
            {normalizedPreview.per100g.calories_per_100g} kcal
          </Text>
          <View className="mt-3 flex-row gap-2">
            <View className="flex-1 rounded-xl bg-zinc-100 px-3 py-2 dark:bg-zinc-800">
              <Text className="text-xs font-medium text-sky-600 dark:text-sky-400">Carbs</Text>
              <Text className="mt-0.5 text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                {normalizedPreview.per100g.carbs_per_100g.toFixed(1)}g
              </Text>
            </View>
            <View className="flex-1 rounded-xl bg-zinc-100 px-3 py-2 dark:bg-zinc-800">
              <Text className="text-xs font-medium text-violet-600 dark:text-violet-400">
                Protein
              </Text>
              <Text className="mt-0.5 text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                {normalizedPreview.per100g.protein_per_100g.toFixed(1)}g
              </Text>
            </View>
            <View className="flex-1 rounded-xl bg-zinc-100 px-3 py-2 dark:bg-zinc-800">
              <Text className="text-xs font-medium text-amber-600 dark:text-amber-400">Fat</Text>
              <Text className="mt-0.5 text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                {normalizedPreview.per100g.fat_per_100g.toFixed(1)}g
              </Text>
            </View>
          </View>
        </View>

        <View className="gap-2.5 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <Text className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            Ingredients ({selectedIngredients.length})
          </Text>
          {selectedIngredients.length === 0 ? (
            <Text className="py-2 text-sm text-zinc-500 dark:text-zinc-400">
              Pick foods below to compose your recipe.
            </Text>
          ) : (
            selectedIngredients.map((item) => {
              const grams = parseNumericInput(item.gramsText) ?? 0;
              const portion = calculateMacrosForPortion(item.food, grams);
              return (
                <View
                  key={item.food.id}
                  className="flex-row items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <View className="flex-1">
                    <Text
                      className="text-sm font-medium text-zinc-900 dark:text-zinc-50"
                      numberOfLines={1}
                    >
                      {item.food.name}
                    </Text>
                    <Text className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                      {portion.calories} kcal · C {portion.carbs}g · P {portion.protein}g · F{' '}
                      {portion.fat}g
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1.5">
                    <TextInput
                      value={item.gramsText}
                      onChangeText={(text) => handleUpdateGrams(item.food.id, text)}
                      keyboardType="decimal-pad"
                      className="w-20 rounded-lg border border-zinc-200 bg-zinc-100 px-2.5 py-1.5 text-right text-sm font-semibold text-zinc-900 tabular-nums dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-50"
                    />
                    <Text className="text-xs text-zinc-500 dark:text-zinc-400">g</Text>
                    <Pressable
                      onPress={() => handleRemoveIngredient(item.food.id)}
                      hitSlop={8}
                      accessibilityLabel={`Remove ${item.food.name}`}
                      className="ml-1 p-1"
                    >
                      <Trash2 size={16} color={colors.danger} />
                    </Pressable>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {error ? (
          <Text className="px-1 text-sm font-medium text-rose-600 dark:text-rose-400">
            {error}
          </Text>
        ) : null}

        <Pressable
          onPress={handleSave}
          className="items-center rounded-xl bg-emerald-600 py-3.5 active:opacity-90 dark:bg-emerald-500"
        >
          <Text className="text-base font-semibold text-white dark:text-zinc-950">Save Recipe</Text>
        </Pressable>

        <View className="gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              Add Ingredients
            </Text>
            <Pressable
              onPress={() => router.push('/modals/create-food')}
              className="rounded-full bg-emerald-500/10 px-3 py-1 dark:bg-emerald-500/15"
            >
              <Text className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                + New Food
              </Text>
            </Pressable>
          </View>

          <View className="flex-row items-center rounded-xl bg-zinc-100 px-3 py-2.5 dark:bg-zinc-800">
            <Search size={16} color={colors.textSecondary} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search saved foods..."
              placeholderTextColor={colors.textSecondary}
              className="ml-2 flex-1 text-sm text-zinc-900 dark:text-zinc-50"
            />
          </View>

          {availableFoods.length === 0 ? (
            <Text className="py-3 text-center text-sm text-zinc-500 dark:text-zinc-400">
              No matching foods yet. Tap + New Food to add one.
            </Text>
          ) : (
            <View className="gap-2">
              {availableFoods.map((food) => {
                const isSelected = selectedIds.has(food.id);
                const kcalPer100 = Math.round(
                  calculateCalories(food.carbs_per_100g, food.protein_per_100g, food.fat_per_100g)
                );
                return (
                  <Pressable
                    key={food.id}
                    onPress={() => handleAddIngredient(food)}
                    disabled={isSelected}
                    className={`flex-row items-center justify-between rounded-xl border px-3 py-2.5 ${
                      isSelected
                        ? 'border-emerald-600/30 bg-emerald-500/10 dark:border-emerald-500/30 dark:bg-emerald-500/15'
                        : 'border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950'
                    }`}
                  >
                    <View className="flex-1 pr-2">
                      <Text
                        className="text-sm font-medium text-zinc-900 dark:text-zinc-50"
                        numberOfLines={1}
                      >
                        {food.name}
                      </Text>
                      <Text className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                        {kcalPer100} kcal/100g · C {food.carbs_per_100g}g · P {food.protein_per_100g}
                        g · F {food.fat_per_100g}g
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-1">
                      {isSelected ? (
                        <Text className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          Added
                        </Text>
                      ) : (
                        <Plus size={18} color={colors.emerald} />
                      )}
                    </View>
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
