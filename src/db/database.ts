import * as SQLite from 'expo-sqlite';

const DB_NAME = 'calorie_tracker.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let isInitialized = false;

/**
 * Returns the singleton synchronous SQLite database connection.
 */
export function getDatabase(): SQLite.SQLiteDatabase {
  if (!dbInstance) {
    dbInstance = SQLite.openDatabaseSync(DB_NAME);
  }
  return dbInstance;
}

/**
 * Initializes the SQLite schema, enables foreign key enforcement, and seeds default user goals.
 * Safe to call repeatedly.
 */
export function initDatabase(): void {
  const db = getDatabase();
  db.execSync('PRAGMA foreign_keys = ON;');

  if (isInitialized) {
    return;
  }

  db.execSync(`
    CREATE TABLE IF NOT EXISTS foods (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      carbs_per_100g REAL NOT NULL,
      protein_per_100g REAL NOT NULL,
      fat_per_100g REAL NOT NULL,
      is_recipe INTEGER NOT NULL DEFAULT 0,
      default_portion_grams REAL NOT NULL DEFAULT 100,
      servings REAL NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS recipe_ingredients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recipe_food_id INTEGER NOT NULL,
      ingredient_food_id INTEGER NOT NULL,
      grams REAL NOT NULL,
      FOREIGN KEY (recipe_food_id) REFERENCES foods(id) ON DELETE CASCADE,
      FOREIGN KEY (ingredient_food_id) REFERENCES foods(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS diary_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      meal_type TEXT NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'evening', 'snacks')),
      food_id INTEGER NOT NULL,
      grams REAL NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (food_id) REFERENCES foods(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS weight_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL UNIQUE,
      weight_kg REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS water_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL UNIQUE,
      amount_ml INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS user_goals (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      calorie_target INTEGER NOT NULL DEFAULT 2000,
      carbs_target INTEGER NOT NULL DEFAULT 250,
      protein_target INTEGER NOT NULL DEFAULT 160,
      fat_target INTEGER NOT NULL DEFAULT 65,
      water_target_ml INTEGER NOT NULL DEFAULT 2000,
      first_name TEXT NOT NULL DEFAULT 'Alex',
      last_name TEXT NOT NULL DEFAULT 'Morgan',
      avatar_uri TEXT,
      theme_preference TEXT NOT NULL DEFAULT 'system' CHECK (theme_preference IN ('system', 'light', 'dark')),
      unit_system TEXT NOT NULL DEFAULT 'metric' CHECK (unit_system IN ('metric', 'imperial')),
      meal_reminders_enabled INTEGER NOT NULL DEFAULT 1,
      weight_reminders_enabled INTEGER NOT NULL DEFAULT 1
    );

    CREATE INDEX IF NOT EXISTS idx_diary_entries_date ON diary_entries(date);
    CREATE INDEX IF NOT EXISTS idx_weight_logs_date ON weight_logs(date);
    CREATE INDEX IF NOT EXISTS idx_water_logs_date ON water_logs(date);
  `);

  const goalColumns = db.getAllSync<{ name: string }>('PRAGMA table_info(user_goals)');
  const goalColumnNames = new Set(goalColumns.map((col) => col.name));

  if (!goalColumnNames.has('water_target_ml')) {
    db.execSync('ALTER TABLE user_goals ADD COLUMN water_target_ml INTEGER NOT NULL DEFAULT 2000;');
  }
  if (!goalColumnNames.has('first_name')) {
    db.execSync("ALTER TABLE user_goals ADD COLUMN first_name TEXT NOT NULL DEFAULT 'Alex';");
  }
  if (!goalColumnNames.has('last_name')) {
    db.execSync("ALTER TABLE user_goals ADD COLUMN last_name TEXT NOT NULL DEFAULT 'Morgan';");
  }
  if (!goalColumnNames.has('avatar_uri')) {
    db.execSync('ALTER TABLE user_goals ADD COLUMN avatar_uri TEXT;');
  }
  if (!goalColumnNames.has('meal_reminders_enabled')) {
    db.execSync(
      'ALTER TABLE user_goals ADD COLUMN meal_reminders_enabled INTEGER NOT NULL DEFAULT 1;'
    );
  }
  if (!goalColumnNames.has('weight_reminders_enabled')) {
    db.execSync(
      'ALTER TABLE user_goals ADD COLUMN weight_reminders_enabled INTEGER NOT NULL DEFAULT 1;'
    );
  }
  if (!goalColumnNames.has('unit_system')) {
    db.execSync(
      "ALTER TABLE user_goals ADD COLUMN unit_system TEXT NOT NULL DEFAULT 'metric';"
    );
  }

  const foodColumns = db.getAllSync<{ name: string }>('PRAGMA table_info(foods)');
  const foodColumnNames = new Set(foodColumns.map((col) => col.name));

  if (!foodColumnNames.has('default_portion_grams')) {
    db.execSync('ALTER TABLE foods ADD COLUMN default_portion_grams REAL NOT NULL DEFAULT 100;');
  }
  if (!foodColumnNames.has('servings')) {
    db.execSync('ALTER TABLE foods ADD COLUMN servings REAL NOT NULL DEFAULT 1;');
  }

  db.execSync(`
    INSERT OR IGNORE INTO user_goals (
      id,
      calorie_target,
      carbs_target,
      protein_target,
      fat_target,
      water_target_ml,
      first_name,
      last_name,
      avatar_uri,
      theme_preference,
      unit_system,
      meal_reminders_enabled,
      weight_reminders_enabled
    ) VALUES (1, 2000, 250, 160, 65, 2000, 'Alex', 'Morgan', NULL, 'system', 'metric', 1, 1);
  `);

  isInitialized = true;
}
