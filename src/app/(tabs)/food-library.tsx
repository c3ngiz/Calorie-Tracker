import { useFocusEffect, useRouter } from 'expo-router';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Plus,
  Search,
  Soup,
  Trash2,
  X,
} from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useCallback, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenWrapper } from '@/components/ScreenWrapper';
import { UI_CLASSES, getThemeColors } from '@/constants/theme';
import { Z_CLASS, getLayerStyle } from '@/constants/zIndex';
import { deleteFood, getAllFoods, getRecipeDetails } from '@/db/foodQueries';
import type { Food, RecipeIngredientWithFood } from '@/types/models';
import { getDefaultMealTypeForHour, getTodayISO } from '@/utils/date';
import { calculateMacrosForPortion } from '@/utils/macros';

type LibraryFilter = 'all' | 'foods' | 'recipes';

const FILTER_OPTIONS: ReadonlyArray<{ key: LibraryFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'foods', label: 'Foods' },
  { key: 'recipes', label: 'Recipes' },
];

export default function FoodLibraryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
    if (item.is_recipe === 1) {
      setRecipeIngredients(getRecipeDetails(item.id));
    } else {
      setRecipeIngredients([]);
    }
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
    const baseGrams =
      selectedItem.default_portion_grams && selectedItem.default_portion_grams > 0
        ? selectedItem.default_portion_grams
        : 100;
    return calculateMacrosForPortion(selectedItem, baseGrams);
  }, [selectedItem]);

  return (
    <ScreenWrapper>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 gap-4 px-5 pt-2 pb-6">
          <Pressable
            onPress={() => router.push('/(tabs)/more')}
            hitSlop={8}
            className="flex-row items-center gap-1 self-start py-1 active:opacity-75"
          >
            <ChevronLeft size={16} color={colors.textSecondary} />
            <Text className="text-[13px] font-semibold text-[#575F70] dark:text-slate-400">
              More
            </Text>
          </Pressable>

          <View className="gap-1.5">
            <Text className="text-[10px] font-bold tracking-[1.35px] text-[#575F70] uppercase dark:text-slate-400">
              YOUR COLLECTION
            </Text>
            <Text className="text-[40px] leading-[44px] font-semibold tracking-tight text-[#141822] dark:text-slate-50">
              Food library
            </Text>
            <Text className="text-[14px] text-[#575F70] dark:text-slate-400">
              Save foods once. Use them in any meal or recipe.
            </Text>
          </View>

          <View className="gap-2.5">
            <View className="flex-row items-center gap-2 rounded-[14px] border border-[#E8EBF2] bg-white px-3.5 py-3 dark:border-[#252D40] dark:bg-[#141824]">
              <Search size={17} color={colors.textSecondary} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search foods and recipes"
                placeholderTextColor={colors.textSecondary}
                className="flex-1 py-0 text-[14px] text-[#141822] dark:text-slate-50"
              />
            </View>

            <View className="flex-row items-center gap-2">
              {FILTER_OPTIONS.map((opt) => {
                const active = filter === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setFilter(opt.key)}
                    className={`flex-1 items-center justify-center rounded-[12px] py-2.5 ${
                      active
                        ? 'bg-[#2954E8] dark:bg-[#4F75FF]'
                        : 'border border-[#E8EBF2] bg-white dark:border-[#252D40] dark:bg-[#141824]'
                    }`}
                  >
                    <Text
                      className={`text-[12px] font-semibold ${
                        active ? 'text-white' : 'text-[#575F70] dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={() => router.push('/modals/create-food')}
                className="flex-1 flex-row items-center justify-center gap-2 rounded-[15px] bg-[#2954E8] py-3.5 active:opacity-90 dark:bg-[#4F75FF]"
              >
                <Plus size={17} color="#FFFFFF" strokeWidth={2.2} />
                <Text className="text-[14px] font-semibold text-white">New food</Text>
              </Pressable>

              <Pressable
                onPress={() => router.push('/modals/create-recipe')}
                className="flex-1 flex-row items-center justify-center gap-2 rounded-[15px] bg-[#EAF0FF] py-3.5 active:opacity-85 dark:bg-[#2954E8]/20"
              >
                <Plus size={17} color={colors.textPrimary} strokeWidth={2.2} />
                <Text className="text-[14px] font-semibold text-[#141822] dark:text-slate-50">
                  New recipe
                </Text>
              </Pressable>
            </View>
          </View>

          <View className="gap-2.5">
            <View className="flex-row items-baseline justify-between">
              <Text className="text-[23px] font-semibold tracking-tight text-[#141822] dark:text-slate-50">
                Saved items
              </Text>
              <Text className="text-[12px] font-semibold text-[#575F70] tabular-nums dark:text-slate-400">
                {filteredFoods.length} {filteredFoods.length === 1 ? 'item' : 'items'}
              </Text>
            </View>

            {filteredFoods.length === 0 ? (
              <View className={`items-center rounded-[19px] px-4 py-8 ${UI_CLASSES.card}`}>
                <Text className="text-[14px] font-semibold text-[#141822] dark:text-slate-50">
                  {searchQuery.trim() ? 'No matching foods or recipes' : 'No saved items yet'}
                </Text>
                <Text className="mt-1 text-center text-[12px] text-[#575F70] dark:text-slate-400">
                  Tap New food or New recipe above to start your offline library.
                </Text>
              </View>
            ) : (
              <View className={`overflow-hidden rounded-[19px] ${UI_CLASSES.card}`}>
                {filteredFoods.map((food, index) => {
                  const isRecipe = food.is_recipe === 1;
                  const baseGrams =
                    food.default_portion_grams && food.default_portion_grams > 0
                      ? food.default_portion_grams
                      : 100;
                  const portion = calculateMacrosForPortion(food, baseGrams);
                  const subtitle = isRecipe
                    ? `Recipe · ${food.servings && food.servings > 1 ? `${food.servings} servings` : '1 serving'}`
                    : 'Food · 1 portion';

                  return (
                    <View key={food.id}>
                      {index > 0 ? (
                        <View className="h-[1px] bg-[#E8EBF2] dark:bg-[#252D40]" />
                      ) : null}
                      <Pressable
                        onPress={() => handleOpenItem(food)}
                        className="flex-row items-center gap-2.5 px-3 py-2.5 active:bg-[#F2F4F8] dark:active:bg-[#1D2333]"
                      >
                        <View
                          className={`h-[34px] w-[34px] items-center justify-center rounded-[12px] ${
                            isRecipe
                              ? 'bg-[#EAF0FF] dark:bg-[#2954E8]/20'
                              : 'bg-[#F2F4F8] dark:bg-[#1D2333]'
                          }`}
                        >
                          {isRecipe ? (
                            <Soup size={16} color={colors.primary} />
                          ) : (
                            <FileText size={16} color={colors.primary} />
                          )}
                        </View>

                        <View className="flex-1 gap-0.5">
                          <Text
                            className="text-[14px] font-semibold text-[#141822] dark:text-slate-50"
                            numberOfLines={1}
                          >
                            {food.name}
                          </Text>
                          <Text className="text-[11px] text-[#575F70] dark:text-slate-400">
                            {subtitle}
                          </Text>
                        </View>

                        <Text className="text-[12px] font-semibold text-[#141822] tabular-nums dark:text-slate-50">
                          {portion.calories} kcal
                        </Text>
                        <ChevronRight size={14} color={colors.textSecondary} />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}

            <View className="flex-row items-center gap-1.5 pt-1">
              <Check size={14} color={colors.textSecondary} />
              <Text className="text-[12px] font-medium text-[#575F70] dark:text-slate-400">
                Available offline · Stored on this device
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={selectedItem !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedItem(null)}
      >
        <View className="flex-1 justify-end">
          <Pressable
            onPress={() => setSelectedItem(null)}
            className={`absolute inset-0 ${Z_CLASS.backdrop}`}
            style={[getLayerStyle('backdrop'), { backgroundColor: colors.backdrop }]}
          />

          {selectedItem ? (
            <View
              className={`rounded-t-[23px] bg-white px-5 pt-3.5 dark:bg-[#141824] ${Z_CLASS.modal}`}
              style={[getLayerStyle('modal'), { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}
            >
              <View className="mb-3 items-center">
                <View className="h-1 w-8 rounded-full bg-[#C5CDDC] dark:bg-slate-600" />
              </View>

              <View className="mb-3 flex-row items-start justify-between gap-2">
                <View className="flex-1">
                  <Text className="text-[10px] font-bold tracking-[1.35px] text-[#2954E8] uppercase dark:text-[#6B8CFF]">
                    {selectedItem.is_recipe === 1 ? 'Recipe' : 'Food'}
                  </Text>
                  <Text className="mt-0.5 text-[22px] font-bold tracking-tight text-[#141822] dark:text-slate-50">
                    {selectedItem.name}
                  </Text>
                </View>

                <Pressable
                  onPress={() => setSelectedItem(null)}
                  className="h-9 w-9 items-center justify-center rounded-[12px] bg-[#F2F4F8] dark:bg-[#1D2333]"
                >
                  <X size={17} color={colors.textPrimary} />
                </Pressable>
              </View>

              <View className="mb-3.5 rounded-[16px] bg-[#2954E8] p-4 dark:bg-[#4F75FF]">
                <View className="flex-row items-baseline justify-between">
                  <Text className="text-[10px] font-bold tracking-[1.35px] text-[#F0F5FF] uppercase">
                    {selectedItem.is_recipe === 1 ? 'PER SERVING' : 'PER PORTION'}
                  </Text>
                  <Text className="text-[20px] font-bold text-white tabular-nums">
                    {selectedPortionMacros.calories} kcal
                  </Text>
                </View>
                <View className="my-2.5 h-[1px] bg-[#87A0FF]" />
                <View className="flex-row justify-between">
                  <View>
                    <Text className="text-[11px] font-semibold text-[#EAF0FF]">Carbohydrates</Text>
                    <Text className="mt-0.5 text-[15px] font-semibold text-white tabular-nums">
                      {selectedPortionMacros.carbs} g
                    </Text>
                  </View>
                  <View>
                    <Text className="text-[11px] font-semibold text-[#BACBFF]">Protein</Text>
                    <Text className="mt-0.5 text-[15px] font-semibold text-white tabular-nums">
                      {selectedPortionMacros.protein} g
                    </Text>
                  </View>
                  <View>
                    <Text className="text-[11px] font-semibold text-[#B9D9FF]">Fat</Text>
                    <Text className="mt-0.5 text-[15px] font-semibold text-white tabular-nums">
                      {selectedPortionMacros.fat} g
                    </Text>
                  </View>
                </View>
              </View>

              {selectedItem.is_recipe === 1 && recipeIngredients.length > 0 ? (
                <View className="mb-3.5 gap-1.5 rounded-[14px] bg-[#F2F4F8] p-3 dark:bg-[#1D2333]">
                  <Text className="text-[11px] font-bold tracking-wider text-[#575F70] uppercase dark:text-slate-400">
                    Ingredients
                  </Text>
                  {recipeIngredients.map((ing) => (
                    <View key={ing.id} className="flex-row justify-between">
                      <Text className="text-[13px] font-medium text-[#141822] dark:text-slate-100">
                        {ing.ingredient_name}
                      </Text>
                      <Text className="text-[12px] font-semibold text-[#575F70] tabular-nums dark:text-slate-400">
                        {Math.round(ing.grams)} g
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}

              <View className="flex-row gap-2.5">
                <Pressable
                  onPress={() => {
                    setSelectedItem(null);
                    router.push({
                      pathname: '/modals/add-food',
                      params: {
                        date: getTodayISO(),
                        mealType: getDefaultMealTypeForHour(),
                      },
                    });
                  }}
                  className="h-[46px] flex-1 items-center justify-center rounded-[14px] bg-[#2954E8] active:opacity-90 dark:bg-[#4F75FF]"
                >
                  <Text className="text-[14px] font-bold text-white">Log to diary</Text>
                </Pressable>

                <Pressable
                  onPress={handleDeleteSelected}
                  className="h-[46px] flex-row items-center justify-center gap-1.5 rounded-[14px] bg-rose-500/10 px-4 active:opacity-80"
                >
                  <Trash2 size={16} color={colors.danger} />
                  <Text className="text-[13px] font-bold text-rose-600 dark:text-rose-400">
                    Delete
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </ScreenWrapper>
  );
}
