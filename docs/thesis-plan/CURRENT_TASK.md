# CURRENT TASK — Phase 1: Mastery-Gated Progression, Persistence Alignment, 3-Tier Quest Engine & Persistent HUD

**Scope:** Implement **Phase 1 ONLY** from `docs/thesis-plan/ROADMAP.md`.  
**Do NOT implement** Phase 2 (2D pharmacy map backgrounds/coordinates), Phase 3 (NPC encounter modals / Dispensing Defense), Phase 4 (Practice search / Shop avatars / Profile analytics), or Phase 5 (Admin console) in this task.

---

## Context & Constraints
- **Stack:** React 19 + Vite 8 + React Router 8 (`react-router`) + Lucide React + Supabase (`@supabase/supabase-js`).
- **Demo Mode Compatibility:** The app currently runs in Demo Mode by default (`IS_DEMO_MODE = true` in `src/services/supabaseClient.js`) using `localStorage` + `src/data/user.json`, with optional Supabase cloud sync when `VITE_ENABLE_LIVE_SUPABASE="true"`. Every Phase 1 feature **must work seamlessly in both Demo Mode and Cloud Mode**.
- **Event Bus Convention:** User state updates broadcast via `window.dispatchEvent(new CustomEvent("duoclongo:user-updated", { detail: { user } }))`. Preserve this event name so existing subscribers do not break.
- **No Regression Rule:** Do not break existing LessonSession gameplay, Practice Hub modes, Shop purchases, or Storyboard routes.

---

## File-by-File Technical Specification

### 1. Database Schema Alignment
**File:** `src/data/supabase_schema.sql` *(Edit)*

Add missing columns to `public.profiles` (using idempotent `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`) and add the `reward_transactions` ledger table so the SQL schema matches both the live frontend and Thesis Proposal p. 82:

1. Extend `public.profiles` with:
   - `role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin'))`
   - `is_active BOOLEAN NOT NULL DEFAULT true`
   - `level_stars JSONB NOT NULL DEFAULT '{}'::jsonb`
   - `level_bounties_claimed JSONB NOT NULL DEFAULT '{}'::jsonb`
   - `claimed_quests JSONB NOT NULL DEFAULT '[]'::jsonb`
   - `completed_npcs JSONB NOT NULL DEFAULT '[]'::jsonb`
   - `completed_storyboards JSONB NOT NULL DEFAULT '[]'::jsonb`
   - `daily_activity JSONB NOT NULL DEFAULT '{}'::jsonb`
   - `owned_themes JSONB NOT NULL DEFAULT '[]'::jsonb`
   - `equipped_theme TEXT DEFAULT NULL`
   - `equipped_avatar TEXT DEFAULT 'default_male'`
2. Create `public.reward_transactions` table:
   ```sql
   CREATE TABLE IF NOT EXISTS public.reward_transactions (
       id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
       user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
       reward_key TEXT NOT NULL,
       source_type TEXT NOT NULL CHECK (source_type IN ('quest_progression', 'quest_daily', 'quest_milestone', 'quest_global', 'npc_encounter', 'level_bounty')),
       diamonds_awarded INTEGER NOT NULL DEFAULT 0,
       xp_awarded INTEGER NOT NULL DEFAULT 0,
       created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
       UNIQUE (user_id, reward_key)
   );
   ```
   Enable RLS on `public.reward_transactions` with `SELECT` and `INSERT` policies scoped to `auth.uid() = user_id`.

---

### 2. User Seed & Persistence Layer
**Files:**
- `src/data/user.json` *(Edit)*
- `src/services/userService.js` *(Edit)*

#### `src/data/user.json`
Ensure the seed user object includes default values for all new fields:
- `"role": "student"`
- `"is_active": true`
- `"completed_npcs": []`
- `"completed_storyboards": []`
- `"daily_activity": {}`
- `"reward_transactions": []`
- `"equipped_avatar": "default_male"`

#### `src/services/userService.js`
1. Update `normalizeUserData(raw)`, `DEFAULT_GUEST_PROFILE`, and `fetchCloudProfile(authUser)` to include and safely default:
   - `role` (`"student"` or `"admin"`, default `"student"`)
   - `is_active` (boolean, default `true`)
   - `completed_npcs` (array of strings, default `[]`)
   - `daily_activity` (object keyed by `YYYY-MM-DD`, e.g. `{ "2026-12-02": { lessonsCompleted: 0, practiceSessions: 0, xpEarned: 0, npcsAssisted: 0 } }`)
   - `reward_transactions` (array of `{ rewardKey, sourceType, diamondsAwarded, xpAwarded, claimedAt }` for local duplicate-claim ledger)
   - `equipped_avatar` (string, default `raw.avatar || "default_male"`)
2. Update `syncToCloud(user)` to include `level_stars`, `level_bounties_claimed`, `claimed_quests`, `completed_npcs`, `daily_activity`, `owned_themes`, `equipped_theme`, and `equipped_avatar` in the full payload (keeping the existing fallback retry with `corePayload` intact if a remote DB hasn't run the migration yet).
3. Update `updateUserProgress(...)` so that whenever a lesson completes, practice completes, or XP is awarded, it also increments `daily_activity[getLocalTodayDate()]`:
   - `lessonsCompleted += completedLessonId ? 1 : 0`
   - `practiceSessions += practiceSessionCompleted ? 1 : 0`
   - `xpEarned += Math.max(0, Number(xpToAdd) || 0)`
   (Keep only the last 14 days of keys in `daily_activity` to prevent unbounded growth.)
4. Export a generic atomic reward claim helper:
   ```js
   export async function claimQuestReward({ rewardKey, sourceType, xpReward = 0, diamondsReward = 0, questTitle = "Quest" })
   ```
   - Checks both `currentUser.claimed_quests` AND `currentUser.reward_transactions` for `rewardKey`. If already claimed, throws `new Error("Reward already claimed.")`.
   - Records `rewardKey` in `claimed_quests`, appends a transaction entry to `reward_transactions`, adds `xpReward` and `diamondsReward`, updates `daily_activity[today].xpEarned` if `xpReward > 0`, persists to `localStorage` + Supabase (`profiles` update + `reward_transactions` insert if `supabase && currentAuthUser`), and dispatches `duoclongo:user-updated`.
   - Refactor existing `claimDailyQuest(questId, xpReward, gemsReward)` to delegate to `claimQuestReward` using `rewardKey = `${getLocalTodayDate()}:${questId}`` and `sourceType = "quest_daily"` so existing callers remain backward-compatible.

---

### 3. Mastery-Gated Unit Unlocking (24/24 Stars — 4-Star Platinum per Stage)
**Files:**
- `src/services/lessonService.js` *(Edit)*
- `src/pages/Learn/Learn.jsx` *(Edit)*
- `src/components/LessonCompletion/LessonCompletion.jsx` *(Edit)*

#### `src/services/lessonService.js`
1. Add and export two pure helper functions:
   ```js
   /**
    * Computes star mastery progress for a given unit (6 levels × 4 Platinum stars = 24 max stars).
    * @param {Object} unit - Normalized unit from allUnits
    * @param {Object|null} user - User profile with level_stars
    * @returns {{ earnedStars: number, maxStars: number, platinumLevels: number, totalLevels: number, isUnitMastered: boolean }}
    */
   export function getUnitMasteryStatus(unit, user)
   ```
   - `totalLevels = (unit?.levels || []).length` (6 per unit).
   - `maxStars = totalLevels * 4` (24 per unit).
   - For each level in `unit.levels`, read `const stars = Math.min(4, Math.max(0, Number(user?.level_stars?.[lvl.id] || 0)))`.
   - `earnedStars` = sum of `stars` across all levels in the unit.
   - `platinumLevels` = count of levels where `stars === 4`.
   - `isUnitMastered = totalLevels > 0 && platinumLevels === totalLevels` (i.e., 24/24 stars — 4-star Platinum in all 6 levels).
2. Update `isLevelUnlocked(levelOrId, user)`:
   - Keep Level 1 of Unit 1 always unlocked.
   - Keep sequential unlocking within a unit: normal level `idx > 0` requires `isCompleted(normalLevels[idx - 1].id)`; `mastery` level requires all `normalLevels` in that unit to be completed.
   - **CHANGE unit-to-unit unlock rule (`normalIdx === 0 && uIdx > 0`):**
     Instead of `prevMastery ? isCompleted(prevMastery.id) : false`, require:
     `getUnitMasteryStatus(allUnits[uIdx - 1], user).isUnitMastered`!
   - **Important:** Do NOT bypass this rule via `level.unlocked` for units `uIdx > 0`. Also check: if `isCompleted(levelId)` is true, it remains replayable (already handled at top of `isLevelUnlocked`).

#### `src/pages/Learn/Learn.jsx`
1. Replace the duplicated local `isNormalLevelUnlocked` logic with a direct call to `isLevelUnlocked(level, user)` from `src/services/lessonService.js` (single source of truth).
2. Compute `const unitMastery = getUnitMasteryStatus(unit, user)` and `const isUnitUnlocked = unitIdx === 0 || getUnitMasteryStatus(units[unitIdx - 1], user).isUnitMastered` for each unit.
3. Display a clear **Unit Mastery Star Counter** pill in each `.unit-banner` (e.g., `★ {unitMastery.earnedStars} / {unitMastery.maxStars} Stars` and `{unitMastery.platinumLevels}/{unitMastery.totalLevels} Platinum`).
4. When `unitIdx > 0 && !isUnitUnlocked`, render a clear lock callout banner at the top of that unit explaining: `"Earn 4-Star Platinum (0 errors) in all 6 levels of Unit {unitIdx} ({prevMastery.earnedStars}/24 Stars) to unlock this zone."`
5. Fix the stale hardcoded copy on line 422: change `"Complete Levels 1, 2, and 3 to unlock Unit Mastery"` to `"Complete all ${normalLevels.length} levels in this unit to unlock Unit Mastery"`.
6. Update the star pill display for `levelStars === 4` so it visually represents **4 Platinum stars** (or `4★ Platinum · 100%`) instead of 3 stars, matching Table 3.1 (p. 70) and the 24-star total.

#### `src/components/LessonCompletion/LessonCompletion.jsx`
1. Update the Platinum star row (`bountyInfo.isPlatinum`) to visually render **4 Platinum stars** (4 star slots when Platinum, or 4th bonus Platinum star slot that illuminates at 0 errors) and update the `aria-label` to `"Platinum 4-Star (0 Errors · 100% Flawless)"`.
2. When the completed level is the last level of a unit and the next unit is still locked because `earnedStars < 24`, show a helpful callout below the actions: `"Unit Mastery Progress: X / 24 Stars — Achieve 4-Star Platinum on all 6 stages to unlock Unit {n+1}."`

---

### 4. Unified 3-Tier Quest Management Engine
**Files:**
- `src/services/questService.js` *(Create New)*
- `src/pages/Quests/Quests.jsx` *(Edit)*
- `src/pages/Quests/Quests.css` *(Edit)*

#### `src/services/questService.js` *(Create New)*
Implement a pure, testable quest evaluation service covering all **3 thesis quest tiers** (Proposal pp. 66–67):

1. **`getProgressionQuests(user)`** — tied directly to the 4 curriculum units & stages:
   - `prog_u1_stages_1_3`: "Storage Foundations" — Complete Stages 1–3 of Unit 1 (Storage). Target: `3`, Reward: `+25 💎`, `+20 XP`.
   - `prog_u1_mastery`: "Storage Platinum Mastery" — Earn 24/24 Stars (4-Star Platinum on all 6 stages) in Unit 1. Target: `24`, Reward: `+75 💎`, `+50 XP`.
   - `prog_u2_stages_1_3`: "Shelving Precision" — Complete Stages 1–3 of Unit 2 (Shelving). Target: `3`, Reward: `+30 💎`, `+25 XP`.
   - `prog_u2_mastery`: "Shelving Platinum Mastery" — Earn 24/24 Stars in Unit 2. Target: `24`, Reward: `+80 💎`, `+50 XP`.
   - `prog_u3_mastery`: "Prescription Counter Mastery" — Earn 24/24 Stars in Unit 3. Target: `24`, Reward: `+90 💎`, `+60 XP`.
   - `prog_u4_mastery`: "Counseling Booth Mastery" — Earn 24/24 Stars in Unit 4. Target: `24`, Reward: `+100 💎`, `+75 XP`.
   - `rewardKey` format: `prog:${quest.id}`, `sourceType: "quest_progression"`.

2. **`getDailyQuests(user)`** — truly date-scoped using `user.daily_activity[getLocalTodayDate()]`:
   - `daily_lesson`: "Daily Focus" — Complete 1 curriculum stage today. Target: `1`, Reward: `+10 💎`, `+15 XP`.
   - `daily_practice`: "Spaced Repetition Review" — Complete 1 Practice Hub session today. Target: `1`, Reward: `+15 💎`, `+20 XP`.
   - `daily_xp`: "XP Power Goal" — Earn 30 XP today. Target: `30`, Reward: `+20 💎`, `+25 XP`.
   - `rewardKey` format: `${today}:${quest.id}`, `sourceType: "quest_daily"`.

3. **`getGlobalQuests(user)`** — cumulative one-time achievements with claimable diamond bounties (directly matching Thesis p. 66 examples):
   - `global_stars_20`: "Rising Star" — Earn 20 total stars across completed levels. Target: `20`, Reward: `+50 💎`, `+30 XP`.
   - `global_platinum_5`: "Flawless Dispenser" — Achieve 4-Star Platinum (0 errors) in 5 different levels. Target: `5`, Reward: `+75 💎`, `+50 XP`.
   - `global_npc_3`: "Clinical Collaborator" — Meet and assist 3 NPCs on the pharmacy map (`(user.completed_npcs || []).length`). Target: `3`, Reward: `+60 💎`, `+40 XP`. *(Will become completable in Phase 3; show cleanly as `0/3` now.)*
   - `global_srs_10`: "Retention Specialist" — Master 10 LASA pairs to Stage 3 in Spaced Repetition. Target: `10`, Reward: `+60 💎`, `+40 XP`.
   - `global_stars_48`: "Halfway Master" — Earn 48 total stars across the curriculum. Target: `48`, Reward: `+100 💎`, `+60 XP`.
   - `rewardKey` format: `global:${quest.id}`, `sourceType: "quest_global"`.

4. **Shared Quest Shape:** Every evaluated quest object returned by `getAllQuests(user)` must have:
   ```js
   {
     id, rewardKey, category, // "progression" | "daily" | "global"
     sourceType, title, desc, iconName, colorClass,
     current, target, percentage,
     isCompleted, isClaimed, canClaim,
     diamondsReward, xpReward
   }
   ```
5. Export **`getHudActiveQuests(user, limit = 3)`**:
   - Returns up to `limit` highest-priority quests for the Persistent HUD:
     1. Claimable quests first (`isCompleted && !isClaimed`)
     2. Next active Progression quest (`!isClaimed`)
     3. Next active Daily quest (`!isClaimed`)
     4. Next active Global quest (`!isClaimed`)

#### `src/pages/Quests/Quests.jsx` & `Quests.css`
- Replace hardcoded `dailyQuests` with `getAllQuests(user)` from `src/services/questService.js`.
- Render 3 clear sections (or filter tabs + sections):
  1. **Progression Quests** (Curriculum Map & Unit Mastery goals)
  2. **Daily Quests** (Resets daily at midnight — now accurately tracked per calendar day)
  3. **Global One-Time Achievements** (Cumulative stars, Platinum levels, NPC assists, SRS mastery — claimable once)
- Keep the existing **LASA Mastery Milestones (Badges)** preview section below.
- Wire every Claim button to `claimQuestReward(...)` from `userService.js` with duplicate-claim protection and toast feedback.

---

### 5. Persistent Heads-Up Display (HUD)
**Files:**
- `src/components/RightInfoBar/RightInfoBar.jsx` *(Edit)*
- `src/components/RightInfoBar/RightInfoBar.css` *(Edit)*
- `src/components/Layout/AppLayout.jsx` *(Edit)*
- `src/components/Layout/AppLayout.css` *(Edit)*

#### `src/components/RightInfoBar/RightInfoBar.jsx` & `RightInfoBar.css`
Upgrade `RightInfoBar` into the thesis-specified **Persistent HUD** (Proposal pp. 15, 65, 72, 78):
1. **Top Stats Bar:** Streak, Remaining Hearts (`hearts / 5`), Accumulated Diamonds (`diamonds`).
2. **Learner Profile Card:** Avatar, display name, `@username`, and link to `/profile`.
3. **Active Quests Panel (NEW — Required by Thesis):**
   - Uses `getHudActiveQuests(user, 3)` from `questService.js`.
   - Displays each quest's title, compact progress bar (`current / target`), diamond reward pill (`+X 💎`), and either:
     - a green checkmark (`✓`) when claimed,
     - an inline **"Claim"** button when `canClaim` is true (calling `claimQuestReward` directly from the HUD!), or
     - progress count when in progress.
   - Footer link: `"View All Quests →"` linking to `/quests`.
4. Keep the Clinical Storyboards promo link below (compact) until Phase 3 integrates NPCs directly onto the map.

#### `src/components/Layout/AppLayout.jsx` & `AppLayout.css`
1. **Mobile Header HUD (`<= 768px`):**
   - Add the user's **Diamonds** count (`Gem` icon + `user?.diamonds ?? 0`) alongside Streak and Hearts.
   - Add a compact **Active Quests toggle button** (e.g., `Trophy` icon with a small badge dot if any quest is claimable) that opens a collapsible mobile HUD quest popover/drawer showing `getHudActiveQuests(user, 3)` with inline Claim buttons and a link to `/quests`, without obstructing the learning screen.

---

## Verification Checklist (Must Pass Before Finishing Phase 1)

1. **Static Checks:**
   - `npm run lint` passes with zero new errors.
   - `npm run build` succeeds cleanly.
2. **Unit Mastery Gate Verification:**
   - Completing Unit 1's 6 levels with `< 4` stars on any level keeps Unit 2 (`level_006`) **locked** and shows `X / 24 Stars` progress.
   - Achieving 4-Star Platinum (`level_stars[id] = 4` for all 6 levels = 24/24 stars) unlocks Unit 2 (`level_006`).
   - Replaying any completed level remains allowed.
3. **Quest System Verification:**
   - Daily Quests start at `0/1` / `0/30` on a fresh day (even if the user has prior lifetime XP or completed lessons from previous days) and increment only as today's activity occurs.
   - Claiming a Progression, Daily, or Global quest awards the exact diamonds & XP once, shows a checkmark, and blocks duplicate claims on reload.
4. **Persistent HUD Verification:**
   - Desktop HUD (`RightInfoBar`) shows Profile, Hearts, Diamonds, and Active Quests with live progress bars, inline Claim buttons, and checkmarks.
   - Mobile header (`<= 768px`) shows Streak, Hearts, Diamonds, and a collapsible Quests popover/drawer.
