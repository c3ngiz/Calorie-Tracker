import { getDatabase } from '@/db/database';
import { aggregateEntriesByDate, DIARY_ENTRY_WITH_FOOD_SELECT } from '@/db/diaryQueries';
import type {
  DailyCalorieSummary,
  DiaryEntry,
  DiaryEntryWithFood,
  Food,
  ThemePreference,
  UnitSystem,
  UserGoals,
  WaterLog,
  WeightLog,
} from '@/types/models';
import { getTodayISO, shiftDateISO } from '@/utils/date';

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
  unit_system: 'metric',
  meal_reminders_enabled: 1,
  weight_reminders_enabled: 1,
};

/**
 * Returns daily calorie and macro totals ordered chronologically.
 * When `daysLimit` is provided, restricts to the last N local calendar days (inclusive of today).
 */
export function getDailyCalorieHistory(daysLimit?: number): DailyCalorieSummary[] {
  const db = getDatabase();
  const hasLimit = Boolean(daysLimit && daysLimit > 0);
  const whereClause = hasLimit ? 'WHERE d.date >= ?' : '';
  const params = hasLimit ? [shiftDateISO(getTodayISO(), -(daysLimit! - 1))] : [];

  const entries = db.getAllSync<DiaryEntryWithFood>(
    `${DIARY_ENTRY_WITH_FOOD_SELECT}
     ${whereClause}
     ORDER BY d.date ASC, d.id ASC`,
    params
  );

  return aggregateEntriesByDate(entries).map((day) => ({
    date: day.date,
    ...day.totals,
  }));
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
 * Deletes a single body weight log by ID.
 */
export function deleteWeightLog(id: number): void {
  const db = getDatabase();
  db.runSync('DELETE FROM weight_logs WHERE id = ?', [id]);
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
    unit_system: row.unit_system === 'imperial' ? 'imperial' : 'metric',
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
  unit_system?: UnitSystem;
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
    unit_system: input.unit_system ?? current.unit_system,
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
         unit_system = ?,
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
      next.unit_system,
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

/**
 * Restores a previously exported tracking snapshot JSON inside a transaction.
 */
export function importTrackingSnapshot(rawJson: string): void {
  const parsed = JSON.parse(rawJson) as Partial<{
    goals: Partial<UserGoals>;
    foods: Food[];
    diary_entries: DiaryEntry[];
    weight_logs: WeightLog[];
    water_logs: WaterLog[];
  }>;

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.foods)) {
    throw new Error('Invalid Calorie Tracker backup JSON.');
  }

  const db = getDatabase();
  db.withTransactionSync(() => {
    db.execSync(`
      DELETE FROM diary_entries;
      DELETE FROM recipe_ingredients;
      DELETE FROM foods;
      DELETE FROM weight_logs;
      DELETE FROM water_logs;
    `);

    if (parsed.goals) {
      updateUserGoals({
        calorie_target: parsed.goals.calorie_target ?? DEFAULT_GOALS.calorie_target,
        carbs_target: parsed.goals.carbs_target ?? DEFAULT_GOALS.carbs_target,
        protein_target: parsed.goals.protein_target ?? DEFAULT_GOALS.protein_target,
        fat_target: parsed.goals.fat_target ?? DEFAULT_GOALS.fat_target,
        water_target_ml: parsed.goals.water_target_ml ?? DEFAULT_GOALS.water_target_ml,
        first_name: parsed.goals.first_name ?? DEFAULT_GOALS.first_name,
        last_name: parsed.goals.last_name ?? DEFAULT_GOALS.last_name,
        avatar_uri: parsed.goals.avatar_uri ?? null,
        theme_preference: parsed.goals.theme_preference ?? DEFAULT_GOALS.theme_preference,
        unit_system: parsed.goals.unit_system === 'imperial' ? 'imperial' : 'metric',
        meal_reminders_enabled: parsed.goals.meal_reminders_enabled ?? 1,
        weight_reminders_enabled: parsed.goals.weight_reminders_enabled ?? 1,
      });
    }

    for (const f of parsed.foods ?? []) {
      db.runSync(
        `INSERT INTO foods (id, name, carbs_per_100g, protein_per_100g, fat_per_100g, is_recipe, default_portion_grams, servings, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          f.id,
          f.name,
          f.carbs_per_100g,
          f.protein_per_100g,
          f.fat_per_100g,
          f.is_recipe ?? 0,
          f.default_portion_grams ?? 100,
          f.servings ?? 1,
          f.created_at ?? new Date().toISOString(),
        ]
      );
    }

    for (const entry of parsed.diary_entries ?? []) {
      db.runSync(
        `INSERT INTO diary_entries (id, date, meal_type, food_id, grams, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [entry.id, entry.date, entry.meal_type, entry.food_id, entry.grams, entry.created_at]
      );
    }

    for (const w of parsed.weight_logs ?? []) {
      db.runSync('INSERT INTO weight_logs (id, date, weight_kg) VALUES (?, ?, ?)', [
        w.id,
        w.date,
        w.weight_kg,
      ]);
    }

    for (const wt of parsed.water_logs ?? []) {
      db.runSync('INSERT INTO water_logs (id, date, amount_ml) VALUES (?, ?, ?)', [
        wt.id,
        wt.date,
        wt.amount_ml,
      ]);
    }
  });
}

/**
 * Clears all local tracking logs and foods while resetting user goals to defaults.
 */
export function resetLocalData(): void {
  const db = getDatabase();
  db.withTransactionSync(() => {
    db.execSync(`
      DELETE FROM diary_entries;
      DELETE FROM recipe_ingredients;
      DELETE FROM foods;
      DELETE FROM weight_logs;
      DELETE FROM water_logs;
    `);
    updateUserGoals({ ...DEFAULT_GOALS });
  });
}
