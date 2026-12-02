# CURRENT TASK — Phase 4: Practice Hub Search, Shop Customizations & Profile Longitudinal Analytics

**Scope:** Implement **Phase 4 ONLY** from `docs/thesis-plan/ROADMAP.md`.  
**Do NOT implement** Phase 5 (Auth enforcement / `ProtectedRoute` lockout / `AdminRoute` / `/admin` console / CMS overlays) in this task.

---

## Thesis Requirements Covered (Proposal pp. 74, 80–81)
1. **Searchable Confusable Medication Pairs Reference (Practice Hub, pp. 74, 80):**
   - Provide a real-time searchable reference repository of all 50 canonical LASA pairs (searchable by drug name, confused drug name, or therapeutic/citation keyword), with accurate **Level 1–5** filtering (fixing the bug where Levels 4 and 5 were hidden behind `["all", "1", "2", "3"]`).
2. **Item Shop Customizations — Profile Avatars & Emblems (pp. 74, 80):**
   - Extend `Select Customization` beyond Site Themes so learners can unlock and equip **cosmetic profile avatars** and **profile emblems/badges** using earned diamonds.
   - Replace hardcoded `default_avatar_male.png` across `RightInfoBar.jsx` and `Profile.jsx` with a unified `<UserAvatar />` component reflecting the user's equipped avatar and emblem.
3. **Profile Longitudinal Learning Analytics (pp. 74, 81):**
   - Visualize:
     1. **Longitudinal Accuracy Percentage** (overall accuracy % + recent session accuracy history chart/bars).
     2. **Error Vulnerability Patterns** (per-challenge-driver breakdown across Look-Alike Visual, Sound-Alike Acoustic, Tall Man Lettering, Dispensing Defense, and Paired Matching, highlighting the learner's highest-risk error driver with a targeted Practice CTA).
     3. **24-Stage Star Ratings Matrix** grouped by the 4 Pharmacy Zones (`Storage`, `Shelving`, `Prescription Counter`, `Counseling Booth`) showing each stage's `0–4★` rating (`4★ Platinum` cyan, `1–3★ Gold`, `0★`, or locked) alongside `X / 24 Stars`.
     4. Preserve existing SRS Memory Retention and Unit Mastery Badges sections.

---

## Context & Constraints
- **Demo Mode & Cloud Mode Parity:** Everything must work identically in local Demo Mode (`localStorage`) and Supabase Cloud Mode (`VITE_ENABLE_LIVE_SUPABASE="true"`).
- **Atomic Cosmetic Purchases:** Provide an idempotent SQL migration (`supabase/migrations/03_phase4_customizations_analytics.sql`) adding `owned_avatars`, `owned_emblems`, `equipped_emblem`, and `performance_stats` to `public.profiles` plus an atomic `purchase_cosmetic_item` PostgreSQL RPC (row-locked `FOR UPDATE`, `SECURITY INVOKER`) so Cloud Mode avatar/emblem purchases cannot go negative or race.
- **No External Image Dependencies:** Reuse the existing `default_avatar_male.png` and `default_avatar_female.png` assets as free default avatars, and render unlockable pharmacy avatars (e.g., *Clinical Pharmacist*, *Lab Coat Scholar*, *Compounding Specialist*, *Night-Shift Sentinel*, *Platinum Dispenser*) and profile emblems as crisp inline SVG/Lucide badges so bundle size does not bloat.
- **No Regressions:** Preserve all Phase 1 (mastery gate, 3-tier quests, HUD), Phase 2 (2D pharmacy map), and Phase 3 (NPC encounters, Dispensing Defense, no Storyboard) behavior and regression suites.

---

## File-by-File Technical Specification

### 1. SQL Migration & Schema Alignment
**Files:**
- `supabase/migrations/03_phase4_customizations_analytics.sql` *(Create New)*
- `src/data/supabase_schema.sql` *(Edit — append Phase 4 section so fresh installs stay in sync)*

Add to `public.profiles`:
```sql
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS owned_avatars JSONB NOT NULL DEFAULT '["default_male","default_female"]'::jsonb,
ADD COLUMN IF NOT EXISTS owned_emblems JSONB NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS equipped_emblem TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS performance_stats JSONB NOT NULL DEFAULT '{}'::jsonb;
```
Create an atomic `public.purchase_cosmetic_item(p_category TEXT, p_item_id TEXT, p_cost INTEGER)` PostgreSQL function (`SECURITY INVOKER`, `SET search_path = public`):
- Validates `auth.uid() IS NOT NULL`, `p_category IN ('avatar', 'emblem')`, non-empty `p_item_id`, `p_cost >= 0`.
- Locks `public.profiles` row `FOR UPDATE`.
- Checks ownership (`owned_avatars ? p_item_id` or `owned_emblems ? p_item_id`) — raises exception if already owned.
- Checks `diamonds >= p_cost` — raises exception if insufficient diamonds.
- Deducts `p_cost`, appends `p_item_id` to `owned_avatars` / `owned_emblems`, equips it (`equipped_avatar` / `equipped_emblem`), updates `updated_at`, and returns the updated fields (`diamonds`, `owned_avatars`, `equipped_avatar`, `owned_emblems`, `equipped_emblem`).
- Grant execute to `authenticated` (revoke from `PUBLIC`).

---

### 2. Cosmetic Catalogs & Unified Avatar Renderer
**Files:**
- `src/data/customizations.js` *(Create New)*
- `src/components/UserAvatar/UserAvatar.jsx` *(Create New)*
- `src/components/UserAvatar/UserAvatar.css` *(Create New)*

#### `src/data/customizations.js`
Export:
1. **`AVATARS_CATALOG`**:
   - 2 Free defaults (`cost: 0`, `isDefault: true`):
     - `default_male` ("Classic Pharmacist A", uses `default_avatar_male.png`)
     - `default_female` ("Classic Pharmacist B", uses `default_avatar_female.png`)
   - 5 Unlockable pharmacy-themed illustrated SVG/icon avatars across rarities (`common`, `rare`, `epic`, `legendary`), e.g.:
     - `avatar_rx_coat` ("Lab Coat Scholar", Common, `150 💎`)
     - `avatar_mortar` ("Compounding Specialist", Rare, `250 💎`)
     - `avatar_stethoscope` ("Ward Clinician", Rare, `300 💎`)
     - `avatar_shield` ("Safety Sentinel", Epic, `450 💎`)
     - `avatar_platinum_rx` ("Platinum Apothecary", Legendary, `650 💎`)
2. **`EMBLEMS_CATALOG`**:
   - 5 Unlockable profile emblems/title badges displayed next to the learner's profile/avatar:
     - `emblem_tallman` ("TALLman Guardian", Common, `100 💎`)
     - `emblem_acoustic` ("Read-Back Pro", Rare, `200 💎`)
     - `emblem_dispense` ("Zero-Error Checker", Epic, `350 💎`)
     - `emblem_caduceus` ("Clinical Steward", Epic, `400 💎`)
     - `emblem_platinum_crown` ("LASA Sovereign", Legendary, `600 💎`)
3. Helpers: `getAvatarById(id)`, `getEmblemById(id)`.

#### `src/components/UserAvatar/UserAvatar.jsx` & `.css`
Reusable avatar display component accepting `{ avatarId, emblemId = null, displayName = "Learner", size = 44, className = "" }`:
- Renders `<img>` for `default_male` / `default_female`, or the crisp styled SVG/icon medallion for unlockable avatars.
- When `emblemId` is equipped, renders a small corner emblem badge pill/pip on the avatar with an accessible `title`.

---

### 3. Analytics Telemetry & Cosmetic Persistence in `userService.js` + `shopService.js`
**Files:**
- `src/data/user.json` *(Edit)*
- `src/services/userService.js` *(Edit)*
- `src/services/shopService.js` *(Edit)*
- `src/pages/Lesson/LessonSession.jsx` *(Edit — minimal telemetry hook)*
- `src/components/LessonCompletion/LessonCompletion.jsx` *(Edit — include session summary in `levelAttempt`)*
- `src/components/PharmacyMap/NpcEncounterModal.jsx` *(Edit — record NPC question driver outcome in `performance_stats` without affecting curriculum stars/hearts)*

#### `src/data/user.json` & `src/services/userService.js`
1. Add and normalize defaults in `user.json`, `normalizeUserData`, `DEFAULT_GUEST_PROFILE`, `fetchCloudProfile`, and `syncToCloud`:
   - `owned_avatars`: default `["default_male", "default_female"]`
   - `owned_emblems`: default `[]`
   - `equipped_avatar`: default `raw.equipped_avatar || raw.avatar || "default_male"`
   - `equipped_emblem`: default `null`
   - `performance_stats`: normalized shape:
     ```js
     {
       totalAnswered: 0,
       totalCorrect: 0,
       byDriver: {
         look_alike: { answered: 0, correct: 0, errors: 0 },
         sound_alike: { answered: 0, correct: 0, errors: 0 },
         tall_man: { answered: 0, correct: 0, errors: 0 },
         dispensing_defense: { answered: 0, correct: 0, errors: 0 },
         matching: { answered: 0, correct: 0, errors: 0 }
       },
       recentAttempts: [] // capped at most recent 20 items
     }
     ```
2. Export a pure helper `classifyQuestionDriver(question)`:
   - Maps `question.type` / `question.subtype` / `question.isTallManChoice` cleanly to one of the 5 canonical driver keys:
     - `"dispensing_defense"` → `"dispensing_defense"`
     - `"sound_alike"` → `"sound_alike"`
     - `"tall_man"` or `subtype === "tall_man_mcq"` or `isTallManChoice` → `"tall_man"`
     - `"matching"` → `"matching"`
     - default (`"multiple_choice"`, `"true_false"`, etc.) → `"look_alike"`
3. Export `recordAnswerAnalytics({ driver, isCorrect })`:
   - Increments `performance_stats.totalAnswered`, `totalCorrect` (if correct), and `byDriver[driver].answered` / `correct` / `errors`.
   - Persists to `localStorage` and queues cloud sync if cloud-synced.
4. Update `updateUserProgress` so when `levelAttempt` is provided, it also appends a compact entry to `performance_stats.recentAttempts` (`{ levelId, title, accuracy, score, totalQuestions, isPractice, completedAt }`, capped to the 20 most recent entries).
5. Export `equipAvatar(avatarId)` and `equipEmblem(emblemId)` (validates ownership for non-default items, updates profile cache, persists locally + cloud, dispatches `duoclongo:user-updated`).
6. Update `resetDemoUserProgress()` and `resetUserProgress()` to cleanly reset `owned_avatars`, `owned_emblems`, `equipped_avatar`, `equipped_emblem`, and `performance_stats`.

#### `src/services/shopService.js`
Add and export:
- `getAvatarShopCatalog(user)` — annotates `AVATARS_CATALOG` with `isDefault`, `isOwned`, `isEquipped`, `canBuy`, `missingGems`.
- `getEmblemShopCatalog(user)` — annotates `EMBLEMS_CATALOG` with `isOwned`, `isEquipped`, `canBuy`, `missingGems`.
- `purchaseAvatar(avatarId)` and `purchaseEmblem(emblemId)` — validate balance/ownership, call Supabase `purchase_cosmetic_item` RPC in Cloud Mode (failing closed if RPC rejects; never deduct locally on failed cloud purchase), update local state & equip immediately on success, and return `{ success, item, user, message }`.

#### Telemetry Wiring (`LessonSession.jsx`, `LessonCompletion.jsx`, `NpcEncounterModal.jsx`)
- In `LessonSession.jsx`: when an answer is recorded (both standard `handleCheckAnswer` and `handleDeveloperOverride`), call `recordAnswerAnalytics({ driver: classifyQuestionDriver(currentQuestion), isCorrect: evaluation.isCorrect })`.
- In `LessonCompletion.jsx`: include `title: lesson.title`, `totalQuestions`, and `isPractice` inside the `levelAttempt` object passed to `updateUserProgress(...)`.
- In `NpcEncounterModal.jsx`: when an NPC challenge answer is submitted, call `recordAnswerAnalytics({ driver: classifyQuestionDriver(activeQuestion), isCorrect: evaluation.isCorrect })` (still zero heart deduction and zero curriculum star change).

---

### 4. Searchable Confusable Medication Pairs Reference (`Practice.jsx`)
**Files:**
- `src/pages/Practice/Practice.jsx` *(Edit)*
- `src/pages/Practice/Practice.css` *(Edit)*
- `src/services/drugService.js` *(Edit — enhance `searchLasaEntries` to also match `sourceCitation` / `source` / `id` safely if needed, while remaining backward-compatible)*

Updates in `Practice.jsx`:
1. Add a controlled `searchQuery` state and accessible search input (`role="searchbox"` / `<input type="search">` with clear button `X` and result counter badge, e.g., `"Showing 12 of 50 pairs"`).
2. Fix the Level filter tabs from `["all", "1", "2", "3"]` to dynamically include **all 5 levels** (`["all", "1", "2", "3", "4", "5"]`) from `lasaData.json` (or `getLevels()`).
3. Compose `searchQuery` + `selectedLevel` cleanly so users can search across all 50 pairs or within a specific level; display a helpful empty state (`"No LASA pairs match '...'."` + `"Clear Search"` button) when zero matches are found.

---

### 5. Shop Customizations UI & Live Avatar Rendering
**Files:**
- `src/pages/Shop/Shop.jsx` *(Edit)*
- `src/pages/Shop/Shop.css` *(Edit)*
- `src/components/RightInfoBar/RightInfoBar.jsx` *(Edit)*
- `src/pages/Profile/Profile.jsx` *(Edit)*

Updates:
1. **`Shop.jsx` & `Shop.css`:**
   - Add **Customizations • Profile Avatars** and **Customizations • Profile Emblems** sections (or clean category tabs: `Site Themes`, `Profile Avatars`, `Profile Emblems`) supporting Buy, Equip, and Unequip (for emblems / revert to default avatar) with loading states and toast notifications.
2. **`RightInfoBar.jsx`:**
   - Replace `<img src={userAvatar} ... />` with `<UserAvatar avatarId={user.equipped_avatar || user.avatar} emblemId={user.equipped_emblem} displayName={user.display_name} size={44} />` and display the equipped emblem label pill if equipped.
3. **`Profile.jsx`:**
   - Replace hardcoded `userAvatar` image with `<UserAvatar avatarId={user.equipped_avatar || user.avatar} emblemId={user.equipped_emblem} displayName={user.display_name} size={76} />` and show equipped emblem chip alongside the equipped theme chip.

---

### 6. Profile Longitudinal Analytics Dashboard
**Files:**
- `src/pages/Profile/Profile.jsx` *(Edit)*
- `src/pages/Profile/Profile.css` *(Edit)*

Add a dedicated **Learning Analytics & Stage Mastery** section to `Profile.jsx` (preserving existing Motivation Stats, SRS Memory Retention, Curriculum Progress, and Achievements & Badges):
1. **Longitudinal Accuracy Overview:**
   - Displays overall lifetime accuracy (`Math.round((totalCorrect / totalAnswered) * 100)%`, or `"No attempts yet"` when `totalAnswered === 0`) and total questions answered (`totalCorrect / totalAnswered`).
   - Displays a clean CSS bar chart of the most recent sessions (`recentAttempts.slice(-10)`) showing session accuracy % and label/date on hover/title (or an inviting empty state if no sessions completed yet).
2. **Error Vulnerability Patterns (By Challenge Driver):**
   - Renders a breakdown card for the 5 drivers (`Look-Alike Visual`, `Sound-Alike Acoustic`, `Tall Man Lettering`, `Dispensing Defense`, `Paired Matching`) showing accuracy %, attempts, and error count.
   - Highlights the **Primary Vulnerability** (driver with highest error rate among attempted drivers with `errors > 0`) and provides a direct CTA button (e.g., `/practice?mode=audio` for Sound-Alike or `/practice?mode=mistakes` for others).
3. **24-Stage Star Ratings Matrix (Grouped by 4 Pharmacy Zones):**
   - Uses `PHARMACY_ZONES`, `allUnits`, and `getUnitMasteryStatus(unit, user)` to render all 4 zones (`Storage`, `Shelving`, `Prescription Counter`, `Counseling Booth`) with their `X / 24 Stars` badge and 6 compact stage tiles showing Stage number (`1–5`, `M`), title tooltip, and earned star rating (`4★ Platinum` cyan, `1–3★ Gold`, `0★`, or locked/unattempted).

---

## Verification Checklist (Must Pass Before Finishing Phase 4)

1. **Static & Build Checks:**
   - `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js` passes with **0 errors and 0 warnings**.
   - `npm run build` succeeds cleanly.
2. **Automated Regression Tests:**
   - `node scripts/testPhase1.js`, `node scripts/testPhase2.js`, and `node scripts/testPhase3.js` all pass with zero regressions.
   - Add `scripts/testPhase4.js` covering:
     - Practice reference search across all 50 pairs and all 5 levels (Levels 4 and 5 reachable).
     - Avatar & Emblem catalog eligibility, purchase diamond deduction, ownership guard, equip/unequip persistence, and mocked Cloud Mode `purchase_cosmetic_item` RPC failure safety.
     - `classifyQuestionDriver`, `recordAnswerAnalytics`, `recentAttempts` 20-item cap, longitudinal accuracy %, vulnerability ranking, and 24-stage star matrix rendering in `Profile.jsx`.
3. **Handoff Log:**
   - Append a `## Phase 4 Execution Log` section at the bottom of `docs/thesis-plan/CURRENT_TASK.md` detailing every file created/modified, exact SQL migration steps (`03_phase4_customizations_analytics.sql`), exact verification results, and a concise manual browser test checklist.


---

## Phase 4 Execution Log

**Branch:** `feat/thesis-final-product`
**Date:** 2026-12-02
**Status:** Phase 4 implemented. Required lint, all four regression suites, and production build passed. Live SQL execution and interactive browser verification remain manual checks.

### Files Created
- `supabase/migrations/03_phase4_customizations_analytics.sql` — Idempotent profile columns for avatar/emblem inventory, equipped emblem, and performance statistics. Adds `purchase_cosmetic_item` with `SECURITY INVOKER`, an authenticated profile `FOR UPDATE` lock, ownership/balance validation, deduction/unlock/equip in one transaction, and authenticated-only execution. Server-side catalog prices also reject invalid item/price combinations.
- `src/data/customizations.js` — Seven avatars (two free defaults plus five unlockable SVG avatars), five profile emblems, exact catalog prices/rarities, and ID lookup helpers.
- `src/components/UserAvatar/UserAvatar.jsx` — Unified default-image / inline SVG pharmacy avatar renderer with accessible equipped-emblem badge and unknown-avatar fallback. Reuses both existing default avatar assets.
- `src/components/UserAvatar/UserAvatar.css` — Shared avatar sizing, medallion, and corner emblem styling.
- `src/services/analyticsService.js` — Pure five-driver classification, bounded numeric/history normalization, lifetime accuracy, and vulnerability ranking by error rate (then observed error count for ties). Classification is re-exported by `userService.js`.
- `src/pages/Profile/LearningAnalytics.jsx` — Profile analytics section: lifetime accuracy, latest ten session bars, all five challenge drivers, highest-vulnerability Practice CTA, and all 24 stage ratings grouped by the four pharmacy zones. Stage links inspect the map through existing hash navigation.
- `scripts/testPhase4.js` — Search, catalogs, purchases/equip, persistence/reset, telemetry/history, ranking, real Profile/avatar/Shop rendering, SQL alignment, and mocked cloud failure/concurrency regression checks.

### Files Modified
- `src/data/supabase_schema.sql` — Appended migration 03 verbatim in normalized content; existing schema declarations, earlier migrations, and the NPC/quest RPC were preserved.
- `src/data/user.json` — Added free default-avatar inventory, empty emblem inventory, null equipped emblem, and normalized empty performance statistics.
- `src/services/userService.js` — Added new defaults/normalization at every profile entry point and full cloud sync; answer telemetry, 20-session history, ownership-checked equip/unequip, and serialized cosmetic purchases shared with the profile/reward write queue. Cloud purchase results reconcile only after RPC success and preserve learning updates made while awaiting the request. Cloud reset now saves successfully before replacing local state, resets cosmetics/analytics, retains cloud status, and removes stale local star/bounty caches. Demo reset restores the new defaults. Fixed zero-accuracy audit records being converted to 100% by a truthy fallback.
- `src/services/shopService.js` — Added annotated avatar/emblem catalogs and purchase wrappers. Also corrected existing theme purchases so rejected cloud persistence cannot deduct local diamonds or unlock a theme; successful theme saves include ownership/equipped state.
- `src/services/drugService.js` — Added safe composable reference filtering across name, generic/Tall Man name, risk description, source/citation, and ID fields; enhanced the existing asynchronous search API without removing its prior matches.
- `src/pages/Practice/Practice.jsx` — Added live controlled search, clear button, result counter/empty state, and dynamic All + Level 1–5 filters from the canonical reference metadata.
- `src/pages/Practice/Practice.css` — Search and empty-state styling, responsive input sizing, and wrapping level tabs.
- `src/pages/Shop/Shop.jsx` — Added Profile Avatars and Profile Emblems sections with previews, rarities, prices, Buy/Equip/Unequip/revert controls, shared busy state, and success/error toasts; existing themes and boosts remain available.
- `src/pages/Shop/Shop.css` — Responsive cosmetic-card grids and ownership/rarity styling.
- `src/components/RightInfoBar/RightInfoBar.jsx` — Replaced the static male portrait with `UserAvatar` and shows the equipped emblem label.
- `src/components/RightInfoBar/RightInfoBar.css` — Equipped-emblem label styling.
- `src/pages/Profile/Profile.jsx` — Uses `UserAvatar`, adds an emblem chip beside the theme chip, mounts the analytics section, and aligns the existing mastered-unit status with the shared 24/24 Platinum helper. Existing motivation, SRS, curriculum, and badge sections remain present.
- `src/pages/Profile/Profile.css` — Analytics cards, session bar chart, vulnerability CTA, responsive 24-stage matrix, and narrow-screen profile header wrapping.
- `src/pages/Lesson/LessonSession.jsx` — Records each normal/developer-override answer's driver/outcome, with a synchronous submission guard to prevent duplicate telemetry from rapid clicks. Practice and curriculum rules remain separate.
- `src/components/LessonCompletion/LessonCompletion.jsx` — Includes title, total questions, and practice flag in the saved session attempt. Session summaries do not increment individual-answer totals again.
- `src/components/PharmacyMap/NpcEncounterModal.jsx` — Records each submitted NPC answer once through the shared telemetry helper; no new heart deductions, curriculum completions, or stars.
- `docs/thesis-plan/CURRENT_TASK.md` — Appended this log. Pre-existing `ROADMAP.md` and Phase 3 handoff documentation changes were preserved.

### SQL Migration Steps — Cloud Mode
1. Confirm migrations `01_phase1_mastery_quests.sql` and `02_phase3_npc_completion.sql` have already been applied to the intended Supabase project.
2. Open that project's SQL Editor and execute **`supabase/migrations/03_phase4_customizations_analytics.sql`** in full. It is safe to rerun. Fresh projects can instead execute the updated master schema, which includes all three phases.
3. Verify `public.profiles` includes `owned_avatars`, `owned_emblems`, `equipped_emblem`, and `performance_stats`; verify `public.purchase_cosmetic_item(TEXT, TEXT, INTEGER)` exists with invoker security and an `authenticated` execute grant.
4. Start with `VITE_ENABLE_LIVE_SUPABASE="true"`, sign in to a test profile, and purchase/equip a cosmetic from the Shop. Confirm its balance/inventory/equipped fields survive reload. Missing/rejected cosmetic RPC calls fail closed; the client does not fall back to a local deduction.
5. Demo Mode needs no SQL step and uses the same catalogs, telemetry, and local persistence behavior.

### Exact Verification Results
- `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js`: **PASS**, exit `0`, **0 errors / 0 warnings**.
- `node scripts/testPhase1.js`: **PASS**, exit `0`; original mastery, quest, persistence, and mocked-cloud assertions unchanged.
- `node scripts/testPhase2.js`: **PASS**, exit `0`; all four map zones and locked encounter rendering checks passed unchanged.
- `node scripts/testPhase3.js`: **PASS**, exit `0`; NPC cases, randomization, rewards/replay, cloud transport, and mastery-gate assertions passed unchanged.
- `node scripts/testPhase4.js`: **PASS**, exit `0`; all 50 pairs and five reference levels; case-insensitive names/citations/IDs/therapeutic keywords; composed search/level filters; seven-avatar/five-emblem eligibility; duplicate/insufficient-balance guards; purchase/equip/unequip/reload; pending purchase/equip and concurrent learning updates; failed avatar/emblem RPC and failed theme save safety; five-driver telemetry; 20-attempt cap; 50% lifetime accuracy fixture; vulnerability ranking/targeted CTA; all 24 actual Profile matrix tiles; preserved SRS/badges; and demo/cloud reset/failure behavior.
- `npm run build`: **PASS**, exit `0`, **1984 modules transformed**, **0 errors / no broken imports**. The existing Vite advisory for minified chunks larger than 500 kB remains; the build is not warning-free. The female default PNG is reused as a separate built asset, and unlockable avatars add no external image dependencies.
- Migration catalog prices and appended schema content were checked against the frontend catalogs. Cloud tests use a deterministic mocked transport: migration 03 was **not executed against a live database**. Interactive browser geometry, keyboard interactions, and actual multi-device SQL concurrency were **not verified** in this phase.
- No Phase 5 route, auth-lockout, admin, or CMS changes were made.

### Manual Browser Test Checklist
1. **Practice reference:** Search either drug name, mixed-case names, a therapeutic/risk keyword, `ISMP`/`FDA`, and a pair ID. Combine each with All and Levels 1–5, particularly Levels 4 and 5; confirm the counter, no-match message, and clear controls. Existing four Practice modes should still start normally.
2. **Cosmetic Shop:** Equip both free defaults; purchase each avatar/emblem category, check the exact deduction, owned/equipped states, toast/loading controls, and live HUD/Profile updates. Unequip an emblem, revert an avatar, reload, and verify persistence. Try repeated clicks, an already-owned item, and an insufficient balance.
3. **Cloud safety:** After migration 03, reject/interrupt a cosmetic request and confirm no local deduction/unlock occurs. Test two tabs buying the same item and competing purchases with a low balance. Confirm theme failures also preserve the local balance.
4. **Telemetry:** Submit correct/incorrect answers in curriculum, each Practice driver, developer overrides, and NPC encounters. Check lifetime/driver totals update once per answer. NPC answers must still preserve hearts and curriculum stars; all unit gates must still require 24/24 Platinum.
5. **Profile analytics:** Finish multiple sessions and confirm session titles/dates/accuracy tooltips, latest ten bars from a maximum 20 saved attempts, highest-error-rate driver highlight, and the relevant Practice link. Confirm four named zones, six stage tiles each, correct zero/gold/Platinum/locked states, and map hash navigation. SRS and earned badges remain visible.
6. **Reset and responsive UI:** Reset Demo Data and confirm free avatars only, no emblem, and empty analytics/history. Test 320/375/768px widths for searchable-reference controls, Shop cards, avatar/emblem badges, Profile chart/matrix, and keyboard focus states; confirm no horizontal page overflow.
