import { useFocusEffect, useRouter } from 'expo-router';
import {
  IconCheck,
  IconChevronRight,
  IconFileText,
  IconPencil,
  IconPlus,
  IconSearch,
  IconSoup,
  IconTrash,
} from '@/components/Icons';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { MacroSummaryCard } from '@/components/MacroSummaryCard';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { SegmentedControl, type SegmentedOption } from '@/components/SegmentedControl';
import { SheetModal } from '@/components/SheetModal';
import { StyledInput } from '@/components/StyledInput';
import { UI_CLASSES, getThemeColors } from '@/constants/theme';
import { deleteFood, getAllFoods, getRecipeDetails } from '@/db/foodQueries';
import type { Food, RecipeIngredientWithFood } from '@/types/models';
import { getDefaultMealTypeForHour, getTodayISO } from '@/utils/date';
import { calculateMacrosForPortion, getDefaultPortionGrams } from '@/utils/macros';

type LibraryFilter = 'all' | 'foods' | 'recipes';

const FILTER_OPTIONS: ReadonlyArray<SegmentedOption<LibraryFilter>> = [
  { value: 'all', label: 'All' },
  { value: 'foods', label: 'Foods' },
  { value: 'recipes', label: 'Recipes' },
];

export default function FoodLibraryScreen() {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const [foods, setFoods] = useState<Food[]>([]);
  const [selectedItem, setSelectedItem] = useState<Food | null>(null);
  const [recipeIngredients, setRecipeIngredients] = useState<RecipeIngredientWithFood[]>([]);

  const loadFoods = useCallback(() => {
    setFoods(getAllFoods(searchQuery));
  }, [searchQuery]);

  useFocusEffect(
    useCallback(() => {
      loadFoods();
    }, [loadFoods])
  );

  const filteredFoods = useMemo(() => {
    if (filter === 'foods') {
      return foods.filter((f) => f.is_recipe === 0);
    }
    if (filter === 'recipes') {
      return foods.filter((f) => f.is_recipe === 1);
    }
    return foods;
  }, [foods, filter]);

  const handleOpenItem = (item: Food) => {
    setSelectedItem(item);
    setRecipeIngredients(item.is_recipe === 1 ? getRecipeDetails(item.id) : []);
  };

  const handleEditSelected = () => {
    if (!selectedItem) {
      return;
    }
    const target = selectedItem;
    setSelectedItem(null);
    router.push({
      pathname: target.is_recipe === 1 ? '/modals/create-recipe' : '/modals/create-food',
      params: { id: String(target.id) },
    });
  };

  const handleDeleteSelected = () => {
    if (!selectedItem) {
      return;
    }
    const target = selectedItem;
    const kind = target.is_recipe === 1 ? 'recipe' : 'food';
    Alert.alert(
      `Delete ${target.name}?`,
      `This will also remove diary entries using this ${kind}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const result = deleteFood(target.id);
            if (!result.deleted) {
              Alert.alert('Cannot delete', result.reason ?? 'Item is currently in use.');
              return;
            }
            setSelectedItem(null);
            loadFoods();
          },
        },
      ]
    );
  };

  const selectedPortionMacros = useMemo(() => {
    if (!selectedItem) {
      return { calories: 0, carbs: 0, protein: 0, fat: 0 };
    }
    return calculateMacrosForPortion(selectedItem, getDefaultPortionGrams(selectedItem));
  }, [selectedItem]);

  return (
    <ScreenWrapper>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 gap-4 px-5 pt-3 pb-6">
          <View className="gap-1.5">
            <Text className="text-[10px] font-bold tracking-[1.35px] text-[#575F70] uppercase dark:text-[#B6C2D7]">
              YOUR COLLECTION
            </Text>
            <Text className="text-[40px] leading-[44px] font-semibold tracking-tight text-[#141822] dark:text-[#F2F5FC]">
              Food library
            </Text>
            <Text className="text-[14px] text-[#575F70] dark:text-[#B6C2D7]">
              Save foods once. Use them in any meal or recipe.
            </Text>
          </View>

          <View className="gap-2.5">
            <StyledInput
              clearable
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search foods and recipes"
              leadingIcon={<IconSearch size={17} color={colors.textSecondary} strokeWidth={1.8} />}
              className="text-[14px] font-normal"
            />

            <SegmentedControl
              options={FILTER_OPTIONS}
              value={filter}
              onChange={setFilter}
            />

            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={() => router.push('/modals/create-food')}
                className="flex-1 flex-row items-center justify-center gap-2 rounded-[15px] bg-[#2954E8] py-3.5 active:opacity-90 dark:bg-[#5969C7]"
              >
                <IconPlus size={17} color="#FFFFFF" strokeWidth={2.2} />
                <Text className="text-[14px] font-semibold text-white">New food</Text>
              </Pressable>

              <Pressable
                onPress={() => router.push('/modals/create-recipe')}
                className="flex-1 flex-row items-center justify-center gap-2 rounded-[15px] bg-[#EAF0FF] py-3.5 active:opacity-85 dark:bg-[#3B4368]"
              >
                <IconPlus size={17} color={colors.textPrimary} strokeWidth={2.2} />
                <Text className="text-[14px] font-semibold text-[#141822] dark:text-[#F2F5FC]">
                  New recipe
                </Text>
              </Pressable>
            </View>
          </View>

          <View className="gap-2.5">
            <View className="flex-row items-baseline justify-between">
              <Text className="text-[23px] font-semibold tracking-tight text-[#141822] dark:text-[#F2F5FC]">
                Saved items
              </Text>
              <Text className="text-[12px] font-semibold text-[#575F70] tabular-nums dark:text-[#B6C2D7]">
                {filteredFoods.length} {filteredFoods.length === 1 ? 'item' : 'items'}
              </Text>
            </View>

            {filteredFoods.length === 0 ? (
              <View className={`items-center rounded-[19px] px-4 py-8 ${UI_CLASSES.card}`}>
                <Text className="text-[14px] font-semibold text-[#141822] dark:text-[#F2F5FC]">
                  {searchQuery.trim() ? 'No matching foods or recipes' : 'No saved items yet'}
                </Text>
                <Text className="mt-1 text-center text-[12px] text-[#575F70] dark:text-[#B6C2D7]">
                  Tap New food or New recipe above to start your offline library.
                </Text>
              </View>
            ) : (
              <View className={`overflow-hidden rounded-[19px] ${UI_CLASSES.card}`}>
                {filteredFoods.map((food, index) => {
                  const isRecipe = food.is_recipe === 1;
                  const portion = calculateMacrosForPortion(food, getDefaultPortionGrams(food));
                  const subtitle = isRecipe
                    ? `Recipe · ${food.servings && food.servings > 1 ? `${food.servings} servings` : '1 serving'}`
                    : 'Food · 1 portion';

                  return (
                    <View key={food.id}>
                      {index > 0 ? (
                        <View className="h-[1px] bg-[#E8EBF2] dark:bg-[#414858]" />
                      ) : null}
                      <Pressable
                        onPress={() => handleOpenItem(food)}
                        className="flex-row items-center gap-2.5 px-3 py-2.5 active:bg-[#F2F4F8] dark:active:bg-[#373D4B]"
                      >
                        <View
                          className={`h-[34px] w-[34px] items-center justify-center rounded-[12px] ${
                            isRecipe
                              ? 'bg-[#EAF0FF] dark:bg-[#3B4368]'
                              : 'bg-[#F2F4F8] dark:bg-[#373D4B]'
                          }`}
                        >
                          {isRecipe ? (
                            <IconSoup size={16} color={colors.primaryAccent} strokeWidth={1.8} />
                          ) : (
                            <IconFileText size={16} color={colors.primaryAccent} strokeWidth={1.8} />
                          )}
                        </View>

                        <View className="flex-1 gap-0.5">
                          <Text
                            className="text-[14px] font-semibold text-[#141822] dark:text-[#F2F5FC]"
                            numberOfLines={1}
                          >
                            {food.name}
                          </Text>
                          <Text className="text-[11px] text-[#575F70] dark:text-[#B6C2D7]">
                            {subtitle}
                          </Text>
                        </View>

                        <Text className="text-[12px] font-semibold text-[#141822] tabular-nums dark:text-[#F2F5FC]">
                          {portion.calories} kcal
                        </Text>
                        <IconChevronRight size={14} color={colors.textSecondary} strokeWidth={1.8} />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}

            <View className="flex-row items-center gap-1.5 pt-1">
              <IconCheck size={14} color={colors.textSecondary} strokeWidth={2} />
              <Text className="text-[12px] font-medium text-[#575F70] dark:text-[#B6C2D7]">
                Available offline · Stored on this device
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <SheetModal
        visible={selectedItem !== null}
        onClose={() => setSelectedItem(null)}
        scrollable
        eyebrow={selectedItem?.is_recipe === 1 ? 'Recipe' : 'Food'}
        title={selectedItem?.name}
      >
        {selectedItem ? (
          <View className="gap-3.5 pt-2">
            <MacroSummaryCard
              eyebrow={selectedItem.is_recipe === 1 ? 'PER SERVING' : 'PER PORTION'}
              calories={selectedPortionMacros.calories}
              carbs={selectedPortionMacros.carbs}
              protein={selectedPortionMacros.protein}
              fat={selectedPortionMacros.fat}
              rounded="rounded-[16px]"
            />

            {selectedItem.is_recipe === 1 && recipeIngredients.length > 0 ? (
              <View className="gap-1.5 rounded-[14px] bg-[#F2F4F8] p-3 dark:bg-[#373D4B]">
                <Text className="text-[11px] font-bold tracking-wider text-[#575F70] uppercase dark:text-[#B6C2D7]">
                  Ingredients
                </Text>
                {recipeIngredients.map((ing) => (
                  <View key={ing.id} className="flex-row justify-between">
                    <Text className="text-[13px] font-medium text-[#141822] dark:text-[#F2F5FC]">
                      {ing.ingredient_name}
                    </Text>
                    <Text className="text-[12px] font-semibold text-[#575F70] tabular-nums dark:text-[#B6C2D7]">
                      {Math.round(ing.grams)} g
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            <View className="flex-row gap-2">
              <Pressable
                onPress={() => {
                  const foodId = String(selectedItem.id);
                  setSelectedItem(null);
                  router.push({
                    pathname: '/modals/add-food',
                    params: {
                      date: getTodayISO(),
                      mealType: getDefaultMealTypeForHour(),
                      foodId,
                    },
                  });
                }}
                className="h-[46px] flex-1 items-center justify-center rounded-[14px] bg-[#2954E8] px-3 active:opacity-90 dark:bg-[#5969C7]"
              >
                <Text className="text-[14px] font-bold text-white">Log to diary</Text>
              </Pressable>

              <Pressable
                onPress={handleEditSelected}
                className="h-[46px] flex-row items-center justify-center gap-1.5 rounded-[14px] bg-[#EAF0FF] px-3.5 active:opacity-80 dark:bg-[#3B4368]"
              >
                <IconPencil size={16} color={colors.primaryAccent} strokeWidth={1.8} />
                <Text className="text-[13px] font-bold text-[#2954E8] dark:text-[#ADB9FF]">
                  Edit
                </Text>
              </Pressable>

              <Pressable
                onPress={handleDeleteSelected}
                className="h-[46px] flex-row items-center justify-center gap-1.5 rounded-[14px] bg-rose-500/10 px-3.5 active:opacity-80"
              >
                <IconTrash size={16} color={colors.danger} strokeWidth={1.8} />
                <Text className="text-[13px] font-bold text-rose-600 dark:text-rose-400">
                  Delete
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </SheetModal>
    </ScreenWrapper>
  );
}
