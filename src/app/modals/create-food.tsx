import { useLocalSearchParams, useRouter } from 'expo-router';
import { IconCheck, IconChevronLeft } from '@/components/Icons';
import { useColorScheme } from 'nativewind';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FormContainer } from '@/components/FormContainer';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { StyledInput } from '@/components/StyledInput';
import { getInputBorderClass, getThemeColors } from '@/constants/theme';
import { createFood, getFoodById, updateFood } from '@/db/foodQueries';
import {
  calculateCalories,
  getDefaultPortionGrams,
  parseNumericInput,
  roundMacro,
} from '@/utils/macros';

interface MacroRowProps {
  label: string;
  dotClassName: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholderColor: string;
}

function MacroInputRow({
  label,
  dotClassName,
  value,
  onChangeText,
  placeholderColor,
}: MacroRowProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View
      className={`flex-row items-center gap-2.5 rounded-[14px] border bg-white px-3.5 py-3 dark:bg-[#2C313C] ${getInputBorderClass(
        focused
      )}`}
    >
      <View className={`h-[9px] w-[9px] rounded-full ${dotClassName}`} />
      <Text className="flex-1 text-[14px] font-semibold text-[#141822] dark:text-[#F2F5FC]">
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder="0"
        placeholderTextColor={placeholderColor}
        keyboardType="decimal-pad"
        className="min-w-[48px] py-0 text-right text-[16px] font-semibold text-[#141822] tabular-nums dark:text-[#F2F5FC]"
      />
      <Text className="text-[13px] font-medium text-[#575F70] dark:text-[#B6C2D7]">g</Text>
    </View>
  );
}

export default function CreateFoodModal() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const insets = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const parsedId = typeof params.id === 'string' ? Number(params.id) : NaN;
  const editingFoodId = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null;

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [portionGramsText, setPortionGramsText] = useState('');
  const [carbsText, setCarbsText] = useState('');
  const [proteinText, setProteinText] = useState('');
  const [fatText, setFatText] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editingFoodId === null) {
      return;
    }
    const existing = getFoodById(editingFoodId);
    if (!existing) {
      return;
    }
    setIsEditing(true);
    const portionGrams = getDefaultPortionGrams(existing);
    const scale = portionGrams / 100;
    setName(existing.name);
    setPortionGramsText(String(roundMacro(portionGrams, 1)));
    setCarbsText(String(roundMacro(existing.carbs_per_100g * scale, 1)));
    setProteinText(String(roundMacro(existing.protein_per_100g * scale, 1)));
    setFatText(String(roundMacro(existing.fat_per_100g * scale, 1)));
  }, [editingFoodId]);

  const carbs = parseNumericInput(carbsText) ?? 0;
  const protein = parseNumericInput(proteinText) ?? 0;
  const fat = parseNumericInput(fatText) ?? 0;
  const previewCalories = Math.round(calculateCalories(carbs, protein, fat));

  const macroFields = [
    {
      label: 'Carbohydrates',
      dotClassName: 'bg-[#EAF0FF] dark:bg-[#73A6FF]',
      value: carbsText,
      setter: setCarbsText,
    },
    {
      label: 'Protein',
      dotClassName: 'bg-[#BACBFF] dark:bg-[#818CF8]',
      value: proteinText,
      setter: setProteinText,
    },
    {
      label: 'Fat',
      dotClassName: 'bg-[#B9D9FF] dark:bg-[#93C5FD]',
      value: fatText,
      setter: setFatText,
    },
  ] as const;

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

    let defaultPortionGrams: number;
    if (portionGramsText.trim() !== '') {
      const parsedPortion = parseNumericInput(portionGramsText);
      if (parsedPortion === null || parsedPortion <= 0) {
        setError('Portion size must be greater than 0g.');
        return;
      }
      defaultPortionGrams = roundMacro(parsedPortion, 1);
    } else {
      const macroSum = parsedCarbs + parsedProtein + parsedFat;
      defaultPortionGrams = macroSum > 100 ? Math.ceil(macroSum) : 100;
    }

    const scaleTo100 = 100 / defaultPortionGrams;
    const payload = {
      name: trimmedName,
      carbsPer100g: roundMacro(parsedCarbs * scaleTo100, 2),
      proteinPer100g: roundMacro(parsedProtein * scaleTo100, 2),
      fatPer100g: roundMacro(parsedFat * scaleTo100, 2),
      defaultPortionGrams,
    };

    if (isEditing && editingFoodId !== null) {
      updateFood(editingFoodId, payload);
    } else {
      createFood(payload);
    }
    router.back();
  };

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
              FOOD BUILDER
            </Text>
            <Text className="text-[40px] leading-[44px] font-semibold tracking-tight text-[#141822] dark:text-[#F2F5FC]">
              {isEditing ? 'Edit food' : 'New food'}
            </Text>
            <Text className="text-[14px] text-[#575F70] dark:text-[#B6C2D7]">
              Enter three macros for one portion. Calories are calculated automatically.
            </Text>
          </View>

          <View className="gap-3">
            <StyledInput
              label="Food name"
              value={name}
              onChangeText={(text) => {
                setName(text);
                setError(null);
              }}
              placeholder="e.g., Greek yogurt"
              returnKeyType="next"
            />

            <StyledInput
              label="Portion size (optional)"
              value={portionGramsText}
              onChangeText={(text) => {
                setPortionGramsText(text);
                setError(null);
              }}
              placeholder="100"
              suffix="g"
              keyboardType="decimal-pad"
              tabular
              className="py-2.5 text-[14px]"
            />
          </View>

          <View className="gap-2.5">
            <View className="flex-row items-baseline justify-between">
              <Text className="text-[23px] font-semibold tracking-tight text-[#141822] dark:text-[#F2F5FC]">
                Macros
              </Text>
              <Text className="text-[12px] font-semibold text-[#575F70] dark:text-[#B6C2D7]">
                Per portion
              </Text>
            </View>

            {macroFields.map((field) => (
              <MacroInputRow
                key={field.label}
                label={field.label}
                dotClassName={field.dotClassName}
                value={field.value}
                onChangeText={(text) => {
                  field.setter(text);
                  setError(null);
                }}
                placeholderColor={colors.textSecondary}
              />
            ))}
          </View>

          <View
            style={{ backgroundColor: colors.summaryCardBg }}
            className="gap-2 rounded-[20px] p-4"
          >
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
            <IconCheck size={14} color={colors.textSecondary} strokeWidth={2} />
            <Text className="text-[12px] font-medium text-[#575F70] dark:text-[#B6C2D7]">
              Available offline · Stored on this device
            </Text>
          </View>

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
              {isEditing ? 'Save changes' : 'Save food'}
            </Text>
          </Pressable>
        </View>
      </KeyboardStickyView>
    </ScreenWrapper>
  );
}
