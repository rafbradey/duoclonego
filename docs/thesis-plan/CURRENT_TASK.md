# CURRENT TASK — Phase 3: Contextual NPC Interaction System, Dispensing Defense Drill & Storyboard Removal

**Scope:** Implement **Phase 3 ONLY** from `docs/thesis-plan/ROADMAP.md`.  
**Do NOT implement** Phase 4 (Practice Hub search / Shop avatars / Profile longitudinal analytics) or Phase 5 (Auth enforcement / Admin console) in this task.

---

## Thesis Requirements Covered (Proposal pp. 15, 67–69, 73, 79, 81)
1. **Dispensing Defense Challenge Mode:** Simulated clinical prescription order verification against erroneous look-alike medication substitutions (required by Table 3.2 p. 79, Software Specs p. 81, and Fellow Pharmacist NPC p. 68).
2. **Contextual Non-Player Character (NPC) Interactions on the 2D Map:**
   - **4 NPC Categories** placed in their designated pharmacy zones (`src/data/pharmacyZones.js`):
     1. **Zone 1 (Storage) — Pharmacy Assistant (`npc_storage_assistant`):** Modified **Look-Alike Spotter** (`multiple_choice`).
     2. **Zone 2 (Shelving) — Nurse (`npc_shelving_nurse`):** Adapted **Tall Man Rescue** (`tall_man` guided fill-in with contextual medication order dosage/quantity details, per Thesis p. 68).
     3. **Zone 3 (Prescription Counter) — Fellow Pharmacist (`npc_counter_pharmacist`):** Adapted **Dispensing Defense** (`dispensing_defense`).
     4. **Zone 4 (Counseling Booth) — Patient (`npc_booth_patient`):** Shortened **Sound-Alike Detector** (`sound_alike` using existing pre-generated MP3 audio in `public/audio/lasa/`).
   - **5-Part Encounter Flow (pp. 67–68):**
     1. **NPC Introduction:** Character avatar/role, zone context, brief dialogue introducing the situation.
     2. **Case Presentation:** Concise clinical medication-safety scenario.
     3. **Randomized Challenge:** Exactly **1 randomly selected question** from that NPC's curated case-specific question bank, with shuffled answer choices where applicable (reusing `QuestionRenderer` — no separate game engine).
     4. **Immediate Feedback:** Indicates correctness, identifies the verified answer with Tall Man highlighting, and displays a brief clinical explanation connecting the distinction to the scenario. On an incorrect answer, the learner can retry with a **different randomly selected case** from the pool (p. 69).
     5. **Reward & Progress Update:** On first-time completion, awards diamonds (+ XP), records `npcId` in `completed_npcs`, increments `daily_activity[today].npcsAssisted`, updates Global Quest `global_npc_3` ("Clinical Collaborator"), and enforces **one-time reward protection** via the existing `reward_transactions` ledger (`source_type: "npc_encounter"`). Replaying an already-completed NPC is allowed for practice with `0` duplicate diamonds.
   - **Mastery Gate Preservation (p. 69):** NPC completion and rewards must **never** substitute for the 24/24 (4-Star Platinum) unit mastery requirement.
3. **Retire Demo-Only STORYBOARD Section:** Remove `/storyboard` routes, navigation links, HUD promo card, and unused Storyboard files now that real map-integrated NPC encounters replace demo storyboards.

---

## Context & Constraints
- **Database Compatibility:** `public.profiles.completed_npcs` and `public.reward_transactions` (`source_type = 'npc_encounter'`) were **already created** in `supabase/migrations/01_phase1_mastery_quests.sql`. Do **NOT** break existing Phase 1 SQL or `claim_quest_reward` RPC. Keep the `completed_storyboards` column in `supabase_schema.sql` untouched for non-destructive backward compatibility.
- **Reuse Existing Question Engine:** Evaluate NPC answers via `evaluateAnswer(question, selectedAnswer)` from `src/services/lessonEngine.js` and render them via `QuestionRenderer.jsx`.
- **Zero Heart Deduction on NPCs:** NPC encounters are contextual map challenges (not standard curriculum drills); answering an NPC incorrectly gives corrective feedback and allows trying another randomized case without deducting curriculum hearts.

---

## File-by-File Technical Specification

### 1. Dispensing Defense Challenge Mode
**Files:**
- `src/components/QuestionCard/DispensingDefenseQuestion.jsx` *(Create New)*
- `src/components/QuestionCard/DispensingDefenseQuestion.css` *(Create New)*
- `src/components/QuestionCard/QuestionRenderer.jsx` *(Edit)*
- `src/services/lessonEngine.js` *(Edit)*

#### `DispensingDefenseQuestion.jsx` & `DispensingDefenseQuestion.css`
Create a clinical prescription order verification question component accepting `{ question, selectedAnswer, onSelect, isSubmitted }`:
- Renders a structured **Simulated Prescription Order Card** displaying `question.rxOrder`:
  - `patientLabel` (e.g. `"Adult Outpatient · Ward 3B"`)
  - `prescriber` (e.g. `"Dr. M. Reyes, MD"`)
  - `indication` (e.g. `"Hypertension / Blood Pressure Control"`)
  - `orderedText` (e.g. `"Dispense medication for severe hypertension — verify look-alike shelf pick"`)
  - `dosage` & `quantity` (contextual clinical details)
  - Optional `alertNote` (e.g. `"High-Alert LASA Verification Checkpoint"`)
- Renders `question.prompt` and selectable choice buttons (`question.choices`, styled consistently with `MultipleChoiceQuestion` with Tall Man highlighting via `TallManText` where appropriate, keyboard accessible, clear selected/correct/incorrect visual states when `isSubmitted`).

#### `src/components/QuestionCard/QuestionRenderer.jsx`
- Import `DispensingDefenseQuestion` and add `case "dispensing_defense":` to the `switch (question.type)` dispatcher.

#### `src/services/lessonEngine.js`
- Verify `evaluateAnswer(question, selectedAnswer)` handles `question.type === "dispensing_defense"` cleanly (case-insensitive trimmed string match against `question.correctAnswer`, or case-sensitive if `question.isTallManChoice` is true — existing default MCQ branch already supports this; ensure `subject` in `recordSessionAnswer` also falls back cleanly if used in sessions).

---

### 2. Curated NPC Case-Question Banks & Randomization Service
**Files:**
- `src/data/npcCases.js` *(Create New)*
- `src/services/npcService.js` *(Create New)*

#### `src/data/npcCases.js`
Define `NPC_CASES` keyed by the 4 canonical `npcPin.id` values from `src/data/pharmacyZones.js`. Every medication pair, Tall Man spelling, and audio ID **must** match verified entries in `src/data/lasaData.json` and `public/audio/lasa/`:

1. **`npc_storage_assistant`** (Zone 1: Storage — **Pharmacy Assistant** — `Look-Alike Spotter`, Reward: `35 💎`, `20 XP`):
   - `introDialogue`: Brief stockroom greeting asking for help separating visually similar vials.
   - `questions`: At least **4** curated `type: "multiple_choice"` questions grounded in Unit 1/ISMP look-alike pairs (e.g. `hydrALAZINE` vs `hydrOXYzine`, `predniSONE` vs `prednisoLONE`, `buPROPion` vs `busPIRone`, `clonazePAM` vs `clomiPRAMINE`), each with `id`, `lasaId`, `scenario`, `prompt`, `choices` (4 options), `correctAnswer`, `relatedDrug`, `explanation`.
2. **`npc_shelving_nurse`** (Zone 2: Shelving — **Nurse** — `Tall Man Rescue`, Reward: `40 💎`, `25 XP`):
   - `introDialogue`: Brief nurse handoff requesting confirmation of official FDA/ISMP Tall Man lettering on a medication order.
   - `questions`: At least **4** curated `type: "tall_man"` guided fill-in questions (`scaffold: true`, `prefix`, `expectedSegment`, `suffix`, `standardName`, `tallManName`, plus `orderContext: { dosage, quantity, indication }` displayed as contextual info per Thesis p. 68) using verified ISMP pairs (e.g. `DOBUTamine`, `DOPamine`, `CARBOplatin`, `vinBLAStine`).
3. **`npc_counter_pharmacist`** (Zone 3: Prescription Counter — **Fellow Pharmacist** — `Dispensing Defense`, Reward: `45 💎`, `30 XP`):
   - `introDialogue`: Fellow pharmacist asking for a double-check at the verification terminal before dispensing.
   - `questions`: At least **4** curated `type: "dispensing_defense"` questions with full `rxOrder` (`patientLabel`, `prescriber`, `indication`, `orderedText`, `dosage`, `quantity`, `alertNote`), `scenario`, `prompt`, `choices` (4 options), `correctAnswer`, `relatedDrug`, `explanation` (e.g. `ceFAZolin` vs `cefTRIAXone`, `glipiZIDE` vs `glyBURIDE`, `chlorproMAZINE` vs `chlorproPAMIDE`, `metFORMIN` vs `metroNIDAZOLE`).
4. **`npc_booth_patient`** (Zone 4: Counseling Booth — **Patient** — `Sound-Alike Detector`, Reward: `50 💎`, `35 XP`):
   - `introDialogue`: Patient at the counseling booth asking to confirm the medication name they heard over the phone/clinic.
   - `questions`: At least **4** curated `type: "sound_alike"` (`subtype: "acoustic_mcq"`) questions referencing valid `audioDrugId` / `medicationId` entries that exist in `src/data/audioMapping.json` / `public/audio/lasa/` (e.g. `ZyPREXA` vs `ZyrTEC`, `TopAMAX` vs `Toprol-XL`, `LamICTAL` vs `Lamisil`, `PriLOSEC` vs `Prozac`), with `scenario`, `prompt`, `choices` (4 options), `correctAnswer`, `relatedDrug`, `explanation`.

#### `src/services/npcService.js`
Export clean, testable functions:
- `getNpcCaseById(npcId)` — returns the NPC definition + metadata from `NPC_CASES[npcId]` (or `null`).
- `isNpcAvailable(npcPin, unit, user, isUnitUnlocked)` — returns `{ available: boolean, reason: string | null }` (requires `isUnitUnlocked` AND the preceding introductory stage(s) per `npcPin.unlockAfterLevelIndex` cleared).
- `selectRandomNpcQuestion(npcId, { excludeQuestionId = null, rng = Math.random } = {})`:
  - Selects 1 random question from `NPC_CASES[npcId].questions` (excluding `excludeQuestionId` when `questions.length > 1`).
  - Returns a shallow clone with `choices` Fisher-Yates shuffled (when `Array.isArray(question.choices)`), preserving `correctAnswer` mapping intact.

---

### 3. Atomic NPC Completion & Quest Integration
**File:** `src/services/userService.js` *(Edit)*

Add and export:
```js
export async function completeNpcEncounter({
  npcId,
  diamondsReward = 35,
  xpReward = 20,
  npcName = "NPC"
} = {})
```
Behavior:
1. Check whether `npcId` is already in `currentUser.completed_npcs` OR `rewardKey = "npc:${npcId}"` is already in `claimed_quests` / `reward_transactions`.
2. If **already completed**: do **NOT** award duplicate diamonds/XP; return `{ success: true, alreadyCompleted: true, diamondsAwarded: 0, xpAwarded: 0, user: { ...currentUser }, message: "Encounter completed (practice replay — one-time reward already claimed)." }`.
3. If **first-time completion**:
   - Claim the one-time reward using the existing atomic reward flow (`claimQuestReward` / `claim_quest_reward` RPC with `rewardKey: "npc:${npcId}"`, `sourceType: "npc_encounter"`, `diamondsReward`, `xpReward`, `questTitle: npcName`).
   - Add `npcId` (deduplicated) to `completed_npcs` and increment `daily_activity[getLocalTodayDate()].npcsAssisted += 1`.
   - Persist to `localStorage` and sync to Supabase (`syncToCloud`) if cloud-synced, dispatch `duoclongo:user-updated`, and return `{ success: true, alreadyCompleted: false, diamondsAwarded: diamondsReward, xpAwarded: xpReward, user: updatedUser, message }`.
4. Ensure `global_npc_3` ("Clinical Collaborator" in `questService.js`) automatically advances as `completed_npcs.length` increases.

---

### 4. 5-Part Contextual NPC Encounter Modal & Map Wiring
**Files:**
- `src/components/PharmacyMap/NpcEncounterModal.jsx` *(Create New)*
- `src/components/PharmacyMap/NpcEncounterModal.css` *(Create New)*
- `src/components/PharmacyMap/PharmacyMap.jsx` *(Edit — update NPC pin label/state from `"NPC · Preview"` to `"NPC · Assist"` / `"Completed"`)*
- `src/pages/Learn/Learn.jsx` *(Edit — swap `NpcPreviewModal` for `NpcEncounterModal`)*
- `src/components/PharmacyMap/NpcPreviewModal.jsx` *(Delete once replaced)*

#### `NpcEncounterModal.jsx`
Use an accessible native `<dialog>` (preserving focus restoration, Escape/backdrop dismissal, and body scroll lock):
- **Locked State (if `!npcAvailable`):** Displays the character intro, zone/challenge mode, and a clear unlock hint (`"Clear Stage 1 in {zoneName} to assist {npcPin.name}."`) with a Close button — no challenge started, no reward awarded.
- **Unlocked 5-Part Flow:**
  1. **Step 1 — Introduction & Case Presentation:** Character portrait/role badge, zone pill, `introDialogue`, clinical `question.scenario` (plus `orderContext` dosage/quantity pill for Nurse cases), and `"Start Case Challenge"` button (or present Step 1 + Step 2 cleanly with a clear transition into Step 3).
  2. **Step 2 — Randomized Challenge:** Renders the single randomly selected question using `<QuestionRenderer question={activeQuestion} selectedAnswer={selectedAnswer} onSelect={setSelectedAnswer} onSubmit={handleSubmit} isSubmitted={isSubmitted} />` and a `"Submit Answer"` button.
  3. **Step 3 — Immediate Explanatory Feedback:** Evaluates via `evaluateAnswer(activeQuestion, selectedAnswer)`, plays `playCorrectSound()` / `playIncorrectSound()`, displays correctness banner, verified answer (with Tall Man highlighting), and clinical `explanation`.
     - If **incorrect:** Shows `"Try Another Case"` button which calls `selectRandomNpcQuestion(npcPin.id, { excludeQuestionId: activeQuestion.id })` and resets selection/submission so the learner gets a fresh randomized case.
     - If **correct:** Automatically calls `completeNpcEncounter(...)` (guarded by a ref/flag so it cannot double-fire) and displays the **Step 5 Reward & Progress Summary** (`+X 💎`, `+Y XP`, `"NPC Assisted!"` / `"Practice Replay"` badge, and `"Return to Pharmacy Map"` button).

---

### 5. Retire Demo-Only STORYBOARD Section
**Files to Edit:**
- `src/App.jsx` — Remove `Storyboard` and `StoryboardPlayer` imports and `/storyboard` + `/storyboard/:storyId` routes.
- `src/components/Sidebar/Sidebar.jsx` — Remove `Clapperboard` import and the `STORYBOARD` `<SidebarNav>` item.
- `src/components/MobileNav/MobileNav.jsx` — Remove `Clapperboard` import and the `/storyboard` `<NavLink>`.
- `src/components/RightInfoBar/RightInfoBar.jsx` & `src/components/RightInfoBar/RightInfoBar.css` — Remove `Clapperboard` import, the `.storyboard-sidebar-promo-card` link, and its unused CSS rules.

**Files to Delete:**
- `src/pages/Storyboard/Storyboard.jsx`
- `src/pages/Storyboard/Storyboard.css`
- `src/pages/Storyboard/StoryboardPlayer.jsx`
- `src/pages/Storyboard/StoryboardPlayer.css`
- `src/services/storyboardService.js`
- `src/data/storyboards.json`

*(Note: Keep `completed_storyboards` in `supabase_schema.sql` and `normalizeUserData` for non-destructive backward compatibility with existing profiles.)*

---

## Verification Checklist (Must Pass Before Finishing Phase 3)

1. **Static & Build Checks:**
   - `npx eslint src scripts/testPhase1.js scripts/testPhase2.js` (and any new `scripts/testPhase3.js`) passes with **0 errors and 0 warnings**.
   - `npm run build` succeeds cleanly with zero broken imports from removed Storyboard files.
   - Zero remaining active UI links or routes to `/storyboard`.
2. **Automated Regression Tests:**
   - `node scripts/testPhase1.js` passes.
   - `node scripts/testPhase2.js` updated (if needed for `NpcPreviewModal` → `NpcEncounterModal` / `"NPC · Assist"` label) and passes.
   - Add `scripts/testPhase3.js` verifying:
     - All 4 NPCs have curated multi-question pools referencing valid LASA pairs / audio IDs.
     - `selectRandomNpcQuestion` excludes the previous question on retry and shuffles choices while keeping `correctAnswer` valid.
     - `DispensingDefenseQuestion` evaluates correctly via `evaluateAnswer`.
     - `completeNpcEncounter` awards diamonds/XP once, increments `completed_npcs` & `daily_activity.npcsAssisted`, updates `global_npc_3`, blocks duplicate rewards on replay, and does **NOT** bypass the 24/24 unit mastery gate.
3. **Handoff Log:**
   - Append a `## Phase 3 Execution Log` section at the bottom of `docs/thesis-plan/CURRENT_TASK.md` detailing every file created/modified/deleted, exact verification results, and a concise manual browser test checklist.


---

## Phase 3 Execution Log

**Branch:** `feat/thesis-final-product`
**Date:** 2026-12-02
**Status:** Phase 3 implemented. All required lint, regression, component-render, and production-build checks passed. Interactive browser behavior and live database migration execution remain manual verification steps.

### Files Created
- `src/components/QuestionCard/DispensingDefenseQuestion.jsx` — Structured simulated prescription card, four keyboard-accessible medication choices, Tall Man highlighting, and selected/correct/incorrect submitted states, evaluated through the shared lesson engine.
- `src/components/QuestionCard/DispensingDefenseQuestion.css` — Prescription detail grid, answer-state styling, focus indicators, and narrow-screen layout.
- `src/data/npcCases.js` — Four authored training cases for each of the four canonical NPCs (16 total): storage label verification, guided nurse Tall Man handoffs, prescription verification, and patient acoustic discrimination. Every pair/answer/distractor uses existing `lasaData.json` names; the four acoustic cases use canonical audio IDs backed by existing MP3 files. Nurse and prescription contexts include formulation/dosage and quantity information without introducing patient-specific prescribing decisions.
- `src/services/npcService.js` — Canonical NPC lookup, shared introductory-stage/zone availability checks, injectable random selection, Fisher–Yates choice shuffling, and exclusion of the preceding case on retry.
- `src/components/PharmacyMap/NpcEncounterModal.jsx` — Native dialog with introduction, case presentation, a single randomized challenge, explanatory feedback with Tall Man answer display, and first-assist/practice-replay reward summary. Includes locked hints, fresh-case retries, save-failure retry, audio feedback/cleanup, guarded submissions, focus restoration, Escape/backdrop dismissal, and body scroll locking. NPC errors do not deduct hearts or change curriculum/SRS stars.
- `src/components/PharmacyMap/NpcEncounterModal.css` — Encounter layout, five-part progress strip, clinical context cards, feedback/reward states, and mobile sizing.
- `supabase/migrations/02_phase3_npc_completion.sql` — Extends the existing `claim_quest_reward` RPC with the same argument signature. NPC rewards, the unique transaction, `completed_npcs`, and daily assistance/XP counters commit in one database transaction under the existing profile lock/RLS. Duplicate ledger or completed-NPC records reject repeat rewards. Phase 1 migration remains unchanged.
- `scripts/testPhase3.js` — Domain, component-render, demo persistence, and mocked-cloud regression assertions for the new Phase 3 behavior.

### Files Modified
- `src/components/QuestionCard/QuestionRenderer.jsx` — Registered `dispensing_defense` and documented the supported type.
- `src/services/lessonEngine.js` — Confirmed Dispensing Defense uses existing trimmed/case-insensitive choice evaluation, with exact capitalization when requested; added a clean session-subject fallback to the verified medication name.
- `src/services/userService.js` — Added `completeNpcEncounter` with all three replay guards, concurrent-call protection, remote duplicate reconciliation, and explicit zero-reward replay results. Local completion/assistance and reward state are persisted and broadcast together in one update. Cloud completion uses the atomic RPC; gameplay updates while that request is pending remain preserved. No curriculum-completion or star updates are used for NPCs.
- `src/data/supabase_schema.sql` — Appended the Phase 3 RPC definition so fresh schema installs match migration 02. The `completed_storyboards` column declaration is untouched.
- `src/components/PharmacyMap/PharmacyMap.jsx` — Reuses `isNpcAvailable`, shows `NPC · Assist` / `Completed`, and opens encounter/unlock dialogs from the existing pins.
- `src/components/PharmacyMap/PharmacyMap.css` — Updated locked-pin selector and removed the obsolete preview-dialog styles.
- `src/pages/Learn/Learn.jsx` — Replaced the preview modal with the encounter modal; preserves the selected NPC's canonical unit/zone context while user state changes. Existing map navigation, modals, and global HUD placement remain in place.
- `src/App.jsx` — Removed both Storyboard imports and routes.
- `src/components/Sidebar/Sidebar.jsx` — Removed Storyboard navigation/icon.
- `src/components/MobileNav/MobileNav.jsx` — Removed Storyboard navigation/icon.
- `src/components/RightInfoBar/RightInfoBar.jsx` — Removed the Storyboard promo/link/icon.
- `src/components/RightInfoBar/RightInfoBar.css` — Removed the retired promo styling.
- `scripts/testPhase2.js` — Updated the modal transition assertions to verify locked encounters expose no challenge-start control.
- `docs/thesis-plan/CURRENT_TASK.md` — Appended this execution log. Pre-existing roadmap and Phase 1/2 handoff documentation edits were preserved.

### Files Deleted
- `src/components/PharmacyMap/NpcPreviewModal.jsx`
- `src/pages/Storyboard/Storyboard.jsx`
- `src/pages/Storyboard/Storyboard.css`
- `src/pages/Storyboard/StoryboardPlayer.jsx`
- `src/pages/Storyboard/StoryboardPlayer.css`
- `src/services/storyboardService.js`
- `src/data/storyboards.json`

### Exact Verification Results
- `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js`: **PASS**, exit `0`, **0 errors / 0 warnings**.
- `node scripts/testPhase1.js`: **PASS**, exit `0`; original mastery, quest, reward, demo-persistence, and mocked-cloud assertions passed unchanged.
- `node scripts/testPhase2.js`: **PASS**, exit `0`; component-render checks passed for all four zones, including the replacement locked encounter dialog.
- `node scripts/testPhase3.js`: **PASS**, exit `0`. Covers all four pools/16 cases; valid LASA names and existing acoustic MP3s; all-case random selection; retry exclusion and nonmutating choice shuffling; guided Tall Man reconstruction; Dispensing Defense normal/strict evaluation and submitted rendering; exact first-assist rewards; simultaneous calls; reload protection; all three replay guards; global NPC quest thresholds; unchanged hearts, curriculum completions, and mastery gate; pending gameplay updates during cloud claims; cloud failures, retries, remote duplicates, and cloud reloads.
- `npm run build`: **PASS**, exit `0`, **1978 modules transformed**, **0 errors / 0 broken imports**. Vite still prints the existing advisory about minified chunks larger than 500 kB; the build is not warning-free.
- Active Storyboard route/navigation/import scan: **PASS**. Only backward-compatible `completed_storyboards` state/schema fields remain in `src`.
- SQL transaction structure and master-schema alignment were inspected; cloud tests use a deterministic mock transport. Migration 02 was **not executed against a live database**. Interactive browser/audio/focus checks were **not performed** in this phase; the previous browser-access-host limitation remains unresolved.

### Cloud Setup & Content Provenance
- Before Cloud Mode testing, apply `supabase/migrations/02_phase3_npc_completion.sql` after migration 01. This installs the NPC completion/counter branch while preserving the quest RPC signature. Demo Mode requires no SQL step.
- Scenarios are original educational simulations, not published WHO/ISMP patient case reports. Canonical medication spellings/pairs come from the existing repository dataset and were cross-checked against the [FDA Name Differentiation Project](https://www.fda.gov/drugs/medication-errors-related-cder-regulated-drug-products/fda-name-differentiation-project) and [ISMP Tall Man list](https://www.ismp.org/system/files/resources/2023-01/ISMP_Tallman_Letters_012523_MS5087%20%282%29.pdf). The safety-verification framework is linked to [WHO's LASA patient safety solution](https://www.who.int/publications/m/item/patient-safety-solution-look-alike-sound-alike-medication-names). No changes were made to the existing LASA dataset or audio mapping.

### Manual Browser Test Checklist
1. **Locked NPCs:** Inspect all four zones before introductory stages are cleared. Open each NPC pin; confirm its role/mode, zone, Stage 1 hint, and preceding-zone mastery requirement appear, with no challenge or reward available.
2. **Five-part flow:** With the zone and first stage unlocked, open each NPC, read the introduction/case, and start one challenge. Confirm storage choices, nurse dosage/quantity context and guided input, the pharmacist's full prescription card, and patient MP3 playback/replay/speed controls.
3. **Feedback and retries:** Submit wrong answers in every mode; verify the corrected Tall Man answer and scenario explanation, unchanged hearts, and a different case after `Try Another Case`. Test keyboard submission and verify repeated clicks cannot submit/claim twice.
4. **First-assist rewards:** Complete each NPC correctly. Verify Storage `35 diamonds / 20 XP`, Shelving `40 / 25`, Counter `45 / 30`, and Booth `50 / 35`; completed pin/checkmark, HUD balance/quest updates, today's assistance count, and `Clinical Collaborator` at three distinct NPCs. Refresh and replay; expect zero additional diamonds/XP/count increments.
5. **Failure and gate checks:** In Cloud Mode with migration 02 installed, interrupt a claim request and verify its save-error/retry path; test two tabs completing the same NPC. Confirm no NPC completion changes curriculum stars or unlocks a zone below 24/24 Platinum.
6. **Accessibility/mobile:** At desktop and 320/375/768px widths, check dialog scrolling, readable prescription fields and choices, focus containment/return to the pin, and dismissal by Close, Escape, and backdrop. Confirm audio stops on close and the global HUD/map navigation still work.
7. **Storyboard retirement:** Confirm desktop/mobile navigation and HUD contain no Storyboard entry. Old `/storyboard` URLs should reach the normal not-found route. Spot-check curriculum lessons, Practice, Shop, and Profile for regressions.
