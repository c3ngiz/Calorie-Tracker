# Update 05 — Drawer Bugfix, Icon Library, 1-to-1 Figma Dark Mode & Remaining Implementation Plan

This document audits every screen in the current app against the updated Figma file (`Team von _c3ngiz_ team library`, `node-id=0-1`, all 12 Light + 12 Dark frames), diagnoses why bottom drawers broke after [update_04.md](./update_04.md), specifies the free MIT icon library migration, and defines iterative implementation milestones where **every milestone leaves the app type-safe, exportable, and committed cleanly to Git**.

---

## 1. Bugfix: Bottom Drawers Not Opening Correctly After Update 04

### Root Causes in `src/components/SheetModal.tsx`
1. **Android `elevation` / `zIndex` Stacking Inversion (Primary Bug):**
   - In `SheetModal.tsx`, the `<Pressable>` backdrop applies `getLayerStyle('backdrop')` (`zIndex: 50`, `elevation: 10`), while its sibling wrapper (`<KeyboardAvoidingView>` or `<View pointerEvents="box-none">`) has **no `zIndex` or `elevation`** (`zIndex: 0`, `elevation: 0`).
   - On Android, child sorting inside a `ViewGroup` evaluates `elevation` at the direct-sibling level—not on nested grandchildren (`sheetContent` having `elevation: 12`). Because `10 > 0`, the backdrop renders **on top of** the drawer wrapper and intercepts all touches, making bottom/top drawers appear missing, dimmed out, or unresponsive.
   - **Fix:** Apply `getLayerStyle('modal')` and `Z_CLASS.modal` (`zIndex: 60`, `elevation: 12`) directly on the `KeyboardAvoidingView` / wrapper `View` (and keep `elevation: 0` on the transparent backdrop `Pressable` so no Android elevation shadow bleeds onto the overlay).
2. **`ScrollView` Flex Sizing Inside Auto-Height Sheets:**
   - When `scrollable` is `true` (used by `MoreSheets` and `food-library`), `<ScrollView style={{ flexShrink: 1 }}>` omits `flexGrow: 0` inside an unconstrained-height `maxHeight: '90%'` container, which can collapse or mismeasure content height in Yoga.
   - **Fix:** Set `style={{ flexGrow: 0, flexShrink: 1 }}` and `nestedScrollEnabled` on the internal `ScrollView`.
3. **Async `automaticOffset` Delay on `autoFocus` Sheets:**
   - `KeyboardAvoidingView` in `SheetModal` uses `automaticOffset`, which calls native `viewPositionInWindow` asynchronously on layout. Because the `KeyboardAvoidingView` already fills the full `statusBarTranslucent` / `navigationBarTranslucent` `Modal` window (`y = 0` to `screenHeight`), setting `automaticOffset={false}` makes layout measurement synchronous and reliable even when `autoFocus` opens the keyboard immediately (e.g., `Log weight`).

---

## 2. Free-to-Use Icon Library (`@tabler/icons-react-native`)

### Finding
- Figma's SVG icons (`bell_icon`, `sun_icon`, `lunch_icon`, `snack_icon`, `glass_icon`, `food_icon`, `target_icon`, etc.) use **Tabler Icons** stroke geometry (24×24 grid, clean rounded caps/joins, 1.8 normalized stroke weight).
- Currently the project only has `lucide-react-native` (`^1.92.0`, ISC) and does not have `@expo/vector-icons` or `@tabler/icons-react-native` installed.

### Plan
- Install **`@tabler/icons-react-native`** (MIT License — completely free for personal and commercial use, built directly on `react-native-svg` already installed at `15.16.0`).
- Replace `lucide-react-native` imports across all components and screens with exact Tabler equivalents (`IconHome`, `IconCalendar`, `IconTrendingUp`, `IconDots`, `IconBell`, `IconSunrise`, `IconSoup`, `IconMoon`, `IconApple`, `IconFlame`, `IconCheck`, `IconGlass`, `IconNotes` / `IconFileText`, `IconTarget`, `IconAdjustmentsHorizontal`, `IconDownload`, `IconShieldCheck`, `IconSearch`, `IconPlus`, `IconMinus`, `IconX`, `IconChevronLeft`, `IconChevronRight`, `IconChevronDown`, `IconTrash`, `IconPencil`, `IconCamera`) and remove unused `lucide-react-native` once migrated.
- Ensure consistent `stroke={1.8}`–`2.0` across all icons so light and dark mode strokes match Figma 1-to-1.

---

## 3. 1-to-1 Figma Dark Mode Design System Specification

The current codebase uses placeholder dark tokens (`#0B0E17`, `#141824`, `#1D2333`, `#252D40`, `#4F75FF`, `slate-*`). Below are the **exact 1-to-1 Figma hex values** extracted from all 12 `· Dark` frames (`#3324:2` through `#3324:1296`):

### 3.1 Color Palette Comparison

| Token / Role | Light Mode (Figma) | Dark Mode (Current App) | Dark Mode (Figma 1-to-1) |
|---|---|---|---|
| Canvas Background | `#FCFCFE` | `#0B0E17` | **`#21242C`** |
| Card / Surface | `#FFFFFF` | `#141824` | **`#2C313C`** |
| Elevated / Input / Inactive Pill | `#F2F4F8` | `#1D2333` | **`#373D4B`** |
| Drawer / Top & Bottom Panel | `#FFFFFF` | `#141824` | **`#2E333F`** |
| Bottom Tab Bar Background | `#FFFFFF` | `#141824` | **`#262A33`** |
| Card Border / Divider | `#E8EBF2` | `#252D40` | **`#414858`** |
| Input / Outlined Pill Border | `#E8EBF2` | `#252D40` | **`#606A80`** |
| Text Primary | `#141822` | `#F8FAFC` | **`#F2F5FC`** |
| Text Secondary / Muted | `#575F70` | `#94A3B8` | **`#B6C2D7`** |
| Primary Brand (Buttons / Active Pills) | `#2954E8` | `#4F75FF` | **`#5969C7`** |
| Primary Accent (Links / Icons / Active Tab Text) | `#2954E8` | `#6B8CFF` | **`#ADB9FF`** |
| Primary Soft / Tint / Active Tab Pill / Banner | `#EAF0FF` | `rgba(79,117,255,0.18)` | **`#3B4368`** |
| Hero Card Gradient (`115deg`) | `#2F60F7` -> `#213BB5` | `#345EF5` -> `#1E34A3` | **`#4D5BAB` (`0%`) -> `#333F7D` (`88%`)** |
| Hero Macro Sub-Tile Fill | `#2448C8` | `rgba(15,29,92,0.48)` | **`#4B58A3`** |
| Hero Calorie Ring Track | `rgba(255,255,255,0.24)` | `rgba(255,255,255,0.24)` | **`#8794DE`** (`strokeWidth: 6`) |
| Calculated Energy / Per Serving Card | `#2954E8` | `#4F75FF` | **`#3E4C94`** (divider **`#A9B4F6`**) |
| Modal Backdrop | `rgba(17, 27, 53, 0.42)` | `rgba(5, 8, 18, 0.65)` | **`rgba(26, 29, 38, 0.64)`** |
| Sheet Grab Handle | `#C5CDDC` | `#475569` | **`#64738F`** |
| Macro Dots (`C` / `P` / `F`) | `#EAF0FF` / `#BACBFF` / `#B9D9FF` | `#60A5FA` / `#818CF8` / `#93C5FD` | **`#73A6FF`** / `#BACBFF` / `#B9D9FF` |
| Chart Grid & Axis | `#E8EBF2` | `#252D40` | **`#414858`** |
| Chart Secondary Bar (Prior Days) | `#BACBFF` | `#3B56A8` | **`#7A88C9`** |
| Chart Active Bar / Line / Latest Dot | `#2954E8` | `#4F75FF` | **`#ADB9FF`** |
| Chart Goal Dashed Line | `#575F70` | `#94A3B8` | **`#9AAACB`** |
| Chart Weight Area Fill | `#2954E8` (soft fill) | `primary` opacity gradient | **`#3B4368`** |
| Chart Weight Hollow Dot Fill | `#FFFFFF` | `#141824` | **`#2C313C`** |

---

## 4. Screen-by-Screen Audit: Remaining Design & Functional Gaps

### 4.1 Dashboard (`src/app/(tabs)/index.tsx`, `CalorieRing.tsx`, `WeekStrip.tsx`, `MealIcon.tsx`)
- **Dark Mode Fidelity:**
  - `CalorieRing`: Update dark gradient (`#4D5BAB` -> `#333F7D`), sub-tile fill (`#4B58A3`), ring track (`#8794DE`), and `STROKE_WIDTH = 6` matching Figma (`87×87`).
  - `WeekStrip`: Update dark badge (`#3B4368` bg, `#ADB9FF` icon & text), unlogged day circles (`#373D4B`), past logged circles (`#3B4368` + `#ADB9FF` check), today logged circle (`#5969C7` + `#FFFFFF` check), and card surface/border (`#2C313C` / `#414858`).
  - `MealIcon`: Update dark container fill to `#3B4368` and icon tint to `#ADB9FF` (`colors.primaryAccent`).
  - Unread notification dot: `#2954E8` (light) / `#ADB9FF` (dark).
- **Functional Gap:**
  - `hasUnreadNotification` currently ignores `goals.meal_reminders_enabled` and `goals.weight_reminders_enabled` preferences stored in SQLite.

### 4.2 Notifications Drawer (`src/components/NotificationsDrawer.tsx`)
- **Dark Mode Fidelity:** `#2E333F` drawer surface, `#373D4B` check-in cards, `#2C313C` icon tiles, `#ADB9FF` icon tint, `rgba(26, 29, 38, 0.64)` backdrop.
- **Functional Gap:**
  - Currently always shows both the streak/meal check-in and weight check-in cards regardless of the user's `Reminders` settings (`meal_reminders_enabled`, `weight_reminders_enabled`). Filter or reflect those persisted preferences cleanly (with an empty-state card when both reminder types are turned off).

### 4.3 Diary (`src/app/(tabs)/diary.tsx`, `MealSection.tsx`, `CalendarDrawer.tsx`, `AddMealDrawer.tsx`)
- **Dark Mode Fidelity:**
  - Date bar `<`, pill, and `>`: `#373D4B` background, `#ADB9FF` calendar icon, `#F2F5FC` text.
  - Daily summary card: `#2C313C` card, `#414858` border, `#373D4B` macro sub-tiles.
  - Water card: `#2C313C` card, `#414858` border; filled glasses `#3B4368` + `#ADB9FF`; empty glasses `#373D4B` + `#B6C2D7`.
  - `CalendarDrawer`: `#2E333F` panel, `#373D4B` close & month buttons, `#5969C7` selected day, `#3B4368` highlighted days + `Jump to today` button (`#ADB9FF` text).
  - `AddMealDrawer`: `#2E333F` panel, `#64738F` grab handle, `#373D4B` search & inactive meal pills, `#5969C7` active pill & CTA, `#3B4368` selected food row with `#2C313C` icon tile.
- **Functional Gaps:**
  - **Edit Logged Diary Entry:** `MealSection.tsx` only allows deleting an entry (`onDeleteEntry`). Add `updateDiaryEntry(id, { grams, mealType })` in `src/db/diaryQueries.ts` and an inline/sheet portion editor when tapping an entry row inside an expanded meal card.

### 4.4 Progress (`src/app/(tabs)/progress.tsx`, `SimpleChart.tsx`)
- **Dark Mode Fidelity:**
  - Segmented pills: `#5969C7` active; `#2C313C` with `#606A80` border when inactive.
  - `SimpleChart`: Exact dark bar/line chart colors (`#414858` grid, `#7A88C9` prior bars, `#ADB9FF` latest bar & trend line, `#9AAACB` goal dashed line, `#3B4368` area fill, `#2C313C` hollow dot fill).
  - Delta pill (`−0.6 kg this week`): `#3B4368` bg with `#F2F5FC` text.
- **Functional Gaps:**
  - **Weight Entry Management:** Currently `Log weight` only upserts today's date with no way to log/backfill a past date or delete a mistaken weigh-in. Add date stepping (`<` / `>`) and a `Delete entry` action when editing an existing day's weigh-in inside the `Log weight` sheet.

### 4.5 More Hub (`src/app/(tabs)/more.tsx`, `MoreSheets.tsx`)
- **Dark Mode Fidelity:**
  - Profile, Tracking, and App cards (`#2C313C`, `#414858` border & dividers), icon tiles (`#3B4368` + `#ADB9FF`), and `Your data stays on this device` banner (`#3B4368` container + `#2C313C` inner shield tile).
- **Functional Gaps:**
  - **Avatar Picker (`user_goals.avatar_uri`):** SQLite already stores `avatar_uri` and Dashboard/More read it, yet `ProfileSheet` has no UI to change or reset the avatar. Add an avatar selector in `ProfileSheet` (choosing a custom image via `expo-image-picker` or picking from clean built-in initials/color presets, plus `Reset to default`).
  - **Units Preference (`Kilograms / Pounds`, `Milliliters / Fluid Ounces`):** Add `unit_system` (`'metric' | 'imperial'`) to `user_goals` (backward-compatible `ALTER TABLE` migration) and wire `UnitsSheet` so switching units actually formats body weight (`kg` / `lb`) and water (`ml` / `fl oz`) across Dashboard, Diary, Progress, and More.
  - **Data Restore / Reset:** Add `importTrackingSnapshot(json)` or `resetLocalData()` option alongside `Export data` in `More` so backups are genuinely round-trippable offline.

### 4.6 Food Library, New Food, Recipe Builder & Custom Grams Logger
- **Figma Structural & Screen Parity (`Food library` `#3313:9` / `#3324:1078`):**
  - Remove the `< More` back link from `src/app/(tabs)/food-library.tsx` — Figma shows `Food library` as a full top-level collection view inside the 4-tab layout (`More` tab remains highlighted) starting directly with `YOUR COLLECTION` / `Food library`.
  - Match Figma's `Search` field border (`#606A80` dark / `#E8EBF2` light, `rounded-[14px]`), filter chips (`#2C313C` + `#414858` border dark), `+ New food` (`#5969C7` dark), `+ New recipe` (`#3B4368` dark), and saved list icon tiles (`#3B4368` / `#373D4B` dark).
- **Figma Docked Bottom Bar on `New food` & `Recipe builder`:**
  - Figma places a bottom divider + padded `Save food` / `Save recipe` bar (`#21242C` dark / `#FCFCFE` light) on both screens. Use `KeyboardStickyView` (or `KeyboardAvoidingView`) paired with matching `extraKeyboardSpace` on `FormContainer` so the footer matches Figma's docked layout 1-to-1 while staying cleanly above the keyboard.
- **Dark Mode Fidelity on Builders:**
  - `New food`: `#2C313C` input cards with `#606A80` border, `#73A6FF` / `#BACBFF` / `#B9D9FF` macro dots, `#3E4C94` `CALCULATED ENERGY` card.
  - `Recipe builder`: `#2C313C` inputs with `#606A80` border, `#373D4B` / `#3B4368` ingredient icon tiles, `#21242C` / `#3B4368` stepper buttons, `#3E4C94` `PER SERVING` card with `#A9B4F6` divider.
- **Functional Gaps:**
  - **Edit Food & Edit Recipe:** Support `?id=<foodId>` in `create-food.tsx` (`Edit food`) and `create-recipe.tsx` (`Edit recipe`), backed by `updateFood()` and `updateRecipe()` in `src/db/foodQueries.ts`, plus an `Edit` button inside the `Food library` item detail sheet.
  - **Portion Weight & Custom Ingredient Grams:** Allow optionally setting portion weight (`g`) in `create-food.tsx` (default `100g`) and tapping an ingredient row in `create-recipe.tsx` to type exact grams when `0.5×` steppers aren't granular enough.
  - **Pre-selected Food from Library:** Pass `foodId` when tapping `Log to diary` in `food-library.tsx` so `src/app/modals/add-food.tsx` pre-selects that item immediately.

---

## 5. Iterative Implementation Milestones

Every milestone below leaves the app **type-safe (`npx tsc --noEmit`), exportable (`npx expo export --platform android --platform ios`), and cleanly committed to Git**.

### Milestone 1 — Fix SheetModal Drawers & Install Free Icon Library (`@tabler/icons-react-native`)
- **Goal:** Restore all bottom/top drawers immediately and migrate all app icons to `@tabler/icons-react-native` (MIT).
- **Changes:**
  1. Fix `src/components/SheetModal.tsx`:
     - Move `getLayerStyle('modal')` and `Z_CLASS.modal` onto the `KeyboardAvoidingView` / wrapper `View` so Android `elevation` never places the backdrop above the drawer.
     - Remove `elevation` from the transparent backdrop `Pressable` (keeping `zIndex: Z_INDEX.backdrop`).
     - Pass `automaticOffset={false}` on full-screen `KeyboardAvoidingView` and `style={{ flexGrow: 0, flexShrink: 1 }}` + `nestedScrollEnabled` on the scrollable `ScrollView`.
  2. Install `@tabler/icons-react-native` (`npx expo install @tabler/icons-react-native`), replace all `lucide-react-native` imports across `src/`, and remove `lucide-react-native` from `package.json`.
- **Verification:** `npx tsc --noEmit` + `npx expo export --platform android --platform ios`
- **Commit:** `fix(drawers): fix SheetModal Android elevation stacking and migrate to Tabler icons`

---

### Milestone 2 — 1-to-1 Figma Dark Mode Palette & Core Component Parity
- **Goal:** Bring `theme.ts` and all shared UI components (`_layout.tsx`, `ScreenWrapper`, `SheetModal`, `StyledInput`, `SegmentedControl`, `MacroSummaryCard`, `CalorieRing`, `WeekStrip`, `MealIcon`, `SimpleChart`) into exact 1-to-1 parity with Figma Light & Dark frames.
- **Changes:**
  1. Update `THEME_COLORS.dark` in `src/constants/theme.ts` to Figma's exact hex palette (`#21242C`, `#2C313C`, `#373D4B`, `#2E333F`, `#262A33`, `#414858`, `#606A80`, `#F2F5FC`, `#B6C2D7`, `#5969C7`, `#ADB9FF`, `#3B4368`, `#3E4C94`, `#4D5BAB -> #333F7D`, `#4B58A3`, `#8794DE`, `rgba(26, 29, 38, 0.64)`, `#64738F`, chart colors `#7A88C9`, `#ADB9FF`, `#9AAACB`, `#3B4368`, `#2C313C`) and expose semantic helpers/classes.
  2. Update `src/app/(tabs)/_layout.tsx` tab bar colors (`#262A33` bg, `#414858` border, `#3B4368` active pill, `#ADB9FF` active tint, `#B6C2D7` inactive tint).
  3. Update `CalorieRing.tsx` (`STROKE_WIDTH = 6`, `#8794DE` dark ring track, `#4D5BAB -> #333F7D` gradient, `#4B58A3` tiles), `WeekStrip.tsx`, `MealIcon.tsx`, `SimpleChart.tsx` (exact dark SVG bar/line colors), `SheetModal.tsx`, `StyledInput.tsx`, `SegmentedControl.tsx`, `MacroSummaryCard.tsx`, and `ScreenWrapper.tsx`.
- **Verification:** `npx tsc --noEmit` + `npx expo export --platform android --platform ios`
- **Commit:** `feat(theme): match Figma dark mode palette and core components one-to-one`

---

### Milestone 3 — Tab Screens & Drawers Dark Mode Parity + Missing Tab Features
- **Goal:** Apply 1-to-1 Figma dark mode styling across Dashboard, Diary, Progress, More, and Drawers, and implement missing per-screen features.
- **Changes:**
  1. **Schema & Queries (`database.ts`, `diaryQueries.ts`, `progressQueries.ts`, `models.ts`):**
     - Add `unit_system TEXT NOT NULL DEFAULT 'metric'` to `user_goals` with backward-compatible `ALTER TABLE`.
     - Add `updateDiaryEntry(id, { grams, mealType })` in `diaryQueries.ts` and `deleteWeightLog(id)` in `progressQueries.ts`.
     - Add unit formatting/conversion helpers in `src/utils/units.ts` (`kg` <-> `lb`, `ml` <-> `fl oz`).
  2. **Dashboard & Notifications (`index.tsx`, `NotificationsDrawer.tsx`):**
     - Respect `meal_reminders_enabled` and `weight_reminders_enabled` for both the unread bell dot and displayed notification cards.
  3. **Diary (`diary.tsx`, `MealSection.tsx`, `CalendarDrawer.tsx`, `AddMealDrawer.tsx`):**
     - Apply exact Figma dark styling (`#373D4B`, `#2C313C`, `#414858`, `#2E333F`, `#5969C7`, `#ADB9FF`).
     - Allow tapping an entry inside `MealSection` to edit grams / meal type via a compact edit sheet or inline editor.
  4. **Progress (`progress.tsx`):**
     - Support date selection (`<` / `>`) and deleting an existing weigh-in inside the `Log weight` sheet, plus unit-aware `kg` / `lb` display.
  5. **More (`more.tsx`, `MoreSheets.tsx`):**
     - Add avatar selection / reset in `ProfileSheet` (persisted to `user_goals.avatar_uri`), working `Metric` / `Imperial` unit selector in `UnitsSheet`, and JSON backup import/reset alongside `Export data`.
- **Verification:** `npx tsc --noEmit` + `npx expo export --platform android --platform ios`
- **Commit:** `feat(tabs): complete tab dark mode parity, entry editing, avatar picker, and units`

---

### Milestone 4 — Food Library, New Food, Recipe Builder & Custom Logger Parity + Edit Flows
- **Goal:** Match Figma's `Food library`, `New food`, and `Recipe builder` light/dark designs 1-to-1 and complete edit/portion workflows.
- **Changes:**
  1. **`src/db/foodQueries.ts`:** Add `updateFood()` and `updateRecipe()` (transactional ingredient replacement + per-100g recalculation).
  2. **`src/app/(tabs)/food-library.tsx`:**
     - Remove the `< More` back link to match Figma (`#3313:9` / `#3324:1078`).
     - Apply exact dark mode colors (`#2C313C`, `#414858`, `#606A80`, `#5969C7`, `#3B4368`, `#373D4B`).
     - Add `Edit` action in the item detail `SheetModal` routing to `create-food` / `create-recipe` with `?id=...`, and pass `foodId` when routing to `modals/add-food`.
  3. **`src/app/modals/create-food.tsx` & `src/app/modals/create-recipe.tsx`:**
     - Support both create and edit (`?id=...`) modes.
     - Restore Figma's bottom divider + `Save food` / `Save recipe` bar using `KeyboardStickyView` + `extraKeyboardSpace` on `FormContainer` so it matches Figma visually while staying above the keyboard.
     - Apply exact dark colors (`#2C313C` fields, `#606A80` borders, `#73A6FF` carbs dot, `#3E4C94` energy/per-serving card with `#A9B4F6` divider).
  4. **`src/app/modals/add-food.tsx`:**
     - Support `?foodId=...` pre-selection and apply exact dark mode palette tokens.
- **Verification:** `npx tsc --noEmit` + `npx expo export --platform android --platform ios`
- **Commit:** `feat(library): add edit flows, docked keyboard-safe CTAs, and Figma dark parity`

---

### Milestone 5 — Final QA, Export & Android Release Build Verification
- **Goal:** Verify TypeScript, cross-platform Metro bundles, Android release APK, and interactive checklist across both Light and Dark themes.
- **Checks:**
  1. `npx tsc --noEmit` (0 errors).
  2. `npx expo export --platform android --platform ios` (clean bundle export).
  3. `.\gradlew.bat assembleRelease` in `android/` (clean Android release APK).
  4. Verify on device/emulator in both **Light** and **Dark** mode:
     - All bottom and top `SheetModal` drawers open cleanly above the backdrop and lift above the keyboard (`AddMealDrawer`, `CalendarDrawer`, `NotificationsDrawer`, `Log weight`, `Profile`, `Daily goals`, `Units`, `Reminders`, `Food detail`, `Ingredient picker`).
     - Every Tabler icon renders crisply in both modes.
     - Creating, editing, and deleting foods, recipes, diary entries, weigh-ins, profile avatar/name, units, and reminders work end-to-end offline.
- **Commit:** `chore: verify update 05 dark mode, drawers, icons, and remaining features`
