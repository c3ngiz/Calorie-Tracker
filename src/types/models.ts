export type MealType = 'breakfast' | 'lunch' | 'evening' | 'snacks';

export type ThemePreference = 'system' | 'light' | 'dark';

export type UnitSystem = 'metric' | 'imperial';

export const MEAL_TYPES: readonly MealType[] = ['breakfast', 'lunch', 'evening', 'snacks'] as const;

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  evening: 'Evening',
  snacks: 'Snacks',
};

export interface Food {
  id: number;
  name: string;
  carbs_per_100g: number;
  protein_per_100g: number;
  fat_per_100g: number;
  is_recipe: number;
  default_portion_grams: number;
  servings: number;
  created_at: string;
}

export interface RecipeIngredient {
  id: number;
  recipe_food_id: number;
  ingredient_food_id: number;
  grams: number;
}

export interface RecipeIngredientWithFood extends RecipeIngredient {
  ingredient_name: string;
  carbs_per_100g: number;
  protein_per_100g: number;
  fat_per_100g: number;
  default_portion_grams: number;
}

export interface DiaryEntry {
  id: number;
  date: string;
  meal_type: MealType;
  food_id: number;
  grams: number;
  created_at: string;
}

export interface DiaryEntryWithFood extends DiaryEntry {
  food_name: string;
  carbs_per_100g: number;
  protein_per_100g: number;
  fat_per_100g: number;
  is_recipe: number;
}

export interface WeightLog {
  id: number;
  date: string;
  weight_kg: number;
}

export interface WaterLog {
  id: number;
  date: string;
  amount_ml: number;
}

export interface UserGoals {
  id: number;
  calorie_target: number;
  carbs_target: number;
  protein_target: number;
  fat_target: number;
  water_target_ml: number;
  first_name: string;
  last_name: string;
  avatar_uri: string | null;
  theme_preference: ThemePreference;
  unit_system: UnitSystem;
  meal_reminders_enabled: number;
  weight_reminders_enabled: number;
}

export interface MacroBreakdown {
  calories: number;
  carbs: number;
  protein: number;
  fat: number;
}

export interface DailyCalorieSummary extends MacroBreakdown {
  date: string;
}

export interface RecipeIngredientInput {
  food: Pick<Food, 'id' | 'name' | 'carbs_per_100g' | 'protein_per_100g' | 'fat_per_100g'>;
  grams: number;
}

export interface WeekDayStatus {
  date: string;
  weekdayLabel: string;
  dayNumber: number;
  isToday: boolean;
  isFuture: boolean;
  calories: number;
  hasEntries: boolean;
  metGoal: boolean;
}

export interface CalendarGridCell {
  dateISO: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}
