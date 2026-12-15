# Update 01 — UI/UX Improvements & Keyboard Bugfix

This document captures the planned improvements and bugfixes on top of the implemented MVP specification in [`calorie_tracker_mvp_specification_implementation_plan.md`](./calorie_tracker_mvp_specification_implementation_plan.md).

---

## 1. Dashboard Screen (`src/app/(tabs)/index.tsx`)

### 1.1 Header
- **Left:** User **avatar** (circular avatar image or initials fallback).
- **Next to Avatar (2 stacked lines, top to bottom):**
  - Line 1: Time-aware greeting (`Good morning` / `Good afternoon` / `Good evening`).
  - Line 2: User's full name (`Firstname Surname`).
- **Far Right:** Icon-only **notification button** using a **bell icon** (no label text).

### 1.2 Weekly Calendar & Tracking Strip
- Placed directly below the header.
- **Month Indicator:** Display the current month (e.g., `December 2026` or `December`) in a clear, usable position alongside/above the strip.
- **7-Day Row:**
  - Top row (single line): `Mon  Tue  Wed  Thu  Fri  Sat  Sun`
  - Bottom row: Corresponding calendar day numbers for that week (e.g., `17  18  19  20  21  22  23`).
- **Day States (Visual Indicators):**
  - **Current Day:** Distinctly highlighted.
  - **Tracked Days / Goal Status:** Clearly distinguish days where food was tracked vs. untracked (missed day) and whether the daily calorie goal was met vs. missed, so users can tell at a glance if they forgot to log or missed their target.

### 1.3 Daily Calorie Goal Visualization
- Placed below the weekly strip.
- **Replace the horizontal `ProgressBar`** for daily calories with a more engaging, non-horizontal visualization (e.g., a circular/arc **calorie ring gauge** or radial progress meter) displaying consumed, remaining/over, and target calories in `tabular-nums`.

### 1.4 Macro Breakdown + Water Tracker
- Placed below the calorie goal component.
- Displays **Protein**, **Carbohydrates**, **Fat**, and **Water** together.
- **Distinct, Intuitive Colors:**
  - **Water:** Dark / deep blue (e.g., `blue-700` / `blue-800` / `#1D4ED8`) with a quick-log control or target tracking (e.g., `ml` or `L` in `user_goals` / `water_logs`).
  - **Protein, Carbs, Fat:** Distinct per-macro accent colors that remain high-contrast in both Light and Dark mode.
- **Icon + Label Row Format:**
  - Each macro/water row renders an icon directly in front of the label, followed by the progress readout, e.g.:
    `[icon] Protein ... 68/120g`
    (applied consistently to Carbs, Fat, and Water).

### 1.5 Recent Meals Component (Full Remaining Height)
- Placed below the macro & water breakdown.
- Displays recently logged meals/entries for today.
- **Layout Requirement:** Must always stretch (`flex-1` / `flexGrow: 1` inside a full-height layout) to fill **100% of the remaining viewport height** down to the bottom tab bar, leaving no awkward empty space below — even when **zero foods are tracked** (empty state fills the remaining height cleanly).

---

## 2. Diary Screen (`src/app/(tabs)/diary.tsx`)

### 2.1 Improved Date Picker (Header)
- **Side Arrows:** Left and right arrow buttons (`<` / `>`) to step one day backward or forward at a time.
- **Calendar Icon Trigger:** Clicking the calendar icon opens a **month calendar picker** inside a **modal or top-opening drawer** (using the centralized `Z_INDEX.modal` / `Z_INDEX.backdrop` layers at root/screen overlay level).
  - Displays a full month grid allowing the user to tap any date to jump directly to it.
  - Includes left/right arrows inside the calendar header to switch between **months**.

### 2.2 Cardless Daily Summary
- Placed below the date picker.
- **Remove the outer card wrapper** (no rounded border box around the summary) so it sits cleanly inline on the screen layout.

### 2.3 Cardless Meal Lists with Horizontal Dividers (MyFitnessPal-style)
- Below the daily summary, display the four meal sections: **Breakfast**, **Lunch**, **Evening**, and **Snacks**.
- **Remove the individual card containers** from `MealSection` (`src/components/MealSection.tsx`).
- Separate sections with **subtle horizontal divider lines** (`border-b border-zinc-200 dark:border-zinc-800`) between meals.

### 2.4 Single Add-Meal Button + Meal Time Picker
- **Remove the per-meal `+ Add Food` buttons** inside each meal section.
- Provide **one single Add Meal action button** for the screen.
- Tapping this button opens a **modal or bottom drawer** where the user selects the target **meal time** (`Breakfast`, `Lunch`, `Evening`, `Snacks`) before/when adding food (linking into the food logger flow).

### 2.5 Full-Height Screen Layout
- Just like the Dashboard screen, ensure the Diary content container stretches to occupy the **full available screen height** without leaving unused blank space at the bottom.

---

## 3. Progress & Settings (`More`) Screens

- **Progress** (`src/app/(tabs)/progress.tsx`) and **More / Settings** (`src/app/(tabs)/more.tsx`) keep their current features and layout for now, except for fixing the keyboard obstruction bug described below.

---

## 4. Bugfix: Input Fields Stuck Below the Keyboard

### Symptom
- Text inputs near the lower half of scrollable screens — specifically observed on the **Food & Recipe search input** in the Settings/`More` screen (`src/app/(tabs)/more.tsx`) — remain hidden underneath the soft keyboard when focused, despite using `react-native-keyboard-controller`.

### Investigation & Fix Plan
1. **Replace `KeyboardAvoidingView` + `ScrollView` with `KeyboardAwareScrollView` in `src/components/FormContainer.tsx`:**
   - Currently `FormContainer` wraps a standard `ScrollView` inside `KeyboardAvoidingView` (`behavior={Platform.OS === 'ios' ? 'padding' : 'height'}`). A plain `ScrollView` does not automatically scroll the focused `TextInput` into view above the keyboard on Android/iOS, especially inside a bottom-tabbed screen (`(tabs)`).
   - Switch `FormContainer` to `KeyboardAwareScrollView` from `react-native-keyboard-controller`, configured with an appropriate `bottomOffset` (accounting for bottom tab bar / safe-area insets) and `keyboardShouldPersistTaps="handled"`.
2. **Verify Android Keyboard & Layout Config:**
   - Confirm `KeyboardProvider` remains mounted at the root (`src/app/_layout.tsx`) and verify `app.json` Android `softwareKeyboardLayoutMode` / edge-to-edge compatibility so `KeyboardAwareScrollView` receives accurate keyboard height metrics on physical devices.
3. **Regression Check Across All Inputs:**
   - Test focus & scroll behavior on:
     - `more.tsx`: Daily Targets inputs and Food & Recipe search bar.
     - `progress.tsx`: Today's Weight input.
     - `modals/add-food.tsx`: Portion grams input and search bar.
     - `modals/create-food.tsx`: Food Name, Carbs, Protein, Fat inputs.
     - `modals/create-recipe.tsx`: Recipe Name, ingredient gram inputs, and ingredient search bar.

---

## 5. Data & Schema Notes (For Implementation Phase)
- **User Profile (Avatar & Name):** Add storage for user display name (`first_name`, `last_name`) and optional avatar URI/preset (e.g., columns on `user_goals` or a small `user_profile` table) so the Dashboard header is persisted offline in SQLite.
- **Water Tracking:** Add `water_target_ml` to `user_goals` and a `water_logs` table (or daily `water_ml` column/table keyed by `YYYY-MM-DD`) to persist daily water intake offline alongside macro tracking.
