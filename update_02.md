# Update 02 — Visual, UX, Typography & Layout Polish Plan

This document provides a detailed audit of the current build based on real-device Android screenshots and code inspection, followed by small, self-contained implementation milestones where **every milestone results in a working, buildable app and a dedicated Git commit**.

---

## 1. Detailed Screenshot & Screen-by-Screen Analysis

### 1.1 Screenshot 1 — Dashboard (`Screenshot_20261215_183712_Calorie Tracker.jpg`)

#### A. Bottom Navigation Bar Overlap (System-Wide Issue)
- **Observation:** In both screenshots, the Android system gesture pill (`───`) at the very bottom overlaps directly onto the bottom tab labels (`Dashboard`, `Diary`, `Progress`, `More`).
- **Root Cause:** `src/app/(tabs)/_layout.tsx` uses `edgeToEdgeEnabled=true` (configured in `android/gradle.properties`), yet `tabBarStyle` hardcodes `height: Platform.OS === 'ios' ? 84 : 64` and `paddingBottom: Platform.OS === 'ios' ? 24 : 8` without reading `useSafeAreaInsets().bottom`.
- **Fix:** Dynamically size the tab bar with `insets.bottom` (`paddingBottom: Math.max(insets.bottom, 10)`, `height: 56 + Math.max(insets.bottom, 10)`), and tone down heavy Android elevation shadow so the `1px` top hairline border looks crisp.

#### B. Header (`Good evening` / `Alex Morgan` / Avatar / Bell)
- **Observations:**
  - `pt-3` places the header slightly close to the status bar (`18:37`).
  - The `AM` avatar (`border-emerald-600/30 bg-emerald-500/10`) looks slightly flat/low-contrast next to the bold `Alex Morgan` heading.
  - `Alex Morgan` is currently hardcoded in SQLite defaults with no UI in `More / Settings` to edit your name.
  - The Bell button opens a generic native `Alert.alert` dialog rather than an in-app summary popover/sheet.
- **Fixes:**
  - Increase top breathing room (`pt-4`), give the avatar a richer surface ring/contrast, and make tapping the avatar/name (or Settings) allow editing First & Last name.
  - Replace the native `Alert` on the Bell icon with a clean in-app daily status sheet/popover (or keep a styled modal matching the rest of the app).

#### C. Weekly Calendar Strip (`December 2026`)
- **Observations:**
  - **Crowded top row:** `December 2026`, `● On goal  ● Over  ○ Missed`, and the `0d` streak pill all compete for one horizontal row, leaving tight margins between the month title and the legend.
  - **Redundant double day indicators:** `Mon 14` renders a dashed rose circle **plus** a hollow rose dot underneath; `Tue 15` renders a solid emerald circle **plus** a solid emerald dot underneath. Having two concentric/stacked indicators for the exact same status adds visual clutter.
  - **Low-contrast future/untracked circles:** `Wed 16`–`Sun 20` use `bg-zinc-100` circles that blend into the card background while `Mon 14` uses a heavy dashed border.
- **Fixes:**
  - Keep the top row focused on **`December 2026`** (left) and the **streak pill** (right), and place the ultra-compact legend either subtly in the footer of the strip or simplify the indicators so they are self-explanatory without text clutter.
  - Use **one** clear indicator per day:
    - **Today:** Filled emerald pill (`rounded-2xl` or `rounded-full`) with high-contrast text and subtle ring/glow.
    - **On goal (past tracked):** Soft emerald tint circle with a single crisp checkmark or single dot below.
    - **Over goal (past tracked):** Soft amber tint circle + single amber dot below.
    - **Missed (past untracked):** Subtle muted rose text + single small hollow dot below (remove the dashed circle around the number so the grid stays calm and scannable).

#### D. Daily Calorie Goal Card (`CalorieRing`)
- **Observations:**
  - **Washed-out zero state:** At `0` consumed, the entire `136×136` donut ring is uniform light gray (`#F4F4F5`), making the hero centerpiece look empty and low-contrast.
  - **Typography imbalance:** Inside the `Consumed` and `Target` mini-boxes, `0` and `2200` (`text-sm`) feel undersized compared to `2200 kcal left`, and `Consumed` text sits tight against its container edge.
  - **Duplicate Primary CTA:** `+ Log Food` appears inside `CalorieRing` **and** `+ Log First Meal` appears inside `Recent Meals` directly below it — two buttons doing the same thing on one screen.
- **Fixes:**
  - Upgrade `CalorieRing` to a sleek **240°–270° open arc gauge** or crisp **360° ring with subtle track border, rounded end-cap accent, and tabular percentage pill**.
  - Enlarge and balance the `Consumed` / `Target` / `Remaining` stat tiles (`text-base font-bold`), increase internal padding, and consolidate the primary `+ Log Food` action so there is no redundant CTA directly above `Recent Meals`.

#### E. Macros & Hydration Card (`ProgressBar`)
- **Observations:**
  - **Broken vertical alignment on `Water`:** `Protein`, `Carbs`, and `Fat` put `0/160g`, `0/250g`, `0/65g` flush-right, while `Water` places `0/2500ml` next to `-` and `+ 250` pills — pushing `0/2500ml` awkwardly toward the center-right and breaking column alignment.
  - **Huge empty horizontal gap:** Wide blank space between `[icon] Protein` on the left and `0/160g` on the right makes each row look stretched.
  - **Invisible zero-state tracks:** `bg-zinc-100` bars on a `bg-white` card are barely visible at `0%`.
  - **Muted value readability:** `0/160g` makes `0` bold and `/160g` light gray, which looks cramped without spaces (`0 / 160 g` reads cleaner).
- **Fixes:**
  - Align all 4 rows cleanly (either a **2×2 macro & water tile grid** or **aligned stacked rows** where the `-250` / `+250` water buttons sit in a dedicated compact action slot or inline chip below/beside the Water bar, keeping `0 / 2500 ml` aligned on the exact same right edge as `0 / 160 g`).
  - Strengthen track contrast (`bg-zinc-200/75 dark:bg-zinc-800`) and increase bar height slightly (`h-2.5` -> `h-3`) with cleaner spacing (`gap-3.5`).

#### F. Recent Meals Card & Clipped Viewport Height
- **Observations:**
  - **Content overflows viewport & clips CTA:** Because the 4 cards above + card paddings exceed one phone screen height, the `Recent Meals` card is pushed down so its empty-state CTA (`+ Log First Meal`) is **cut off below the bottom tab bar** — while the text right above it literally reads `"Tap below to log your first meal..."`!
  - **Nested double-box look:** A light-gray `rounded-xl bg-zinc-50` container sits inside a white `rounded-2xl` card, creating unnecessary nested borders and cramped bottom padding.
- **Fixes:**
  - Tighten vertical rhythm across all Dashboard cards (`CalorieRing`, `WeekStrip`, `Macros & Hydration`, and card padding `p-4` / `gap-3`) so the **entire Dashboard fits comfortably in one clean viewport** with `Recent Meals` and its CTA completely visible above the tab bar (while still scrolling smoothly when multiple meals are logged).
  - Remove the redundant inner `bg-zinc-50` wrapper inside `Recent Meals` empty state so the empty state sits directly and airily inside the `Recent Meals` card.

---

### 1.2 Screenshot 2 — Diary (`Screenshot_20261215_183926_Calorie Tracker.jpg`)

#### A. Sticky Top Date Bar
- **Observations:**
  - **Off-center title:** Placing the Calendar icon button next to `Today` inside the center flex group shifts `Today` noticeably to the **left of screen center**.
  - **Technical date string:** Showing raw ISO `2026-12-15` below `Today` looks like a database field instead of polished consumer UI.
- **Fixes:**
  - Make the top bar **symmetrical**: `<` on left, **truly centered** interactive date pill (`Today` + human-readable subtitle like `Tue, Dec 15` with a small calendar icon inside the pill or on the right alongside `>`), and tapping the center pill opens `CalendarDrawer` (while tapping `Today` inside the drawer jumps back to today).

#### B. Daily Summary Strip
- **Observations:**
  - **Uneven 3-column alignment:** `Carbs 0g` is left-aligned, `Protein 0g` is centered, and `Fat 0g` is flush-right — creating visual imbalance and awkward spacing.
  - **Missing macro targets:** Calories shows `0 / 2200 kcal`, whereas `Carbs`, `Protein`, and `Fat` only show `0g` without their daily targets (`/ 250g`, `/ 160g`, `/ 65g`) or macro progress bars.
- **Fixes:**
  - Render a balanced **Calorie + 3-Macro Summary Strip** with equal-width macro columns (centered or uniformly left-aligned inside subtle tinted pills or clean divider columns), showing `current / target` and thin color-coded macro progress lines (`sky`, `violet`, `amber`) + `kcal` progress line (`emerald`).

#### C. Meal Sections & Large Empty Void
- **Observations:**
  - **Repetitive empty text:** Four plain text lines (`"No foods logged for breakfast."`, etc.) with no meal icons or subtle visual cues feel sterile.
  - **Large dead space:** Between `Snacks` and the bottom `+ Add Meal` button, ~45% of the screen is empty white space, making the screen feel unfinished.
  - **Lack of meal-level macros:** When items are empty, `0 kcal` sits alone; when expanded, there's no quick per-meal macro breakdown pill (`C · P · F`).
- **Fixes:**
  - Keep the **cardless MyFitnessPal-style horizontal dividers**, and enrich each meal header with a **subtle tinted meal-time icon** (`Sunrise`, `Sun`, `Moon`, `Cookie`), clean padding (`py-3.5`), and subtle per-meal macro totals when entries exist.
  - Replace generic 1-line empty text with a lighter, refined muted prompt (or allow tapping a meal header/empty hint to jump straight to logging that meal, while keeping `+ Add Meal` as the single primary action button).
  - Balance vertical spacing and place a compact **Daily Macros / Remaining** summary or **Water / Quick Summary** strip (or clean bottom dock styling with subtle top border `bg-white/95 dark:bg-zinc-900/95` above the tab bar) so the layout feels intentional at any entry count without an awkward floating void.

---

### 1.3 Cross-Screen Consistency Audit (`Progress`, `More`, & Modals)

- **`More / Settings` (`src/app/(tabs)/more.tsx`):**
  - Users currently cannot edit `First Name`, `Last Name`, or `Water Target (ml)` from Settings, even though Dashboard displays them.
  - Text inputs lack focus border feedback (`border-emerald-600 dark:border-emerald-500` on focus).
- **`Progress` (`src/app/(tabs)/progress.tsx` & `src/components/SimpleChart.tsx`):**
  - `SimpleChart` wraps charts in `overflow-hidden`, which can clip data points on `30D` or `All` timeframes; wrapping in horizontal `ScrollView` (when data exceeds viewport width) prevents clipping.
  - Weight input lacks emerald focus border feedback.
- **Modals (`add-food.tsx`, `create-food.tsx`, `create-recipe.tsx`):**
  - Unify input focus rings, modal header spacing, and light/dark card border polish.

---

## 2. Visual & Typography Upgrade Targets

- **Typography Scale:**
  - Screen / Greeting Name: `20px–22px` bold (`tracking-tight`)
  - Hero Numeric Readout (Calorie Ring): `30px–32px` extrabold `tabular-nums`
  - Card Section Titles: `15px` semibold/bold
  - Primary Labels & Food Names: `14px` semibold
  - Secondary Subtitles & Macro Hints: `12px` medium (`text-zinc-500 dark:text-zinc-400`)
  - Micro Labels / Badges: `11px` semibold
- **Spacing & Elevation System:**
  - Standard screen horizontal padding: `px-4` (`16px`), vertical section gap: `gap-3` (`12px`)
  - Card internal padding: `p-4` (`16px`) with crisp `rounded-2xl` corners and subtle light-mode shadow (`shadow-sm shadow-zinc-900/5`) paired with `border-zinc-200/80 dark:border-zinc-800`
  - Consistent `44px+` touch targets on all icon buttons and interactive rows.

---

## 3. Iterative Implementation Milestones

Each milestone below is scoped to leave the app **100% functional, type-safe (`npx tsc --noEmit`), and exportable (`npx expo export`)** before committing.

---

### Milestone 1: Safe-Area Tab Bar Fix & Reusable Surface / Input Foundations
- **Goal:** Eliminate the Android gesture-bar overlap on the bottom tab bar and introduce consistent focusable input & card styling primitives.
- **Changes:**
  1. Update `src/app/(tabs)/_layout.tsx` to read `useSafeAreaInsets()` so `tabBarStyle` dynamically applies `paddingBottom: Math.max(insets.bottom, 10)` and `height: 56 + Math.max(insets.bottom, 10)` without clipping tab labels on Android edge-to-edge or iOS home indicators.
  2. Add subtle card elevation/surface helper tokens in `src/constants/theme.ts` and create a clean `StyledInput` or shared focus-border pattern (`border-emerald-600 dark:border-emerald-500` on focus).
- **Verification:** `npx tsc --noEmit` + `npx expo export --platform android --platform ios`
- **Commit:** `fix(nav): respect bottom safe-area insets in tab bar and add input focus tokens`

---

### Milestone 2: Dashboard Header & Weekly Strip Polish
- **Goal:** Declutter the Dashboard header and `WeekStrip` so `December 2026`, streak badge, and weekday status indicators read effortlessly at a glance.
- **Changes:**
  1. Update `src/components/WeekStrip.tsx`:
     - Clean top row: `December 2026` on left, streak pill on right (remove crowded inline legend text from the header row; move ultra-clean micro-legend or use unmistakable single-state indicators).
     - Remove duplicate indicators (no dashed circle + hollow dot or solid circle + extra dot stacked). Use one refined status indicator per day.
  2. Update `src/app/(tabs)/index.tsx` header:
     - Increase top padding (`pt-4`), refine avatar ring styling, and replace the native `Alert.alert` on the Bell icon with a clean in-app daily status modal/popover.
- **Verification:** `npx tsc --noEmit` + `npx expo export --platform android --platform ios`
- **Commit:** `feat(dashboard): refine header, bell summary sheet, and weekly strip indicators`

---

### Milestone 3: Dashboard Calorie Ring, Aligned Macros/Water & Single-Viewport Recent Meals
- **Goal:** Fix Water row alignment, remove duplicate Log Food CTAs, enhance zero-state visual contrast, and ensure `Recent Meals` + its CTA fit cleanly in the viewport without clipping.
- **Changes:**
  1. Update `src/components/CalorieRing.tsx`:
     - Improve zero-state ring track contrast, refined stroke (`11px`), crisp percentage badge, enlarged `Consumed` / `Target` stat tiles, and remove the duplicate `+ Log Food` button (or consolidate with `Recent Meals` so there is only one primary CTA on Dashboard).
  2. Update `src/components/ProgressBar.tsx` and `src/app/(tabs)/index.tsx`:
     - Fix `Water` readout alignment so `0 / 2500 ml` aligns vertically with `0 / 160 g`, `0 / 250 g`, `0 / 65 g` while `-250` / `+250` pills sit cleanly aligned without pushing the readout left.
     - Increase bar track contrast (`bg-zinc-200/80 dark:bg-zinc-800`) and refine spacing (`0 / 160 g`).
  3. Tighten Dashboard vertical rhythm and remove the nested `bg-zinc-50` box inside `Recent Meals` empty state so the full card and CTA fit above the tab bar cleanly.
- **Verification:** `npx tsc --noEmit` + `npx expo export --platform android --platform ios`
- **Commit:** `feat(dashboard): align macro/water rows, upgrade calorie ring, and fix recent meals viewport fit`

---

### Milestone 4: Diary Centered Date Bar & Macro-Rich Cardless Summary
- **Goal:** Center the Diary date selector, replace raw ISO dates with human-friendly formatting, and balance the Daily Summary strip with macro targets and mini progress bars.
- **Changes:**
  1. Update `src/utils/date.ts` (add compact human date formatter like `Tue, Dec 15` / `Dec 15, 2026`).
  2. Update `src/app/(tabs)/diary.tsx`:
     - Symmetrical top header (`<` left, truly centered date + calendar trigger pill in the middle, `>` right).
     - Replace uneven left/center/right `0g` macro columns with 3 balanced equal-width columns showing `current / target g` and thin color-coded progress indicators (`sky`, `violet`, `amber`) beneath `Daily Summary` calories (`emerald`).
  3. Polish `src/components/CalendarDrawer.tsx` spacing, active day highlight, and header alignment.
- **Verification:** `npx tsc --noEmit` + `npx expo export --platform android --platform ios`
- **Commit:** `feat(diary): center date header with readable dates and upgrade daily summary strip`

---

### Milestone 5: Diary Meal Sections, Tactile Bottom Dock & Drawer Polish
- **Goal:** Eliminate the awkward empty void on the Diary screen and give the cardless MyFitnessPal-style meal list a crisp, high-craft finish.
- **Changes:**
  1. Update `src/components/MealSection.tsx`:
     - Add subtle tinted meal-time icons (`Sunrise`, `Sun`, `Moon`, `Cookie`), cleaner vertical row padding, optional per-meal macro summary (`C · P · F`) when entries are present, and softer empty-state styling.
  2. Update `src/app/(tabs)/diary.tsx` & `src/components/MealPickerDrawer.tsx`:
     - Anchor the single `+ Add Meal` CTA in a clean docked bottom footer bar (subtle top divider + surface background) above the tab bar so the meal list scrolls cleanly behind/above it without a huge blank mid-screen gap.
     - Polish `MealPickerDrawer` row spacing and tap states.
- **Verification:** `npx tsc --noEmit` + `npx expo export --platform android --platform ios`
- **Commit:** `feat(diary): add meal icons, refined divider spacing, and docked add meal bar`

---

### Milestone 6: Settings Profile/Water Targets & Cross-Screen Input/Chart Polish
- **Goal:** Let users customize their Dashboard name and daily water goal in `More / Settings`, add consistent input focus states across screens, and prevent chart clipping on long timeframes.
- **Changes:**
  1. Update `src/app/(tabs)/more.tsx`:
     - Add a **Profile** section (`First Name`, `Last Name`) synced with `user_goals`.
     - Add **Water Target (ml)** input inside `Daily Targets`.
     - Apply emerald focus borders to all text/number inputs.
  2. Update `src/components/SimpleChart.tsx` & `src/app/(tabs)/progress.tsx`:
     - Allow horizontal scrolling inside `SimpleChart` when `30D`/`All` entries exceed container width so bars/points never clip.
     - Add emerald focus border on the weight input.
  3. Polish modal input focus states and spacing in `src/app/modals/add-food.tsx` and `src/app/modals/create-recipe.tsx`.
- **Verification:** `npx tsc --noEmit` + `npx expo export --platform android --platform ios` (+ `.\gradlew.bat assembleRelease` on Windows)
- **Commit:** `feat(settings): add profile & water target editing, input focus states, and scrollable charts`
