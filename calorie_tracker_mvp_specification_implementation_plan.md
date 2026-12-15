# Calorie Tracker — MVP Specification & Iterative Implementation Plan

## 1. Product Overview
A minimalist, offline-first calorie and macro tracking mobile application where every food is built strictly from three macro values: **Carbohydrates**, **Protein**, and **Fat**. Users can combine individual foods into reusable **Recipes**, log meals across four daily categories, track daily streaks, and monitor calorie intake alongside body weight trends.

### Core Formula & Data Logic
Calories are never entered manually; they are always derived mathematically:
$$\text{Calories} = (\text{Carbs} \times 4) + (\text{Protein} \times 4) + (\text{Fat} \times 9)$$

* **Normalization:** Every food and recipe is stored in SQLite normalized **per 100g**.
* **Recipes as Foods:** Combining ingredients (e.g., `150g Rice` + `120g Tuna` + `10g Olive Oil` = `280g total`) calculates total macros, normalizes them to `100g`, and stores the result in the `foods` table with `is_recipe = 1` alongside a relational ingredient breakdown. Logging a recipe in the diary works identically to logging a single ingredient.

---

## 2. Tech Stack & Coding Principles

* **Framework:** React Native (Expo SDK) with TypeScript (`strict: true`)
* **Navigation:** Expo Router (file-based routing)
* **Styling:** NativeWind (Tailwind CSS for React Native) with Light & Dark mode support
* **Database:** `expo-sqlite` (synchronous API, zero ORM overhead)
* **Safe Area & Keyboard:** `react-native-safe-area-context` & `react-native-keyboard-controller` (or `KeyboardAvoidingView` + `ScrollView`)
* **Charts:** `react-native-gifted-charts` (lightweight bar & line charts)
* **Verification Strategy (No Emulator):** Every milestone must pass `npx tsc --noEmit` (TypeScript compiler check) and `npx expo export` (bundle verification) before committing, ensuring the app is 100% buildable and ready to run via Expo Go / Development Build on a physical phone at completion.

### Coding Principles
1. **SIMPLE:** Flat component hierarchies, plain SQLite queries, derived state over complex state managers.
2. **Offline-First & Deterministic:** All calculations happen locally on-device with zero network dependencies.
3. **Predictable Layering:** Strict adherence to centralized `Z_INDEX` and color tokens.

---

## 3. Visual Design System (Crisp Monochrome + Emerald)

### Surfaces & Borders
| Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| **App Canvas** | `bg-zinc-50` | `dark:bg-zinc-950` | Root screen background |
| **Card / Surface** | `bg-white` | `dark:bg-zinc-900` | Meal cards, dashboard widgets, modals |
| **Elevated / Input** | `bg-zinc-100` | `dark:bg-zinc-800` | Search bars, text inputs, inactive pills |
| **Subtle Border** | `border-zinc-200` | `dark:border-zinc-800` | `1px` card outlines & dividers (no dark mode shadows) |
| **Focus Border** | `border-emerald-600` | `dark:border-emerald-500` | Active text/number input fields |

### Typography & Accents
| Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| **Primary Text** | `text-zinc-900` | `dark:text-zinc-50` | Headings, calorie totals, food names |
| **Secondary Text** | `text-zinc-500` | `dark:text-zinc-400` | Subtitles, gram labels, dates |
| **Primary CTA** | `bg-emerald-600 text-white` | `dark:bg-emerald-500 dark:text-zinc-950` | `+ Log Food`, `Save`, primary actions |
| **Tinted Pill** | `bg-emerald-500/10 text-emerald-700` | `dark:bg-emerald-500/15 dark:text-emerald-400` | Streak badge, `+ Add` quick links |
| **Carbs Accent** | `bg-sky-500` / `text-sky-600` | `dark:text-sky-400` | Carb bars & badges |
| **Protein Accent** | `bg-violet-500` / `text-violet-600` | `dark:text-violet-400` | Protein bars & badges |
| **Fat Accent** | `bg-amber-500` / `text-amber-600` | `dark:text-amber-400` | Fat bars & badges |
| **Danger / Delete** | `text-rose-600` | `dark:text-rose-400` | Delete food/entry actions |

### Shape & Numbers
* **Cards & Modals:** `rounded-2xl`
* **Buttons & Inputs:** `rounded-xl`
* **Badges & Pills:** `rounded-full`
* **Numeric Readouts:** Always apply `tabular-nums` on calorie counters, macro grams, and weight readouts.

---

## 4. Global Z-Index Layer Scale & Rules

All z-index values must be imported from `src/constants/zIndex.ts`. Never use arbitrary z-index values in components.

| Layer Name | `zIndex` | Android `elevation` | NativeWind Class | Component Scope (Current & Future) |
| :--- | :---: | :---: | :--- | :--- |
| **`base`** | `0` | `0` | `z-0` | Standard scroll content, cards, meal sections, lists |
| **`raised`** | `10` | `2` | `z-10` | Active/dragged list items, active chart tooltips/crosshairs |
| **`sticky`** | `20` | `4` | `z-20` | Sticky screen headers, Diary horizontal date switcher, sticky section headers |
| **`fab`** | `30` | `6` | `z-30` | Floating Action Buttons (`+ Log Food`), bottom tab bar, docked keyboard bars |
| **`dropdown`** | `40` | `8` | `z-40` | Inline autocomplete search results, filter popovers, unit pickers |
| **`backdrop`** | `50` | `10` | `z-50` | Dimmed overlay (`bg-black/50`) behind drawers, bottom sheets, custom modals |
| **`modal`** | `60` | `12` | `z-[60]` | Bottom sheets, slide-up modals (`add-food`, `create-food`, `create-recipe`) |
| **`dialog`** | `70` | `16` | `z-[70]` | Centered confirmation alerts (e.g., "Delete Recipe?", "Reset Database?") |
| **`toast`** | `80` | `20` | `z-[80]` | Non-blocking feedback banners ("Food logged +320 kcal", "Undo delete") |
| **`system`** | `90` | `24` | `z-[90]` | Full-screen loading spinners, DB migration blockers, onboarding overlays |

### Z-Index Enforcement Rules
1. **Sync `zIndex` and `elevation`:** On Android, always pair `zIndex` with its matching `elevation` from `Z_ELEVATION` so native shadows match visual stacking.
2. **Root-Level Overlays:** Render `backdrop`, `modal`, `dialog`, and `toast` layers at the root layout level (`src/app/_layout.tsx`) rather than inside `ScrollView` or `overflow-hidden` cards.
3. **Neutral Wrappers:** `ScreenWrapper` (`SafeAreaView`) and `FormContainer` (`KeyboardAvoidingView`) stay at `base` (`z-0`) so they never trap child dropdowns in a lower stacking context.

---

## 5. SQLite Database Schema (5 Tables)

```sql
CREATE TABLE IF NOT EXISTS foods (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  carbs_per_100g REAL NOT NULL,
  protein_per_100g REAL NOT NULL,
  fat_per_100g REAL NOT NULL,
  is_recipe INTEGER NOT NULL DEFAULT 0,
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
  date TEXT NOT NULL, -- YYYY-MM-DD
  meal_type TEXT NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'evening', 'snacks')),
  food_id INTEGER NOT NULL,
  grams REAL NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (food_id) REFERENCES foods(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS weight_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL UNIQUE, -- YYYY-MM-DD (one weight entry per day, upserted)
  weight_kg REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS user_goals (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  calorie_target INTEGER NOT NULL DEFAULT 2200,
  carbs_target INTEGER NOT NULL DEFAULT 250,
  protein_target INTEGER NOT NULL DEFAULT 160,
  fat_target INTEGER NOT NULL DEFAULT 65,
  theme_preference TEXT NOT NULL DEFAULT 'system' CHECK (theme_preference IN ('system', 'light', 'dark'))
);
```

---

## 6. Folder Structure

```text
src/
├── app/
│   ├── (tabs)/
│   │   ├── _layout.tsx         # Bottom tab navigator (Dashboard, Diary, Progress, More)
│   │   ├── index.tsx           # Dashboard screen
│   │   ├── diary.tsx           # Diary screen (Breakfast, Lunch, Evening, Snacks)
│   │   ├── progress.tsx        # Progress screen (Calorie & Weight graphs + weight input)
│   │   └── more.tsx            # More screen (Targets, Foods/Recipes list, Theme switcher)
│   ├── modals/
│   │   ├── add-food.tsx        # Search foods/recipes, enter grams, log to meal
│   │   ├── create-food.tsx     # Build single food (Name, Carbs, Protein, Fat per 100g)
│   │   └── create-recipe.tsx   # Combine existing foods + gram weights into a recipe
│   └── _layout.tsx             # SafeAreaProvider, KeyboardProvider, Theme & SQLite init
├── components/
│   ├── ScreenWrapper.tsx       # SafeAreaView + canvas background (z-0)
│   ├── FormContainer.tsx       # KeyboardAvoidingView + ScrollView for keyboard safety
│   ├── ProgressBar.tsx         # Reusable calorie & macro progress bar
│   ├── MealSection.tsx         # Collapsible meal card (Breakfast/Lunch/Evening/Snacks)
│   └── SimpleChart.tsx         # Theme-aware wrapper for calorie & weight charts
├── constants/
│   ├── theme.ts                # Hex tokens for charts, icons, and tab bar in light/dark
│   └── zIndex.ts               # 10-tier Z_INDEX & Z_ELEVATION scale
├── db/
│   ├── database.ts             # SQLite connection, table creation, default goal seed
│   ├── foodQueries.ts          # CRUD for foods & transactional recipe creation
│   ├── diaryQueries.ts         # CRUD for daily entries, daily totals & streak calculation
│   └── progressQueries.ts      # Calorie history, weight logs & user_goals settings
├── utils/
│   ├── macros.ts               # Calorie formula, portion scaling & recipe normalization
│   └── date.ts                 # Local YYYY-MM-DD formatting & consecutive streak math
└── types/
    └── models.ts               # TypeScript interfaces for all DB rows & view models
```

---

## 7. Iterative Implementation Plan & Milestones

Each milestone is designed as a self-contained, runnable increment. Because testing happens on your physical phone once complete, **every milestone ends with an automated verification gate** (`npx tsc --noEmit` + `npx expo export`) before creating a Git commit.

---

### Milestone 1: Project Bootstrap, Theme Tokens & Navigation Shell
* **Goal:** Initialize the Expo TypeScript project with NativeWind, Safe Area, Keyboard handling, centralized constants, and the 4-tab navigation shell.
* **Implementation Annotations:**
  1. Scaffold Expo Router app with TypeScript (`npx create-expo-app@latest`).
  2. Install dependencies: `nativewind`, `tailwindcss`, `expo-sqlite`, `react-native-safe-area-context`, `react-native-keyboard-controller`, `lucide-react-native`, `react-native-gifted-charts`, `react-native-svg`.
  3. Configure `tailwind.config.js` with `darkMode: 'class'` and content paths pointing to `./src/**/*.{ts,tsx}`.
  4. Create `src/constants/zIndex.ts` (`Z_INDEX` & `Z_ELEVATION`) and `src/constants/theme.ts` (Option 1 Zinc + Emerald palette).
  5. Create `src/components/ScreenWrapper.tsx` (enforcing `SafeAreaView` and `bg-zinc-50 dark:bg-zinc-950` at `z-0`) and `src/components/FormContainer.tsx` (keyboard-avoiding scroll container).
  6. Create placeholder screens in `src/app/(tabs)/` (`index.tsx`, `diary.tsx`, `progress.tsx`, `more.tsx`) wired into `(tabs)/_layout.tsx` and root `src/app/_layout.tsx`.
* **Verification & Commit:**
  * Run `npx tsc --noEmit` and `npx expo export --platform android --platform ios`.
  * **Commit:** `feat(init): setup expo router, nativewind theme tokens, z-index scale, and tab shell`

---

### Milestone 2: Core Domain Models, Macro Math & Date Utilities
* **Goal:** Build and unit-verify pure TypeScript domain logic for calorie math, recipe per-100g normalization, and date/streak calculations.
* **Implementation Annotations:**
  1. Create `src/types/models.ts` defining `Food`, `RecipeIngredient`, `DiaryEntry`, `DiaryEntryWithFood`, `WeightLog`, `UserGoals`, and `MealType`.
  2. Create `src/utils/macros.ts`:
     * `calculateCalories(carbs, protein, fat)` -> `(carbs * 4) + (protein * 4) + (fat * 9)`
     * `calculateMacrosForPortion(food, grams)` -> scaled `{ calories, carbs, protein, fat }`
     * `normalizeRecipeTo100g(ingredients)` -> sums weights & macros, divides by `totalGrams / 100`.
  3. Create `src/utils/date.ts`:
     * `getTodayISO()` -> local `YYYY-MM-DD` (avoiding UTC midnight timezone bugs)
     * `shiftDateISO(dateStr, deltaDays)` -> `< Previous | Date | Next >` helper
     * `calculateStreak(loggedDatesISO[])` -> counts consecutive days ending today or yesterday.
* **Verification & Commit:**
  * Run `npx tsc --noEmit`.
  * **Commit:** `feat(core): add typescript models, macro/recipe math, and date streak helpers`

---

### Milestone 3: SQLite Database Layer & Query Modules
* **Goal:** Implement local SQLite persistence with automatic schema initialization, foreign key enforcement, and clean query functions.
* **Implementation Annotations:**
  1. Create `src/db/database.ts`:
     * Open `calorie_tracker.db` via `SQLite.openDatabaseSync()`.
     * Enable `PRAGMA foreign_keys = ON;`.
     * Create all 5 tables (`foods`, `recipe_ingredients`, `diary_entries`, `weight_logs`, `user_goals`) and seed default row `id = 1` in `user_goals`.
  2. Create `src/db/foodQueries.ts`:
     * `getAllFoods(searchQuery?)`, `createFood(...)`, `deleteFood(id)`.
     * `createRecipe(name, ingredients[])` using `db.withTransactionSync()` to insert the normalized food row (`is_recipe = 1`) and all `recipe_ingredients` rows atomically.
     * `getRecipeDetails(recipeFoodId)` to inspect ingredients of a saved recipe.
  3. Create `src/db/diaryQueries.ts`:
     * `getEntriesForDate(date)` (JOIN `diary_entries` with `foods`), `addDiaryEntry(...)`, `deleteDiaryEntry(id)`, `getDistinctLoggedDates()` (for streak calculation).
  4. Create `src/db/progressQueries.ts`:
     * `getDailyCalorieHistory(daysLimit)`, `getWeightLogs(daysLimit)`, `upsertWeightLog(date, weightKg)`, `getUserGoals()`, `updateUserGoals(...)`.
  5. Initialize `initDatabase()` inside `src/app/_layout.tsx` before rendering routes.
* **Verification & Commit:**
  * Run `npx tsc --noEmit` and `npx expo export`.
  * **Commit:** `feat(db): implement sqlite schema and query modules for foods, recipes, diary, and progress`

---

### Milestone 4: Food & Recipe Builder Modals + "More" Screen
* **Goal:** Allow users to create custom 3-macro foods, combine them into recipes, manage their food library, set daily macro targets, and toggle Light/Dark mode.
* **Implementation Annotations:**
  1. Build `src/app/modals/create-food.tsx`:
     * Inputs inside `FormContainer`: Food Name, Carbs (g/100g), Protein (g/100g), Fat (g/100g).
     * Live derived calorie preview (`tabular-nums`).
  2. Build `src/app/modals/create-recipe.tsx`:
     * Recipe Name input + searchable ingredient picker from `foods`.
     * Add/remove ingredients with gram inputs; live preview of total weight and normalized per-100g macros/calories.
  3. Build `src/app/(tabs)/more.tsx`:
     * **Appearance Selector:** `System` / `Light` / `Dark` segmented control synced with NativeWind `setColorScheme()` and `user_goals.theme_preference`.
     * **Daily Targets Form:** Edit Calorie, Carbs, Protein, and Fat goals with keyboard-safe inputs.
     * **Food & Recipe Library:** Searchable list of saved foods/recipes with badge indicators (`Recipe` vs `Food`) and delete actions.
* **Verification & Commit:**
  * Run `npx tsc --noEmit` and `npx expo export`.
  * **Commit:** `feat(foods): add food builder, recipe composer, targets, and theme settings`

---

### Milestone 5: Diary Screen & Food Logger Modal
* **Goal:** Build the daily food logging experience across Breakfast, Lunch, Evening, and Snacks.
* **Implementation Annotations:**
  1. Create `src/components/MealSection.tsx`:
     * Displays meal title (`Breakfast`, `Lunch`, `Evening`, `Snacks`), section calorie total, logged food rows (with gram amounts & macro summary), delete button, and `+ Add Food` button.
  2. Build `src/app/modals/add-food.tsx`:
     * Receives `date` and `mealType` params.
     * Search bar filtering both single foods and recipes; quick shortcut buttons to `+ New Food` or `+ New Recipe`.
     * Gram input field with real-time calculated Calories, Carbs, Protein, and Fat preview.
  3. Build `src/app/(tabs)/diary.tsx`:
     * Sticky date navigation bar (`< Yesterday | Today | Tomorrow >`) at `z-20` (`Z_INDEX.sticky`).
     * Daily summary strip at top + four `MealSection` cards below.
     * Auto-refreshes entries on screen focus (`useFocusEffect`).
* **Verification & Commit:**
  * Run `npx tsc --noEmit` and `npx expo export`.
  * **Commit:** `feat(diary): add daily meal diary and food logging modal`

---

### Milestone 6: Dashboard Screen (Streak, Progress & Quick Actions)
* **Goal:** Create the central home screen summarizing today's nutrition progress and active tracking streak.
* **Implementation Annotations:**
  1. Create `src/components/ProgressBar.tsx`:
     * Clean rounded bar supporting custom accent colors (`emerald`, `sky`, `violet`, `amber`), label, `current / target` readout in `tabular-nums`, and percentage fill capped at `100%`.
  2. Build `src/app/(tabs)/index.tsx`:
     * **Header:** Greeting + active **Streak Pill** (`🔥 X Day Streak` in `bg-emerald-500/10 text-emerald-700 dark:text-emerald-400`).
     * **Calorie Summary Card:** Large remaining/consumed calorie display (`tabular-nums`) + primary emerald `ProgressBar`.
     * **Macro Breakdown Card:** Three `ProgressBar` rows for Carbs (`sky-500`), Protein (`violet-500`), and Fat (`amber-500`).
     * **Quick Actions:** Primary `+ Log Food` button (opens `add-food` modal defaulting to current meal time) and secondary `+ Log Weight` shortcut.
* **Verification & Commit:**
  * Run `npx tsc --noEmit` and `npx expo export`.
  * **Commit:** `feat(dashboard): implement daily calorie/macro dashboard and streak counter`

---

### Milestone 7: Progress Screen (Calorie & Weight Graphs) & Final Polish
* **Goal:** Implement historical calorie and weight visualizations, keyboard-safe daily weight logging, and final pre-device audit.
* **Implementation Annotations:**
  1. Create `src/components/SimpleChart.tsx`:
     * Theme-aware wrapper around `react-native-gifted-charts` using `src/constants/theme.ts` so axis labels, gridlines, and bars/lines adapt cleanly to Light and Dark mode.
  2. Build `src/app/(tabs)/progress.tsx`:
     * **Timeframe Toggle:** `7D` / `30D` / `All` pill selector.
     * **Weight Logger Card:** Keyboard-safe numeric input (`weight_kg`) + `Save` button that upserts today's weight in SQLite.
     * **Calorie History Chart:** Bar/line chart displaying daily calorie totals against the target threshold.
     * **Weight Trend Chart:** Line chart displaying logged weight progression over the selected timeframe.
  3. **Final Pre-Device Audit:**
     * Verify all screens use `ScreenWrapper` and `FormContainer` so notches, home bars, and keyboards never obstruct inputs.
     * Verify every z-index references `src/constants/zIndex.ts`.
     * Confirm light and dark mode contrast across all 4 tabs and 3 modals.
* **Verification & Commit:**
  * Run `npx tsc --noEmit` and `npx expo export`.
  * **Commit:** `feat(progress): add calorie and weight charts with daily weight logging`