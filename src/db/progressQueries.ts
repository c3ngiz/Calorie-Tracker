import { getDatabase } from '@/db/database';
import type {
  DailyCalorieSummary,
  DiaryEntryWithFood,
  ThemePreference,
  UserGoals,
  WeightLog,
} from '@/types/models';
import { getTodayISO, shiftDateISO } from '@/utils/date';
import { calculateMacrosForPortion, sumMacros } from '@/utils/macros';

const DEFAULT_GOALS: UserGoals = {
  id: 1,
  calorie_target: 2200,
  carbs_target: 250,
  protein_target: 160,
  fat_target: 65,
  theme_preference: 'system',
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
  return row ?? DEFAULT_GOALS;
}

export interface UpdateUserGoalsInput {
  calorie_target?: number;
  carbs_target?: number;
  protein_target?: number;
  fat_target?: number;
  theme_preference?: ThemePreference;
}

/**
 * Updates user goals and/or theme preference and returns the updated row.
 */
export function updateUserGoals(input: UpdateUserGoalsInput): UserGoals {
  const current = getUserGoals();
  const next: UserGoals = {
    id: 1,
    calorie_target: input.calorie_target ?? current.calorie_target,
    carbs_target: input.carbs_target ?? current.carbs_target,
    protein_target: input.protein_target ?? current.protein_target,
    fat_target: input.fat_target ?? current.fat_target,
    theme_preference: input.theme_preference ?? current.theme_preference,
  };

  const db = getDatabase();
  db.runSync(
    `UPDATE user_goals
     SET calorie_target = ?,
         carbs_target = ?,
         protein_target = ?,
         fat_target = ?,
         theme_preference = ?
     WHERE id = 1`,
    [
      next.calorie_target,
      next.carbs_target,
      next.protein_target,
      next.fat_target,
      next.theme_preference,
    ]
  );

  return next;
}
