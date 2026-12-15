import { useRouter } from 'expo-router';
import { Check, FileText, Plus, Search, Soup, X } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getThemeColors } from '@/constants/theme';
import { Z_CLASS, getLayerStyle } from '@/constants/zIndex';
import { addDiaryEntry } from '@/db/diaryQueries';
import { getRecentFoods } from '@/db/foodQueries';
import { MEAL_LABELS, MEAL_TYPES, type Food, type MealType } from '@/types/models';
import { formatDashboardDate } from '@/utils/date';
import { calculateMacrosForPortion } from '@/utils/macros';

interface AddMealDrawerProps {
  visible: boolean;
  dateISO: string;
  initialMealType: MealType;
  onLogged?: () => void;
  onClose: () => void;
}

const PORTION_MULTIPLIERS = [0.5, 1, 1.5, 2] as const;

/**
 * Figma bottom-sheet Add meal drawer for instant food/recipe logging with meal tabs & search.
 */
export function AddMealDrawer({
  visible,
  dateISO,
  initialMealType,
  onLogged,
  onClose,
}: AddMealDrawerProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const [mealType, setMealType] = useState<MealType>(initialMealType);
  const [searchQuery, setSearchQuery] = useState('');
  const [foods, setFoods] = useState<Food[]>([]);
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [multiplier, setMultiplier] = useState<number>(1);

  useEffect(() => {
    if (visible) {
      setMealType(initialMealType);
      setSearchQuery('');
      setMultiplier(1);
      const recent = getRecentFoods('', 20);
      setFoods(recent);
      setSelectedFood(recent[0] ?? null);
    }
  }, [visible, initialMealType]);

  useEffect(() => {
    if (!visible) {
      return;
    }
    const list = getRecentFoods(searchQuery, 20);
    setFoods(list);
    setSelectedFood((prev) => {
      if (prev && list.some((item) => item.id === prev.id)) {
        return prev;
      }
      return list[0] ?? null;
    });
  }, [searchQuery, visible]);

  const selectedPortionGrams = useMemo(() => {
    if (!selectedFood) {
      return 100;
    }
    const baseGrams =
      selectedFood.default_portion_grams && selectedFood.default_portion_grams > 0
        ? selectedFood.default_portion_grams
        : 100;
    return baseGrams * multiplier;
  }, [selectedFood, multiplier]);

  const handleLogSelected = () => {
    if (!selectedFood) {
      return;
    }
    addDiaryEntry({
      date: dateISO,
      mealType,
      foodId: selectedFood.id,
      grams: selectedPortionGrams,
    });
    onLogged?.();
    onClose();
  };

  const handleOpenCustomModal = () => {
    onClose();
    router.push({
      pathname: '/modals/add-food',
      params: { date: dateISO, mealType },
    });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        <Pressable
          onPress={onClose}
          className={`absolute inset-0 ${Z_CLASS.backdrop}`}
          style={[getLayerStyle('backdrop'), { backgroundColor: colors.backdrop }]}
        />

        <View
          className={`rounded-t-[23px] bg-white px-5 pt-3.5 dark:bg-[#141824] ${Z_CLASS.modal}`}
          style={[getLayerStyle('modal'), { paddingBottom: Math.max(insets.bottom, 16) + 4 }]}
        >
          <View className="mb-3 items-center">
            <View className="h-1 w-8 rounded-full bg-[#C5CDDC] dark:bg-slate-600" />
          </View>

          <View className="mb-1 flex-row items-center justify-between">
            <Text className="text-[25px] font-bold tracking-tight text-[#141822] dark:text-slate-50">
              Add meal
            </Text>

            <Pressable
              onPress={onClose}
              hitSlop={8}
              accessibilityLabel="Close add meal drawer"
              className="h-[38px] w-[38px] items-center justify-center rounded-[12px] bg-[#F2F4F8] active:opacity-80 dark:bg-[#1D2333]"
            >
              <X size={18} color={colors.textPrimary} />
            </Pressable>
          </View>

          <Text className="mb-3.5 text-[13px] font-medium text-[#575F70] dark:text-slate-400">
            {formatDashboardDate(dateISO)} · Choose where to log it
          </Text>

          <View className="mb-3.5 flex-row items-center gap-1.5">
            {MEAL_TYPES.map((type) => {
              const active = mealType === type;
              return (
                <Pressable
                  key={type}
                  onPress={() => setMealType(type)}
                  className={`h-9 flex-1 items-center justify-center rounded-[11px] ${
                    active ? 'bg-[#2954E8] dark:bg-[#4F75FF]' : 'bg-[#F2F4F8] dark:bg-[#1D2333]'
                  }`}
                >
                  <Text
                    className={`text-[11px] font-semibold ${
                      active ? 'text-white' : 'text-[#575F70] dark:text-slate-300'
                    }`}
                    numberOfLines={1}
                  >
                    {MEAL_LABELS[type]}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View className="mb-3.5 flex-row items-center gap-2 rounded-[12px] bg-[#F2F4F8] px-3 py-2.5 dark:bg-[#1D2333]">
            <Search size={17} color={colors.textSecondary} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search foods and recipes"
              placeholderTextColor={colors.textSecondary}
              className="flex-1 py-0 text-[13px] font-medium text-[#141822] dark:text-slate-50"
            />
          </View>

          <View className="mb-2 flex-row items-center justify-between">
            <Text className="text-[13px] font-bold text-[#141822] dark:text-slate-50">
              {searchQuery.trim() ? 'Matching items' : 'Recent items'}
            </Text>

            {selectedFood ? (
              <View className="flex-row items-center gap-1">
                {PORTION_MULTIPLIERS.map((m) => {
                  const isActive = multiplier === m;
                  return (
                    <Pressable
                      key={m}
                      onPress={() => setMultiplier(m)}
                      className={`rounded-[8px] px-2 py-0.5 ${
                        isActive
                          ? 'bg-[#2954E8] dark:bg-[#4F75FF]'
                          : 'bg-[#F2F4F8] dark:bg-[#1D2333]'
                      }`}
                    >
                      <Text
                        className={`text-[10px] font-bold tabular-nums ${
                          isActive ? 'text-white' : 'text-[#575F70] dark:text-slate-300'
                        }`}
                      >
                        {m}×
                      </Text>
                    </Pressable>
                  );
                })}
                <Pressable
                  onPress={handleOpenCustomModal}
                  className="ml-0.5 rounded-[8px] bg-[#EAF0FF] px-2 py-0.5 dark:bg-[#2954E8]/20"
                >
                  <Text className="text-[10px] font-bold text-[#2954E8] dark:text-[#6B8CFF]">
                    Custom g
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>

          {foods.length === 0 ? (
            <View className="mb-3.5 items-center rounded-[14px] border border-dashed border-[#E8EBF2] px-4 py-5 dark:border-[#252D40]">
              <Text className="text-[13px] font-semibold text-[#141822] dark:text-slate-50">
                {searchQuery.trim() ? 'No matching items' : 'Your food library is empty'}
              </Text>
              <Text className="mt-1 text-center text-[12px] text-[#575F70] dark:text-slate-400">
                Create a food or recipe once to log it here in one tap.
              </Text>
              <View className="mt-3 flex-row gap-2">
                <Pressable
                  onPress={() => {
                    onClose();
                    router.push('/modals/create-food');
                  }}
                  className="flex-row items-center gap-1 rounded-[11px] bg-[#2954E8] px-3.5 py-2 dark:bg-[#4F75FF]"
                >
                  <Plus size={14} color="#FFFFFF" />
                  <Text className="text-[12px] font-bold text-white">New food</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    onClose();
                    router.push('/modals/create-recipe');
                  }}
                  className="flex-row items-center gap-1 rounded-[11px] bg-[#EAF0FF] px-3.5 py-2 dark:bg-[#2954E8]/20"
                >
                  <Plus size={14} color={colors.primary} />
                  <Text className="text-[12px] font-bold text-[#2954E8] dark:text-[#6B8CFF]">
                    New recipe
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <ScrollView
              style={{ maxHeight: 220 }}
              showsVerticalScrollIndicator={false}
              className="mb-3.5"
            >
              <View className="gap-1.5">
                {foods.map((food) => {
                  const isSelected = selectedFood?.id === food.id;
                  const baseGrams =
                    food.default_portion_grams && food.default_portion_grams > 0
                      ? food.default_portion_grams
                      : 100;
                  const effectiveGrams = isSelected ? baseGrams * multiplier : baseGrams;
                  const portion = calculateMacrosForPortion(food, effectiveGrams);
                  const isRecipe = food.is_recipe === 1;
                  const portionLabel = isRecipe
                    ? `${isSelected && multiplier !== 1 ? `${multiplier}×` : '1'} serving · recipe`
                    : `${isSelected && multiplier !== 1 ? `${multiplier}×` : '1'} portion`;

                  return (
                    <Pressable
                      key={food.id}
                      onPress={() => setSelectedFood(food)}
                      className={`flex-row items-center gap-2.5 rounded-[12px] border px-2.5 py-2 ${
                        isSelected
                          ? 'border-[#E8EBF2] bg-[#EAF0FF] dark:border-[#252D40] dark:bg-[#2954E8]/20'
                          : 'border-[#E8EBF2] bg-white dark:border-[#252D40] dark:bg-[#141824]'
                      }`}
                    >
                      <View
                        className={`h-[34px] w-[34px] items-center justify-center rounded-[12px] ${
                          isSelected
                            ? 'bg-white dark:bg-[#141824]'
                            : 'bg-[#F2F4F8] dark:bg-[#1D2333]'
                        }`}
                      >
                        {isRecipe ? (
                          <Soup size={16} color={colors.primary} />
                        ) : (
                          <FileText size={16} color={colors.primary} />
                        )}
                      </View>

                      <View className="flex-1">
                        <Text
                          className="text-[13px] font-bold text-[#141822] dark:text-slate-50"
                          numberOfLines={1}
                        >
                          {food.name}
                        </Text>
                        <Text className="text-[11px] font-medium text-[#575F70] dark:text-slate-400">
                          {portionLabel}
                        </Text>
                      </View>

                      <Text className="text-[12px] font-semibold text-[#141822] tabular-nums dark:text-slate-50">
                        {portion.calories} kcal
                      </Text>

                      {isSelected ? (
                        <Check size={16} color={colors.primary} strokeWidth={2.5} />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          )}

          <Pressable
            onPress={handleLogSelected}
            disabled={!selectedFood}
            className={`h-[48px] items-center justify-center rounded-[14px] ${
              selectedFood
                ? 'bg-[#2954E8] active:opacity-90 dark:bg-[#4F75FF]'
                : 'bg-[#E8EBF2] dark:bg-[#252D40]'
            }`}
          >
            <Text
              className={`text-[14px] font-bold ${
                selectedFood ? 'text-white' : 'text-[#575F70] dark:text-slate-400'
              }`}
            >
              Log to {MEAL_LABELS[mealType].toLowerCase()}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
