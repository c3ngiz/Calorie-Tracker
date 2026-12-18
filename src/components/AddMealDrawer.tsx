import { useRouter } from 'expo-router';
import { IconCheck, IconFileText, IconPlus, IconSearch, IconSoup } from '@/components/Icons';
import { useColorScheme } from 'nativewind';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { SegmentedControl, type SegmentedOption } from '@/components/SegmentedControl';
import { SheetModal } from '@/components/SheetModal';
import { StyledInput } from '@/components/StyledInput';
import { getThemeColors } from '@/constants/theme';
import { addDiaryEntry } from '@/db/diaryQueries';
import { getRecentFoods } from '@/db/foodQueries';
import { MEAL_LABELS, MEAL_TYPES, type Food, type MealType } from '@/types/models';
import { formatDashboardDate } from '@/utils/date';
import { calculateMacrosForPortion, getDefaultPortionGrams } from '@/utils/macros';

interface AddMealDrawerProps {
  visible: boolean;
  dateISO: string;
  initialMealType: MealType;
  onLogged?: () => void;
  onClose: () => void;
}

const PORTION_MULTIPLIERS = [0.5, 1, 1.5, 2] as const;

const MEAL_OPTIONS: ReadonlyArray<SegmentedOption<MealType>> = MEAL_TYPES.map((type) => ({
  value: type,
  label: MEAL_LABELS[type],
}));

/**
 * Bottom-sheet Add meal drawer for instant food/recipe logging with meal tabs & search.
 */
export function AddMealDrawer({
  visible,
  dateISO,
  initialMealType,
  onLogged,
  onClose,
}: AddMealDrawerProps) {
  const router = useRouter();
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
    return getDefaultPortionGrams(selectedFood) * multiplier;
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
    <SheetModal
      visible={visible}
      onClose={onClose}
      title="Add meal"
      subtitle={`${formatDashboardDate(dateISO)} Â· Choose where to log it`}
      keyboardAvoiding
      closeAccessibilityLabel="Close add meal drawer"
    >
      <SegmentedControl
        options={MEAL_OPTIONS}
        value={mealType}
        onChange={setMealType}
        variant="filled"
        className="mb-3.5"
      />

      <StyledInput
        variant="filled"
        clearable
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search foods and recipes"
        leadingIcon={<IconSearch size={17} color={colors.textSecondary} strokeWidth={1.8} />}
        containerClassName="mb-3.5"
        className="py-2.5 text-[13px]"
      />

      <View className="mb-2 flex-row items-center justify-between">
        <Text className="text-[13px] font-bold text-[#141822] dark:text-[#F2F5FC]">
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
                      ? 'bg-[#2954E8] dark:bg-[#5969C7]'
                      : 'bg-[#F2F4F8] dark:bg-[#373D4B]'
                  }`}
                >
                  <Text
                    className={`text-[10px] font-bold tabular-nums ${
                      isActive ? 'text-white' : 'text-[#575F70] dark:text-[#B6C2D7]'
                    }`}
                  >
                    {m}Ã—
                  </Text>
                </Pressable>
              );
            })}
            <Pressable
              onPress={handleOpenCustomModal}
              className="ml-0.5 rounded-[8px] bg-[#EAF0FF] px-2 py-0.5 dark:bg-[#3B4368]"
            >
              <Text className="text-[10px] font-bold text-[#2954E8] dark:text-[#ADB9FF]">
                Custom g
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {foods.length === 0 ? (
        <View className="mb-3.5 items-center rounded-[14px] border border-dashed border-[#E8EBF2] px-4 py-5 dark:border-[#414858]">
          <Text className="text-[13px] font-semibold text-[#141822] dark:text-[#F2F5FC]">
            {searchQuery.trim() ? 'No matching items' : 'Your food library is empty'}
          </Text>
          <Text className="mt-1 text-center text-[12px] text-[#575F70] dark:text-[#B6C2D7]">
            Create a food or recipe once to log it here in one tap.
          </Text>
          <View className="mt-3 flex-row gap-2">
            <Pressable
              onPress={() => {
                onClose();
                router.push('/modals/create-food');
              }}
              className="flex-row items-center gap-1 rounded-[11px] bg-[#2954E8] px-3.5 py-2 dark:bg-[#5969C7]"
            >
              <IconPlus size={14} color="#FFFFFF" strokeWidth={2} />
              <Text className="text-[12px] font-bold text-white">New food</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onClose();
                router.push('/modals/create-recipe');
              }}
              className="flex-row items-center gap-1 rounded-[11px] bg-[#EAF0FF] px-3.5 py-2 dark:bg-[#3B4368]"
            >
              <IconPlus size={14} color={colors.primaryAccent} strokeWidth={2} />
              <Text className="text-[12px] font-bold text-[#2954E8] dark:text-[#ADB9FF]">
                New recipe
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <ScrollView
          style={{ maxHeight: 200, flexShrink: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          className="mb-3.5"
        >
          <View className="gap-1.5">
            {foods.map((food) => {
              const isSelected = selectedFood?.id === food.id;
              const baseGrams = getDefaultPortionGrams(food);
              const effectiveGrams = isSelected ? baseGrams * multiplier : baseGrams;
              const portion = calculateMacrosForPortion(food, effectiveGrams);
              const isRecipe = food.is_recipe === 1;
              const portionLabel = isRecipe
                ? `${isSelected && multiplier !== 1 ? `${multiplier}Ã—` : '1'} serving Â· recipe`
                : `${isSelected && multiplier !== 1 ? `${multiplier}Ã—` : '1'} portion`;

              return (
                <Pressable
                  key={food.id}
                  onPress={() => setSelectedFood(food)}
                  className={`flex-row items-center gap-2.5 rounded-[12px] border px-2.5 py-2 ${
                    isSelected
                      ? 'border-[#E8EBF2] bg-[#EAF0FF] dark:border-[#414858] dark:bg-[#3B4368]'
                      : 'border-[#E8EBF2] bg-white dark:border-[#414858] dark:bg-[#2C313C]'
                  }`}
                >
                  <View
                    className={`h-[34px] w-[34px] items-center justify-center rounded-[12px] ${
                      isSelected
                        ? 'bg-white dark:bg-[#2C313C]'
                        : 'bg-[#F2F4F8] dark:bg-[#373D4B]'
                    }`}
                  >
                    {isRecipe ? (
                      <IconSoup size={16} color={colors.primaryAccent} strokeWidth={1.8} />
                    ) : (
                      <IconFileText size={16} color={colors.primaryAccent} strokeWidth={1.8} />
                    )}
                  </View>

                  <View className="flex-1">
                    <Text
                      className="text-[13px] font-bold text-[#141822] dark:text-[#F2F5FC]"
                      numberOfLines={1}
                    >
                      {food.name}
                    </Text>
                    <Text className="text-[11px] font-medium text-[#575F70] dark:text-[#B6C2D7]">
                      {portionLabel}
                    </Text>
                  </View>

                  <Text className="text-[12px] font-semibold text-[#141822] tabular-nums dark:text-[#F2F5FC]">
                    {portion.calories} kcal
                  </Text>

                  {isSelected ? (
                    <IconCheck size={16} color={colors.primaryAccent} strokeWidth={2.4} />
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
            ? 'bg-[#2954E8] active:opacity-90 dark:bg-[#5969C7]'
            : 'bg-[#E8EBF2] dark:bg-[#373D4B]'
        }`}
      >
        <Text
          className={`text-[14px] font-bold ${
            selectedFood ? 'text-white' : 'text-[#575F70] dark:text-[#B6C2D7]'
          }`}
        >
          Log to {MEAL_LABELS[mealType].toLowerCase()}
        </Text>
      </Pressable>
    </SheetModal>
  );
}
