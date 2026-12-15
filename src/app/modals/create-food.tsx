import { useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { FormContainer } from '@/components/FormContainer';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { getThemeColors } from '@/constants/theme';
import { createFood } from '@/db/foodQueries';
import { calculateCalories, parseNumericInput } from '@/utils/macros';

export default function CreateFoodModal() {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const [name, setName] = useState('');
  const [carbsText, setCarbsText] = useState('');
  const [proteinText, setProteinText] = useState('');
  const [fatText, setFatText] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const carbs = parseNumericInput(carbsText) ?? 0;
  const protein = parseNumericInput(proteinText) ?? 0;
  const fat = parseNumericInput(fatText) ?? 0;
  const previewCalories = Math.round(calculateCalories(carbs, protein, fat));

  const handleSave = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Enter a food name.');
      return;
    }

    const parsedCarbs = carbsText.trim() === '' ? 0 : parseNumericInput(carbsText);
    const parsedProtein = proteinText.trim() === '' ? 0 : parseNumericInput(proteinText);
    const parsedFat = fatText.trim() === '' ? 0 : parseNumericInput(fatText);

    if (
      parsedCarbs === null ||
      parsedProtein === null ||
      parsedFat === null ||
      parsedCarbs < 0 ||
      parsedProtein < 0 ||
      parsedFat < 0
    ) {
      setError('Macro values must be valid numbers of 0 or greater.');
      return;
    }

    if (parsedCarbs + parsedProtein + parsedFat > 100.01) {
      setError('Combined macros per 100g cannot exceed 100g.');
      return;
    }

    createFood({
      name: trimmedName,
      carbsPer100g: parsedCarbs,
      proteinPer100g: parsedProtein,
      fatPer100g: parsedFat,
    });
    router.back();
  };

  const getInputBorderClass = (field: string) =>
    focusedField === field
      ? 'border-emerald-600 dark:border-emerald-500'
      : 'border-zinc-200 dark:border-zinc-800';

  return (
    <ScreenWrapper edges={['top', 'bottom', 'left', 'right']}>
      <View className="flex-row items-center justify-between border-b border-zinc-200 bg-white px-4 py-3.5 dark:border-zinc-800 dark:bg-zinc-900">
        <Text className="text-lg font-bold text-zinc-900 dark:text-zinc-50">Create Food</Text>
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          accessibilityLabel="Close create food modal"
          className="h-9 w-9 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800"
        >
          <X size={18} color={colors.textPrimary} />
        </Pressable>
      </View>

      <FormContainer contentClassName="p-4 gap-4">
        <View className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <Text className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Nutrition Per 100g Preview
          </Text>
          <View className="mt-2 flex-row items-baseline justify-between">
            <Text className="text-3xl font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
              {previewCalories} kcal
            </Text>
            <Text className="text-xs text-zinc-500 dark:text-zinc-400">Derived automatically</Text>
          </View>
          <View className="mt-3 flex-row gap-2">
            <View className="flex-1 rounded-xl bg-zinc-100 px-3 py-2 dark:bg-zinc-800">
              <Text className="text-xs font-medium text-sky-600 dark:text-sky-400">Carbs</Text>
              <Text className="mt-0.5 text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                {Math.max(0, carbs).toFixed(1)}g
              </Text>
            </View>
            <View className="flex-1 rounded-xl bg-zinc-100 px-3 py-2 dark:bg-zinc-800">
              <Text className="text-xs font-medium text-violet-600 dark:text-violet-400">
                Protein
              </Text>
              <Text className="mt-0.5 text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                {Math.max(0, protein).toFixed(1)}g
              </Text>
            </View>
            <View className="flex-1 rounded-xl bg-zinc-100 px-3 py-2 dark:bg-zinc-800">
              <Text className="text-xs font-medium text-amber-600 dark:text-amber-400">Fat</Text>
              <Text className="mt-0.5 text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-50">
                {Math.max(0, fat).toFixed(1)}g
              </Text>
            </View>
          </View>
        </View>

        <View className="gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <View>
            <Text className="mb-1.5 text-sm font-medium text-zinc-900 dark:text-zinc-50">
              Food Name
            </Text>
            <TextInput
              value={name}
              onChangeText={(text) => {
                setName(text);
                setError(null);
              }}
              onFocus={() => setFocusedField('name')}
              onBlur={() => setFocusedField(null)}
              placeholder="e.g., Rolled Oats, Chicken Breast"
              placeholderTextColor={colors.textSecondary}
              returnKeyType="next"
              className={`rounded-xl border bg-zinc-100 px-3.5 py-3 text-base text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50 ${getInputBorderClass('name')}`}
            />
          </View>

          <View>
            <Text className="mb-1.5 text-sm font-medium text-sky-600 dark:text-sky-400">
              Carbohydrates (g per 100g)
            </Text>
            <TextInput
              value={carbsText}
              onChangeText={(text) => {
                setCarbsText(text);
                setError(null);
              }}
              onFocus={() => setFocusedField('carbs')}
              onBlur={() => setFocusedField(null)}
              placeholder="0"
              placeholderTextColor={colors.textSecondary}
              keyboardType="decimal-pad"
              className={`rounded-xl border bg-zinc-100 px-3.5 py-3 text-base text-zinc-900 tabular-nums dark:bg-zinc-800 dark:text-zinc-50 ${getInputBorderClass('carbs')}`}
            />
          </View>

          <View>
            <Text className="mb-1.5 text-sm font-medium text-violet-600 dark:text-violet-400">
              Protein (g per 100g)
            </Text>
            <TextInput
              value={proteinText}
              onChangeText={(text) => {
                setProteinText(text);
                setError(null);
              }}
              onFocus={() => setFocusedField('protein')}
              onBlur={() => setFocusedField(null)}
              placeholder="0"
              placeholderTextColor={colors.textSecondary}
              keyboardType="decimal-pad"
              className={`rounded-xl border bg-zinc-100 px-3.5 py-3 text-base text-zinc-900 tabular-nums dark:bg-zinc-800 dark:text-zinc-50 ${getInputBorderClass('protein')}`}
            />
          </View>

          <View>
            <Text className="mb-1.5 text-sm font-medium text-amber-600 dark:text-amber-400">
              Fat (g per 100g)
            </Text>
            <TextInput
              value={fatText}
              onChangeText={(text) => {
                setFatText(text);
                setError(null);
              }}
              onFocus={() => setFocusedField('fat')}
              onBlur={() => setFocusedField(null)}
              placeholder="0"
              placeholderTextColor={colors.textSecondary}
              keyboardType="decimal-pad"
              className={`rounded-xl border bg-zinc-100 px-3.5 py-3 text-base text-zinc-900 tabular-nums dark:bg-zinc-800 dark:text-zinc-50 ${getInputBorderClass('fat')}`}
            />
          </View>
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
          <Text className="text-base font-semibold text-white dark:text-zinc-950">Save Food</Text>
        </Pressable>
      </FormContainer>
    </ScreenWrapper>
  );
}
