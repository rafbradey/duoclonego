# CURRENT TASK — Phase 4.10: 3-Checkpoint Chapter NPC Arc & Cohesive Narrative

**Scope:** Implement **Phase 4.10 ONLY** from `docs/thesis-plan/ROADMAP.md` on `feat/thesis-final-product`.
**Do NOT implement** Phase 5 (Auth enforcement / Admin console), do **NOT** install new npm packages, and do **NOT** add new SQL migrations (`completeNpcEncounter` already persists any valid `NPC_CASES` checkpoint ID through `claim_quest_reward` RPC + `completed_npcs` + `reward_transactions` + `localStorage` fallback!).

---

## Narrative Summary (Pilly & NPCs)

### Overall Story Arc: *Earning Full Dispensing Clearance*
In **LASA-Quest**, the player plays a **Pharmacy Intern** rotating through four real-world pharmacy stations designed to prevent Look-Alike, Sound-Alike (LASA) medication errors: **Storage → Shelving → Prescription Counter → Counseling Booth**. Alongside **Pilly** (Pharmacy Safety Mentor), the intern builds rapport with each station's recurring NPC across **three escalating Visual Novel (VN) checkpoints** per chapter:
1. **Checkpoint A (After Stage 2 — Early Check-In):** First live, practical application with the station's NPC.
2. **Checkpoint B (After Stage 4 — Mid-to-Late Escalation):** Busier shift pressure or higher-risk look-alike/sound-alike edge cases.
3. **Checkpoint C (After Stage 5 — Pre-Mastery Sign-Off):** Final readiness check with the station's NPC and Pilly that unlocks the **Unit Mastery Challenge (Stage 6)**.

Earning **4-Star Platinum (24/24 stars, 0 errors)** in all 6 stages clears the station and opens the next rotation—culminating in **Full LASA Safety Clearance (96/96 Platinum Stars)**.

### Character Roster & 3-Checkpoint Arcs

- **Pilly (Pharmacy Safety Mentor):** Upbeat, vigilant mentor mascot present across every VN scene, onboarding step, and contextual guide. Bridges each station's safety habit with warm encouragement, concise FDA/ISMP/WHO tips, and zero-shame coaching on mistakes.
- **Zone 1 · Storage — Alex (Pharmacy Assistant · *Look-Alike Spotter*):** Energetic, organized stockroom lead who banters warmly with Pilly and welcomes a sharp second pair of eyes during deliveries.
  - **A (After Stage 2 · *Morning Stockroom Intake*):** `lasa_002` (`hydrALAZINE`) / `lasa_003` (`predniSONE`) — routine incoming stock check.
  - **B (After Stage 4 · *Rush Shipment Audit*):** `lasa_001` (`buPROPion`) / `lasa_005` (`clonazePAM`) — mixed sorting tray during a busy delivery.
  - **C (After Stage 5 · *Stockroom Clearance Sign-Off*):** `lasa_004` (`traMADol`) / `lasa_007` (`clonazePAM` vs `cloZAPine`) — final high-risk visual audit before Storage Unit Mastery.
- **Zone 2 · Shelving — Sam (Nurse · *Tall Man Rescue*):** Warm, detail-driven ward liaison who bridges shelf organization and patient bedside prep.
  - **A (After Stage 2 · *Shift Handoff Labels*):** `lasa_010` (`DOPamine`, side `"b"`) / `lasa_019` (`epiNEPHrine`, side `"a"`) — emergency IV handoff labeling.
  - **B (After Stage 4 · *Oncology Bay Dividers*):** `lasa_015` (`CARBOplatin`, side `"a"`) / `lasa_016` (`DOCEtaxel`, side `"a"`) — high-alert cytotoxic shelf dividers.
  - **C (After Stage 5 · *High-Alert Shelf Sign-Off*):** `lasa_018` (`vinBLAStine`, side `"a"`) / `lasa_017` (`DAUNOrubicin`, side `"a"`) — final Tall Man sign-off before Shelving Unit Mastery.
- **Zone 3 · Prescription Counter — Jordan (Fellow Pharmacist · *Dispensing Defense*):** Composed, methodical preceptor-peer who treats independent verification as everyday clinical excellence.
  - **A (After Stage 2 · *Morning Queue Check*):** `lasa_012` (`glipiZIDE`) / `lasa_013` (`metFORMIN`) — oral-tablet shelf substitution check.
  - **B (After Stage 4 · *Peak-Hour Tray Intercept*):** `lasa_026` (`ceFAZolin`) / `lasa_029` (`chlorproMAZINE`) — rush-hour order mismatch caught at the verification terminal.
  - **C (After Stage 5 · *Dispensing Counter Sign-Off*):** `lasa_027` (`cefoTEtan`) / `lasa_030` (`clomiPHENE`) — final prescription defense sign-off before Prescription Counter Unit Mastery.
- **Zone 4 · Counseling Booth — Taylor (Patient · *Sound-Alike Detector*):** Thoughtful, slightly anxious outpatient managing multiple medications who values clear, patient spoken read-back.
  - **A (After Stage 2 · *First Phone Read-Back*):** `lasa_043` (`ZyPREXA`) / `lasa_044` (`TopAMAX`) — clarifying a brand name heard over the phone.
  - **B (After Stage 4 · *Clinic Refill Double-Check*):** `lasa_042` (`LaMICtal`) / `lasa_046` (`priLOSEC`) — sorting out handwritten sound-alike clinic notes.
  - **C (After Stage 5 · *Final Consultation Sign-Off*):** `lasa_045` (`SeroQUEL`) / `lasa_050` (`dexAMETHasone`) — final consultation read-back sign-off before the Counseling Booth Unit Mastery capstone.

---

## File-by-File Technical Specification

### 1. 9-Stop Chapter Map Coordinates & 3 Checkpoints Per Zone
**File:** `src/data/pharmacyZones.js` *(Edit)*

For every zone (`unit_001`–`unit_004`), keep `nodePositions` at **length 6** (matching `unit.levels.length`, all within `x: 12..88, y: 24..80`), and add `npcPins` containing **3 checkpoints** along a clean alternating 9-stop wave across the `900×520` floor plan:

- **6 Curriculum Stage Positions (`nodePositions`):**
  - Stage 1 (index `0`): `{ x: 12, y: 74 }`
  - Stage 2 (index `1`): `{ x: 20, y: 30 }`
  - Stage 3 (index `2`): `{ x: 40, y: 30 }`
  - Stage 4 (index `3`): `{ x: 50, y: 74 }`
  - Stage 5 (index `4`): `{ x: 70, y: 74 }`
  - Unit Mastery (index `5`): `{ x: 88, y: 74 }`
- **3 Inline NPC Checkpoints (`npcPins`):**
  1. **Checkpoint A (`checkpointKey: "a"`, `unlockAfterLevelIndex: 2`, `pathInsertAfterIndex: 1`):** `{ x: 30, y: 74 }` — sits cleanly between Stage 2 `(20,30)` and Stage 3 `(40,30)`.
  2. **Checkpoint B (`checkpointKey: "b"`, `unlockAfterLevelIndex: 4`, `pathInsertAfterIndex: 3`):** `{ x: 60, y: 30 }` — sits cleanly between Stage 4 `(50,74)` and Stage 5 `(70,74)`.
  3. **Checkpoint C (`checkpointKey: "c"`, `unlockAfterLevelIndex: 5`, `pathInsertAfterIndex: 4`, `gatesMastery: true`):** `{ x: 79, y: 30 }` — sits cleanly between Stage 5 `(70,74)` and Unit Mastery `(88,74)`.
- **Fields on each entry in `npcPins`:**
  - `id`: e.g. `"npc_storage_assistant_a"`, `"npc_storage_assistant_b"`, `"npc_storage_assistant_c"` (same `_a/_b/_c` pattern for `npc_shelving_nurse`, `npc_counter_pharmacist`, `npc_booth_patient`).
  - `characterId`: base NPC ID (`"npc_storage_assistant"`, `"npc_shelving_nurse"`, `"npc_counter_pharmacist"`, `"npc_booth_patient"`).
  - `checkpointKey`: `"a"` | `"b"` | `"c"`.
  - `checkpointLabel`: `"Checkpoint A"` | `"Checkpoint B"` | `"Pre-Mastery Sign-Off"`.
  - `sceneTitle`: short title from the Character Roster above (e.g. `"Morning Stockroom Intake"`, `"Rush Shipment Audit"`, `"Stockroom Clearance Sign-Off"`).
  - `role`, `name`, `challengeMode`, `teaser`, `x`, `y`, `unlockAfterLevelIndex` (`2` | `4` | `5`), `pathInsertAfterIndex` (`1` | `3` | `4`), `gatesMastery` (`true` on Checkpoint C only).
- **Backward-Compatibility Alias:** Keep `npcPin: npcPins[0]` on each zone object and export helper `getZoneNpcPins(zone)` (returning `zone?.npcPins || (zone?.npcPin ? [zone.npcPin] : [])`) and `getPreMasteryNpcPin(unitId)` (returning Checkpoint C for a given unit).

---

### 2. Portrait Resolution for Multi-Checkpoint NPCs
**File:** `src/config/npcAssets.js` *(Edit)*

- Update `getNpcPortraitAsset(npcId)` to normalize checkpoint IDs by stripping a trailing `_[abc]$` suffix (e.g. `"npc_storage_assistant_b"` → `"npc_storage_assistant"`), so all 3 Storage checkpoints resolve to `npc-pharmacy-assistant.png` and all future Nurse / Pharmacist / Patient PNGs automatically resolve to all 3 of their checkpoints!

---

### 3. 24 Curated Cases & Escalating Multi-Speaker VN Scripts
**Files:**
- `src/data/npcCases.js` *(Edit)*
- `src/services/npcService.js` *(Edit)*

#### `src/data/npcCases.js`:
1. Expand `NPC_CASES` to all **12 checkpoint IDs** (`4 zones × 3 checkpoints`), preserving all 16 existing Phase 3 questions verbatim and adding the **8 verified FDA/ISMP cases** listed in the Character Roster above (total **24 curated cases**, 2 per checkpoint so `"Try Another Case"` always has a non-repeating alternate case in every checkpoint!).
   - Verify every new `spotter`, `defense`, and `acoustic` case uses 4 distinct verified `lasaData.json` Tall Man names (all present in `lasaData.entries`), every new `rescue` case (`lasa_019` `epiNEPHrine`, `lasa_017` `DAUNOrubicin`) has `orderContext: { dosage, quantity, indication }`, and every new `acoustic` case (`lasa_045` `SeroQUEL`, `lasa_050` `dexAMETHasone`) uses `audioDrugId: "${lasaId}_a"` backed by existing MP3s in `public/audio/lasa/`.
2. Author distinct, personality-rich, concise **VN script metadata** for every single checkpoint (`a`, `b`, `c`) in all 4 zones — never copy-pasting identical lines across A/B/C:
   - `introDialogue`: In-character greeting showing progression from Check-In (A) → Escalation (B) → Pre-Mastery Sign-Off (C).
   - `pillyCue`: Pilly's tailored mentor cue acknowledging the station, the NPC by name (Alex / Sam / Jordan / Taylor), and the checkpoint stakes (especially on Checkpoint C: noting that passing signs off the intern for Unit Mastery!).
   - `reactions`: Distinct `npcCorrect`, `pillyCorrect`, `npcIncorrect`, and `pillyIncorrect` lines per checkpoint (warm, punchy, clinically grounded — 1–2 sentences each).
3. Balanced one-time rewards per checkpoint (`diamondsReward`, `xpReward`):
   - Zone 1 (Alex): A `20💎/15XP`, B `25💎/15XP`, C `30💎/20XP`
   - Zone 2 (Sam): A `20💎/15XP`, B `25💎/20XP`, C `35💎/25XP`
   - Zone 3 (Jordan): A `25💎/20XP`, B `30💎/20XP`, C `40💎/30XP`
   - Zone 4 (Taylor): A `25💎/20XP`, B `35💎/25XP`, C `45💎/35XP`
4. Export `LEGACY_NPC_ALIASES` mapping the 4 legacy Phase 3 IDs (`npc_storage_assistant` → `npc_storage_assistant_a`, etc.) for safe read/migration compatibility.

#### `src/services/npcService.js`:
1. Update `getNpcCaseById(npcId)` to resolve exact keys in `NPC_CASES` first, and gracefully fall back via `LEGACY_NPC_ALIASES` if a legacy base ID is queried.
2. Update `isNpcAvailable(npcPin, unit, user, isUnitUnlocked)`:
   - Compute `required = Math.max(1, Math.trunc(Number(npcPin?.unlockAfterLevelIndex) || 2))` against `unit.normalLevels`.
   - Set `nextLevelId`:
     - For Checkpoint A (`required === 2`): `unit.levels[2]?.id` (Stage 3).
     - For Checkpoint B (`required === 4`): `unit.levels[4]?.id` (Stage 5).
     - For Checkpoint C (`required === 5`): `unit.masteryLevel?.id || unit.levels[5]?.id` (Unit Mastery / Stage 6!).
   - Set `nextLevelLabel`:
     - Checkpoint A → `"Stage 3"`
     - Checkpoint B → `"Stage 5"`
     - Checkpoint C → `"Unit Mastery"`
   - Set `statusLabel`: `!isUnitUnlocked ? "Zone Locked" : ready ? (npcPin.gatesMastery ? "Pre-Mastery Sign-Off" : npcPin.checkpointLabel || "NPC Checkpoint") : \`Unlocks after Stage ${required}\``.
   - Keep `reason`: ``Clear Stages 1–${required} in this zone to assist ${npcPin.name || "this NPC"}.``
3. Update `buildNpcVnScene(...)`:
   - Keep the crisp 3-act VN flow (`introLines`, `decisionLine`, `buildDebriefLines`), including checkpoint context in the badge/debrief (e.g., on Checkpoint C correct completion, Pilly's debrief explicitly confirms: *"Sign-off complete! You’re cleared to challenge Unit Mastery."*).

---

### 4. Pre-Mastery Sign-Off Gate on Unit Mastery (Stage 6)
**Files:**
- `src/services/lessonService.js` *(Edit)*
- `src/components/LessonCompletion/LessonCompletion.jsx` *(Edit — minor CTA copy polish when Stage 5 finishes before Checkpoint C)*

#### `src/services/lessonService.js`:
1. In `isLevelUnlocked(levelOrId, user)`:
   - Keep `if (isCompleted(levelId)) return true;` (already-completed Unit Mastery remains replayable!).
   - Keep sequential unlocking for Stages 1–5 (`normalLevels`) and the strict **24/24 Platinum** gate between units 100% intact.
   - For `mastery && mastery.id === levelId`:
     - Require BOTH:
       1. All 5 normal stages of that unit completed (`normalLevels.every((l) => isCompleted(l.id))`), **AND**
       2. The unit's **Checkpoint C (`gatesMastery: true`)** completed in `user?.completed_npcs` (checked via `getPreMasteryNpcPin(unit.id)` from `pharmacyZones.js`).
   - Export helper `isUnitMasterySignedOff(unitId, user)` so `PharmacyMap.jsx`, `LessonSession.jsx`, and `LessonCompletion.jsx` share the exact same single source of truth!
2. In `LessonCompletion.jsx`:
   - When the player finishes Stage 5 (`!isPractice && nextLevelInfo && !nextLevelInfo.isUnlocked`) and the next level is the **same unit's `unit_mastery`** blocked only by Checkpoint C (not 24/24 unit mastery), show a concise callout note (`role="status"`): `"Pre-Mastery Sign-Off Ready: Meet [NPC Name] on the Pharmacy Map to unlock Unit Mastery!"` while keeping `showUnitMasteryGateCallout` (the `X / 24 Stars` callout) intact whenever a next unit is gated by 24/24 Platinum.

---

### 5. 9-Stop Interactive Map (`PharmacyMap`, `NpcEncounterModal`, `Learn`)
**Files:**
- `src/components/PharmacyMap/PharmacyMap.jsx` *(Edit)*
- `src/components/PharmacyMap/PharmacyMap.css` *(Edit)*
- `src/components/PharmacyMap/NpcEncounterModal.jsx` *(Edit)*
- `src/pages/Learn/Learn.jsx` *(Edit)*

#### `PharmacyMap.jsx`:
1. Render **all 3 checkpoints (`zone.npcPins`)** interleaved in exact 9-stop DOM & path order:
   `Stage 1 → Stage 2 → NPC-A → Stage 3 → Stage 4 → NPC-B → Stage 5 → NPC-C → Unit Mastery`
2. **8 SVG Path Segments (Desktop):**
   - Build `pathPoints` dynamically by inserting each pin from `zone.npcPins` immediately after its `pathInsertAfterIndex`.
   - Light up (`segment-completed`) each segment cleanly:
     - `Stage → NPC`: lit when `isUnitUnlocked && completed[prevStageIndex]`.
     - `NPC → Next Stage`: lit when `isUnitUnlocked && (npcPin.gatesMastery ? npcCompleted : (completed[prevStageIndex] && (completed[nextStageIndex] || npcCompleted)))`.
     - `Stage → Stage`: lit when `isUnitUnlocked && completed[a] && completed[b]`.
3. **Checkpoint Node States (for each of the 3 checkpoints):**
   - **Locked (`!npcAvailable`):** `disabled` button with `<Lock />`, checkpoint badge (`A` / `B` / `Sign-Off`), NPC role/name, and `"Unlocks after Stage 2"` / `"Unlocks after Stage 4"` / `"Unlocks after Stage 5"`.
   - **Active (`npcAvailable && !npcCompleted`):** Pulsing button with NPC portrait (or `<UserRound />`), checkpoint label (`Checkpoint A` / `Checkpoint B` / `Pre-Mastery Sign-Off`), `"Assist · +X 💎"`, and a distinct golden/zone-accent ring on Checkpoint C (`is-premastery`).
   - **Completed (`npcAvailable && npcCompleted`):** `<CheckCircle2 />` badge + `"Assisted · Replay"`.
4. **Unit Mastery Locked Label Clarity:**
   - When Stages 1–5 are cleared (`normalLevels.every(completed)`) but Checkpoint C is not yet signed off, display `"Sign-Off Needed"` on the locked Unit Mastery node (with clear `aria-label` mentioning the NPC's Pre-Mastery Sign-Off) so the player immediately sees why Stage 6 is waiting on Checkpoint C!
5. **Mobile `--node-order` (`0..8`):**
   - Assign sequential `--node-order` `0..8` across all 9 stops:
     - Stages 1–2 (`0, 1`), **NPC-A (`2`)**, Stages 3–4 (`3, 4`), **NPC-B (`5`)**, Stage 5 (`6`), **NPC-C (`7`)**, **Unit Mastery (`8`)**.

#### `PharmacyMap.css`:
- **Desktop (`> 768px`):**
  - Tune `.pharmacy-map-node` (`width: 98px`) and `.pharmacy-npc-node` (`width: 108px`, portrait `48px`) so all 9 alternating stops (`y: 30%` and `y: 74%`, horizontal gap `18–20%` per row) have generous air and zero overlapping titles/pills across `900px–1440px` and `@container (max-width: 680px)`.
  - Add subtle `.pharmacy-npc-node.premastery` badge styling (e.g., crown/shield accent tint on Checkpoint C) so the Pre-Mastery Sign-Off stands out clearly right before Unit Mastery.
- **Mobile (`@media (max-width: 768px)`):**
  - Render all 3 `.pharmacy-npc-node` checkpoints cleanly centered full-width (`grid-column: 1 / -1; grid-row: calc(var(--node-order) + 1); justify-self: center; width: min(100%, 280px);`) and center the final `.pharmacy-map-node.capstone` (`grid-column: 1 / -1; grid-row: 9;`) right beneath Checkpoint C!
  - Ensure stages before any NPC checkpoint (`data-before-npc`) hide or center their downward connector cleanly so no diagonal dashed connector crosses an NPC checkpoint card or causes horizontal scroll at `320px`, `375px`, or `768px`.

#### `NpcEncounterModal.jsx`:
- Display the checkpoint badge (`${zoneName} · ${npcPin.checkpointLabel || npcPin.challengeMode} · ${npcPin.sceneTitle || ""}`).
- Dynamic debrief CTA button label using `availability.nextLevelLabel`:
  - Checkpoint A → `"Continue to Stage 3"`
  - Checkpoint B → `"Continue to Stage 5"`
  - Checkpoint C → `"Continue to Unit Mastery"` (or `"Return to Pharmacy Map"` if missing)
- Preserve all Phase 4.9 VN acts, audio cleanup, `submittedRef` / `rewardPendingRef` guards, `completeNpcEncounter`, and retry-on-error behavior.

#### `Learn.jsx`:
- Keep `selectedNpc` wired into `modalOpen` (blocks onboarding/zone briefing collision).
- When `onCompleted(nextLevelId)` fires after closing a successful VN debrief, smoothly navigate/focus `#${nextLevelId}` (Stage 3 after A, Stage 5 after B, Unit Mastery after C!) once the modal closes.

---

## Verification Checklist (Must Pass Before Finishing Phase 4.10)

1. **Update Existing Regression Suites Cleanly (Zero Weakened Invariants):**
   - **`scripts/testPhase1.js`:** Update line 33's Unit Mastery unlock assertion to test BOTH: (a) 5 normal stages without Checkpoint C keeps Unit Mastery locked, AND (b) 5 normal stages + Checkpoint C in `completed_npcs` unlocks Unit Mastery (all 24/24 Platinum unit-gate assertions remain untouched!).
   - **`scripts/testPhase2.js`:** Update `mastered` fixture to include all 12 checkpoint IDs in `completed_npcs`, verify **9 stops / 8 completed SVG segments** when mastered, verify all 3 locked NPC checkpoints (`Unlocks after Stage 2`, `Unlocks after Stage 4`, `Unlocks after Stage 5`) render `disabled`, and keep all 4-zone backdrop `<picture>`, 6-level `nodePositions` bounds, quest, and locked-zone checks intact.
   - **`scripts/testPhase3.js`:** Update pool & availability checks for **12 checkpoints (`4 zones × 3 checkpoints`, 24 total curated cases, >=2 per checkpoint)**, verifying `unlockAfterLevelIndex` (`2`, `4`, `5`), choice shuffling, retry exclusion, audio MP3 existence for all sound-alike cases (including new `lasa_045_a` & `lasa_050_a`), concurrent `completeNpcEncounter` RPC, `global_npc_3` unlocking at 3 assists, and non-bypass of the 24/24 Platinum gate.
   - **`scripts/testPhase49.js`:** Update any single-checkpoint / Stage-3 assumptions cleanly to reflect the 3-checkpoint (`2`, `4`, `5`) model while keeping all shared `<VNDialogueBox />` / `<PillyDialogueBox />` / multi-speaker / artifact / retry assertions green.
2. **Add Dedicated Phase 4.10 Regression Suite (`scripts/testPhase410.js`):**
   - Verify all 4 zones expose `npcPins.length === 3` with exact `unlockAfterLevelIndex` `[2, 4, 5]`, `pathInsertAfterIndex` `[1, 3, 4]`, and Checkpoint C `gatesMastery: true`.
   - Verify sequential checkpoint unlocking step-by-step from 0 → 5 cleared stages (`0–1`: all locked; `2–3`: A unlocked, B/C locked; `4`: A/B unlocked, C locked; `5`: A/B/C unlocked, Unit Mastery still locked until Checkpoint C is completed; `5 + Checkpoint C`: Unit Mastery unlocked!).
   - Verify portrait normalization (`getNpcPortraitAsset("npc_storage_assistant_a" | "_b" | "_c")` all resolve to `npc-pharmacy-assistant.png`, never `icon-energy.png`).
   - Verify distinct VN dialogue lines across Checkpoints A, B, and C within each zone (no duplicate copy-pasted intros/cues) and verified `lasaData.json` + MP3 existence for all 24 curated cases.
   - Verify SSR render of `<PharmacyMap />` with 9 stops (`6` stage nodes + `3` NPC nodes), `"Sign-Off Needed"` mastery state after Stage 5 without Checkpoint C, and `<NpcEncounterModal />` debrief button text (`"Continue to Stage 3"`, `"Continue to Stage 5"`, `"Continue to Unit Mastery"`).
3. **Static Lint, All Regression Suites & Production Build:**
   - Run `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testCelebrationEffects.js` → **0 errors, 0 warnings**.
   - Run **all** regression scripts (`testPhase1` through `testPhase410` + `testCelebrationEffects`) → all must exit 0.
   - Run `npm run build` → must exit 0.
4. **Handoff Log:**
   - Append a `## Phase 4.10 Execution Log` section at the bottom of `docs/thesis-plan/CURRENT_TASK.md` summarizing files changed, exact verification output, and a desktop + mobile (`320px`, `375px`, `768px`, `1440px`) manual browser checklist.

## Phase 4.10 Execution Log

Implemented on `feat/thesis-final-product`. No Phase 5 features, new npm packages, SQL migrations, or asset changes were introduced. Existing `evaluateAnswer`, pronunciation MP3 playback, analytics recording, and atomic `completeNpcEncounter` persistence remain unchanged. Existing workspace changes were preserved; no commit was made.

### Files changed

- `src/data/pharmacyZones.js`: six curriculum coordinates plus three checkpoint pins per zone in the specified nine-stop wave. Added `getZoneNpcPins`, `getPreMasteryNpcPin`, and the backward-compatible `npcPin` alias to A. A/B/C unlock after 2/4/5 normal stages; only C gates mastery.
- `src/config/npcAssets.js`: checkpoint suffix normalization for shared character portraits, plus safe unknown-ID handling.
- `src/data/npcCases.js`: twelve checkpoint definitions with two cases each, unique escalating intros/cues/reactions, balanced per-checkpoint rewards, and legacy base-ID aliases. Original sixteen question objects are reused verbatim; eight new cases use the specified verified dataset pairs, context fields, and archived audio IDs.
- `src/services/npcService.js`: exact-first/legacy-fallback lookup, dynamic prerequisite/next-stage metadata, checkpoint labels, and explicit Unit Mastery clearance in successful C debriefs. Random selection/shuffling/retry exclusion remain unchanged.
- `src/services/lessonService.js`: shared `isUnitMasterySignedOff`; uncompleted mastery requires five normal stages plus exact C completion. Already-completed levels remain replayable and all 24/24 inter-unit star rules remain intact. Mastery routes now prefer the actual owning unit ID.
- `src/components/LessonCompletion/LessonCompletion.jsx`: Stage-5 Pre-Mastery Sign-Off Ready callout; cross-unit X/24 callout retained. Fixed existing unit lookup ambiguity by preferring exact unit ID before display number (Counseling Booth shares a source display number with Storage).
- `src/components/PharmacyMap/PharmacyMap.jsx` and `.css`: three interleaved checkpoint buttons, nine-stop DOM/mobile ordering, eight path segments, sign-off-needed mastery state, distinct C accent, centered mobile capstone, and compact container-responsive desktop nodes. Pre-NPC diagonal connectors are hidden on mobile.
- `src/components/PharmacyMap/NpcEncounterModal.jsx`: checkpoint/scene title badge and dynamic Continue to Stage 3 / Stage 5 / Unit Mastery action. Existing VN acts, save retry, audio cleanup and concurrent-submission guards retained.
- `src/pages/Learn/Learn.jsx`: deferred completion navigation validates the next target belongs to the current unit before focusing it. NPC modal isolation remains intact.
- `scripts/testPhase1.js`: explicitly verifies five stages without C stays locked and adding C unlocks mastery; 24/24 assertions retained.
- `scripts/testPhase2.js`: twelve completed checkpoint fixture IDs, nine stops/eight segments, three disabled checkpoint states, and all previous backdrop/node/quest checks.
- `scripts/testPhase3.js`: all twelve pools/twenty-four cases, per-pin prerequisites, all MP3 checks, twelve one-time local rewards, dynamic cloud reward totals, and unchanged concurrent RPC/replay/global-quest/non-bypass assertions.
- `scripts/testPhase49.js`: updated checkpoint-A prerequisites/labels/path counts and debrief destination while preserving shared VN/Pilly, multi-speaker, clinical-artifact, and save-retry checks.
- Created `scripts/testPhase410.js`: exact checkpoint coordinates/threshold metadata, all staged unlock combinations and legacy lesson IDs, mastery replay and strict C requirement, all twenty-four pair/choice/audio validations, distinct scripts/rewards, portrait aliases, nine-stop SSR, dynamic debrief CTAs, and all-four-zone completion routing/sign-off callouts.
- `docs/thesis-plan/CURRENT_TASK.md`: this execution log.

### Verification results

`npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testCelebrationEffects.js` exited **0**, with **0 errors and 0 warnings** (no diagnostics).

All ten regression scripts exited **0**, with these success messages:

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
Celebration tier palettes/cues, mute, SSR/reduced motion, autoplay rejection, and audio/canvas cleanup checks passed.
```

Final `npm run build` exited **0**:

```text
vite v8.0.16 building client environment for production...
transforming...✓ 2014 modules transformed.
dist/assets/index-CQ44K0QF.css  223.83 kB │ gzip: 36.63 kB
dist/assets/index-DYk7sHfh.js  2,433.17 kB │ gzip: 350.37 kB
✓ built in 1.20s
```

Zero compilation/import errors. The existing Vite >500 kB chunk advisory remains. All existing Pilly/NPC and desktop/mobile zone assets remain bundled. No database migration is required for checkpoint IDs.

### Desktop/mobile browser checklist (pending live verification)

- [ ] At **320px, 375px, 768px and 1440px**, inspect every zone: Stage 1 → 2 → A → 3 → 4 → B → 5 → C → Unit Mastery. Confirm three centered mobile checkpoint rows, centered final capstone, legible compact desktop badges, correct backdrop art, and no connector/label collisions or horizontal overflow.
- [ ] Clear stages incrementally: 0–1 keeps all checkpoints locked; 2–3 enables A; 4 enables B; 5 enables C. Verify zone-locked previews stay disabled and thresholds respect legacy lesson IDs.
- [ ] Finish Stage 5 without C: completion must identify the correct station NPC for sign-off; map Stage 6 says Sign-Off Needed. Direct mastery entry remains blocked. Complete C and verify mastery unlocks while the next zone still requires 24/24 Platinum.
- [ ] For Alex, Sam, Jordan and Taylor, play A/B/C and confirm escalating scene titles, distinct NPC/Pilly dialogue and correct rewards. Verify A returns focus to Stage 3, B to Stage 5, C to Unit Mastery after the VN closes.
- [ ] On C, confirm the successful debrief explicitly announces Unit Mastery clearance. Check the Counseling Booth capstone route remains in Counseling Booth rather than Storage.
- [ ] Verify exact Tall Man scoring/context, prescription-order choices, archived sound-alike MP3 playback (including SeroQUEL and dexAMETHasone), and no duplicate case on Try Another Case. Confirm no NPC answer deducts hearts or awards curriculum stars.
- [ ] Replay completed checkpoints, reload Demo/Cloud Mode and test simultaneous submit/save retries: each checkpoint pays once, records analytics, and persists its own ID; `global_npc_3` becomes claimable at three assists. Existing base-ID lookups resolve to A and never grant C sign-off automatically.
- [ ] Revisit already-completed mastery with no C record: replay remains available. Verify 23/24 stars still blocks the next zone even after all NPC sign-offs.
- [ ] Check keyboard/typewriter, portraits/fallbacks, reduced motion, safe-area controls, cleanup/focus restoration and no overlap with Learn onboarding or contextual/zone dialogue.

Automated checks cover pure progression/data behavior, SSR layouts and CTA targets, all archived audio file paths, and existing atomic mocked-cloud/local persistence regressions. Live browser geometry, focus movement and audio interaction checks remain pending.
