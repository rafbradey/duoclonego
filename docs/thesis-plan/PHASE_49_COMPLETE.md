# CURRENT TASK — Phase 4.9: Progression-Gated Visual Novel NPC Encounters

**Scope:** Implement **Phase 4.9 ONLY** from `docs/thesis-plan/ROADMAP.md` on `feat/thesis-final-product`.
**Do NOT implement** Phase 5 (Auth enforcement / Admin console), do **NOT** install new npm packages, and do **NOT** add new SQL migrations (`completed_npcs`, `claimed_quests`, `reward_transactions`, `daily_activity.npcsAssisted`, and `claim_quest_reward` RPC from Phases 1 & 3 remain unchanged).

---

## Core Design Goals
1. **Progression-Gated Inline Map Checkpoints (Unlocks After Stage 3):**
   - Move each chapter's NPC encounter off the static floating top position and directly **onto the chapter progression path between Stage 3 and Stage 4** (`unlockAfterLevelIndex: 3`).
   - While Stage 3 is not yet cleared (or the zone is locked), the NPC node renders as **locked & uninteractable (`disabled`)** with a clear status label (`"Unlocks after Stage 3"`).
   - Once Stage 3 is cleared (and the NPC has not yet been assisted), the NPC node highlights/pulses as the **active clinical checkpoint** (`"NPC Checkpoint · Assist"`). Once completed, it displays a **completed badge** (`"Assisted · Replay"`) and remains replayable for practice (0 duplicate diamonds/XP).
   - **Preserve curriculum mastery math:** Keep `isLevelUnlocked()` and the `24/24` Platinum unit-gating rules in `lessonService.js` 100% intact (do not break `testPhase1.js` or `testPhase3.js` mastery assertions); closing a newly completed NPC VN debrief smoothly focuses/scrolls to **Stage 4** on the map.
2. **Multi-Speaker Visual Novel (VN) Engine Matching `<PillyDialogueBox />`:**
   - Extract a shared **`<VNDialogueBox />`** component preserving `<PillyDialogueBox />`'s exact Visual Novel aesthetic (floating nameplate, framed portrait slot, typewriter text reveal with `▌` cursor, click-to-reveal/advance, keyboard `Enter`/`Space`/`Escape`, and `prefers-reduced-motion` compliance).
   - Keep `<PillyDialogueBox />` as a thin backward-compatible wrapper so `<OnboardingTour />`, `<ContextualGuide />`, zone briefings, and all Phase 4.5/4.6 tests work with **zero regressions**.
   - Support multi-speaker portrait/nameplate swapping (**NPC ↔ Pilly**), styled **VN choice buttons**, and an optional compact **Clinical Artifact Slot** above the dialogue box (for Jordan's Simulated Rx Order, Taylor's Sound-Alike audio player, and Sam's Tall Man Rescue constructed-response input + order handoff context).
3. **Desktop & Mobile Map Harmony (`Learn.jsx` / `PharmacyMap.jsx`):**
   - Place the NPC checkpoint cleanly along the 7-stop chapter path (`Stage 1 → 2 → 3 → NPC → 4 → 5 → Unit Mastery`) on both desktop (`900×520` SVG path) and mobile (`<= 768px` vertical corridor) with zero label collisions or horizontal overflow.

---

## File-by-File Technical Specification

### 1. Progression-Gated Path Coordinates & Stage Prerequisite
**Files:**
- `src/data/pharmacyZones.js` *(Edit)*
- `src/services/npcService.js` *(Edit)*

#### `src/data/pharmacyZones.js`:
1. Keep `nodePositions` at **length 6** (matching `unit.levels.length`, all coordinates within `x: 12..88`, `y: 24..80` to satisfy `testPhase2.js`) while re-spacing the 6 stages and the inline NPC checkpoint into a clean 7-stop alternating wave across the `900×520` room with zero label overlap:
   - **Stage 1:** `{ x: 12, y: 72 }`
   - **Stage 2:** `{ x: 24, y: 34 }`
   - **Stage 3:** `{ x: 37, y: 74 }`
   - **NPC Checkpoint (`npcPin`):** `x: 50, y: 32`, `unlockAfterLevelIndex: 3` *(vary slightly per zone ±1–2% if desired to frame each room's furniture cleanly, keeping `x: 49..51, y: 30..34`)*
   - **Stage 4:** `{ x: 62, y: 74 }`
   - **Stage 5:** `{ x: 75, y: 36 }`
   - **Unit Mastery:** `{ x: 87, y: 70 }`
   *(Every same-row pair is ≥24% / ~215px apart horizontally; adjacent columns are 12–13% / ~110px apart and vertically offset by ~40%.)*
2. Add `pathInsertAfterIndex: 2` (0-based index of Stage 3) on each `npcPin` so `PharmacyMap.jsx` derives the 7-stop SVG path and mobile row ordering declaratively rather than hardcoding magic indices.

#### `src/services/npcService.js`:
1. Update `isNpcAvailable(npcPin, unit, user, isUnitUnlocked)` to return:
   ```js
   {
     available: ready,
     requiredStageNumber: required, // 3
     prerequisiteLevelId: levels[required - 1]?.id || null,
     nextLevelId: (unit.levels || [])[required]?.id || null, // Stage 4
     statusLabel: !isUnitUnlocked
       ? "Zone Locked"
       : ready
       ? "NPC Checkpoint"
       : `Unlocks after Stage ${required}`,
     reason: ready
       ? null
       : `Clear ${required === 1 ? "Stage 1" : `Stages 1–${required}`} in this zone to assist this NPC.`
   }
   ```
2. Keep `getNpcCaseById`, `selectRandomNpcQuestion`, non-mutating Fisher-Yates choice shuffling, and `excludeQuestionId` retry exclusion 100% intact.

---

### 2. Multi-Speaker VN Dialogue Box & Backward-Compatible Pilly Wrapper
**Files:**
- `src/components/VNDialogue/VNDialogueBox.jsx` *(Create New)*
- `src/components/VNDialogue/VNDialogueBox.css` *(Create New)*
- `src/components/PillyDialogue/PillyDialogueBox.jsx` *(Edit — thin wrapper around `VNDialogueBox`)*
- `src/components/PillyDialogue/PillyDialogueBox.css` *(Keep or import shared VN styles so all existing `.pilly-*` selectors stay intact)*

#### `<VNDialogueBox />` Props & Behavior:
```jsx
<VNDialogueBox
  lines={[]}              // Array of { text, speakerName?, speakerRole?, portraitSrc?, portraitAlt?, expression?, accentColor? }
  badgeText=""            // Context tag (e.g. "STORAGE · CLINICAL CHECKPOINT" or Pilly zone title)
  actionPrompt=""         // Shown when hideContinueButton=true after typing completes
  hideContinueButton={false}
  allowSkip={false}
  position="bottom"       // "bottom" | "top"
  sceneMode={false}       // When true: renders dimmed backdrop scrim + optional top clinical stage slot + Escape-to-close
  topSlot={null}          // Optional React node rendered cleanly above the dialogue box in sceneMode (Rx Order, Audio player, Tall Man form, or VN choices)
  choices={[]}            // Optional array of { value, label, renderLabel?, disabled?, selected?, status?: "correct"|"incorrect" } for VN dialogue choices
  onSelectChoice={null}   // Called when a VN choice button is clicked
  footerSlot={null}       // Optional custom action buttons (e.g. "Submit Decision", "Try Another Case", "Continue to Map")
  onComplete={null}
  onSkip={null}
  onClose={null}          // Close button in sceneMode
  style={undefined}
/>
```

Key requirements:
1. **100% Backward Compatibility for `<PillyDialogueBox />`:**
   - `<PillyDialogueBox />` maps its `lines` (`{ text, expression }`) to `<VNDialogueBox />` with `speakerName: "Pilly"`, `speakerRole: "Pharmacy Mentor"`, `portraitSrc: getPillyAsset(line.expression)`, `portraitAlt: \`Pilly · ${line.expression} expression\``, and keeps `data-pilly-dialogue`, `.pilly-dialogue-box`, `.pilly-nameplate`, `.pilly-portrait`, `.pilly-next-button`, `.pilly-skip-button`, `.pilly-action-prompt`, and `advancePillyDialogue()` from `src/services/pillyService.js`.
   - When `portraitSrc` is `null` (e.g., NPCs whose PNG portraits are not yet generated — Nurse, Fellow Pharmacist, Patient — while Alex has `npc-pharmacy-assistant.png`), render a crisp styled `<UserRound />` fallback avatar inside `.pilly-portrait` using the speaker's `accentColor` — never a broken `<img>` and never `icon-energy.png`.
2. **Smooth Speaker Swapping:**
   - Key the portrait image/fallback on `${speakerName}:${expression}` so swapping between the NPC and Pilly plays a subtle `180ms` fade/pop (`prefers-reduced-motion` respected).
   - Color the `.pilly-nameplate` and `.pilly-dialogue-box` border with `--vn-speaker-accent` (the zone accent color when the NPC speaks; `var(--color-primary)` when Pilly chimes in).
3. **Interactive VN Choices (`choices[]`):**
   - Render styled full-width or 2×2 VN choice buttons (`A`, `B`, `C`, `D` keycap badges + `<TallManText />` support when `renderLabel` is provided) in a clean interactive panel anchored directly above the VN dialogue box (within a `100dvh` safe flex stage so desktop and mobile never clip or require awkward scrolling).
   - Clicking a choice selects it (highlighting with `aria-checked="true"` / `role="radio"` inside `role="radiogroup"`) and enables the primary VN submit button (or submits cleanly via `"Confirm Decision"`).
   - While choices are active or a form input inside `topSlot` is focused, global `Enter`/`Space` dialogue-advance shortcuts MUST NOT hijack button/input interaction (preserving the existing `focused?.closest("button, a, input, ...")` guard).
4. **Mobile (`<= 768px`) Viewport Fit for `sceneMode`:**
   - `.vn-scene-overlay` uses `position: fixed; inset: 0; z-index: 9020; height: 100dvh; display: flex; flex-direction: column; justify-content: flex-end; background: rgba(6, 12, 18, 0.72); backdrop-filter: blur(4px); padding: env(safe-area-inset-top, 0px) 0.75rem calc(0.85rem + env(safe-area-inset-bottom, 0px));`
   - `.vn-scene-stage` sits cleanly centered (`max-width: 720px; width: 100%; margin: 0 auto; max-height: calc(100dvh - 1.5rem); display: flex; flex-direction: column; gap: 0.75rem;`) with scrollable `topSlot` (`min-height: 0; overflow-y: auto;`) and non-shrinking bottom VN dialogue box so both the clinical context/choices and the speaker's VN box fit comfortably on `320px–430px` phones and `1440px` desktops.

---

### 3. Enrich All 4 Zone NPC Scenarios with Multi-Speaker VN Scripts
**File:** `src/data/npcCases.js` *(Edit)*

Keep all 16 existing curated FDA/ISMP/WHO clinical cases (`questions[]`), `introDialogue`, `diamondsReward`, `xpReward`, and exact `evaluateAnswer()` data fields intact. Add structured VN script metadata to each of the 4 NPC definitions:
- **`pillyCue`**: Pilly's 1-line mentor tip during the VN intro before the player decides (tailored to each mode: Look-Alike Spotter, Tall Man Rescue, Dispensing Defense, Sound-Alike Detector).
- **`reactions`**:
  - `npcCorrect`: NPC's appreciative in-character reaction line.
  - `pillyCorrect`: Pilly's celebratory mentor wrap-up (`expression: "happy"`).
  - `npcIncorrect`: NPC's calm, patient-safety-first warning line.
  - `pillyIncorrect`: Pilly's supportive corrective lead-in (`expression: "warning"`), followed by `evaluation.explanation`.

Also export a pure helper (either in `src/services/npcService.js` or `src/data/npcCases.js`):
- `buildNpcVnScene({ definition, question, npcPortraitSrc, accentColor })` → produces:
  - `introLines`: 2–3 speaker-tagged beats:
    1. **NPC** (`definition.introDialogue`)
    2. **NPC** (`question.scenario`)
    3. **Pilly** (`definition.pillyCue`, `expression: "guide"`)
  - `decisionLine`: 1 speaker-tagged prompt beat (**NPC** asking `question.prompt`).
  - `buildDebriefLines(evaluation, reward)`: 2 speaker-tagged reaction beats:
    1. **NPC** (`reactions.npcCorrect` or `reactions.npcIncorrect`)
    2. **Pilly** (`reactions.pillyCorrect` / `reactions.pillyIncorrect` + verified drug name + clinical rationale `evaluation.explanation`, `expression: evaluation.isCorrect ? "happy" : "warning"`).

---

### 4. Refactor `NpcEncounterModal` into a Visual Novel Scene Player
**Files:**
- `src/components/PharmacyMap/NpcEncounterModal.jsx` *(Edit — preserve component path & props)*
- `src/components/PharmacyMap/NpcEncounterModal.css` *(Edit)*

Refactor `NpcEncounterModal` to play out as a **3-act Visual Novel encounter** inside `<VNDialogueBox sceneMode />` while preserving every existing clinical & persistence invariant:
1. **Props:** `({ npcPin, zoneName, zoneAccent, unit, isUnitUnlocked, user, onClose, onCompleted })` *(default `zoneAccent` safely to `"var(--color-primary)"` when omitted so existing callers/tests work seamlessly)*.
2. **Locked Fallback Guard:** If somehow mounted while `!available`, render a clean locked VN notice from Pilly (`expression: "guide"`) displaying `"Encounter locked"`, `availability.reason`, and a `"Close"` button (preserving `testPhase2.js` locked-preview safety).
3. **Act 1 — VN Intro & Clinical Setup (`stage === "intro"`):**
   - Plays `introLines` (NPC greeting → NPC clinical scenario → Pilly mentor cue) inside `<VNDialogueBox sceneMode />` with typewriter text, speaker portrait swapping (NPC ↔ Pilly), step indicator (`1. Briefing · 2. Decision · 3. Debrief`), and reward preview pill (`First assist: +X 💎 · +Y XP` or `Practice replay`).
   - Completing the intro lines (or clicking `"Start Decision"` / `"Skip Intro"`) advances smoothly into Act 2 (`stage = "decision"`).
4. **Act 2 — Interactive VN Decision (`stage === "decision"`):**
   - NPC portrait stays active in the VN dialogue box displaying `question.prompt`.
   - Above the VN box (`topSlot`), render the clinical interaction matching the NPC's challenge mode:
     - **Alex (`multiple_choice` — Look-Alike Spotter):** Styled VN dialogue choice buttons (`role="radiogroup"`, 4 shuffled `<TallManText />` options) + `"Confirm Label"` submit button.
     - **Sam (`tall_man` — Tall Man Rescue):** Compact medication handoff context (`orderContext` pills) + existing `<QuestionRenderer />` Tall Man fill-in input + `"Confirm Tall Man Label"` submit button.
     - **Jordan (`dispensing_defense` — Dispensing Defense):** Compact Simulated Prescription Order card (`rxOrder`) + styled VN dialogue choice buttons (`role="radiogroup"`, 4 shuffled `<TallManText />` options) + `"Verify Prescription"` submit button.
     - **Taylor (`sound_alike` — Sound-Alike Detector):** Compact `<AudioPronounceButton />` spoken read-back card + styled VN dialogue choice buttons (`role="radiogroup"`, 4 shuffled `<TallManText />` options) + `"Confirm Spoken Name"` submit button.
   - Submitting calls `evaluateAnswer(activeQuestion, selectedAnswer)`, `recordAnswerAnalytics(...)`, `playCorrectSound()` / `playIncorrectSound()`, and if correct triggers `completeNpcEncounter(...)` (preserving atomic Supabase `claim_quest_reward` RPC, concurrent-submit `submittedRef` / `rewardPendingRef` guards, `localStorage` fallback, and retry button on `saveError`!).
5. **Act 3 — Dynamic VN Reaction & Debrief (`stage === "debrief"`):**
   - Plays `debriefLines` (NPC reaction → Pilly clinical rationale & verification) inside `<VNDialogueBox sceneMode />`.
   - Compact `topSlot` shows the verified answer badge (`<TallManText name={evaluation.correctAnswer} />`), FDA/ISMP source link, and either:
     - **On Correct:** Reward summary pill (`NPC Assisted! +X 💎 · +Y XP` or `Practice Replay`) + `"Continue to Stage 4"` / `"Return to Pharmacy Map"` button (invoking `onCompleted?.(availability.nextLevelId)` then `onClose()`).
     - **On Incorrect:** `"No hearts lost"` note + `"Try Another Case"` button (calls `selectRandomNpcQuestion(npcPin.id, { excludeQuestionId: activeQuestion.id })` and resets cleanly to Act 1 or Act 2) + `"Return to Map"`.
6. **Clean Cleanup:** Preserves `stopSpeech()` on submit & unmount, `body.style.overflow` lock/restore, focus restoration on close, and Escape-key dismissal.

---

### 5. Update `PharmacyMap` & `Learn` for Inline Progression-Gated Checkpoints
**Files:**
- `src/components/PharmacyMap/PharmacyMap.jsx` *(Edit)*
- `src/components/PharmacyMap/PharmacyMap.css` *(Edit)*
- `src/pages/Learn/Learn.jsx` *(Edit)*

#### `PharmacyMap.jsx`:
1. **Inline 7-Stop SVG Path (Desktop):**
   - Build the ordered 7-stop coordinate array `pathPoints`: `[Stage 1, Stage 2, Stage 3, NPC Checkpoint, Stage 4, Stage 5, Unit Mastery]` (inserting `{ x: zone.npcPin.x, y: zone.npcPin.y }` right after `pathInsertAfterIndex = 2`).
   - Draw the 6 smooth cubic bezier `<path>` segments between consecutive stops:
     - Segment `Stage 3 → NPC` lights up (`segment-completed`) once `isUnitUnlocked && completed[2]` (Stage 3 cleared, highlighting the path leading right into the newly unlocked NPC checkpoint!).
     - Segment `NPC → Stage 4` lights up (`segment-completed`) once `isUnitUnlocked && completed[2] && (completed[3] || npcCompleted)`.
     - All other stage-to-stage segments keep existing `isUnitUnlocked && completed[a] && completed[b]` logic.
2. **Inline Progression-Gated NPC Checkpoint Node:**
   - Replace the floating top card with a path-integrated checkpoint node positioned at `(--node-x: ${zone.npcPin.x}%, --node-y: ${zone.npcPin.y}%)` on desktop and placed inline between Stage 3 and Stage 4 (`--node-order: 3`) on mobile:
     - **Locked (`!npcAvailable`):** `<button type="button" className="pharmacy-npc-node locked" disabled aria-label="... Unlocks after Stage 3">` showing `<Lock />`, role title, and `"Unlocks after Stage 3"` (or `"Zone Locked"` when `!isUnitUnlocked`). Uninteractable!
     - **Unlocked & Active (`npcAvailable && !npcCompleted`):** Interactive pulsing `<button type="button" className="pharmacy-npc-node active">` displaying the NPC portrait (`getNpcPortraitAsset(zone.npcPin.id)` or `<UserRound />`), role + `"NPC Checkpoint"`, and `"Assist · +X 💎"` pill with a gentle pulsing highlight ring matching active stage nodes.
     - **Completed (`npcAvailable && npcCompleted`):** Interactive `<button type="button" className="pharmacy-npc-node completed">` with green/gold `<CheckCircle2 />` badge and `"Assisted · Replay"`.
3. **Shift Mobile Grid Row Order (`--node-order`):**
   - Stages 1–3 get `--node-order: 0, 1, 2`.
   - NPC Checkpoint gets `--node-order: 3` (spanning full centered row `grid-column: 1 / -1` on mobile `<= 768px` right between Stage 3 and Stage 4, cleanly bridging the dashed path with zero badge overlap!).
   - Stages 4–6 get `--node-order: 4, 5, 6` (preserving alternating left/right zig-zag columns cleanly).

#### `PharmacyMap.css`:
- Style `.pharmacy-npc-node` on desktop (`position: absolute; left: var(--node-x); top: var(--node-y); transform: translate(-50%, -50%);`) as a compact checkpoint badge/node (`max-width: 148px`) with circular portrait frame (`56px`), pulsing `.active` ring (`@keyframes pharmacy-npc-pulse`, disabled under `prefers-reduced-motion`), muted dashed `.locked` state (`cursor: not-allowed; opacity: 0.72`), and golden/emerald `.completed` badge.
- On mobile (`@media (max-width: 768px)`):
  - Reduce `.pharmacy-map-canvas` top padding from `175px` to `clamp(88px, 16vw, 118px)` since the NPC card no longer floats at `top: 96px` above Stage 1!
  - Position `.pharmacy-npc-node` inline at `grid-row: 4; grid-column: 1 / -1; position: relative; left: auto; top: auto; transform: none; justify-self: center; width: min(100%, 280px); margin: 0.35rem 0 0.75rem;` with high-contrast semi-opaque dark backdrop (`color-mix(in srgb, var(--bg-surface) 94%, transparent); backdrop-filter: blur(4px);`) so it sits cleanly inside the portrait backdrop corridor between Stage 3 and Stage 4 with zero collision against stage badges or dashed connectors.
  - Ensure Stage 4 (`index = 3`) through Unit Mastery (`index = 5`) alternate columns cleanly and Stage 3's connector points smoothly toward the centered NPC checkpoint without overflowing horizontally at `320px`, `375px`, or `768px`.

#### `Learn.jsx`:
- Pass `zoneAccent={npcZone.accentColor}` and `onCompleted={(nextLevelId) => ...}` to `<NpcEncounterModal />`:
  - When an NPC encounter finishes with a verified decision and `nextLevelId` exists, closing the VN scene smoothly focuses/highlights `nextLevelId` (Stage 4) on the map (dispatching `duoclongo:navigate-level` or scrolling to `#${nextLevelId}` only after the modal closes).
- Keep `selectedNpc` inside `modalOpen` so `OnboardingTour` and zone briefings never collide with an open NPC VN encounter.

---

## Verification Checklist (Must Pass Before Finishing Phase 4.9)

1. **Update Existing Regression Suites Cleanly:**
   - **`scripts/testPhase2.js`:** Update path segment count assertion (`6` completed segments along the 7-stop path when mastered + NPC completed, or `5` when NPC not completed) and assert locked NPC node is `disabled` with `"Unlocks after Stage 3"`, while preserving all 4-zone backdrop `<picture>`, node bounds, locked-preview, and quest checks.
   - **`scripts/testPhase3.js`:** Update `isNpcAvailable` prerequisite checks to require Stages 1–3 (`normalLevels.slice(0, 3)`) instead of Stage 1 only, and update the SSR check on `NpcEncounterModal` to verify the new VN encounter markup (`data-vn-scene` / speaker nameplate / portrait / intro lines / step indicator) while preserving ALL 16 case-bank, shuffling, `evaluateAnswer`, concurrent RPC, replay-guard, global quest, and migration assertions.
2. **Add Dedicated Phase 4.9 Regression Suite (`scripts/testPhase49.js`):**
   - Verify `isNpcAvailable` returns locked (`"Unlocks after Stage 3"`) after 0, 1, or 2 cleared stages, and unlocks immediately once Stages 1–3 are cleared (including legacy `lesson_001` IDs) when the zone is unlocked.
   - Verify `buildNpcVnScene` produces multi-speaker intro beats (NPC + Pilly), decision prompt, and dynamic correct/incorrect debrief beats for all 4 NPCs (`npc_storage_assistant`, `npc_shelving_nurse`, `npc_counter_pharmacist`, `npc_booth_patient`), never referencing `icon-energy.png`.
   - Verify SSR render (`renderToStaticMarkup`) of:
     - `<VNDialogueBox />` with multi-speaker portrait, custom nameplate, VN choices (`role="radiogroup"` / `role="radio"`), and `<UserRound />` fallback when `portraitSrc` is `null`.
     - `<PillyDialogueBox />` still preserves all Phase 4.5/4.6 markup & attributes.
     - `<PharmacyMap />` across all 3 NPC states: **locked** (`disabled`, `"Unlocks after Stage 3"`), **unlocked/active** (`pharmacy-npc-node active`, clickable), and **completed** (`pharmacy-npc-node completed`, `"Assisted"`).
     - `<NpcEncounterModal />` in VN mode for an unlocked zone (Alex portrait + VN intro dialogue + Pilly cue structure) and locked zone fallback.
   - Static CSS checks on `PharmacyMap.css` and `VNDialogueBox.css` for `100dvh`, `safe-area-inset-bottom`, `prefers-reduced-motion`, and mobile inline `grid-column: 1 / -1` placement.
3. **Static Lint, All Regression Suites & Production Build:**
   - Run `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testCelebrationEffects.js` → **0 errors, 0 warnings**.
   - Run **all** regression scripts (`testPhase1` through `testPhase49` + `testCelebrationEffects`) → all must exit 0.
   - Run `npm run build` → must exit 0.
4. **Handoff Log:**
   - Append a `## Phase 4.9 Execution Log` section at the bottom of `docs/thesis-plan/CURRENT_TASK.md` with files changed, exact verification output, and a desktop + mobile (`320px`, `375px`, `768px`, `1440px`) manual browser checklist.

## Phase 4.9 Execution Log

Implemented on `feat/thesis-final-product`. No Phase 5 features, npm packages, SQL migrations, audio files, scoring changes, or persistence-service changes were introduced. Existing workspace changes were preserved; no commit was made.

### Files created

- `src/components/VNDialogue/VNDialogueBox.jsx` and `.css`: shared multi-speaker VN engine with existing Pilly selectors/data attribute, typewriter/reveal/advance behavior, named speaker portraits and fallback avatars, accent swapping, styled radio choices, clinical artifact slot, custom footer, scene Escape/Tab handling, portal rendering, and safe-area flex staging with scrollable context. Existing motion preferences and native input/button keyboard behavior are retained.
- `scripts/testPhase49.js`: Stage-3 gating including legacy IDs, all 16 cases' speaker scripts/debrief rationale, shared VN/Pilly SSR, choice and fallback-avatar markup, seven-stop map states/segments, all four mode artifacts, retry-save rendering, and cleanup guard assertions.

### Files modified

- `src/components/PillyDialogue/PillyDialogueBox.jsx`: thin backward-compatible wrapper mapping Pilly name/role/portrait metadata into the shared engine. Existing Pilly CSS remains available without changes.
- `src/data/npcCases.js`: added tailored `pillyCue` and correct/incorrect NPC/Pilly reaction metadata to all four NPCs. All existing questions, reward amounts, clinical answers/rationales, sources, and audio IDs remain intact.
- `src/services/npcService.js`: Stage 1–3 availability with required stage, prerequisite/next level IDs and status/reason fields; pure `buildNpcVnScene` for briefing, decision prompt, and dynamic clinical debrief. Case lookup, non-mutating shuffle and retry exclusion remain intact.
- `src/data/pharmacyZones.js`: six curriculum node coordinates retained, with the NPC inserted declaratively after index 2 at the central upper-wave checkpoint; `unlockAfterLevelIndex: 3` and `pathInsertAfterIndex: 2` for every zone.
- `src/components/PharmacyMap/PharmacyMap.jsx` and `.css`: seven-stop path with six segments, disabled locked checkpoint, active pulse/portrait/reward state, completed replay badge, true DOM order between Stage 3 and Stage 4, shifted mobile grid rows, centered full-row NPC checkpoint, reduced top padding, and bounded connectors. Stage 3 lights the incoming segment; NPC assistance OR a cleared Stage 4 lights the outgoing segment, per the specified segment formula. The NPC adds no curriculum stars and does not alter 24/24 mastery math.
- `src/components/PharmacyMap/NpcEncounterModal.jsx` and `.css`: three-act scene player (Briefing → Decision → Debrief), context-specific choices/form/Rx/audio artifacts, verified-answer/source debrief, no-heart-loss retry, saving/error/retry states, and reward-dependent Stage 4 return. Existing submission/reward guards, `evaluateAnswer`, telemetry, feedback audio, `completeNpcEncounter`, stopSpeech, overflow restoration, and focus restoration are preserved.
- `src/pages/Learn/Learn.jsx`: zone-accent handoff and deferred Stage 4 focus/navigation after successful debrief closes. NPC selection remains part of the modal isolation guard.
- `scripts/testPhase2.js`: intentional seven-stop segment/disabled-button assertions plus locked NPC label checks; retains backdrop, node bounds, quest and locked-zone regression checks.
- `scripts/testPhase3.js`: prerequisites now include all three stages; SSR expects the shared VN scene, Alex nameplate, greeting, and three acts. Existing case banks, randomization, audio file availability, scoring, concurrent reward RPC, replay, quest, migration and non-bypass assertions remain intact.
- `docs/thesis-plan/CURRENT_TASK.md`: this execution log.

### Exact verification results

`npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testCelebrationEffects.js` exited **0**, with **0 errors and 0 warnings** (no diagnostics).

All nine regression scripts exited **0**:

```text
Phase 1 regression assertions passed (demo persistence and mocked cloud transport).
Phase 2 component-render checks passed for all 4 zones.
Phase 3 NPC pools, rendering, randomization, rewards, replay, and mastery regression checks passed.
Phase 4 search, cosmetics, cloud failure/concurrency, analytics, reset, and Profile matrix checks passed.
Phase 4.5 dialogue, selectors, spotlight fallback, narrative isolation/mastery, persistence/reload/reset, cloud compatibility, and migration checks passed.
Phase 4.6 guide normalization, compatibility, concurrency/reload/reset, cloud fallback, all hub/mode selectors, rendering, pause guards, animations, and migration checks passed.
Phase 4.8 duration/pace, triggered quests, Pilly moods, count-up SSR, completion rendering, zero-heart/mastery gates, award invariants, and responsive CSS checks passed.
Phase 4.9 Stage-3 gating, multi-speaker scripts, shared VN/Pilly markup, seven-stop map states, all decision artifacts, save retry, and cleanup guards passed.
Celebration tier palettes/cues, mute, SSR/reduced motion, autoplay rejection, and audio/canvas cleanup checks passed.
```

Final `npm run build` exited **0**:

```text
vite v8.0.16 building client environment for production...
transforming...✓ 2014 modules transformed.
dist/assets/index-f_MpJFu2.css  222.94 kB │ gzip: 36.44 kB
dist/assets/index-DPz2NbEY.js  2,424.51 kB │ gzip: 347.48 kB
✓ built in 1.53s
```

Zero compilation/import errors. The existing Vite advisory for minified chunks larger than 500 kB remains. Existing portrait, NPC, desktop/mobile zone assets and static pronunciation audio remain available.

### Manual desktop/mobile browser checklist (pending live verification)

- [ ] At **320px, 375px, 768px and 1440px**, inspect all four zones: path order is Stage 1 → 2 → 3 → NPC → 4 → 5 → Unit Mastery. Confirm no node/label/portrait collisions, horizontal overflow, or connectors crossing NPC badges; portrait mobile backdrops still fill the corridor.
- [ ] With 0, 1 or 2 cleared stages, verify the NPC is disabled and labelled Unlocks after Stage 3. Clear Stage 3 and verify the active checkpoint/pulse/incoming path. Check Zone Locked previews remain disabled even for historically completed NPCs.
- [ ] Alex: read the NPC greeting/scenario and Pilly tip, skip/advance the briefing, select a shuffled Tall Man choice, confirm, and read the verified-name/rationale debrief.
- [ ] Sam: inspect the medication handoff context, enter the exact Tall Man segment via QuestionRenderer, and submit with button/Enter. Confirm capitalization scoring remains exact and dialogue shortcuts do not steal input.
- [ ] Jordan: inspect the signed simulated Rx card, select a shelf label in the VN choices, and verify the prescription. Taylor: play/replay the archived MP3, then confirm the spoken name; closing/submitting stops playback.
- [ ] Correct answer: verify atomic first-assist diamonds/XP, `completed_npcs`, NPC quest progress and refreshed replay badge. Close the debrief and confirm focus/scroll moves to Stage 4. Replay correctly and verify zero duplicate reward, unchanged hearts and no new curriculum stars.
- [ ] Wrong answer: verify calm NPC warning, supportive Pilly rationale, verified answer/source and No hearts lost; Try Another Case must exclude the prior question and reset the entire scene.
- [ ] Mock a cloud save failure: verify the error and Retry Saving Reward remain accessible, Continue stays disabled until reward confirmation, retry does not resubmit analytics, and concurrent clicks cannot duplicate RPC rewards. Existing serialized server/local persistence remains authoritative.
- [ ] Verify portrait swaps/fallback avatars, nameplate accent changes, click-to-reveal/advance, reduced-motion behavior, keyboard Tab containment, Escape close, focus return, body-scroll restoration, and bottom safe-area footer access. Long Rx/rationale content should scroll above the persistent VN/footer controls.
- [ ] Re-run Learn onboarding, hub/mode guides, zone briefings, zero-heart remediation, and the independent 24/24 Platinum gate; confirm no NPC/guide overlap or mastery bypass.

Automated checks cover pure scene/gating behavior, SSR for every act/artifact, existing atomic transport regressions, assets and build compatibility. Live viewport fit, focus choreography, audio playback, and interaction checks above remain pending.
