# CURRENT TASK — Phase 4.15: Player Leveling, Balanced Economy, Pilly Costumes & Animated Profile Borders

**Scope:** Implement **Phase 4.15 ONLY** from `docs/thesis-plan/ROADMAP.md` on `feat/thesis-final-product` *(keeping Phase 5 reserved for Auth Enforcement & Administrator Authoring Console)*.
**Do NOT install** new npm packages (pure CSS keyframes + React 19 hooks only), do **NOT** modify `/learn`'s adventure map coordinates/path/hotspots (`pharmacyZones.js`, `mapObjectiveService.js`, `PharmacyMap.jsx` & `.css`), and do **NOT** weaken any existing Phase 1–4.14 progression, 24/24 Platinum gate, Checkpoint C sign-off, or onboarding invariants.

---

## Pilly Costume Assets Already Saved in `src/assets/pilly/costumes/`
All 4 crisp, zero-halo transparent `512×512` PNG costume sprites (matching `src/assets/pilly/pilly-neutral.png`'s exact proportions, espresso ink lines, and pastel mint-teal/cream palette) are already saved in the workspace:
- `src/assets/pilly/costumes/pilly-costume-intern.png` — Pharmacy Intern half-coat, ID badge & clipboard (Default owned costume)
- `src/assets/pilly/costumes/pilly-costume-doctor.png` — White Doctor's lab coat, stethoscope & silver head-mirror (**Shop · Requires Lv. 3 · 300 💎**)
- `src/assets/pilly/costumes/pilly-costume-apothecary.png` — Master Herbalist / Vintage Apothecary forest-green cloak, mortar clasp & herb vial (**Shop · Requires Lv. 6 · 550 💎**)
- `src/assets/pilly/costumes/pilly-costume-platinum.png` — Prestigious Platinum Chief Pharmacist ceremonial coat, gold epaulettes, Rx star & cap (**Lv. 10 Milestone Exclusive · Free, Not Buyable**)

---

## File-by-File Technical Specification

### 1. Deterministic Player Leveling Engine
**File:** `src/services/levelingService.js` *(Create New — pure, testable)*

Implement a smooth, non-exploitable quadratic XP curve calibrated to LASA-Quest's audited economy (`~1,320 XP` one-time across 24 stages + 14 quests + 12 NPCs, plus daily quests & spaced reviews):
1. **`xpForLevel(level)`:**
   - Returns cumulative XP required to **reach** `level` (`level <= 1` → `0`):
     ```js
     export function xpForLevel(level) {
       const safeLevel = Math.max(1, Math.floor(Number(level) || 1));
       if (safeLevel <= 1) return 0;
       const step = safeLevel - 1;
       return 100 * step + 25 * step * step;
     }
     ```
   - Concrete milestones: `Lv. 1 = 0 XP`, `Lv. 2 = 125 XP`, `Lv. 3 = 300 XP`, `Lv. 4 = 525 XP`, `Lv. 5 = 800 XP`, `Lv. 6 = 1,125 XP`, `Lv. 7 = 1,500 XP`, `Lv. 10 = 2,925 XP`, `Lv. 15 = 6,300 XP`, `Lv. 20 = 10,925 XP` (incremental span per level is `125 + 50 * (L - 1)`, scaling cleanly past Lv. 20+ with no hard ceiling).
2. **`getLevelProgress(totalXp)`:**
   - Safely normalizes finite non-negative `totalXp` (`Math.max(0, Math.floor(Number(totalXp) || 0))`).
   - Returns:
     ```js
     {
       level,              // integer >= 1
       title,              // rank title via getLevelTitle(level)
       totalXp,
       levelStartXp,       // xpForLevel(level)
       nextLevelXp,        // xpForLevel(level + 1)
       xpIntoLevel,        // totalXp - levelStartXp
       xpRequiredForNext,  // nextLevelXp - levelStartXp
       progressPct         // 0..100 integer
     }
     ```
3. **`getLevelTitle(level)`:**
   - `1–2`: `"Pharmacy Intern"`
   - `3–5`: `"Junior Dispenser"`
   - `6–9`: `"Clinical Verifier"`
   - `10–14`: `"Platinum Chief Pharmacist"`
   - `15+`: `"LASA Safety Master"`
4. **`detectLevelUp(previousXp, nextXp)`:**
   - Computes `prev = getLevelProgress(previousXp)` and `next = getLevelProgress(nextXp)`.
   - Returns `{ leveledUp: next.level > prev.level, previousLevel: prev.level, newLevel: next.level, newTitle: next.title, unlockedMilestones }` where `unlockedMilestones` lists all `milestoneOnly` costumes & borders whose `minLevel > prev.level && minLevel <= next.level`.
5. **`getMilestoneUnlocksForLevel(level)`:**
   - Returns all `PILLY_COSTUMES_CATALOG` and `PROFILE_BORDERS_CATALOG` items where `item.milestoneOnly === true && level >= item.minLevel` (so any player reaching `Lv. 2`, `Lv. 5`, or `Lv. 10` automatically owns those free milestone exclusives!).

---

### 2. Anti-Farm Economy Guardrails
**Files:**
- `src/services/lessonEngine.js` *(Edit)*
- `src/components/LessonCompletion/LessonCompletion.jsx` *(Edit)*

1. In `src/services/lessonEngine.js`:
   - Keep `calculateLessonXP(lesson, correctCount, totalQuestions)` exported with its exact existing formula (zero breakage to prior tests!).
   - Export pure `calculateBalancedLessonRewards({ lesson, correctCount, totalQuestions, prevBestStars = 0, newStars = 0, alreadyCompleted = false, todayPracticeCount = 0 })`:
     - `fullXp = calculateLessonXP(lesson, correctCount, totalQuestions)`
     - **If `lesson?.isPractice`:**
       - `DAILY_PRACTICE_STIPEND_CAP = 5`
       - If `todayPracticeCount < 5`: `{ xpEarned: fullXp, practiceDiamonds: 10, rewardTier: "full", capNote: null }`
       - Else (`todayPracticeCount >= 5`): `{ xpEarned: Math.min(5, fullXp), practiceDiamonds: 0, rewardTier: "practice_capped", capNote: "Daily practice stipend cap reached (5/5) · Remediation & +1 Heart stay unlimited." }`
     - **If curriculum stage:**
       - First-time clear OR star improvement (`!alreadyCompleted || newStars > prevBestStars`): `{ xpEarned: fullXp, rewardTier: "full", capNote: null }`
       - Already at **4★ Platinum** (`prevBestStars >= 4`): `{ xpEarned: Math.min(5, Math.max(3, Math.round(fullXp * 0.25))), rewardTier: "platinum_replay", capNote: "4★ Platinum already mastered — maintenance replay XP awarded." }`
       - Replaying a non-Platinum stage without improving stars (`alreadyCompleted && newStars <= prevBestStars`): `{ xpEarned: Math.max(5, Math.round(fullXp * 0.5)), rewardTier: "review_replay", capNote: "Replay XP reduced — earn a higher star tier for full XP & diamond bounty." }`
2. In `LessonCompletion.jsx`:
   - Capture `prevUser` inside `awardProgress()` (before `updateUserProgress`), compute `balancedRewards = calculateBalancedLessonRewards(...)` using `prevUser.level_stars[lesson.id]`, `prevUser.completed_lessons`, and `prevUser.daily_activity[today].practiceSessions`, and pass `balancedRewards.xpEarned` + `deltaGems` (using `balancedRewards.practiceDiamonds` when `isPractice`) to `updateUserProgress(...)`!
   - Store `awardedXp` and `rewardCapNote` in state (matching `awardedGems`) so the stat ribbon displays the exact awarded XP/Diamonds and shows a subtle concise note when a replay/practice cap applies.
   - **Never block `+1 Heart` restoration** during Practice regardless of `todayPracticeCount`!

---

### 3. Pilly Costumes & Animated Profile Borders Catalog + Resolver
**Files:**
- `src/data/customizations.js` *(Edit)*
- `src/config/pillyAssets.js` *(Edit)*
- `src/hooks/useEquippedPillyCostume.js` *(Create New)*

#### `src/data/customizations.js`:
Keep `AVATARS_CATALOG`, `EMBLEMS_CATALOG`, `getAvatarById`, and `getEmblemById` 100% intact. Add:
1. **`PILLY_COSTUMES_CATALOG`:**
   - `{ id: "costume_intern", name: "Pharmacy Intern", description: "Crisp intern half-coat, badge & clipboard.", assetKey: "intern", cost: 0, minLevel: 1, unlockType: "default", isDefault: true, milestoneOnly: false, rarity: "common", color: "#2dab69" }`
   - `{ id: "costume_doctor", name: "Ward Doctor", description: "White clinician coat, stethoscope & head-mirror.", assetKey: "doctor", cost: 300, minLevel: 3, unlockType: "shop", isDefault: false, milestoneOnly: false, rarity: "rare", color: "#488bd6" }`
   - `{ id: "costume_apothecary", name: "Master Apothecary", description: "Vintage herbalist cloak, mortar charm & herb vial.", assetKey: "apothecary", cost: 550, minLevel: 6, unlockType: "shop", isDefault: false, milestoneOnly: false, rarity: "epic", color: "#2e8b57" }`
   - `{ id: "costume_platinum", name: "Platinum Chief Pharmacist", description: "Ceremonial Platinum uniform earned at Level 10.", assetKey: "platinum", cost: 0, minLevel: 10, unlockType: "milestone", isDefault: false, milestoneOnly: true, rarity: "legendary", color: "#00cbdc" }`
2. **`PROFILE_BORDERS_CATALOG`:**
   - `{ id: "border_none", name: "Classic Frame", description: "Clean standard pharmacy avatar ring.", cost: 0, minLevel: 1, unlockType: "default", isDefault: true, milestoneOnly: false, rarity: "common", color: "#4b5563" }`
   - `{ id: "border_emerald_pulse", name: "Emerald Pulse", description: "Breathing apothecary-emerald aura unlocked at Level 2.", cost: 0, minLevel: 2, unlockType: "milestone", isDefault: false, milestoneOnly: true, rarity: "common", color: "#2dab69" }`
   - `{ id: "border_apothecary_gold", name: "Apothecary Gold Aura", description: "Rotating warm gold orbital sheen for advancing interns.", cost: 280, minLevel: 3, unlockType: "shop", isDefault: false, milestoneOnly: false, rarity: "rare", color: "#f5b82e" }`
   - `{ id: "border_platinum_shimmer", name: "Platinum Shimmer", description: "Iridescent cyan-mint sweeping shimmer unlocked at Level 5.", cost: 0, minLevel: 5, unlockType: "milestone", isDefault: false, milestoneOnly: true, rarity: "epic", color: "#00d9e8" }`
   - `{ id: "border_clinical_halo", name: "Clinical Mastery Halo", description: "Prismatic gold-and-platinum prestige halo unlocked at Level 10.", cost: 0, minLevel: 10, unlockType: "milestone", isDefault: false, milestoneOnly: true, rarity: "legendary", color: "#00f0ff" }`
3. Export `getPillyCostumeById(id)` and `getProfileBorderById(id)`.

#### `src/config/pillyAssets.js`:
1. Keep `PILLY_ASSET_PATHS`, `PILLY_PORTRAITS`, and `getPillyPoseKey` 100% backward compatible.
2. Add eager Vite glob for costumes:
   ```js
   const generatedCostumeModules = import.meta.glob("../assets/pilly/costumes/*.png", {
     eager: true,
     import: "default"
   });
   export const PILLY_COSTUME_PORTRAITS = {
     costume_intern: generatedCostumeModules["../assets/pilly/costumes/pilly-costume-intern.png"] || PILLY_PORTRAITS.neutral,
     costume_doctor: generatedCostumeModules["../assets/pilly/costumes/pilly-costume-doctor.png"] || PILLY_PORTRAITS.neutral,
     costume_apothecary: generatedCostumeModules["../assets/pilly/costumes/pilly-costume-apothecary.png"] || PILLY_PORTRAITS.neutral,
     costume_platinum: generatedCostumeModules["../assets/pilly/costumes/pilly-costume-platinum.png"] || PILLY_PORTRAITS.neutral
   };
   ```
3. Extend `getPillyAsset(expression = "default", costumeId = null)`:
   - Always preserve silhouette poses (`"silhouette"`, `"fill"`, `"shadow"`) → `PILLY_PORTRAITS.silhouette` (never replace the brand silhouette icon with a full-color costume!).
   - When `costumeId && Object.hasOwn(PILLY_COSTUME_PORTRAITS, costumeId)`: return `PILLY_COSTUME_PORTRAITS[costumeId]`.
   - Otherwise return `PILLY_PORTRAITS[pose] || PILLY_PORTRAITS.neutral` (keeping Classic Pilly expression poses 100% intact when `costumeId` is `null`!).
4. Export `getPillyCostumeAsset(costumeId)` returning `PILLY_COSTUME_PORTRAITS[costumeId] || PILLY_PORTRAITS.neutral`.

#### `src/hooks/useEquippedPillyCostume.js`:
- Lightweight hook reading the current cached/persisted user's `equipped_pilly_costume` (defaulting to `null` during SSR so existing SSR tests remain 100% deterministic!) and updating reactively on `duoclongo:user-updated`.
- Wire `useEquippedPillyCostume()` inside `Mascot.jsx` (optional `costumeId` prop overrides hook; skipped when `mascotType` is `"fill"` / `"shadow"` / `"silhouette"`) and `VNDialogueBox.jsx` (when `speakerName === "Pilly"` and `portraitSrc` isn't explicitly passed) so equipping a costume immediately updates Pilly across **HUD, Profile, Hub Heroes, VN Dialogue Boxes, and the Completion Screen**!

---

### 4. Persistence, Dual-Gate Shop Service & SQL Migration
**Files:**
- `supabase/migrations/06_phase415_leveling_cosmetics.sql` *(Create New)*
- `src/data/supabase_schema.sql` *(Edit — append Phase 4.15 columns & updated RPC, keeping Migration 03 block intact for `testPhase4.js`!)*
- `src/data/user.json` *(Edit — add defaults: `owned_pilly_costumes: ["costume_intern"]`, `equipped_pilly_costume: null`, `owned_borders: ["border_none"]`, `equipped_border: null`)*
- `src/services/userService.js` *(Edit)*
- `src/services/shopService.js` *(Edit)*

#### `supabase/migrations/06_phase415_leveling_cosmetics.sql`:
- `ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS owned_pilly_costumes JSONB NOT NULL DEFAULT '["costume_intern"]'::jsonb, ADD COLUMN IF NOT EXISTS equipped_pilly_costume TEXT DEFAULT NULL, ADD COLUMN IF NOT EXISTS owned_borders JSONB NOT NULL DEFAULT '["border_none"]'::jsonb, ADD COLUMN IF NOT EXISTS equipped_border TEXT DEFAULT NULL;`
- Update `CREATE OR REPLACE FUNCTION public.purchase_cosmetic_item(p_category TEXT, p_item_id TEXT, p_cost INTEGER)` (`SECURITY INVOKER`, `FOR UPDATE`, `REVOKE ALL FROM PUBLIC`, `GRANT EXECUTE TO authenticated`) to support `'avatar'`, `'emblem'`, `'pilly_costume'`, and `'border'`:
  - Enforce canonical prices AND server-side minimum XP gates (`costume_doctor`: 300 💎 & `xp >= 300` [Lv. 3]; `costume_apothecary`: 550 💎 & `xp >= 1125` [Lv. 6]; `border_apothecary_gold`: 280 💎 & `xp >= 300` [Lv. 3]).
  - Reject `milestoneOnly` items (`costume_platinum`, `border_emerald_pulse`, `border_platinum_shimmer`, `border_clinical_halo`) from purchase (`RAISE EXCEPTION 'Milestone exclusive item cannot be purchased'`).
- **NOTE for `testPhase4.js` line 254:** Keep the Migration 03 block verbatim inside `src/data/supabase_schema.sql`, and append Migration 06 cleanly *below* it so `schema.includes(migration03)` remains true!

#### `src/services/userService.js` & `src/services/shopService.js`:
1. In `userService.js`:
   - Normalize `owned_pilly_costumes`, `equipped_pilly_costume`, `owned_borders`, `equipped_border` in `normalizeUserData` (and auto-include any `milestoneOnly` costumes/borders unlocked by `getLevelProgress(user.xp).level` so milestone rewards unlock automatically the instant XP crosses Lv. 2, Lv. 5, or Lv. 10!).
   - Persist costume/border fields in `localStorage` fallback & reset cleanly in `resetDemoUserProgress()` / `resetUserProgress()`.
   - Extend `purchaseCosmeticItem(category, itemId)` to support `"pilly_costume"` and `"border"` with:
     - Milestone-only rejection (`"Unlock this exclusive reward by reaching Level X!"`)
     - Level-gate check (`playerLevel < item.minLevel` → throw `"Requires Level X to purchase."`)
     - Atomic diamond deduction + equip + cloud RPC (`purchase_cosmetic_item`) / local fallback.
   - Export `equipPillyCostume(costumeId)` (`null` restores Classic expression-swapping Pilly; validates ownership or unlocked milestone!) and `equipProfileBorder(borderId)` (`null` or `"border_none"` restores Classic Frame; validates ownership or unlocked milestone!).
2. In `shopService.js`:
   - Export `getPillyCostumeShopCatalog(user)` and `getProfileBorderShopCatalog(user)` returning each item annotated with:
     `{ ...item, playerLevel, isLevelMet, isMilestoneUnlocked, isOwned, isEquipped, canBuy, missingGems, lockReason }`
     - For `milestoneOnly` items not yet reached: `canBuy: false`, `lockReason: "Level ${item.minLevel} Milestone Exclusive"`.
     - For shop items below `minLevel`: `canBuy: false`, `lockReason: "Requires Lv. ${item.minLevel}"`.
   - Export `purchasePillyCostume(id)` and `purchaseProfileBorder(id)`.

---

### 5. UI Integration: HUD XP Bar, Level-Up Celebration Toast, Animated Borders, Shop & Profile
**Files:**
- `src/components/UserAvatar/UserAvatar.jsx` & `UserAvatar.css` *(Edit)*
- `src/components/LevelUpToast/LevelUpToast.jsx` & `LevelUpToast.css` *(Create New)*
- `src/components/Layout/AppLayout.jsx` & `AppLayout.css` *(Edit)*
- `src/components/Sidebar/Sidebar.jsx` *(Edit — pass `borderId={liveUser?.equipped_border}` to `<UserAvatar />` in bottom account card if desired)*
- `src/pages/Shop/Shop.jsx` & `Shop.css` *(Edit)*
- `src/pages/Profile/Profile.jsx` & `Profile.css` *(Edit)*
- `src/components/Mascot/Mascot.jsx` *(Edit — wire `useEquippedPillyCostume`)*
- `src/components/VNDialogue/VNDialogueBox.jsx` *(Edit — wire `useEquippedPillyCostume` for Pilly speaker)*

1. **Animated Profile Borders (`UserAvatar.jsx` & `.css`):**
   - Accept optional `borderId = null` prop on `<UserAvatar />`.
   - Apply class `border-${borderId}` when active (`border_emerald_pulse`, `border_apothecary_gold`, `border_platinum_shimmer`, `border_clinical_halo`):
     - `border_emerald_pulse`: breathing emerald halo ring (`@keyframes borderEmeraldPulse`).
     - `border_apothecary_gold`: conic rotating warm gold metallic ring (`@keyframes borderOrbitSpin`).
     - `border_platinum_shimmer`: iridescent ice-cyan/mint sweeping sheen (`@keyframes borderPlatinumSweep`).
     - `border_clinical_halo`: prismatic gold + cyan dual prestige aura (`@keyframes borderHaloGlow`).
   - Explicit `@media (prefers-reduced-motion: reduce)` freezes animations to crisp static high-contrast borders!
2. **HUD Level Badge & XP Progress Bar (`AppLayout.jsx` & `.css`):**
   - Inside `.desktop-hud-cluster` (before Streak/Hearts/Diamonds/Quests), add a compact clickable `<Link to="/profile" className="desktop-hud-level-pill" title="Lv. X · Rank — Y / Z XP">` showing **`Lv. {level}`** + mini emerald/cyan XP progress bar (`{xpIntoLevel}/{xpRequiredForNext} XP` on wide desktop, compact bar on tablet).
   - Inside `.app-mobile-header` (mobile `<= 768px`), show a compact `Lv. {level}` pill right alongside the mobile stats without causing horizontal overflow at `320px`.
3. **Level-Up Celebration Toast (`LevelUpToast.jsx` & `.css`, mounted in `AppLayout.jsx`):**
   - Tracks `prevXpRef` across `duoclongo:user-updated` events (initialized on first loaded user so page refresh NEVER triggers a false level-up toast!).
   - When `detectLevelUp(prevXp, nextXp).leveledUp` is true: displays a celebratory top-center glassmorphic banner (`role="status"`, auto-dismisses after `6s` or via close `<X />` button, `pointer-events: auto` without blocking page interaction) showing:
     - `LEVEL UP! Lv. {newLevel}` + rank title (`{newTitle}`)
     - Any newly unlocked **Milestone Exclusive** items (e.g., `"Unlocked: Emerald Pulse Border"` / `"Unlocked: Platinum Chief Pharmacist Pilly!"`) with a quick `<Link to="/shop">View Wardrobe</Link>` link!
4. **Shop (`/shop` — `Shop.jsx` & `Shop.css`):**
   - Inside the existing `[data-guide-target="shop-customizations"]` section (preserving `testPhase4.js` and `testPhase46.js`!), add two crisp subsections alongside Themes, Avatars, and Emblems:
     - **Pilly Costumes:** Shows each costume's `512×512` sprite preview (`getPillyCostumeAsset(item.id)`), rarity/level badge (`Requires Lv. 3`, `Requires Lv. 6`, `Lv. 10 Milestone Exclusive`), Buy/Equip/Equipped button, PLUS a clean `"Classic Pilly (Expressions)"` option to toggle back to `equipped_pilly_costume: null` anytime!
     - **Animated Profile Borders:** Live animated mini `<UserAvatar avatarId={...} borderId={item.id} size={56} />` preview on every card, rarity + dual-gate badge (`Lv. 2 Milestone Exclusive`, `Requires Lv. 3`, `Lv. 5 Milestone Exclusive`, `Lv. 10 Milestone Exclusive`), and Buy/Equip/Equipped actions!
5. **Profile (`/profile` — `Profile.jsx` & `Profile.css`):**
   - Pass `borderId={user?.equipped_border}` to `<UserAvatar />` inside the `<HubHero />` identity banner.
   - Display a sleek **Player Level & XP Progress Card/Bar** right inside the Profile Hero (`Lv. {level} · {title}`, `{xpIntoLevel} / {xpRequiredForNext} XP`, smooth progress bar, next milestone hint like `"Next Milestone: Lv. 5 · Platinum Shimmer Border"`).
   - Add a compact **Wardrobe Quick-Equip Strip** (owned/unlocked Pilly Costumes & Animated Borders) so players can swap outfits and frames directly from `/profile` as well as `/shop`!

---

## Verification Checklist (Must Pass Before Finishing Phase 4.15)

1. **Confirm `/learn` Map Untouched:**
   - Verify `git diff src/data/pharmacyZones.js src/services/mapObjectiveService.js src/components/PharmacyMap/PharmacyMap.jsx src/components/PharmacyMap/PharmacyMap.css` is **empty**.
2. **Add Dedicated Phase 4.15 Regression Suite (`scripts/testPhase415.js`):**
   - **XP Curve & Level-Up Unit Tests:** Verify `xpForLevel(1..20)`, `getLevelProgress` boundaries (`0`, `124`, `125`, `299`, `300`, `2925`, `10925`), `detectLevelUp` crossing Lv. 2 (`border_emerald_pulse`), Lv. 5 (`border_platinum_shimmer`), and Lv. 10 (`costume_platinum` + `border_clinical_halo`).
   - **Anti-Farm Economy Unit Tests:** Verify `calculateBalancedLessonRewards` awards 100% XP on first clear & star upgrades, caps already-Platinum stage replays (`3–5 XP`), halves unimproved replays, caps Practice stipend after 5/day while keeping `+1 Heart` unaffected.
   - **Dual-Gate Shop & Persistence Tests (Demo + Mocked Cloud RPC):**
     - Verify `costume_doctor` (`Lv. 3`) and `border_apothecary_gold` (`Lv. 3`) reject purchase at `Lv. 1` even with `1200 💎`, and succeed once `xp >= 300`.
     - Verify `milestoneOnly` items (`costume_platinum`, `border_emerald_pulse`, `border_platinum_shimmer`, `border_clinical_halo`) ALWAYS reject purchase with Diamonds, unlock automatically upon hitting their target levels, and can be equipped/unequipped cleanly (including toggling back to Classic Pilly `null`).
     - Verify SQL migration `06_phase415_leveling_cosmetics.sql` and `supabase_schema.sql` contain `owned_pilly_costumes`, `equipped_pilly_costume`, `owned_borders`, `equipped_border`, `SECURITY INVOKER`, `FOR UPDATE`, server-side XP/level checks, and milestone rejection — while keeping `testPhase4.js`'s Migration 03 check 100% green!
   - **Asset & SSR Render Checks:**
     - Verify all 4 costume PNGs resolve cleanly via `getPillyAsset` / `getPillyCostumeAsset` (never `icon-energy.png`) and `"silhouette"` always resolves to `pilly-silhouette.png`.
     - SSR render `<UserAvatar borderId="border_clinical_halo" />`, `<LevelUpToast />`, `<AppLayout />` (with `Lv.` HUD pill), `<Shop />` (with `Pilly Costumes`, `Animated Profile Borders`, `Requires Lv. 3`, `Milestone Exclusive`), and `<Profile />` (with level progress bar & animated border).
     - Static CSS checks for animated border keyframes and `prefers-reduced-motion` fallbacks.
3. **Static Lint, All Regression Suites & Production Build:**
   - Run `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testPhase411.js scripts/testPhase412.js scripts/testPhase413.js scripts/testPhase414.js scripts/testPhase415.js scripts/testCelebrationEffects.js` → **0 errors, 0 warnings**.
   - Run **all 15 regression scripts** (`testPhase1` through `testPhase415` + `testCelebrationEffects`) → all exit 0.
   - Run `npm run build` → exit 0 (bundling all 4 `pilly-costume-*.png` assets cleanly).
4. **Handoff Log:**
   - Append a `## Phase 4.15 Execution Log` section at the bottom of `docs/thesis-plan/CURRENT_TASK.md` summarizing modified files, exact verification output, Migration 06 note for Cloud Mode, and a desktop/mobile browser checklist.

## Phase 4.15 Execution Log

Implemented on `feat/thesis-final-product` on December 3, 2026. The four protected adventure map files and all supplied costume PNGs remain unchanged. No npm packages or Phase 5 features were added.

### Files created

- `src/services/levelingService.js`: quadratic cumulative XP thresholds, inverse level/progress calculation, rank titles, multi-level milestone detection, and eligible milestone lookup without a gameplay level ceiling.
- `src/hooks/useEquippedPillyCostume.js`: SSR-stable Classic Pilly baseline, profile hydration, live user-update subscription, late-hydration guard and listener cleanup.
- `src/components/LevelUpToast/LevelUpToast.jsx` and `LevelUpToast.css`: nonblocking level-up/milestone banner, account-aware XP baseline, refresh suppression, six-second dismissal, close/wardrobe controls, responsive/reduced-motion styling and timer/listener cleanup. Positioned above NPC scenes and below the dialogue log.
- `supabase/migrations/06_phase415_leveling_cosmetics.sql`: four wardrobe columns and the extended atomic, canonical-price, XP-gated purchase RPC.
- `scripts/testPhase415.js`: XP boundaries/ranks/milestones, reward tiers and Practice cap, unlimited heart restoration, Demo purchase/equip/reload/reset, mocked cloud failure/concurrency/reset, migration ordering/content, PNG dimensions/alpha/URLs, UI SSR, and real hook/toast effects exercised through a lightweight hook scheduler.

### Files modified

- `src/services/lessonEngine.js`: added `DAILY_PRACTICE_STIPEND_CAP` and pure `calculateBalancedLessonRewards`; existing `calculateLessonXP` formula remains unchanged.
- `src/components/LessonCompletion/LessonCompletion.jsx` and `.css`: calculates rewards from the captured pre-award profile, persists exact balanced XP/stipend, stores awarded XP/cap note for the stat ribbon, and retains `hasAwarded`, gem bounty deltas, telemetry and uncapped Practice heart restoration. Also mounts the shared level toast because focused lesson routes intentionally do not mount AppLayout.
- `src/data/customizations.js`: appended the four Pilly costumes and five profile borders with exact prices, level gates, milestone exclusivity and lookup helpers; existing avatar/emblem catalogs remain intact.
- `src/config/pillyAssets.js`: eager costume asset registry, costume lookup and optional costume-aware Pilly resolution; Classic expression lookup and brand silhouettes remain backward compatible.
- `src/components/Mascot/Mascot.jsx`: reactive costume resolution with explicit `costumeId` override support; silhouette poses retain their original asset.
- `src/components/VNDialogue/VNDialogueBox.jsx`: resolves implicit Pilly portraits and current transcript entries using the equipped costume while respecting explicit speaker portraits.
- `src/components/PillyDialogue/PillyDialogueBox.jsx`: applies the same live costume to its explicit Pilly wrapper portraits, preserving tutorial/briefing compatibility.
- `src/services/userService.js`: derives player level from normalized XP, normalizes wardrobe ownership/equipment and immediate free milestone entitlements, persists new fields in the existing cloud/local profile paths, adds both equip APIs, and extends the existing queued cosmetic purchase path with milestone and XP gates. Reset clears wardrobe selections/inventory and restores Level 1. Existing quest/NPC transaction and progression rules remain intact.
- `src/services/shopService.js`: level/diamond/milestone-aware costume and border catalogs and purchase wrappers. Unreached milestone items remain locked even with stale raw ownership data.
- `src/data/user.json`: added owned Intern/Classic Frame defaults and null equipped costume/border.
- `src/data/supabase_schema.sql`: appended Migration 06 below all existing migrations, preserving Migration 03 verbatim and retaining Migration 05 intact.
- `src/components/UserAvatar/UserAvatar.jsx` and `.css`: optional validated border class, separate animated ring layer, emerald pulse, conic gold orbit, platinum sweep and clinical halo, with static reduced-motion variants and the emblem above the ring.
- `src/components/Layout/AppLayout.jsx` and `.css`: desktop/mobile Lv. pills, rank/XP tooltip, mini XP progress bar and global level toast; compact mobile spacing preserves the 320px HUD.
- `src/components/Sidebar/Sidebar.jsx`: bottom account avatar uses the equipped animated border.
- `src/pages/Shop/Shop.jsx` and `.css`: Pilly Costumes and Animated Profile Borders subsections inside the existing customization guide section, live previews, dual-gate/milestone labels, purchase/equip actions and Classic Pilly restoration. Updated the economy footer to reflect the five daily stipends.
- `src/pages/Profile/Profile.jsx` and `.css`: equipped Hero border, player-level progress/next milestone card, and owned/unlocked wardrobe quick-equip controls with busy/error feedback.
- `src/pages/Practice/Practice.jsx`: clarified that heart recovery is unlimited while the +10 Diamond stipend applies to the first five daily reviews; removed the outdated fixed XP promise.
- `scripts/testPhase46.js`: replaced the obsolete assertion that Migration 05 must be the schema’s final block with an intact-block inclusion assertion; Phase 4.15 separately verifies Migration 06 follows it. All guide persistence/reset/compatibility assertions remain.
- `docs/thesis-plan/CURRENT_TASK.md`: appended this handoff log.

### Migration 06 / Cloud Mode handoff

Migration 06 was **created and schema-synced, not executed against a live database**. After existing migrations 01–05, apply `supabase/migrations/06_phase415_leveling_cosmetics.sql` through the project’s Supabase migration workflow or SQL editor before enabling the new Cloud Mode wardrobe purchases. The updated RPC:

- Preserves avatar/emblem purchases and canonical catalog prices.
- Locks the authenticated profile row with `FOR UPDATE` under `SECURITY INVOKER`.
- Requires XP >= 300 for the 300-Diamond Doctor costume and 280-Diamond Gold border, and XP >= 1125 for the 550-Diamond Apothecary costume.
- Rejects all milestone-only items from Diamond purchases.
- Atomically deducts Diamonds, grants ownership and equips the purchased item, returning wardrobe fields to the existing serialized reconciliation path.
- Revokes public execution and grants execution to authenticated users.

SQL was checked statically and Cloud Mode transport was mocked in regression tests; no live SQL execution is claimed. Demo Mode requires no database change. Cloud purchase errors leave local Diamonds unchanged.

### Exact verification results

```text
git diff src/data/pharmacyZones.js src/services/mapObjectiveService.js src/components/PharmacyMap/PharmacyMap.jsx src/components/PharmacyMap/PharmacyMap.css
Exit 0; empty output (zero protected-map edits).
```

Git commands used the workspace safe-directory option where needed. The Phase 4.15 suite also independently asserts the same diff with `--exit-code`.

```text
npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testPhase411.js scripts/testPhase412.js scripts/testPhase413.js scripts/testPhase414.js scripts/testPhase415.js scripts/testCelebrationEffects.js
Exit 0; no output (0 errors, 0 warnings).
```

Ran all 15 scripts sequentially with `node scripts/<name>`: `testPhase1.js`, `testPhase2.js`, `testPhase3.js`, `testPhase4.js`, `testPhase45.js`, `testPhase46.js`, `testPhase48.js`, `testPhase49.js`, `testPhase410.js`, `testPhase411.js`, `testPhase412.js`, `testPhase413.js`, `testPhase414.js`, `testPhase415.js`, and `testCelebrationEffects.js`. Every script exited 0. Exact success lines, excluding routine mocked-cloud debug output and Vite optimization notices:

```text
Phase 1 regression assertions passed (demo persistence and mocked cloud transport).
Phase 2 component-render checks passed for all 4 zones.
Phase 3 NPC pools, rendering, randomization, rewards, replay, and mastery regression checks passed.
Phase 4 search, cosmetics, cloud failure/concurrency, analytics, reset, and Profile matrix checks passed.
Phase 4.5 dialogue, selectors, spotlight fallback, narrative isolation/mastery, persistence/reload/reset, cloud compatibility, and migration checks passed.
Phase 4.6 guide normalization, compatibility, concurrency/reload/reset, cloud fallback, all hub/mode selectors, rendering, pause guards, animations, and migration checks passed.
Phase 4.8 duration/pace, triggered quests, Pilly moods, count-up SSR, completion rendering, zero-heart/mastery gates, award invariants, and responsive CSS checks passed.
Phase 4.9 Checkpoint gating, multi-speaker scripts, shared VN/Pilly markup, nine-stop map states, all decision artifacts, save retry, and cleanup guards passed.
Phase 4.10 twelve checkpoints, 24 verified cases, distinct scripts/rewards, staged unlocking, sign-off/mastery replay, portrait aliases, nine-stop map and dynamic debrief/CTA checks passed.
Phase 4.11 Learn rail suppression, compact HUD/quest drawer, app-wide floating HUD compatibility, slim zone header, NPC medallions, and responsive CSS checks passed.
Phase 4.12 passed: 442 spoken beats audited; 12 checkpoints / 24 cases; zero stat narration; transcript ordering/deduplication; VN/Pilly log compatibility; first-assist/replay/review/save debriefs; keyboard, cleanup, and reduced-motion guards.
Phase 4.13 bespoke desktop/mobile routes, 12 observations, objective priorities/replays/clearance, Bezier geometry, responsive floor paths, diegetic stations, onboarding selectors, hotspot isolation, and full-bleed HUD checks passed.
Phase 4.14 passed: protected map diff empty; 36 interleaved sidebar stops, star/checkpoint states and live-update guards; app-wide HUD/drawers; four ambient HubHero pages with guide, shop, search and 24-stage analytics anchors preserved; NPC event/hash navigation guards.
Phase 4.15 leveling boundaries/milestones, balanced rewards/unlimited hearts, demo reload/reset, dual-gate and cloud failure/concurrency safety, Migration 06/03 alignment, four costume assets, border/HUD/shop/profile SSR, live costume updates and level-up baseline guards passed.
Celebration tier palettes/cues, mute, SSR/reduced motion, autoplay rejection, and audio/canvas cleanup checks passed.
```

```text
npm run build
> duoclonego@0.0.0 build
> vite build
vite v8.0.16 building client environment for production...
✓ 2024 modules transformed.
dist/assets/pilly-costume-intern-PUrp1Mx9.png      177.63 kB
dist/assets/pilly-costume-platinum-DtPjTe_v.png    195.71 kB
dist/assets/pilly-costume-apothecary-CjPnT1Hr.png  198.50 kB
dist/assets/pilly-costume-doctor-OmN_X2Wq.png      201.53 kB
dist/assets/index-Cd27skP4.css                     244.87 kB │ gzip: 41.08 kB
dist/assets/index-DhNvR558.js                    2,460.14 kB │ gzip: 359.17 kB
✓ built in 1.12s
Exit 0; zero compilation/import errors; all four costume PNGs bundled.
```

The existing Vite advisory remains: `(!) Some chunks are larger than 500 kB after minification.` No packages or warning thresholds changed. `git diff --check` passed.

### Desktop/mobile visual checklist (manual browser verification pending)

No live browser or live Supabase verification is claimed. Automated coverage includes pure functions, real service persistence with mocked cloud transport, SSR and hook/event execution.

- [ ] Desktop 1280×720 / 1440×900 and mobile 320×568 / 375×667 / 390×844 / 768×1024: inspect the Lv. pill/XP track, HUD spacing, hero borders, wardrobe cards/quick-equip controls, completion cap note and toast without overflow or blocked CTA controls.
- [ ] XP boundaries: check 124→125 (Lv. 2), 299→300 (Lv. 3), 799→800 (Lv. 5), 1124→1125 (Lv. 6), and 2924→2925 (Lv. 10). Confirm rank/progress, one level-up banner, multi-level milestone listing, close/View Wardrobe actions and six-second dismissal. Refreshing a high-level account must show no false toast.
- [ ] Economy: compare first clear, star improvement, unimproved replay and already-Platinum replay. Check exact XP/Diamonds in the stat strip; on daily Practice reviews 1–5 verify full XP/+10 Diamonds, then <=5 XP/0 Diamonds on review 6+, with continued +1 Heart recovery below the five-heart maximum. Check local-midnight reset.
- [ ] Dual gates: with enough Diamonds, confirm Doctor/Gold border stay locked below Lv. 3 and Apothecary below Lv. 6; buy/equip once eligible and verify one deduction. Milestone exclusives must never offer a Diamond purchase.
- [ ] Free milestones: verify Emerald Pulse ownership at Lv. 2, Platinum Shimmer at Lv. 5, and both Platinum costume/Clinical Halo at Lv. 10; equip from Shop and Profile, then restore Classic Pilly/Classic Frame.
- [ ] Live appearance: equip each costume and inspect HubHero Pilly, normal Mascot instances, onboarding/briefing Pilly, implicit Pilly VN speakers and completion Pilly. Explicit NPC portraits must remain unchanged; silhouette/fill/shadow branding must remain silhouettes. Inspect costume PNG edges on dark surfaces.
- [ ] Borders: inspect each animated ring on Shop previews, Profile Hero and sidebar account avatar, including emblem stacking. Reduced motion must freeze all four ring animations, level toast entrance and XP transitions into readable static states.
- [ ] Persistence: reload Demo Mode after equips, then reset and confirm XP/level/inventory/equipment return to defaults. After applying Migration 06, repeat purchase/equip/reload/reset in Cloud Mode and simulate a failed purchase to confirm no local Diamond deduction.
- [ ] Regression: revisit the unchanged adventure map, all nine stops and room props, 24/24 zone gate and Checkpoint C sign-off; verify guides, VN dialogue/log/audio, quest rewards, shop avatars/emblems and Profile’s 24-stage matrix still work.
