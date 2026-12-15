# Update 03 — Figma Design System & Full Screen Redesign Plan

This document specifies the full visual and structural redesign based on the Figma file (`Team von _c3ngiz_ team library`, `node-id=0-1`), followed by self-contained implementation milestones where **every milestone leaves the app type-safe, exportable, and committed cleanly to Git**.

---

## 1. Visual Design System (Figma Tokens)

### 1.1 Color Palette
- **Light Mode (Figma Exact):**
  - Canvas Background: `#FCFCFE`
  - Card / Surface: `#FFFFFF`
  - Elevated / Subtle Surface: `#F2F4F8`
  - Border / Hairline Divider: `#E8EBF2`
  - Text Primary: `#141822`
  - Text Secondary / Muted: `#575F70`
  - Primary Brand Accent (Cobalt Blue): `#2954E8`
  - Primary Soft / Pill Tint: `#EAF0FF`
  - Hero Gradient: `115deg` linear gradient from `#2F60F7` (`0%`) to `#213BB5` (`88%`)
  - Hero Sub-Tile Fill: `#2448C8`
  - Hero Macro Accent Texts: `#FFFFFF` (Carbohydrates), `#C1F0EE` (Protein), `#B9D9FF` (Fat), `#F1F5FF` / `#F0F5FF` (Subtitle / Eyebrow)
  - Chart Secondary Bar / Accent: `#BACBFF`, `#87A0FF`
  - Modal Backdrop: `rgba(17, 27, 53, 0.42)`
- **Dark Mode Adaptation:**
  - Canvas Background: `#0B0E17`
  - Card / Surface: `#141824`
  - Elevated / Input Surface: `#1D2333`
  - Border / Hairline Divider: `#252D40`
  - Text Primary: `#F8FAFC`
  - Text Secondary: `#94A3B8`
  - Primary Accent: `#4F75FF`
  - Primary Soft / Pill Tint: `rgba(41, 84, 232, 0.20)`

### 1.2 Typography & Elevation
- **Type Scale:**
  - Display Page Title (`Progress`, `Food library`, `New food`, `New recipe`): `36px–43px` SemiBold/Bold, tight tracking
  - Hero Calorie Readout: `43px` Bold `tabular-nums`, tight tracking (`-0.04em`)
  - Drawer / Section Title: `22px–25px` Bold (`Today`, `Meal log`, `Logging streak`, `Daily summary`, `Meals`, `Choose a date`, `Add meal`, `Notifications`)
  - Card Title / Value: `13px–16px` Bold/SemiBold
  - Eyebrow Label: `10px` Bold uppercase, `letter-spacing: 1.35px` (`YOUR TRENDS`, `CALORIE INTAKE`, `BODY WEIGHT`, `YOUR COLLECTION`, `FOOD BUILDER`, `RECIPE BUILDER`, `CALCULATED ENERGY`, `PER SERVING`)
- **Shadows & Radii:**
  - Card Shadow (Light): `0px 3px 10px rgba(26, 38, 79, 0.07)` paired with `1px` `#E8EBF2` border
  - Hero Card Radius: `23px`; Standard Cards: `14px–20px`; Action Buttons & Inputs: `12px–15px`; Drawers: `23px`

### 1.3 Bottom Navigation Bar
- White surface (`#FFFFFF`) with `1px` top border (`#E8EBF2`) and dynamic bottom safe-area inset (`useSafeAreaInsets().bottom`).
- 4 tabs (`Dashboard`, `Diary`, `Progress`, `More`) inside rounded-2xl (`14px`) containers:
  - **Active tab:** `#EAF0FF` pill background, `#2954E8` icon and bold `10px` label.
  - **Inactive tabs:** transparent background, `#575F70` icon and medium `10px` label.

---

## 2. Screen-by-Screen Specification (All 10 Figma Frames)

### 2.1 Dashboard (`src/app/(tabs)/index.tsx`)
1. **Header:**
   - Left: `48×48` circular avatar (`assets/images/default-avatar.png` fallback or custom `avatar_uri`, with initials fallback), `Good morning/afternoon/evening,` (`12px` Medium `#575F70`), and `First Last` (`19px` Bold `#141822`).
   - Right: `45×45` rounded-xl (`13px`) white notification button with `#E8EBF2` border, shadow, bell icon, and `7×7` `#2954E8` unread dot when check-in items exist.
2. **Today Section & Hero Gradient Card:**
   - Title row: `Today` (`22px` Bold) + `Weekday, DD Mon` (`12px` SemiBold `#575F70`).
   - Hero card (`#2F60F7 -> #213BB5`):
     - Left: `Calories eaten`, `1,434 kcal` hero readout, `{left} kcal left of {target}` (or `{over} kcal over {target}`).
     - Right: `87×87` white circular progress ring with centered `{percent}%`.
     - Bottom 3 `#2448C8` sub-tiles: `Carbohydrates` (`g`), `Protein` (`g` in `#C1F0EE`), `Fat` (`g` in `#B9D9FF`).
3. **Meal log Section (2×2 Grid):**
   - Header: `Meal log` + `View diary >` link (`#2954E8`) navigating to `/(tabs)/diary`.
   - 2×2 grid of cards (`Breakfast`, `Lunch`, `Evening`, `Snacks`): each shows a `29×29` `#EAF0FF` meal icon circle, right-aligned `{kcal} kcal`, bold meal title, and 1-line summary of logged foods (or `Tap to log` when empty). Tapping a card opens the **Add meal drawer** pre-selected to that meal.
4. **Logging streak Section:**
   - Header: `Logging streak` + `#EAF0FF` pill badge (`flame` + `{n} days`).
   - Card with 7-day rolling strip ending today (`Wed .. Tue`): `26×26` circle per day (`#2954E8` + white check for today logged, `#EAF0FF` + `#2954E8` check for past logged days, muted `#F2F4F8` for unlogged days). Tapping any day navigates to Diary for that date.

### 2.2 Notifications Top Drawer (`src/components/NotificationsDrawer.tsx`)
- Top-opening sheet (`rounded-b-[23px]`) over `rgba(17, 27, 53, 0.42)` backdrop.
- Header: `Notifications` + `38×38` `#F2F4F8` close button.
- `#F2F4F8` check-in cards with `34×34` white icon tiles driven by live SQLite data:
  - Streak status (`7-day logging streak` / current streak progress).
  - Weight check-in prompt (if no weigh-in logged today, tapping routes to `/(tabs)/progress`) and daily calorie/hydration check-in.

### 2.3 Diary (`src/app/(tabs)/diary.tsx`)
1. **Top Date Bar:**
   - `44×44` `#F2F4F8` `<` button, centered `#F2F4F8` pill (`calendar` icon + `Tue, 15 Dec 2026` + `chevron-down`) opening **Calendar drawer**, and `44×44` `#F2F4F8` `>` button.
2. **Daily summary:**
   - Heading `Daily summary`.
   - Calories & macros card (`borderRadius: 18`): `{kcal}` + `kcal` on left, `of {target} kcal` on right, plus 3 `#F2F4F8` macro sub-tiles (`Carbohydrates`, `Protein`, `Fat` in `g`).
   - Water intake card (`borderRadius: 15`): `Water` on left, `{filled} of {total} glasses` on right (`250 ml` per glass derived from `water_target_ml`), and interactive row of circular glass buttons (`#EAF0FF` + `#2954E8` when filled, `#F2F4F8` + `#575F70` when empty). Tapping toggles/sets water intake immediately in SQLite.
3. **Meals List:**
   - Heading `Meals`.
   - 4 cards (`Breakfast`, `Lunch`, `Evening`, `Snacks`) with `33×33` `#EAF0FF` meal icon circle, meal name, food summary, total `{kcal} kcal`, and last entry timestamp (`HH:MM`). Tapping a meal card expands its logged entries inline (showing portion grams, kcal, delete action, and `+ Add item` trigger).
4. **Bottom Primary CTA:**
   - On today: `+ Add meal` (`#2954E8`, `50px` tall) opening the **Add meal drawer**.
   - On past/future dates: `Back to today` (`#2954E8`, `50px` tall) returning `selectedDate` to today (matching `Diary · 14 Dec` in Figma), while each meal card retains quick add access.

### 2.4 Calendar Top Drawer (`src/components/CalendarDrawer.tsx`)
- Top-opening sheet (`rounded-b-[23px]`) with `Choose a date` title, `#F2F4F8` `X` button, month header (`December 2026` with `<` / `>` month arrows + `Local diary` label), `M T W T F S S` row, rounded-xl day cells (`#2954E8` selected day, `#EAF0FF` logged days), and `#EAF0FF` `Jump to today` bottom button.

### 2.5 Add Meal Bottom Drawer (`src/components/AddMealDrawer.tsx`)
- Bottom sheet (`rounded-t-[23px]`) with grab handle, `Add meal` title, `X` close button, and `{Weekday, DD Mon} · Choose where to log it` subtitle.
- Meal category segmented pills (`Breakfast`, `Lunch`, `Evening`, `Snacks`).
- Live search bar (`Search foods and recipes`) + scrollable `Recent items` / matching food & recipe rows (`#EAF0FF` selected highlight + checkmark, portion/serving stepper or quick 1-portion log) + dynamic primary CTA `Log to {meal}` (`#2954E8`) plus a shortcut to `/food-library` or `/modals/create-food` when the library is empty.

### 2.6 Progress (`src/app/(tabs)/progress.tsx`)
- Header: `YOUR TRENDS` eyebrow, `Progress` (`43px` SemiBold), subtitle `See calorie intake and body weight side by side.`.
- 3 equal segmented pills: `7 days`, `30 days`, `90 days` (`#2954E8` active, `#FFFFFF` + border inactive).
- **Calorie intake card (`borderRadius: 20`):** `CALORIE INTAKE` eyebrow, average `{avg}` `kcal / day`, `Goal: {target} kcal`, dashed goal line, rounded cobalt bars (`#BACBFF` prior days, `#2954E8` latest day), single-letter/compact day labels (horizontally scrollable for 30/90 days).
- **Body weight card (`borderRadius: 20`):** `BODY WEIGHT` eyebrow, latest `{kg}` `kg`, `#EAF0FF` delta pill (`−0.6 kg this week`), cobalt area line chart with hollow white-filled points and solid latest point.
- Primary button `+ Log weight` (`#2954E8`) opening an in-screen **Log weight** modal sheet.

### 2.7 More Hub (`src/app/(tabs)/more.tsx`)
- Header: `More` (`35px` Bold) + `Manage your library and tracking preferences.`.
- **Profile card:** Avatar, `First Last`, `On-device profile`, cobalt shield-check icon (tapping opens **Edit Profile & Theme** modal).
- **Tracking card (`Food & recipes`, `Daily goals`, `Units`):**
  - `Food & recipes` -> navigates to `/food-library`.
  - `Daily goals` -> opens **Daily Goals** modal (calories, carbs, protein, fat, water target ml).
  - `Units` -> opens **Units & Appearance** modal (unit display info + System/Light/Dark theme switcher).
- **App card (`Reminders`, `Export data`):**
  - `Reminders` -> opens **Reminders** modal (local reminder preferences persisted in SQLite).
  - `Export data` -> shares JSON export of local SQLite data via `Share.share`.
- **Offline banner:** `#EAF0FF` card with white shield-check icon tile (`Your data stays on this device` / `No account or connection required.`).

### 2.8 Food Library (`src/app/food-library.tsx`)
- Header: `YOUR COLLECTION` eyebrow, `Food library` (`43px` SemiBold), subtitle `Save foods once. Use them in any meal or recipe.`.
- Search bar (`Search foods and recipes`), filter pills (`All`, `Foods`, `Recipes`), and 2 create buttons (`+ New food` `#2954E8`, `+ New recipe` `#EAF0FF`).
- `Saved items` header + `{n} items` count + grouped white list card with `1px` dividers showing each food/recipe (`Recipe · 1 serving` or `Food · 1 portion`, `{kcal} kcal`, `>` chevron to inspect/delete) + `Available offline · Stored on this device` footer.

### 2.9 New Food (`src/app/modals/create-food.tsx`)
- `< Library` back link, `FOOD BUILDER` eyebrow, `New food` (`43px` SemiBold), subtitle.
- `Food name` input + `Macros` (`Per portion`) 3-row input cards (`Carbohydrates`, `Protein`, `Fat` with `#EAF0FF` / `#BACBFF` / `#B9D9FF` dots and `g` suffix) + optional portion weight toggle (`100g` default portion so per-100g DB normalization remains exact).
- Cobalt `#2954E8` `CALCULATED ENERGY` card (`{kcal}` `kcal per portion`, formula caption) + offline status + docked `Save food` button.

### 2.10 Recipe Builder (`src/app/modals/create-recipe.tsx`)
- `< Library` back link, `RECIPE BUILDER` eyebrow, `New recipe` (`43px` SemiBold), subtitle.
- `Recipe name` input + `Servings` input (`1` `serving`).
- `Ingredients` (`{n} foods`) grouped card with portion `-` `{n}×` `+` steppers + `#EAF0FF` `+ Add ingredient` button opening an ingredient picker sheet.
- Cobalt `#2954E8` `PER SERVING` card (`{kcal} kcal` + `#87A0FF` divider + `Carbohydrates` / `Protein` / `Fat` columns) + docked `Save recipe` button.

---

## 3. Data Layer & Schema Additions

Add backward-compatible columns to `foods` and `user_goals` in `src/db/database.ts`:
- `foods.default_portion_grams REAL NOT NULL DEFAULT 100`
- `foods.servings REAL NOT NULL DEFAULT 1`
- `user_goals.meal_reminders_enabled INTEGER NOT NULL DEFAULT 1`
- `user_goals.weight_reminders_enabled INTEGER NOT NULL DEFAULT 1`

This ensures:
- Single-portion foods created via `New food` (e.g., `Greek yogurt` `6g C, 17g P, 0g F` -> `92 kcal`) display `1 portion · 92 kcal` cleanly while keeping per-100g macro integrity in `diary_entries`.
- Multi-serving recipes created via `Recipe builder` compute accurate per-serving calories/macros (`{servings} serving`) and can be logged by `1×`, `2×`, or custom grams.

---

## 4. Iterative Implementation Milestones

1. **Milestone 1 — Design System, Theme Tokens, Schema & Pill Tab Bar:**
   - Update `src/constants/theme.ts`, `src/db/database.ts`, `src/db/progressQueries.ts`, `src/db/foodQueries.ts`, `src/types/models.ts`, `src/utils/date.ts`, and `src/app/(tabs)/_layout.tsx`.
2. **Milestone 2 — Dashboard Redesign & Notifications Top Drawer:**
   - Update `src/app/(tabs)/index.tsx`, `src/components/CalorieRing.tsx`, `src/components/MealIcon.tsx`, `src/components/WeekStrip.tsx`, and create `src/components/NotificationsDrawer.tsx`.
3. **Milestone 3 — Diary Redesign, Calendar Top Drawer & Add Meal Bottom Drawer:**
   - Update `src/app/(tabs)/diary.tsx`, `src/components/CalendarDrawer.tsx`, `src/components/MealSection.tsx`, and create `src/components/AddMealDrawer.tsx`.
4. **Milestone 4 — Progress Redesign & Log Weight Sheet:**
   - Update `src/app/(tabs)/progress.tsx` and `src/components/SimpleChart.tsx` to match the cobalt trends cards (`7 days` / `30 days` / `90 days`) and modal weight entry.
5. **Milestone 5 — More Hub, Food Library, New Food & Recipe Builder:**
   - Update `src/app/(tabs)/more.tsx`, `src/app/modals/create-food.tsx`, `src/app/modals/create-recipe.tsx`, `src/app/_layout.tsx`, and create `src/app/food-library.tsx`.
6. **Milestone 6 — Final Audit & Verification:**
   - Verify `npx tsc --noEmit`, `npx expo export --platform android --platform ios`, and Android release build.
