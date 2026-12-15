import type { Food, MacroBreakdown } from '@/types/models';

export type MacroSource = Pick<Food, 'carbs_per_100g' | 'protein_per_100g' | 'fat_per_100g'>;

/**
 * Returns the configured default portion weight in grams for a food or recipe (fallback 100g).
 */
export function getDefaultPortionGrams(food: Pick<Food, 'default_portion_grams'>): number {
  return food.default_portion_grams && food.default_portion_grams > 0
    ? food.default_portion_grams
    : 100;
}

export interface NormalizedRecipeResult {
  totalGrams: number;
  totalMacros: MacroBreakdown;
  per100g: {
    carbs_per_100g: number;
    protein_per_100g: number;
    fat_per_100g: number;
    calories_per_100g: number;
  };
}

export function roundMacro(value: number, decimals = 1): number {
  if (!Number.isFinite(value) || value <= 0) {
    return 0;
  }
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Parses a numeric text input (supporting both "." and "," decimal separators).
 * Returns null when empty or invalid.
 */
export function parseNumericInput(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.');
  if (normalized.length === 0) {
    return null;
  }
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  return parsed;
}

/**
 * Core Calorie Formula: (Carbs * 4) + (Protein * 4) + (Fat * 9).
 */
export function calculateCalories(carbs: number, protein: number, fat: number): number {
  const safeCarbs = Number.isFinite(carbs) && carbs > 0 ? carbs : 0;
  const safeProtein = Number.isFinite(protein) && protein > 0 ? protein : 0;
  const safeFat = Number.isFinite(fat) && fat > 0 ? fat : 0;
  return safeCarbs * 4 + safeProtein * 4 + safeFat * 9;
}

/**
 * Scales per-100g macro values to a specific portion in grams.
 */
export function calculateMacrosForPortion(food: MacroSource, grams: number): MacroBreakdown {
  if (!Number.isFinite(grams) || grams <= 0) {
    return { calories: 0, carbs: 0, protein: 0, fat: 0 };
  }
  const scale = grams / 100;
  const carbs = Math.max(0, food.carbs_per_100g) * scale;
  const protein = Math.max(0, food.protein_per_100g) * scale;
  const fat = Math.max(0, food.fat_per_100g) * scale;
  const calories = calculateCalories(carbs, protein, fat);

  return {
    calories: Math.round(calories),
    carbs: roundMacro(carbs, 1),
    protein: roundMacro(protein, 1),
    fat: roundMacro(fat, 1),
  };
}

/**
 * Sums total ingredient weights and macros, then normalizes values per 100g.
 */
export function normalizeRecipeTo100g(
  ingredients: ReadonlyArray<{ food: MacroSource; grams: number }>
): NormalizedRecipeResult {
  let totalGrams = 0;
  let totalCarbs = 0;
  let totalProtein = 0;
  let totalFat = 0;

  for (const item of ingredients) {
    if (!Number.isFinite(item.grams) || item.grams <= 0) {
      continue;
    }
    const scale = item.grams / 100;
    totalGrams += item.grams;
    totalCarbs += Math.max(0, item.food.carbs_per_100g) * scale;
    totalProtein += Math.max(0, item.food.protein_per_100g) * scale;
    totalFat += Math.max(0, item.food.fat_per_100g) * scale;
  }

  if (totalGrams <= 0) {
    return {
      totalGrams: 0,
      totalMacros: { calories: 0, carbs: 0, protein: 0, fat: 0 },
      per100g: {
        carbs_per_100g: 0,
        protein_per_100g: 0,
        fat_per_100g: 0,
        calories_per_100g: 0,
      },
    };
  }

  const per100Factor = totalGrams / 100;
  const carbsPer100g = roundMacro(totalCarbs / per100Factor, 2);
  const proteinPer100g = roundMacro(totalProtein / per100Factor, 2);
  const fatPer100g = roundMacro(totalFat / per100Factor, 2);
  const caloriesPer100g = Math.round(calculateCalories(carbsPer100g, proteinPer100g, fatPer100g));

  return {
    totalGrams: roundMacro(totalGrams, 1),
    totalMacros: {
      calories: Math.round(calculateCalories(totalCarbs, totalProtein, totalFat)),
      carbs: roundMacro(totalCarbs, 1),
      protein: roundMacro(totalProtein, 1),
      fat: roundMacro(totalFat, 1),
    },
    per100g: {
      carbs_per_100g: carbsPer100g,
      protein_per_100g: proteinPer100g,
      fat_per_100g: fatPer100g,
      calories_per_100g: caloriesPer100g,
    },
  };
}

/**
 * Aggregates multiple macro breakdowns into a single total.
 */
export function sumMacros(items: ReadonlyArray<MacroBreakdown>): MacroBreakdown {
  let carbs = 0;
  let protein = 0;
  let fat = 0;

  for (const item of items) {
    carbs += item.carbs;
    protein += item.protein;
    fat += item.fat;
  }

  return {
    calories: Math.round(calculateCalories(carbs, protein, fat)),
    carbs: roundMacro(carbs, 1),
    protein: roundMacro(protein, 1),
    fat: roundMacro(fat, 1),
  };
}
