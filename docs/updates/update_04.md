# Update 04 — Keyboard Overlap Bugfix & Codebase Simplification Plan

This document analyzes every remaining soft-keyboard overlap issue across the app, identifies dead code and structural duplication across `src/`, and defines self-contained implementation milestones where **every milestone leaves the app type-safe, exportable, and committed cleanly to Git**.

---

## 1. Root-Cause Analysis: Why the Keyboard Still Overlaps Input Fields

### 1.1 Platform & Navigation Context
- `android/gradle.properties` sets `edgeToEdgeEnabled=true` and `newArchEnabled=true`.
- `android/app/src/main/AndroidManifest.xml` sets `android:windowSoftInputMode="adjustResize"` on `MainActivity`.
- `src/app/_layout.tsx` mounts `<KeyboardProvider>` (`react-native-keyboard-controller` `1.22.7`) at the root without `statusBarTranslucent` / `navigationBarTranslucent`.
- **Key behavior in edge-to-edge mode:** On Android with `edgeToEdgeEnabled=true` + `KeyboardProvider`, `adjustResize` no longer resizes the app window automatically when the soft keyboard opens. Every screen and modal must explicitly handle keyboard insets/avoidance via `react-native-keyboard-controller` (`KeyboardAvoidingView`, `KeyboardAwareScrollView`, `KeyboardStickyView`).

### 1.2 Every Affected Screen & Input Field

#### A. Bottom-Sheet `<Modal>` Screens (4 Broken Flows)
React Native's `<Modal>` renders in a separate native dialog/window (`ReactModalHostView` on Android / separate overlay window on iOS). Bottom-aligned sheets (`<View className="flex-1 justify-end">`) inside `<Modal>` stay pinned to the bottom of the screen **behind** the keyboard unless explicitly shifted:

1. **Add Meal Drawer (`src/components/AddMealDrawer.tsx`):**
   - Renders `Search foods and recipes` `<TextInput>`, a `ScrollView` (`maxHeight: 220`), and the `Log to {meal}` button inside `<Modal transparent>` with **no** `KeyboardAvoidingView`, **no** `statusBarTranslucent`, and **no** `keyboardShouldPersistTaps="handled"`.
   - Focusing the search input causes the keyboard to overlap the results list and primary CTA (and on compact screens, the search area itself).

2. **Log Weight Sheet (`src/app/(tabs)/progress.tsx`):**
   - Renders `<StyledInput label="Body weight" autoFocus ... />` and `Save weight` inside `<Modal transparent>` -> `<View className="flex-1 justify-end">` with **no** `KeyboardAvoidingView`.
   - Because `autoFocus` opens the keyboard immediately upon tapping `+ Log weight`, the keyboard covers both the weight input and the `Save weight` button.

3. **More / Settings Sheets (`src/app/(tabs)/more.tsx`):**
   - `activeSheet === 'profile'`: Renders `First name` and `Last name` `<StyledInput>` fields inside a plain `<View>` inside `<Modal>` with **no** `KeyboardAvoidingView` or scroll wrapper. The keyboard covers the profile inputs and `Save profile` button.
   - `activeSheet === 'goals'`: Wraps 5 inputs (`Calories`, `Carbohydrates`, `Protein`, `Fat`, `Water target`) in `<FormContainer>` (`KeyboardAwareScrollView` with `style={{ flex: 1 }}`) inside a `justify-end` `<View className="max-h-[85%]">` bottom sheet in `<Modal>`.
     - `KeyboardAwareScrollView` only adds internal scroll padding/insets; it does **not** move the `justify-end` bottom-sheet container above the keyboard.
     - Placing `flex: 1` `KeyboardAwareScrollView` inside a shrink-wrapped bottom sheet without a `KeyboardAvoidingView` leaves the lower fields (`Protein`, `Fat`, `Water target`) and `Save goals` button hidden behind the keyboard.

4. **Ingredient Picker Sheet (`src/app/modals/create-recipe.tsx`):**
   - Renders `Search saved foods` `<TextInput>` and ingredient list inside `<Modal transparent>` (`pickerOpen`) with **no** `KeyboardAvoidingView`, **no** `statusBarTranslucent`, and **no** `keyboardShouldPersistTaps="handled"`.
   - Focusing the search bar hides the ingredient list under the keyboard, and tapping a food dismisses the keyboard instead of selecting the ingredient.

5. **Missing `statusBarTranslucent` on All `<Modal>` Components:**
   - None of the `<Modal>` overlays (`AddMealDrawer`, `CalendarDrawer`, `NotificationsDrawer`, `progress.tsx`, `more.tsx`, `food-library.tsx`, `create-recipe.tsx`) pass `statusBarTranslucent`. On Android edge-to-edge, omitting `statusBarTranslucent` causes a coordinate mismatch between the `Modal` window and `useWindowDimensions().height`, throwing off keyboard avoidance offsets.

#### B. Stack Modal Forms & `FormContainer` (`src/components/FormContainer.tsx`)
1. **Docked Footers Outside `FormContainer` (`src/app/modals/create-food.tsx`, `src/app/modals/create-recipe.tsx`):**
   - Both screens place a fixed bottom footer (`Save food` / `Save recipe`, ~75px tall) **below and outside** `<FormContainer>`.
   - Because the window does not resize in edge-to-edge mode:
     - The docked `Save` button stays pinned behind the keyboard while editing `Carbohydrates`, `Protein`, `Fat`, or `Servings`.
     - `FormContainer`'s `KeyboardAwareScrollView` calculates `visibleRect = screenHeight - keyboardHeight` (`bottomOffset = 28`, `extraKeyboardSpace = 16`) without accounting for the ~75px docked footer height, so lower inputs sit right at the top edge of the keyboard/footer boundary.
   - **Fix:** Move the `Save food` / `Save recipe` button inside `<FormContainer>` using `KeyboardAwareScrollView` `mode="layout"` (with `flexGrow: 1, justifyContent: 'space-between'` so the button remains anchored at the bottom when the keyboard is closed and flows naturally below the form when the keyboard is open), OR keep it docked with `KeyboardStickyView` + matching `extraKeyboardSpace`. Putting the action inside `FormContainer` with `mode="layout"` is simpler, avoids eating ~75px above the keyboard on smaller phones, and guarantees every input and the primary CTA scroll cleanly above the keyboard.

2. **Lower Search Bar & Portion Input (`src/app/modals/add-food.tsx`):**
   - When a food is selected, the `Selected Food` card (~220px tall) renders above the `Foods & Recipes` card, pushing `Search foods or recipes...` into the lower half of the viewport.
   - `FormContainer` defaults `bottomOffset={28}`, which only guarantees 28px below the focused `TextInput` itself—hiding the search results list underneath the keyboard.
   - Increasing `FormContainer` defaults (`bottomOffset = 48`, `extraKeyboardSpace = 24`) and moving `Search foods or recipes...` above or giving it ample bottom scroll space keeps both the input and top search results visible.

3. **Food Library Search (`src/app/(tabs)/food-library.tsx`):**
   - Uses a plain `<ScrollView>` without `keyboardShouldPersistTaps="handled"` or `FormContainer`, so tapping a filter pill or saved item while the search keyboard is open requires two taps (first tap dismisses the keyboard).

4. **`KeyboardProvider` Edge-to-Edge Flags (`src/app/_layout.tsx`):**
   - Pass `statusBarTranslucent` and `navigationBarTranslucent` explicitly on `<KeyboardProvider>` to match `edgeToEdgeEnabled=true` and avoid first-frame layout jumps on Android.

---

## 2. Codebase Simplification & Refactoring Audit

### 2.1 Dead Code & Unused Exports to Remove
- **Unused Components:**
  - `src/components/MealPickerDrawer.tsx` (104 lines; legacy Update 02 zinc/emerald drawer replaced by `AddMealDrawer.tsx`).
  - `src/components/ProgressBar.tsx` (78 lines; legacy Update 02 progress bars replaced by `CalorieRing.tsx` and Diary macro tiles).
- **Unused Functions / Constants:**
  - `src/utils/date.ts`: `formatDisplayDate`, `formatDateSubtitle`, `getWeekDatesISO`, `MON_FIRST_WEEKDAYS`.
  - `src/db/diaryQueries.ts`: `getRecentEntriesForDate`.
  - `src/db/progressQueries.ts`: `addWaterForDate`.
  - `src/constants/theme.ts`: Unused `ThemePalette` keys (`emerald`, `emeraldTint`, `carbs`, `protein`, `fat`, `water`) and `UI_CLASSES.inputBase`.

### 2.2 Duplicated UI Patterns to Consolidate

1. **Unified `SheetModal` Component (`src/components/SheetModal.tsx`):**
   - Currently **7 modal sheets across 6 files** (`AddMealDrawer.tsx`, `CalendarDrawer.tsx`, `NotificationsDrawer.tsx`, `progress.tsx`, `more.tsx`, `food-library.tsx`, `create-recipe.tsx`) repeat identical boilerplate:
     - `<Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>`
     - Backdrop `<Pressable>` with `Z_CLASS.backdrop` and `colors.backdrop`
     - Sheet container with `Z_CLASS.modal`, `rounded-t-[23px]` / `rounded-b-[23px]`, drag handle, title/subtitle header, `X` close button, and `useSafeAreaInsets()` padding.
   - Extracting a single `SheetModal` with `position?: 'bottom' | 'top'`, `keyboardAvoiding?: boolean`, `maxHeight?: DimensionValue`, `title`, `subtitle`, and `eyebrow` removes ~250+ lines of duplicated JSX **and** centralizes `statusBarTranslucent` + `KeyboardAvoidingView` (`behavior="padding"`) + constrained scrollable height so **every** sheet handles the soft keyboard properly.

2. **Unified `SegmentedControl` Component (`src/components/SegmentedControl.tsx`):**
   - Segmented pill groups are duplicated **6 times**:
     - `AddMealDrawer.tsx` (`MEAL_TYPES`)
     - `add-food.tsx` (`MEAL_TYPES`)
     - `progress.tsx` (`TIMEFRAME_ITEMS`)
     - `food-library.tsx` (`FILTER_OPTIONS`)
     - `more.tsx` (`THEME_OPTIONS`, duplicated twice in `'profile'` and `'units'`)
   - Replacing all 6 with a generic `<SegmentedControl<T> options={...} value={...} onChange={...} variant="pill" | "card" />` removes ~140 lines of repeated JSX.

3. **Enhanced `StyledInput` (`src/components/StyledInput.tsx`):**
   - Search bars are hand-rolled separately in `AddMealDrawer.tsx`, `food-library.tsx`, and `create-recipe.tsx`, while `add-food.tsx` uses `StyledInput` for search and a raw `TextInput` for grams.
   - `create-food.tsx` and `create-recipe.tsx` manually maintain `focusedField` state for raw `TextInput`s.
   - Adding a `variant?: 'outlined' | 'filled'` prop (and optional `clearable` button) to `StyledInput` lets all search bars and form fields use `StyledInput` consistently with zero manual `focusedField` boilerplate.

4. **Shared `MacroSummaryCard` / Data-Driven Macro Rows:**
   - The cobalt `PER SERVING` / `PER PORTION` 3-column macro card (`Carbohydrates`, `Protein`, `Fat`) is duplicated between `create-recipe.tsx` and `food-library.tsx`.
   - The 3-row macro input blocks in `create-food.tsx` and the 3-tile macro strips in `diary.tsx` / `add-food.tsx` repeat the same 3-column structure. Extracting a small `MacroColumns` / `MacroSummaryCard` component and using a `MACRO_FIELDS` config array in `create-food.tsx` eliminates repetitive copy-paste blocks.

5. **Decompose `MoreScreen` (`src/app/(tabs)/more.tsx` — 684 Lines):**
   - `more.tsx` is currently 684 lines because it inlines 5 identical settings rows, 2 copies of the theme selector, and 4 complete modal sheets.
   - Extract a lightweight `SettingsRow` component and move the 4 modal sheets (`ProfileSheet`, `GoalsSheet`, `UnitsSheet`, `RemindersSheet`) into `src/components/MoreSheets.tsx` powered by `SheetModal`. Also drive the 4 numeric goal inputs (`Calories`, `Carbohydrates`, `Protein`, `Fat`) from a compact field config or clean rows inside a scrollable `SheetModal`.

6. **Deduplicate Dashboard 2×2 Meal Grid (`src/app/(tabs)/index.tsx`):**
   - Lines 253–319 duplicate the exact same `.map((mealType) => ...)` card JSX twice (once for `['breakfast', 'lunch']` and once for `['evening', 'snacks']`). Unify into a single `MEAL_ROWS` loop.

### 2.3 Utility & Database Layer Simplifications
1. **`src/utils/macros.ts` — `getDefaultPortionGrams(food)`:**
   - `food.default_portion_grams && food.default_portion_grams > 0 ? food.default_portion_grams : 100` is duplicated **9 times** across `AddMealDrawer.tsx`, `add-food.tsx`, `create-recipe.tsx`, and `food-library.tsx`. Replace all 9 with `getDefaultPortionGrams(food)`.
2. **`src/db/diaryQueries.ts` & `src/db/progressQueries.ts`:**
   - Extract a shared `DIARY_ENTRY_WITH_FOOD_SELECT` SQL projection constant (currently repeated 4 times) and an `aggregateEntriesByDate()` helper shared by `getDailyCaloriesMapForRange` and `getDailyCalorieHistory`.
3. **`src/db/foodQueries.ts`:**
   - Consolidate the `trimmed.length > 0` vs empty-search SQL query duplication in `getAllFoods` and `getRecentFoods` by composing the `WHERE` clause and parameters dynamically.

---

## 3. Iterative Implementation Milestones

Each milestone below leaves the app **100% functional, type-safe (`npx tsc --noEmit`), and exportable (`npx expo export --platform android --platform ios`)** before committing.

### Milestone 1 — Dead Code Removal, Shared Macro Helper & Database Cleanup
- **Goal:** Remove unused files/exports and simplify the utility and SQLite data layers without changing UI behavior.
- **Changes:**
  1. Delete unused `src/components/MealPickerDrawer.tsx` and `src/components/ProgressBar.tsx`.
  2. Prune unused exports in `src/utils/date.ts` (`formatDisplayDate`, `formatDateSubtitle`, `getWeekDatesISO`, `MON_FIRST_WEEKDAYS`) and unused theme keys in `src/constants/theme.ts` (`emerald`, `emeraldTint`, `carbs`, `protein`, `fat`, `water`, `UI_CLASSES.inputBase`).
  3. Add `getDefaultPortionGrams(food)` to `src/utils/macros.ts` and adopt it across `AddMealDrawer.tsx`, `add-food.tsx`, `create-recipe.tsx`, and `food-library.tsx`.
  4. Simplify `src/db/diaryQueries.ts`, `src/db/progressQueries.ts`, and `src/db/foodQueries.ts`:
     - Remove unused `getRecentEntriesForDate` and `addWaterForDate`.
     - Extract shared `DIARY_ENTRY_WITH_FOOD_SELECT` constant and `aggregateEntriesByDate()` helper.
     - Parameterize the optional `WHERE name LIKE ?` clause in `getAllFoods` and `getRecentFoods`.
- **Verification:** `npx tsc --noEmit` + `npx expo export --platform android --platform ios`
- **Commit:** `refactor(core): remove dead code, extract portion helper, and simplify db queries`

---

### Milestone 2 — Keyboard Infrastructure & Reusable UI Primitives
- **Goal:** Fix root keyboard configuration and build the shared primitives (`SheetModal`, `FormContainer`, `StyledInput`, `SegmentedControl`, `MacroSummaryCard`) that prevent keyboard overlap and eliminate UI duplication.
- **Changes:**
  1. Update `src/app/_layout.tsx` to pass `statusBarTranslucent` and `navigationBarTranslucent` to `<KeyboardProvider>`.
  2. Update `src/components/FormContainer.tsx`:
     - Support `mode?: 'insets' | 'layout'` (default `'insets'`, `'layout'` for forms with bottom submit buttons).
     - Increase default `bottomOffset` to `48` and `extraKeyboardSpace` to `24` so input wrappers, helper captions, and error messages stay well above the keyboard.
     - Keep `keyboardShouldPersistTaps="handled"` and expose `contentContainerStyle` properly without conflicting `pb-10`/`pb-6` overrides.
  3. Create `src/components/SheetModal.tsx`:
     - Unified top/bottom drawer modal with `statusBarTranslucent` on `<Modal>`.
     - Wraps bottom sheets in `KeyboardAvoidingView` (`behavior="padding"`, `automaticOffset`) from `react-native-keyboard-controller` and caps sheet body height with `ScrollView keyboardShouldPersistTaps="handled"` when `scrollable` is enabled, guaranteeing focused inputs and action buttons always remain visible above the soft keyboard.
     - Renders consistent backdrop, drag handle, header/close `X` button, and safe-area bottom/top padding.
  4. Update `src/components/StyledInput.tsx` to support `variant?: 'outlined' | 'filled'` and optional clear (`X`) button so it covers all search bars and inputs.
  5. Create `src/components/SegmentedControl.tsx` and `src/components/MacroSummaryCard.tsx`.
- **Verification:** `npx tsc --noEmit` + `npx expo export --platform android --platform ios`
- **Commit:** `feat(ui): add keyboard-safe SheetModal, SegmentedControl, and refine FormContainer`

---

### Milestone 3 — Fix Keyboard Overlap in All Tab Modals & Drawers (`AddMealDrawer`, `Progress`, `More`, `Food Library`)
- **Goal:** Eliminate keyboard overlap across every `<Modal>` sheet on the tab screens and shrink `more.tsx` cleanly.
- **Changes:**
  1. Refactor `src/components/AddMealDrawer.tsx` to use `SheetModal` (`keyboardAvoiding`, `scrollable` results list) + `SegmentedControl` + filled `StyledInput` search bar so the search field, matching food rows, and `Log to {meal}` button stay visible above the keyboard.
  2. Refactor `src/components/CalendarDrawer.tsx` and `src/components/NotificationsDrawer.tsx` to use `SheetModal` (`position="top"`).
  3. Refactor `src/app/(tabs)/progress.tsx`:
     - Replace the inline Log weight `<Modal>` with `SheetModal` (`keyboardAvoiding`) so the `autoFocus` `Body weight` input and `Save weight` button lift cleanly above the keyboard.
     - Use `SegmentedControl` for timeframe pills (`7 days` / `30 days` / `90 days`).
  4. Refactor `src/app/(tabs)/more.tsx` and create `src/components/MoreSheets.tsx`:
     - Extract `SettingsRow` and move the 4 sheets (`ProfileSheet`, `GoalsSheet`, `UnitsSheet`, `RemindersSheet`) into `MoreSheets.tsx` using `SheetModal` (`keyboardAvoiding`, `scrollable` for `GoalsSheet`) and `SegmentedControl` for theme switching.
     - Remove the broken `FormContainer`-inside-`Modal` nesting in `GoalsSheet` so all 5 daily goal inputs + `Save goals` scroll and lift cleanly above the keyboard.
  5. Refactor `src/app/(tabs)/food-library.tsx` to use `SheetModal` (item details), `SegmentedControl` (`All` / `Foods` / `Recipes`), `MacroSummaryCard`, filled `StyledInput` search bar, and `keyboardShouldPersistTaps="handled"` on the screen `ScrollView`.
- **Verification:** `npx tsc --noEmit` + `npx expo export --platform android --platform ios`
- **Commit:** `fix(modals): eliminate keyboard overlap across drawers and simplify tab sheets`

---

### Milestone 4 — Fix Keyboard Overlap & Simplify Stack Forms (`create-food`, `create-recipe`, `add-food`, `Dashboard`)
- **Goal:** Ensure all Stack form screens keep every input and primary CTA accessible above the keyboard and eliminate remaining screen-level duplication.
- **Changes:**
  1. Refactor `src/app/modals/create-food.tsx`:
     - Move `Save food` inside `<FormContainer mode="layout">` (anchored to the bottom via `justify-between` when the keyboard is closed, scrolling cleanly below the form when the keyboard is open) so `Carbohydrates`, `Protein`, `Fat`, and `Save food` are never hidden behind the keyboard.
     - Replace manual `focusedField` state and 3 duplicated macro rows with `StyledInput` and a `MACRO_FIELDS` array.
  2. Refactor `src/app/modals/create-recipe.tsx`:
     - Move `Save recipe` inside `<FormContainer mode="layout">` so `Recipe name`, `Servings`, ingredients, and `Save recipe` never get trapped behind the keyboard.
     - Replace raw `TextInput`s with `StyledInput` (removing `focusedField`), replace the inline `PER SERVING` block with `MacroSummaryCard`, and replace the inline ingredient picker `<Modal>` with `SheetModal` (`keyboardAvoiding`, `scrollable`) + filled `StyledInput` search bar.
  3. Refactor `src/app/modals/add-food.tsx`:
     - Use `SegmentedControl` for `MEAL_TYPES`, `StyledInput` for `Portion (grams)`, and keep `Search foods or recipes...` + matching items accessible above the keyboard (`FormContainer` with generous `bottomOffset`).
  4. Simplify `src/app/(tabs)/index.tsx`:
     - Deduplicate the 2×2 meal card grid into a single `MEAL_ROWS` map without changing visual layout.
- **Verification:** `npx tsc --noEmit` + `npx expo export --platform android --platform ios`
- **Commit:** `fix(forms): keep form inputs and save actions above keyboard and simplify screens`

---

### Milestone 5 — End-to-End Verification & Device Keyboard Audit
- **Goal:** Validate static checks, native bundling, Android release build, and physical-device keyboard behavior on every input surface.
- **Checks:**
  1. `npx tsc --noEmit` (zero TypeScript errors).
  2. `npx expo export --platform android --platform ios` (clean bundle export).
  3. `.\gradlew.bat assembleRelease` in `android/` (clean Android release APK).
  4. Manual / device keyboard visibility checklist (verifying no input or primary CTA is overlapped, and tapping results works on the first tap without dismissing the keyboard first):
     - Dashboard / Diary -> `AddMealDrawer` search input + food list + `Log to ...` button.
     - Progress -> `+ Log weight` sheet (`Body weight` auto-focused input + `Save weight`).
     - More -> `On-device profile` sheet (`First name`, `Last name`, `Save profile`).
     - More -> `Daily goals` sheet (`Calories`, `Carbohydrates`, `Protein`, `Fat`, `Water target`, `Save goals`).
     - Food Library -> Search input + item tapping while keyboard is open.
     - New Food -> `Food name`, `Carbohydrates`, `Protein`, `Fat`, and `Save food`.
     - New Recipe -> `Recipe name`, `Servings`, `Add ingredient` search sheet, and `Save recipe`.
     - Log Food (Custom Grams) -> `Portion (grams)` and `Search foods or recipes...` (both before and after selecting a food).
- **Commit:** `chore: verify update 04 keyboard fixes and refactoring`
