import { useRouter } from 'expo-router';
import { Check, ChevronLeft } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { FormContainer } from '@/components/FormContainer';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { getInputBorderClass, getThemeColors } from '@/constants/theme';
import { createFood } from '@/db/foodQueries';
import { calculateCalories, parseNumericInput, roundMacro } from '@/utils/macros';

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

    const macroSum = parsedCarbs + parsedProtein + parsedFat;
    const defaultPortionGrams = macroSum > 100 ? Math.ceil(macroSum) : 100;
    const scaleTo100 = 100 / defaultPortionGrams;

    createFood({
      name: trimmedName,
      carbsPer100g: roundMacro(parsedCarbs * scaleTo100, 2),
      proteinPer100g: roundMacro(parsedProtein * scaleTo100, 2),
      fatPer100g: roundMacro(parsedFat * scaleTo100, 2),
      defaultPortionGrams,
    });
    router.back();
  };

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
            FOOD BUILDER
          </Text>
          <Text className="text-[40px] leading-[44px] font-semibold tracking-tight text-[#141822] dark:text-slate-50">
            New food
          </Text>
          <Text className="text-[14px] text-[#575F70] dark:text-slate-400">
            Enter three macros for one portion. Calories are calculated automatically.
          </Text>
        </View>

        <View className="gap-1.5">
          <Text className="text-[13px] font-semibold text-[#141822] dark:text-slate-100">
            Food name
          </Text>
          <TextInput
            value={name}
            onChangeText={(text) => {
              setName(text);
              setError(null);
            }}
            onFocus={() => setFocusedField('name')}
            onBlur={() => setFocusedField(null)}
            placeholder="e.g., Greek yogurt"
            placeholderTextColor={colors.textSecondary}
            returnKeyType="next"
            className={`rounded-[13px] border bg-white px-3.5 py-3.5 text-[15px] font-medium text-[#141822] dark:bg-[#141824] dark:text-slate-50 ${getInputBorderClass(
              focusedField === 'name'
            )}`}
          />
        </View>

        <View className="gap-2.5">
          <View className="flex-row items-baseline justify-between">
            <Text className="text-[23px] font-semibold tracking-tight text-[#141822] dark:text-slate-50">
              Macros
            </Text>
            <Text className="text-[12px] font-semibold text-[#575F70] dark:text-slate-400">
              Per portion
            </Text>
          </View>

          <View
            className={`flex-row items-center gap-2.5 rounded-[14px] border bg-white px-3.5 py-3 dark:bg-[#141824] ${getInputBorderClass(
              focusedField === 'carbs'
            )}`}
          >
            <View className="h-[9px] w-[9px] rounded-full bg-[#EAF0FF] dark:bg-[#60A5FA]" />
            <Text className="flex-1 text-[14px] font-semibold text-[#141822] dark:text-slate-50">
              Carbohydrates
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
              className="min-w-[48px] py-0 text-right text-[16px] font-semibold text-[#141822] tabular-nums dark:text-slate-50"
            />
            <Text className="text-[13px] font-medium text-[#575F70] dark:text-slate-400">g</Text>
          </View>

          <View
            className={`flex-row items-center gap-2.5 rounded-[14px] border bg-white px-3.5 py-3 dark:bg-[#141824] ${getInputBorderClass(
              focusedField === 'protein'
            )}`}
          >
            <View className="h-[9px] w-[9px] rounded-full bg-[#BACBFF] dark:bg-[#818CF8]" />
            <Text className="flex-1 text-[14px] font-semibold text-[#141822] dark:text-slate-50">
              Protein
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
              className="min-w-[48px] py-0 text-right text-[16px] font-semibold text-[#141822] tabular-nums dark:text-slate-50"
            />
            <Text className="text-[13px] font-medium text-[#575F70] dark:text-slate-400">g</Text>
          </View>

          <View
            className={`flex-row items-center gap-2.5 rounded-[14px] border bg-white px-3.5 py-3 dark:bg-[#141824] ${getInputBorderClass(
              focusedField === 'fat'
            )}`}
          >
            <View className="h-[9px] w-[9px] rounded-full bg-[#B9D9FF] dark:bg-[#93C5FD]" />
            <Text className="flex-1 text-[14px] font-semibold text-[#141822] dark:text-slate-50">
              Fat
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
              className="min-w-[48px] py-0 text-right text-[16px] font-semibold text-[#141822] tabular-nums dark:text-slate-50"
            />
            <Text className="text-[13px] font-medium text-[#575F70] dark:text-slate-400">g</Text>
          </View>
        </View>

        <View className="gap-2 rounded-[20px] bg-[#2954E8] p-4 dark:bg-[#4F75FF]">
          <Text className="text-[10px] font-bold tracking-[1.35px] text-[#F0F5FF] uppercase">
            CALCULATED ENERGY
          </Text>
          <View className="flex-row items-baseline gap-1.5">
            <Text className="text-[42px] leading-[45px] font-semibold tracking-tight text-white tabular-nums">
              {previewCalories}
            </Text>
            <Text className="text-[13px] font-medium text-[#F0F5FF]">kcal per portion</Text>
          </View>
          <Text className="text-[12px] text-[#F0F5FF]">
            Carbohydrates × 4 + Protein × 4 + Fat × 9
          </Text>
        </View>

        <View className="flex-row items-center gap-1.5">
          <Check size={14} color={colors.textSecondary} />
          <Text className="text-[12px] font-medium text-[#575F70] dark:text-slate-400">
            Available offline · Stored on this device
          </Text>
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
          <Text className="text-[14px] font-semibold text-white">Save food</Text>
        </Pressable>
      </View>
    </ScreenWrapper>
  );
}
