import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  IconCheck,
  IconChevronLeft,
  IconFileText,
  IconMinus,
  IconPlus,
  IconSearch,
  IconTrash,
} from '@/components/Icons';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FormContainer } from '@/components/FormContainer';
import { MacroSummaryCard } from '@/components/MacroSummaryCard';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { SheetModal } from '@/components/SheetModal';
import { StyledInput } from '@/components/StyledInput';
import { UI_CLASSES, getThemeColors } from '@/constants/theme';
import {
  createRecipe,
  getAllFoods,
  getFoodById,
  getRecipeDetails,
  updateRecipe,
} from '@/db/foodQueries';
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
  grams: number;
}

export default function CreateRecipeModal() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const insets = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const parsedId = typeof params.id === 'string' ? Number(params.id) : NaN;
  const editingRecipeId = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null;

  const [isEditing, setIsEditing] = useState(false);
  const [recipeName, setRecipeName] = useState('');
  const [servingsText, setServingsText] = useState('1');
  const [searchQuery, setSearchQuery] = useState('');
  const [availableFoods, setAvailableFoods] = useState<Food[]>([]);
  const [selectedIngredients, setSelectedIngredients] = useState<SelectedIngredient[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState<SelectedIngredient | null>(null);
  const [ingredientGramsText, setIngredientGramsText] = useState('');
  const [ingredientGramsError, setIngredientGramsError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editingRecipeId === null) {
      return;
    }
    const existing = getFoodById(editingRecipeId);
    if (!existing || existing.is_recipe !== 1) {
      return;
    }
    const details = getRecipeDetails(editingRecipeId);
    setIsEditing(true);
    setRecipeName(existing.name);
    setServingsText(String(existing.servings > 0 ? existing.servings : 1));
    setSelectedIngredients(
      details.map((ing) => {
        const loadedFood = getFoodById(ing.ingredient_food_id);
        const food: Food = loadedFood ?? {
          id: ing.ingredient_food_id,
          name: ing.ingredient_name,
          carbs_per_100g: ing.carbs_per_100g,
          protein_per_100g: ing.protein_per_100g,
          fat_per_100g: ing.fat_per_100g,
          is_recipe: 0,
          default_portion_grams: ing.default_portion_grams,
          servings: 1,
          created_at: '',
        };
        return {
          food,
          grams: ing.grams,
        };
      })
    );
  }, [editingRecipeId]);

  useFocusEffect(
    useCallback(() => {
      const all = getAllFoods(searchQuery);
      setAvailableFoods(
        editingRecipeId !== null ? all.filter((f) => f.id !== editingRecipeId) : all
      );
    }, [searchQuery, editingRecipeId])
  );

  const servings = Math.max(1, parseNumericInput(servingsText) ?? 1);

  const normalizedPreview = useMemo(() => {
    const parsedItems = selectedIngredients.map((item) => ({
      food: item.food,
      grams: item.grams,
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
      return [...prev, { food, grams: getDefaultPortionGrams(food) }];
    });
    setPickerOpen(false);
  };

  const handleStepMultiplier = (foodId: number, delta: number) => {
    setError(null);
    setSelectedIngredients((prev) =>
      prev
        .map((item) => {
          if (item.food.id !== foodId) {
            return item;
          }
          const baseGrams = getDefaultPortionGrams(item.food);
          const currentMultiplier = item.grams / baseGrams;
          const nextMultiplier = roundMacro(Math.max(0, currentMultiplier + delta), 1);
          return { ...item, grams: roundMacro(nextMultiplier * baseGrams, 1) };
        })
        .filter((item) => item.grams > 0)
    );
  };

  const handleOpenIngredientGrams = (item: SelectedIngredient) => {
    setEditingIngredient(item);
    setIngredientGramsText(String(roundMacro(item.grams, 1)));
    setIngredientGramsError(null);
  };

  const handleSaveIngredientGrams = () => {
    if (!editingIngredient) {
      return;
    }
    const parsed = parseNumericInput(ingredientGramsText);
    if (parsed === null || parsed <= 0) {
      setIngredientGramsError('Enter a valid weight greater than 0g.');
      return;
    }
    const nextGrams = roundMacro(parsed, 1);
    setSelectedIngredients((prev) =>
      prev.map((item) =>
        item.food.id === editingIngredient.food.id ? { ...item, grams: nextGrams } : item
      )
    );
    setEditingIngredient(null);
  };

  const handleRemoveEditingIngredient = () => {
    if (!editingIngredient) {
      return;
    }
    const targetId = editingIngredient.food.id;
    setSelectedIngredients((prev) => prev.filter((item) => item.food.id !== targetId));
    setEditingIngredient(null);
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
      grams: item.grams,
    }));

    if (isEditing && editingRecipeId !== null) {
      updateRecipe(editingRecipeId, trimmedName, parsedIngredients, parsedServings);
    } else {
      createRecipe(trimmedName, parsedIngredients, parsedServings);
    }
    router.back();
  };

  const selectedIds = new Set(selectedIngredients.map((i) => i.food.id));

  return (
    <ScreenWrapper edges={['top', 'bottom', 'left', 'right']}>
      <FormContainer
        mode="insets"
        extraKeyboardSpace={96}
        bottomOffset={64}
        contentClassName="px-5 pt-2 pb-6 gap-4"
      >
        <View className="gap-4">
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            className="flex-row items-center gap-1 self-start py-1 active:opacity-75"
          >
            <IconChevronLeft size={17} color={colors.textSecondary} strokeWidth={1.8} />
            <Text className="text-[13px] font-semibold text-[#575F70] dark:text-[#B6C2D7]">
              Library
            </Text>
          </Pressable>

          <View className="gap-1.5">
            <Text className="text-[10px] font-bold tracking-[1.35px] text-[#575F70] uppercase dark:text-[#B6C2D7]">
              RECIPE BUILDER
            </Text>
            <Text className="text-[40px] leading-[44px] font-semibold tracking-tight text-[#141822] dark:text-[#F2F5FC]">
              {isEditing ? 'Edit recipe' : 'New recipe'}
            </Text>
            <Text className="text-[14px] text-[#575F70] dark:text-[#B6C2D7]">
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
              <Text className="text-[23px] font-semibold tracking-tight text-[#141822] dark:text-[#F2F5FC]">
                Ingredients
              </Text>
              <Text className="text-[12px] font-semibold text-[#575F70] tabular-nums dark:text-[#B6C2D7]">
                {selectedIngredients.length}{' '}
                {selectedIngredients.length === 1 ? 'food' : 'foods'}
              </Text>
            </View>

            {selectedIngredients.length === 0 ? (
              <View className={`items-center rounded-[18px] px-4 py-5 ${UI_CLASSES.card}`}>
                <Text className="text-[13px] font-medium text-[#575F70] dark:text-[#B6C2D7]">
                  No ingredients added yet. Tap Add ingredient below.
                </Text>
              </View>
            ) : (
              <View className={`overflow-hidden rounded-[18px] ${UI_CLASSES.card}`}>
                {selectedIngredients.map((item, idx) => {
                  const portion = calculateMacrosForPortion(item.food, item.grams);
                  const multiplier = roundMacro(
                    item.grams / getDefaultPortionGrams(item.food),
                    1
                  );

                  return (
                    <View key={item.food.id}>
                      {idx > 0 ? (
                        <View className="h-[1px] bg-[#E8EBF2] dark:bg-[#414858]" />
                      ) : null}
                      <View className="flex-row items-center gap-2.5 px-2.5 py-2.5">
                        <View
                          className={`h-8 w-8 items-center justify-center rounded-[12px] ${
                            idx === 0
                              ? 'bg-[#F2F4F8] dark:bg-[#373D4B]'
                              : 'bg-[#EAF0FF] dark:bg-[#3B4368]'
                          }`}
                        >
                          <IconFileText size={15} color={colors.primaryAccent} strokeWidth={1.8} />
                        </View>

                        <Pressable
                          onPress={() => handleOpenIngredientGrams(item)}
                          hitSlop={4}
                          className="flex-1 gap-0.5 active:opacity-75"
                        >
                          <Text
                            className="text-[13px] font-semibold text-[#141822] dark:text-[#F2F5FC]"
                            numberOfLines={1}
                          >
                            {item.food.name}
                          </Text>
                          <Text className="text-[11px] text-[#575F70] tabular-nums dark:text-[#B6C2D7]">
                            {portion.calories} kcal · {roundMacro(item.grams, 1)} g
                          </Text>
                        </Pressable>

                        <View className="flex-row items-center gap-1.5">
                          <Pressable
                            onPress={() => handleStepMultiplier(item.food.id, -0.5)}
                            hitSlop={6}
                            accessibilityLabel={`Decrease ${item.food.name}`}
                            className="h-8 w-8 items-center justify-center rounded-[12px] bg-[#FCFCFE] active:opacity-75 dark:bg-[#21242C]"
                          >
                            <IconMinus size={14} color={colors.textPrimary} strokeWidth={1.8} />
                          </Pressable>

                          <Text className="min-w-[26px] text-center text-[12px] font-semibold text-[#141822] tabular-nums dark:text-[#F2F5FC]">
                            {multiplier}×
                          </Text>

                          <Pressable
                            onPress={() => handleStepMultiplier(item.food.id, 0.5)}
                            hitSlop={6}
                            accessibilityLabel={`Increase ${item.food.name}`}
                            className="h-8 w-8 items-center justify-center rounded-[12px] bg-[#FCFCFE] active:opacity-75 dark:bg-[#21242C]"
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
              className="flex-row items-center justify-center gap-2 rounded-[15px] bg-[#EAF0FF] py-3.5 active:opacity-85 dark:bg-[#3B4368]"
            >
              <IconPlus size={17} color={colors.textPrimary} strokeWidth={2.2} />
              <Text className="text-[14px] font-semibold text-[#141822] dark:text-[#F2F5FC]">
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
      </FormContainer>

      <KeyboardStickyView offset={{ closed: 0, opened: insets.bottom }}>
        <View className="border-t border-[#E8EBF2] bg-[#FCFCFE] px-5 py-3 dark:border-[#414858] dark:bg-[#21242C]">
          <Pressable
            onPress={handleSave}
            className="items-center justify-center rounded-[15px] bg-[#2954E8] py-3.5 active:opacity-90 dark:bg-[#5969C7]"
          >
            <Text className="text-[14px] font-semibold text-white">
              {isEditing ? 'Save changes' : 'Save recipe'}
            </Text>
          </Pressable>
        </View>
      </KeyboardStickyView>

      <SheetModal
        visible={editingIngredient !== null}
        onClose={() => setEditingIngredient(null)}
        eyebrow="INGREDIENT WEIGHT"
        title={editingIngredient?.food.name}
        keyboardAvoiding
        closeAccessibilityLabel="Close weight editor"
      >
        <View className="gap-3.5">
          <StyledInput
            label="Exact weight"
            value={ingredientGramsText}
            onChangeText={(text) => {
              setIngredientGramsText(text);
              setIngredientGramsError(null);
            }}
            keyboardType="decimal-pad"
            placeholder="100"
            suffix="g"
            tabular
          />

          {ingredientGramsError ? (
            <Text className="text-[13px] font-medium text-rose-600 dark:text-rose-400">
              {ingredientGramsError}
            </Text>
          ) : null}

          <View className="flex-row gap-2.5">
            <Pressable
              onPress={handleSaveIngredientGrams}
              className="h-[46px] flex-1 items-center justify-center rounded-[14px] bg-[#2954E8] active:opacity-90 dark:bg-[#5969C7]"
            >
              <Text className="text-[14px] font-bold text-white">Apply</Text>
            </Pressable>

            <Pressable
              onPress={handleRemoveEditingIngredient}
              className="h-[46px] flex-row items-center justify-center gap-1.5 rounded-[14px] bg-rose-500/10 px-4 active:opacity-80"
            >
              <IconTrash size={16} color={colors.danger} strokeWidth={1.8} />
              <Text className="text-[13px] font-bold text-rose-600 dark:text-rose-400">
                Remove
              </Text>
            </Pressable>
          </View>
        </View>
      </SheetModal>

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
              <Text className="text-[13px] text-[#575F70] dark:text-[#B6C2D7]">
                No saved foods found.
              </Text>
              <Pressable
                onPress={() => {
                  setPickerOpen(false);
                  router.push('/modals/create-food');
                }}
                className="mt-3 rounded-[12px] bg-[#2954E8] px-4 py-2 dark:bg-[#5969C7]"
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
                        ? 'border-[#E8EBF2] bg-[#EAF0FF] dark:border-[#414858] dark:bg-[#3B4368]'
                        : 'border-[#E8EBF2] bg-white dark:border-[#414858] dark:bg-[#2C313C]'
                    }`}
                  >
                    <View className="flex-1 pr-2">
                      <Text
                        className="text-[13px] font-semibold text-[#141822] dark:text-[#F2F5FC]"
                        numberOfLines={1}
                      >
                        {food.name}
                      </Text>
                      <Text className="text-[11px] text-[#575F70] tabular-nums dark:text-[#B6C2D7]">
                        {kcal} kcal · 1 portion
                      </Text>
                    </View>
                    {isAdded ? (
                      <IconCheck size={16} color={colors.primaryAccent} strokeWidth={2.2} />
                    ) : (
                      <IconPlus size={17} color={colors.primaryAccent} strokeWidth={2} />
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
