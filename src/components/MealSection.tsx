import { IconPlus, IconTrash } from '@/components/Icons';
import { useColorScheme } from 'nativewind';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { MealIcon } from '@/components/MealIcon';
import { SegmentedControl, type SegmentedOption } from '@/components/SegmentedControl';
import { SheetModal } from '@/components/SheetModal';
import { StyledInput } from '@/components/StyledInput';
import { UI_CLASSES, getCardShadowStyle, getThemeColors } from '@/constants/theme';
import { updateDiaryEntry } from '@/db/diaryQueries';
import { MEAL_LABELS, MEAL_TYPES, type DiaryEntryWithFood, type MealType } from '@/types/models';
import { formatEntryTime } from '@/utils/date';
import { calculateMacrosForPortion, parseNumericInput, roundMacro, sumMacros } from '@/utils/macros';

interface MealSectionProps {
  mealType: MealType;
  entries: ReadonlyArray<DiaryEntryWithFood>;
  onDeleteEntry: (entryId: number) => void;
  onUpdateEntry?: (entryId: number, grams: number, mealType: MealType) => void;
  onAddMealPress: (mealType: MealType) => void;
}

const MEAL_OPTIONS: ReadonlyArray<SegmentedOption<MealType>> = MEAL_TYPES.map((type) => ({
  value: type,
  label: MEAL_LABELS[type],
}));

/**
 * Figma-styled meal card showing MealIcon, food summary, total kcal, and timestamp,
 * with inline expand to inspect, edit, or remove individual entries.
 */
export function MealSection({
  mealType,
  entries,
  onDeleteEntry,
  onUpdateEntry,
  onAddMealPress,
}: MealSectionProps) {
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);
  const [expanded, setExpanded] = useState(false);

  const [editingEntry, setEditingEntry] = useState<DiaryEntryWithFood | null>(null);
  const [editGramsText, setEditGramsText] = useState('');
  const [editMealType, setEditMealType] = useState<MealType>(mealType);
  const [editError, setEditError] = useState<string | null>(null);

  const entryMacros = entries.map((entry) => ({
    entry,
    macros: calculateMacrosForPortion(entry, entry.grams),
  }));

  const sectionTotals = sumMacros(entryMacros.map((item) => item.macros));
  const summaryNames = Array.from(new Set(entries.map((e) => e.food_name))).join(' · ');
  const latestTimestamp =
    entries.length > 0 ? formatEntryTime(entries[entries.length - 1].created_at) : '';

  const handleCardPress = () => {
    if (entries.length === 0) {
      onAddMealPress(mealType);
      return;
    }
    setExpanded((prev) => !prev);
  };

  const openEditModal = (entry: DiaryEntryWithFood) => {
    setEditingEntry(entry);
    setEditGramsText(String(roundMacro(entry.grams, 1)));
    setEditMealType(entry.meal_type);
    setEditError(null);
  };

  const handleSaveEntry = () => {
    if (!editingEntry) {
      return;
    }
    const parsedGrams = parseNumericInput(editGramsText);
    if (parsedGrams === null || parsedGrams <= 0 || parsedGrams > 5000) {
      setEditError('Enter a valid portion weight in grams.');
      return;
    }

    const roundedGrams = roundMacro(parsedGrams, 1);
    if (onUpdateEntry) {
      onUpdateEntry(editingEntry.id, roundedGrams, editMealType);
    } else {
      updateDiaryEntry(editingEntry.id, { grams: roundedGrams, mealType: editMealType });
    }
    setEditingEntry(null);
  };

  const handleDeleteFromModal = () => {
    if (!editingEntry) {
      return;
    }
    const id = editingEntry.id;
    setEditingEntry(null);
    onDeleteEntry(id);
  };

  return (
    <View
      style={getCardShadowStyle(colorScheme)}
      className={`rounded-[14px] ${UI_CLASSES.card}`}
    >
      <Pressable
        onPress={handleCardPress}
        className="flex-row items-center gap-2.5 px-2.5 py-3 active:opacity-85"
      >
        <MealIcon mealType={mealType} size={16} containerClassName="h-[33px] w-[33px] rounded-[13px]" />

        <View className="flex-1 gap-0.5">
          <Text className="text-[13px] font-bold text-[#141822] dark:text-[#F2F5FC]">
            {MEAL_LABELS[mealType]}
          </Text>
          <Text
            className="text-[11px] font-medium text-[#575F70] dark:text-[#B6C2D7]"
            numberOfLines={1}
          >
            {entries.length > 0 ? summaryNames : 'Tap to log'}
          </Text>
        </View>

        <View className="items-end gap-0.5">
          <Text className="text-[12px] font-bold text-[#141822] tabular-nums dark:text-[#F2F5FC]">
            {sectionTotals.calories} kcal
          </Text>
          {latestTimestamp ? (
            <Text className="text-[10px] font-medium text-[#575F70] tabular-nums dark:text-[#B6C2D7]">
              {latestTimestamp}
            </Text>
          ) : null}
        </View>
      </Pressable>

      {expanded && entryMacros.length > 0 ? (
        <View className="gap-1.5 border-t border-[#E8EBF2] px-2.5 py-2.5 dark:border-[#414858]">
          {entryMacros.map(({ entry, macros }) => (
            <Pressable
              key={entry.id}
              onPress={() => openEditModal(entry)}
              accessibilityLabel={`Edit ${entry.food_name}`}
              className="flex-row items-center justify-between gap-2 rounded-[10px] bg-[#F2F4F8] px-2.5 py-2 active:opacity-80 dark:bg-[#373D4B]"
            >
              <View className="flex-1">
                <Text
                  className="text-[12px] font-semibold text-[#141822] dark:text-[#F2F5FC]"
                  numberOfLines={1}
                >
                  {entry.food_name}
                </Text>
                <Text className="text-[10px] font-medium text-[#575F70] tabular-nums dark:text-[#B6C2D7]">
                  {Math.round(entry.grams)}g · C {macros.carbs}g · P {macros.protein}g · F{' '}
                  {macros.fat}g
                </Text>
              </View>

              <View className="flex-row items-center gap-2">
                <Text className="text-[12px] font-bold text-[#141822] tabular-nums dark:text-[#F2F5FC]">
                  {macros.calories} kcal
                </Text>
                <Pressable
                  onPress={() => onDeleteEntry(entry.id)}
                  hitSlop={8}
                  accessibilityLabel={`Delete ${entry.food_name}`}
                  className="p-1"
                >
                  <IconTrash size={14} color={colors.danger} strokeWidth={1.8} />
                </Pressable>
              </View>
            </Pressable>
          ))}

          <Pressable
            onPress={() => onAddMealPress(mealType)}
            className="mt-0.5 flex-row items-center justify-center gap-1 rounded-[10px] bg-[#EAF0FF] py-1.5 active:opacity-80 dark:bg-[#3B4368]"
          >
            <IconPlus size={13} color={colors.primaryAccent} strokeWidth={2} />
            <Text className="text-[11px] font-bold text-[#2954E8] dark:text-[#ADB9FF]">
              Add to {MEAL_LABELS[mealType].toLowerCase()}
            </Text>
          </Pressable>
        </View>
      ) : null}

      <SheetModal
        visible={editingEntry !== null}
        onClose={() => setEditingEntry(null)}
        title="Edit entry"
        subtitle={editingEntry?.food_name}
        keyboardAvoiding
        closeAccessibilityLabel="Close edit entry sheet"
      >
        <View className="gap-3.5">
          <View className="gap-1.5">
            <Text className="text-[13px] font-semibold text-[#141822] dark:text-[#F2F5FC]">
              Meal
            </Text>
            <SegmentedControl
              options={MEAL_OPTIONS}
              value={editMealType}
              onChange={setEditMealType}
              variant="filled"
            />
          </View>

          <StyledInput
            variant="filled"
            label="Portion"
            value={editGramsText}
            onChangeText={(text) => {
              setEditGramsText(text);
              setEditError(null);
            }}
            placeholder="100"
            keyboardType="decimal-pad"
            suffix="g"
            tabular
            autoFocus
          />

          {editError ? (
            <Text className="text-[12px] font-medium text-rose-600 dark:text-rose-400">
              {editError}
            </Text>
          ) : null}

          <View className="gap-2">
            <Pressable
              onPress={handleSaveEntry}
              className="h-[48px] items-center justify-center rounded-[14px] bg-[#2954E8] active:opacity-90 dark:bg-[#5969C7]"
            >
              <Text className="text-[14px] font-bold text-white">Save changes</Text>
            </Pressable>

            <Pressable
              onPress={handleDeleteFromModal}
              className="h-[44px] flex-row items-center justify-center gap-1.5 rounded-[14px] border border-rose-200 bg-rose-50 active:opacity-85 dark:border-rose-500/30 dark:bg-rose-950/40"
            >
              <IconTrash size={15} color={colors.danger} strokeWidth={1.8} />
              <Text className="text-[13px] font-bold text-rose-600 dark:text-rose-400">
                Delete entry
              </Text>
            </Pressable>
          </View>
        </View>
      </SheetModal>
    </View>
  );
}
