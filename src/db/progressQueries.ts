import { getDatabase } from '@/db/database';
import type {
  DailyCalorieSummary,
  DiaryEntry,
  DiaryEntryWithFood,
  Food,
  ThemePreference,
  UserGoals,
  WaterLog,
  WeightLog,
} from '@/types/models';
import { getTodayISO, shiftDateISO } from '@/utils/date';
import { calculateMacrosForPortion, sumMacros } from '@/utils/macros';

const DEFAULT_GOALS: UserGoals = {
  id: 1,
  calorie_target: 2000,
  carbs_target: 250,
  protein_target: 160,
  fat_target: 65,
  water_target_ml: 2000,
  first_name: 'Alex',
  last_name: 'Morgan',
  avatar_uri: null,
  theme_preference: 'system',
  meal_reminders_enabled: 1,
  weight_reminders_enabled: 1,
};

/**
 * Returns daily calorie and macro totals ordered chronologically.
 * When `daysLimit` is provided, restricts to the last N local calendar days (inclusive of today).
 */
export function getDailyCalorieHistory(daysLimit?: number): DailyCalorieSummary[] {
  const db = getDatabase();
  let entries: DiaryEntryWithFood[];

  if (daysLimit && daysLimit > 0) {
    const startDate = shiftDateISO(getTodayISO(), -(daysLimit - 1));
    entries = db.getAllSync<DiaryEntryWithFood>(
      `SELECT
         d.id,
         d.date,
         d.meal_type,
         d.food_id,
         d.grams,
         d.created_at,
         f.name AS food_name,
         f.carbs_per_100g,
         f.protein_per_100g,
         f.fat_per_100g,
         f.is_recipe
       FROM diary_entries d
       INNER JOIN foods f ON d.food_id = f.id
       WHERE d.date >= ?
       ORDER BY d.date ASC, d.id ASC`,
      [startDate]
    );
  } else {
    entries = db.getAllSync<DiaryEntryWithFood>(
      `SELECT
         d.id,
         d.date,
         d.meal_type,
         d.food_id,
         d.grams,
         d.created_at,
         f.name AS food_name,
         f.carbs_per_100g,
         f.protein_per_100g,
         f.fat_per_100g,
         f.is_recipe
       FROM diary_entries d
       INNER JOIN foods f ON d.food_id = f.id
       ORDER BY d.date ASC, d.id ASC`
    );
  }

  const byDate = new Map<string, DiaryEntryWithFood[]>();
  for (const entry of entries) {
    const list = byDate.get(entry.date);
    if (list) {
      list.push(entry);
    } else {
      byDate.set(entry.date, [entry]);
    }
  }

  const summaries: DailyCalorieSummary[] = [];
  for (const [date, dateEntries] of byDate.entries()) {
    const totals = sumMacros(dateEntries.map((e) => calculateMacrosForPortion(e, e.grams)));
    summaries.push({
      date,
      ...totals,
    });
  }

  return summaries;
}

/**
 * Returns weight logs ordered chronologically.
 * When `daysLimit` is provided, restricts to the last N local calendar days.
 */
export function getWeightLogs(daysLimit?: number): WeightLog[] {
  const db = getDatabase();
  if (daysLimit && daysLimit > 0) {
    const startDate = shiftDateISO(getTodayISO(), -(daysLimit - 1));
    return db.getAllSync<WeightLog>(
      'SELECT * FROM weight_logs WHERE date >= ? ORDER BY date ASC',
      [startDate]
    );
  }

  return db.getAllSync<WeightLog>('SELECT * FROM weight_logs ORDER BY date ASC');
}

/**
 * Returns the most recent logged body weight entry, if any.
 */
export function getLatestWeightLog(): WeightLog | null {
  const db = getDatabase();
  return db.getFirstSync<WeightLog>('SELECT * FROM weight_logs ORDER BY date DESC LIMIT 1');
}

/**
 * Upserts a body weight reading (kg) for a given YYYY-MM-DD date.
 */
export function upsertWeightLog(date: string, weightKg: number): void {
  if (!Number.isFinite(weightKg) || weightKg <= 0) {
    throw new Error('Weight must be greater than 0 kg.');
  }

  const db = getDatabase();
  db.runSync(
    `INSERT INTO weight_logs (date, weight_kg)
     VALUES (?, ?)
     ON CONFLICT(date) DO UPDATE SET weight_kg = excluded.weight_kg`,
    [date, weightKg]
  );
}

/**
 * Fetches user daily macro targets and theme preference from the singleton goals row.
 */
export function getUserGoals(): UserGoals {
  const db = getDatabase();
  const row = db.getFirstSync<UserGoals>('SELECT * FROM user_goals WHERE id = 1');
  if (!row) {
    return DEFAULT_GOALS;
  }
  return {
    ...DEFAULT_GOALS,
    ...row,
    meal_reminders_enabled: row.meal_reminders_enabled ?? 1,
    weight_reminders_enabled: row.weight_reminders_enabled ?? 1,
  };
}

export interface UpdateUserGoalsInput {
  calorie_target?: number;
  carbs_target?: number;
  protein_target?: number;
  fat_target?: number;
  water_target_ml?: number;
  first_name?: string;
  last_name?: string;
  avatar_uri?: string | null;
  theme_preference?: ThemePreference;
  meal_reminders_enabled?: number;
  weight_reminders_enabled?: number;
}

/**
 * Updates user goals, profile fields, and/or theme preference and returns the updated row.
 */
export function updateUserGoals(input: UpdateUserGoalsInput): UserGoals {
  const current = getUserGoals();
  const next: UserGoals = {
    id: 1,
    calorie_target: input.calorie_target ?? current.calorie_target,
    carbs_target: input.carbs_target ?? current.carbs_target,
    protein_target: input.protein_target ?? current.protein_target,
    fat_target: input.fat_target ?? current.fat_target,
    water_target_ml: input.water_target_ml ?? current.water_target_ml,
    first_name: input.first_name ?? current.first_name,
    last_name: input.last_name ?? current.last_name,
    avatar_uri: input.avatar_uri !== undefined ? input.avatar_uri : current.avatar_uri,
    theme_preference: input.theme_preference ?? current.theme_preference,
    meal_reminders_enabled:
      input.meal_reminders_enabled ?? current.meal_reminders_enabled,
    weight_reminders_enabled:
      input.weight_reminders_enabled ?? current.weight_reminders_enabled,
  };

  const db = getDatabase();
  db.runSync(
    `UPDATE user_goals
     SET calorie_target = ?,
         carbs_target = ?,
         protein_target = ?,
         fat_target = ?,
         water_target_ml = ?,
         first_name = ?,
         last_name = ?,
         avatar_uri = ?,
         theme_preference = ?,
         meal_reminders_enabled = ?,
         weight_reminders_enabled = ?
     WHERE id = 1`,
    [
      next.calorie_target,
      next.carbs_target,
      next.protein_target,
      next.fat_target,
      next.water_target_ml,
      next.first_name,
      next.last_name,
      next.avatar_uri,
      next.theme_preference,
      next.meal_reminders_enabled,
      next.weight_reminders_enabled,
    ]
  );

  return next;
}

/**
 * Returns logged water intake in milliliters for a given YYYY-MM-DD date.
 */
export function getWaterForDate(date: string): number {
  const db = getDatabase();
  const row = db.getFirstSync<{ amount_ml: number }>(
    'SELECT amount_ml FROM water_logs WHERE date = ?',
    [date]
  );
  return row?.amount_ml ?? 0;
}

/**
 * Adjusts logged water intake (ml) for a given YYYY-MM-DD date, clamped at 0ml minimum.
 */
export function addWaterForDate(date: string, deltaMl: number): number {
  const current = getWaterForDate(date);
  const nextAmount = Math.max(0, Math.round(current + deltaMl));
  setWaterForDate(date, nextAmount);
  return nextAmount;
}

/**
 * Upserts total water intake in milliliters for a given YYYY-MM-DD date.
 */
export function setWaterForDate(date: string, amountMl: number): void {
  const clamped = Math.max(0, Math.round(amountMl));
  const db = getDatabase();
  db.runSync(
    `INSERT INTO water_logs (date, amount_ml)
     VALUES (?, ?)
     ON CONFLICT(date) DO UPDATE SET amount_ml = excluded.amount_ml`,
    [date, clamped]
  );
}

/**
 * Builds an offline JSON snapshot of all tracking tables for local export/backup.
 */
export function exportTrackingSnapshot(): string {
  const db = getDatabase();
  const snapshot = {
    exported_at: new Date().toISOString(),
    goals: getUserGoals(),
    foods: db.getAllSync<Food>('SELECT * FROM foods ORDER BY id ASC'),
    diary_entries: db.getAllSync<DiaryEntry>('SELECT * FROM diary_entries ORDER BY date ASC, id ASC'),
    weight_logs: db.getAllSync<WeightLog>('SELECT * FROM weight_logs ORDER BY date ASC'),
    water_logs: db.getAllSync<WaterLog>('SELECT * FROM water_logs ORDER BY date ASC'),
  };
  return JSON.stringify(snapshot, null, 2);
}
