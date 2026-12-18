import { getDatabase } from '@/db/database';
import type { DiaryEntryWithFood, MacroBreakdown, MealType } from '@/types/models';
import { calculateMacrosForPortion, sumMacros } from '@/utils/macros';

export interface AddDiaryEntryInput {
  date: string;
  mealType: MealType;
  foodId: number;
  grams: number;
}

export const DIARY_ENTRY_WITH_FOOD_SELECT = `
  SELECT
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
  INNER JOIN foods f ON d.food_id = f.id`;

/**
 * Aggregates chronological diary entries by date into macro totals and entry counts.
 */
export function aggregateEntriesByDate(
  entries: ReadonlyArray<DiaryEntryWithFood>
): Array<{ date: string; totals: MacroBreakdown; entryCount: number }> {
  const grouped = new Map<string, DiaryEntryWithFood[]>();
  for (const entry of entries) {
    const existing = grouped.get(entry.date);
    if (existing) {
      existing.push(entry);
    } else {
      grouped.set(entry.date, [entry]);
    }
  }

  const summaries: Array<{ date: string; totals: MacroBreakdown; entryCount: number }> = [];
  for (const [date, dateEntries] of grouped.entries()) {
    summaries.push({
      date,
      totals: sumMacros(dateEntries.map((entry) => calculateMacrosForPortion(entry, entry.grams))),
      entryCount: dateEntries.length,
    });
  }
  return summaries;
}

/**
 * Returns all logged diary entries for a given YYYY-MM-DD date joined with food macro info.
 */
export function getEntriesForDate(date: string): DiaryEntryWithFood[] {
  const db = getDatabase();
  return db.getAllSync<DiaryEntryWithFood>(
    `${DIARY_ENTRY_WITH_FOOD_SELECT}
     WHERE d.date = ?
     ORDER BY d.created_at ASC, d.id ASC`,
    [date]
  );
}

/**
 * Logs a food or recipe portion into the daily diary.
 */
export function addDiaryEntry(input: AddDiaryEntryInput): number {
  if (!Number.isFinite(input.grams) || input.grams <= 0) {
    throw new Error('Grams must be greater than 0.');
  }

  const db = getDatabase();
  const result = db.runSync(
    `INSERT INTO diary_entries (date, meal_type, food_id, grams)
     VALUES (?, ?, ?, ?)`,
    [input.date, input.mealType, input.foodId, input.grams]
  );
  return result.lastInsertRowId;
}

/**
 * Updates the portion weight and/or meal category of an existing diary entry.
 */
export function updateDiaryEntry(
  id: number,
  input: { grams?: number; mealType?: MealType }
): void {
  const db = getDatabase();
  if (input.grams !== undefined) {
    if (!Number.isFinite(input.grams) || input.grams <= 0) {
      throw new Error('Grams must be greater than 0.');
    }
    db.runSync('UPDATE diary_entries SET grams = ? WHERE id = ?', [input.grams, id]);
  }
  if (input.mealType !== undefined) {
    db.runSync('UPDATE diary_entries SET meal_type = ? WHERE id = ?', [input.mealType, id]);
  }
}

/**
 * Deletes a single diary entry by ID.
 */
export function deleteDiaryEntry(id: number): void {
  const db = getDatabase();
  db.runSync('DELETE FROM diary_entries WHERE id = ?', [id]);
}

/**
 * Returns all distinct YYYY-MM-DD dates that have at least one diary entry, newest first.
 */
export function getDistinctLoggedDates(): string[] {
  const db = getDatabase();
  const rows = db.getAllSync<{ date: string }>(
    'SELECT DISTINCT date FROM diary_entries ORDER BY date DESC'
  );
  return rows.map((row) => row.date);
}

/**
 * Computes total calories, carbs, protein, and fat for a specific YYYY-MM-DD date.
 */
export function getDailyTotalsForDate(date: string): MacroBreakdown {
  const entries = getEntriesForDate(date);
  return sumMacros(entries.map((entry) => calculateMacrosForPortion(entry, entry.grams)));
}

/**
 * Returns a map of YYYY-MM-DD -> { calories, entryCount } across an inclusive date range.
 */
export function getDailyCaloriesMapForRange(
  startDate: string,
  endDate: string
): Map<string, { calories: number; entryCount: number }> {
  const db = getDatabase();
  const rows = db.getAllSync<DiaryEntryWithFood>(
    `${DIARY_ENTRY_WITH_FOOD_SELECT}
     WHERE d.date >= ? AND d.date <= ?
     ORDER BY d.date ASC, d.id ASC`,
    [startDate, endDate]
  );

  const result = new Map<string, { calories: number; entryCount: number }>();
  for (const day of aggregateEntriesByDate(rows)) {
    result.set(day.date, { calories: day.totals.calories, entryCount: day.entryCount });
  }
  return result;
}
