# CURRENT TASK — Phase 4.12: VN Dialogue Polish, Script Tightening & Dialogue Log

**Scope:** Implement **Phase 4.12 ONLY** from `docs/thesis-plan/ROADMAP.md` on `feat/thesis-final-product`.
**Do NOT implement** Phase 5 (Auth enforcement / Admin console), do **NOT** install new npm packages, do **NOT** add SQL migrations, and do **NOT** modify progression/mastery/NPC-gating/scoring/persistence business logic.

---

## Core Objectives
1. **Replace Plain Text Header & Reward Dump with Styled Visual Chips (`NpcEncounterModal.jsx` & `.css`):**
   - Remove the plain text `1. Briefing  2. Decision  3. Debrief` step bar and the unstyled left-aligned reward text dump (`Correct — medication verified / Verified answer / NPC Assisted! / +30 · +20 XP`).
   - Replace them with a sleek compact scene header chip (subtle 3-dot progress indicator + station/checkpoint pill) and, in Debrief, a polished **Clinical Debrief & Reward Banner** featuring:
     - Green (verified) or Amber (needs review) status badge with icon (`CheckCircle2` / `AlertTriangle`).
     - Highlighted **Tall Man Drug Verification Pill** (`<TallManText name={evaluation.correctAnswer} />`, e.g., `traMADol`).
     - Compact **`FDA / ISMP` source chip** (`<ExternalLink size={12} /> FDA / ISMP`).
     - Tactile **`+30 💎`** and **`+20 XP`** reward pills (with subtle celebratory pop-in / glow when first-assist rewards are awarded, or a clean `"Practice Replay"` pill when already claimed).
     - Concise clinical rationale block (`evaluation.explanation`) displayed neatly inside the debrief card so every FDA/ISMP safety fact stays visible without bloating Pilly's spoken VN line.
2. **Tighten Pilly & NPC Dialogue Beats (`<= 120` Characters, Zero Raw Stat Narration):**
   - Trim Pilly and NPC spoken beats across `src/services/npcService.js`, `src/data/npcCases.js`, and `src/data/pillyScripts.js` to **1–2 crisp, conversational sentences max per beat (`<= 120` chars per spoken line)**.
   - **Remove raw reward-number narration** from Pilly (`"First assist earned +30 diamonds and +20 XP."` must be removed — the visual reward pills handle the numbers while Pilly delivers warm, concise mentorship feedback).
3. **Add a Visual Novel `Log` Button & `DialogueLogDrawer` (`VNDialogueBox.jsx` + `DialogueLogDrawer.jsx`):**
   - Add a sleek **`Log` button** (`<ScrollText size={14} /> Log`) to the VN dialogue box header controls (available across both `<PillyDialogueBox />` tutorials/briefings and `<NpcEncounterModal />` scenes).
   - Clicking `Log` opens a clean, scrollable transcript overlay showing the chronological history of the current scene (32px circular portrait thumbnail, speaker name/role tag, spoken text, plus a distinct `"Your Decision"` chip showing what the player selected during NPC encounters).

---

## File-by-File Technical Specification

### 1. Reusable Visual Novel Transcript Drawer & Shared `VNDialogueBox` Integration
**Files:**
- `src/components/VNDialogue/DialogueLogDrawer.jsx` *(Create New)*
- `src/components/VNDialogue/VNDialogueBox.jsx` *(Edit)*
- `src/components/VNDialogue/VNDialogueBox.css` *(Edit)*

#### `DialogueLogDrawer.jsx`:
Create a focused, accessible transcript modal/drawer (`role="dialog" aria-modal="true" aria-label="Dialogue Log"`):
- Props: `({ isOpen, entries = [], title = "Dialogue Log", onClose })`
- Returns `null` when `!isOpen`.
- Renders at `z-index: 9040` (above `.vn-scene-overlay` `9020` and `.pilly-dialogue-box` `9010`) with a dimmed click-outside backdrop and a sleek centered/bottom-anchored scrollable card (`max-width: 560px`, `max-height: min(74dvh, 520px)`):
  - **Header:** `<ScrollText size={16} />` + title + count pill (`{entries.length} lines`) + close `<X />` button.
  - **Scrollable Transcript List (`.vn-log-list`):**
    - Maps `entries` chronologically:
      - **Standard Dialogue Entry (`kind !== "choice"`):** Compact `34px × 34px` circular portrait thumbnail (`entry.portraitSrc` image or `<UserRound size={18} />` fallback tinted with `entry.accentColor`), speaker name + subtle role tag, and spoken line text (`entry.text`).
      - **Player Decision Entry (`kind === "choice"`):** Distinct accented row (`className="vn-log-entry is-choice"`) with a subtle intern/check badge (`"Your Decision"`), the selected medication rendered via `<TallManText name={entry.text} />`, and a compact `Verified` / `Review` pill when `entry.isCorrect` is defined.
    - Empty state fallback (`"No dialogue recorded yet."`).
- Keyboard & focus handling:
  - Pressing `Escape` while the drawer is open closes **only** the log drawer (stop propagation / handle before the parent VN scene's `Escape` listener!).
  - Auto-scrolls the list to the latest entry on open and focuses the close button.

#### `VNDialogueBox.jsx` & `VNDialogueBox.css`:
1. Add optional props to `VNDialogueBox`:
   - `transcript = null` *(optional array of prior chronological entries from multi-stage scenes like `NpcEncounterModal`)*
   - `showLogButton = true` *(renders the `Log` button by default in both tutorial/Pilly mode and scene mode)*
2. **Automatic Transcript Assembly (Pure Helper Exported for Testing):**
   - Export `buildDialogueTranscript(priorEntries = [], currentLines = [], currentLineIndex = 0)`:
     - Converts `currentLines.slice(0, Math.max(0, currentLineIndex + 1))` into normalized transcript entries (`{ speakerName, speakerRole, portraitSrc, expression, accentColor, text, kind: "dialogue" }`), resolving Pilly's portrait via `getPillyAsset(expression)` when `speakerName === "Pilly"` and `portraitSrc` isn't explicitly set.
     - Appends them cleanly after `priorEntries` while deduplicating consecutive identical `{ speakerName, text, kind }` entries so clicking `Log` at any beat during a tutorial, zone briefing, or multi-act NPC scene shows an accurate, chronological transcript with zero duplicates!
3. **Header `Log` Button Placement:**
   - Inside `.pilly-dialogue-box` (top-right corner opposite `.pilly-nameplate`, using a clean `.vn-header-controls` slot), render:
     ```jsx
     {showLogButton && transcriptEntries.length > 0 && (
       <button
         type="button"
         className="vn-log-button"
         onClick={() => setIsLogOpen(true)}
         aria-label="Open dialogue log"
         aria-expanded={isLogOpen}
       >
         <ScrollText size={13} />
         <span>Log</span>
       </button>
     )}
     ```
   - While `isLogOpen` is true:
     - Pause the typewriter timer and global `Enter`/`Space` advance shortcuts.
     - Pressing `Escape` closes the `DialogueLogDrawer` cleanly and returns focus to `.vn-log-button` (never dismissing the parent `NpcEncounterModal` or skipping Pilly's tutorial!).
   - Keep **100% backward compatibility** for `<PillyDialogueBox />` (`data-pilly-dialogue`, `.pilly-dialogue-box`, `.pilly-nameplate`, `.pilly-portrait`, `.pilly-next-button`, `.pilly-skip-button`, `.pilly-action-prompt`).
4. **Styling (`VNDialogueBox.css`):**
   - Style `.vn-log-button` as a crisp top-right pill (`position: absolute; top: 0.5rem; right: 0.75rem; min-height: 28px; padding: 0.2rem 0.55rem; border-radius: 999px; border: 1px solid var(--border-color); background: color-mix(in srgb, var(--bg-page) 90%, transparent); color: var(--text-muted); font-size: 0.7rem; font-weight: 800;`), brightening on hover/focus (`border-color: var(--vn-speaker-accent); color: var(--text-white);`).
   - Add clean `.vn-log-overlay`, `.vn-log-drawer`, `.vn-log-list`, `.vn-log-entry`, `.vn-log-entry.is-choice`, and `.vn-log-thumb` styles with thin emerald scrollbars, mobile `<= 768px` responsive padding + `env(safe-area-inset-bottom, 0px)`, and `@media (prefers-reduced-motion: reduce)` support.

---

### 2. Styled Visual Clinical Debrief & Reward Banner (Remove Plain Text Dump)
**Files:**
- `src/components/PharmacyMap/NpcEncounterModal.jsx` *(Edit)*
- `src/components/PharmacyMap/NpcEncounterModal.css` *(Edit)*

1. **Replace Plain Text `1. Briefing  2. Decision  3. Debrief` Bar:**
   - Remove `<ol className="npc-encounter-steps">` completely!
   - Replace it with a sleek compact `.npc-scene-status-bar` containing:
     - Left: compact checkpoint badge pill (`{npcPin.checkpointLabel || npcPin.challengeMode}` · `{npcPin.sceneTitle}`)
     - Right: minimalist 3-dot visual phase indicator (`aria-label="Encounter progress: Briefing / Decision / Debrief"`) with active/completed accent dots (zero cluttered numbered text list!).
   - In Act 1 (`intro`), show a compact reward preview chip (`+30 💎 · +20 XP` or `Practice Replay`) right alongside the status bar rather than an unstyled grey paragraph.
2. **Build the Styled Clinical Debrief & Reward Banner (Act 3 — `stage === "debrief"`):**
   - Replace the plain unstyled `.npc-feedback` and `.npc-reward-summary` paragraphs with a unified, visually balanced **`.npc-debrief-card`** (`role="status"`):
     - **Top Row (`.npc-debrief-header`):**
       - Status pill: green `.npc-status-pill.is-correct` (`<CheckCircle2 size={15} /> Medication Verified`) OR amber `.npc-status-pill.is-review` (`<AlertTriangle size={15} /> Double-Check Needed`).
       - Compact **`FDA / ISMP`** source chip (`<a className="npc-source-chip" href={activeQuestion.sourceUrl} target="_blank" rel="noreferrer"><ExternalLink size={12} /><span>FDA / ISMP</span></a>`).
     - **Verification & Rewards Row (`.npc-debrief-chips`):**
       - Highlighted **Tall Man Drug Verification Pill** (`.npc-drug-pill`): label `"Verified"` + `<TallManText name={evaluation.correctAnswer} />` in crisp high-contrast badge styling.
       - **Tactile Reward Pills** (when `evaluation.isCorrect && reward`):
         - If `!reward.alreadyCompleted`: animated glowing chips `<span className="npc-reward-chip is-gems"><Gem size={13} /> +{reward.diamondsAwarded}</span>` and `<span className="npc-reward-chip is-xp"><Sparkles size={13} /> +{reward.xpAwarded} XP</span>` (with subtle `npcChipPop` entrance animation respecting `prefers-reduced-motion`!).
         - If `reward.alreadyCompleted`: clean `<span className="npc-reward-chip is-replay">Practice Replay · Claimed</span>`.
       - When `!evaluation.isCorrect`: compact `<span className="npc-no-hearts-chip">No hearts lost</span>` pill.
     - **Clinical Takeaway Row (`.npc-clinical-note`):**
       - Renders `{evaluation.explanation}` in a compact, clean readable callout below the chips so every clinical safety fact remains immediately scannable while keeping Pilly's spoken VN dialogue punchy!
     - Keep `saving` status (`Saving encounter reward…`) and `saveError` + `"Retry Saving Reward"` button cleanly styled inside the debrief card when active.
3. **Maintain Full Chronological Scene Transcript in `NpcEncounterModal`:**
   - Maintain a `sceneTranscript` state (reset cleanly on `tryAnotherCase()`):
     - When advancing from `intro` → `decision` (via completion or `Skip`), record all `scene.introLines` into `sceneTranscript`.
     - When submitting in `decision` → `debrief`, append `scene.decisionLine[0]` AND the player's chosen decision entry (`{ kind: "choice", speakerName: "You", speakerRole: "Pharmacy Intern", text: selectedAnswer, isCorrect: result.isCorrect }`) into `sceneTranscript`.
     - Pass `transcript={sceneTranscript}` to `<VNDialogueBox />` so opening `Log` during Decision or Debrief lets the learner review the entire conversation + their chosen medication!
4. **Preserve All Existing Safety/Persistence Guards:**
   - Keep `submittedRef`, `rewardPendingRef`, `completeNpcEncounter`, `recordAnswerAnalytics`, `stopSpeech()`, `previousOverflow`, `previousFocus`, `excludeQuestionId`, and `Continue to Stage 3 / Stage 5 / Unit Mastery` button logic 100% intact.

---

### 3. Tighten Pilly & NPC Dialogue Scripts (`<= 120` Chars Per Beat, Zero Raw Stat Narration)
**Files:**
- `src/services/npcService.js` *(Edit)*
- `src/data/npcCases.js` *(Edit)*
- `src/data/pillyScripts.js` *(Edit)*

#### `src/services/npcService.js`:
- Refactor `buildNpcVnScene` debrief lines so **Pilly NEVER narrates raw XP/diamond numbers** and every spoken line stays punchy (`<= 120` chars):
  ```js
  buildDebriefLines: (evaluation) => !evaluation ? [] : [
      npcLine(evaluation.isCorrect ? definition.reactions.npcCorrect : definition.reactions.npcIncorrect),
      pillyLine(
          evaluation.isCorrect
              ? (definition.gatesMastery
                  ? "Sign-off complete! You’re cleared for Unit Mastery."
                  : definition.reactions.pillyCorrect)
              : definition.reactions.pillyIncorrect,
          evaluation.isCorrect ? "happy" : "warning"
      )
  ]
  ```
  *(Note: `buildDebriefLines(evaluation, reward)` keeps the 2nd parameter optional/accepted for signature compatibility, while intentionally NOT appending `+X diamonds and +Y XP` text — visual reward pills handle the numbers!)*

#### `src/data/npcCases.js`:
- Tighten every spoken VN string (`introDialogue`, `pillyCue`, `reactions.npcCorrect`, `reactions.npcIncorrect`, `reactions.pillyCorrect`, `reactions.pillyIncorrect`, and `question.scenario` where over 120 chars) so **every single spoken VN beat across all 12 checkpoints and 24 cases is `<= 120` characters** (1–2 crisp conversational sentences max!).
- Preserve all 12 distinct checkpoint narratives (no duplicates across Checkpoints A/B/C within any zone!), all 24 curated `lasaData.json` pairs, all `choices`, `orderContext`, `rxOrder`, `audioDrugId`, `correctAnswer`, and full clinical `explanation` rationales intact!

#### `src/data/pillyScripts.js`:
- Audit and tighten any line in `ONBOARDING_STEPS`, `ZONE_NARRATIVE_BEATS`, `MILESTONE_NARRATIVE_BEATS`, and `CONTEXTUAL_GUIDES` that exceeds `120` characters to `<= 120` characters while keeping every beat count (`2–3` lines per zone narrative beat for `testPhase45.js`), every `expression`, and every clinical/game instruction intact (e.g., `24/24`, `96/96`, `+1 Heart`, `50 FDA/ISMP`, `TALLman`).

---

## Verification Checklist (Must Pass Before Finishing Phase 4.12)

1. **Update Existing Phase 3 & Phase 4.9 Tests Cleanly (Intentional Phase 4.12 Improvements Only):**
   - **`scripts/testPhase3.js`:** Update line 168 (which previously counted the 3 `<li>` elements of the removed plain-text step list) to verify the new `.npc-scene-status-bar` / checkpoint indicator instead, keeping all 12 pools, 24 cases, audio files, scoring, RPC, and mastery assertions untouched.
   - **`scripts/testPhase49.js`:** Update lines 46–47 & 94 (which previously checked `1. Briefing / 2. Decision / 3. Debrief` and the old 300-char concatenated `debrief[1].text`) to verify:
     - Pilly's debrief line is concise (`<= 120` chars) and contains NO raw `+diamonds` / `+XP` narration.
     - `NpcEncounterModal` in `debrief` renders the styled `.npc-debrief-card` containing `evaluation.correctAnswer`, `evaluation.explanation`, `FDA / ISMP`, and tactile reward chips (`+35`, `+20 XP`).
     - `NpcEncounterModal` in `intro` renders `data-vn-scene`, `pilly-nameplate`, `.vn-log-button`, and the checkpoint's `introDialogue`.
2. **Add Dedicated Phase 4.12 Regression Suite (`scripts/testPhase412.js`):**
   - **Line-Length & Zero-Stat-Narration Audit:**
     - Assert EVERY spoken VN line across all 12 checkpoints in `NPC_CASES` (`introDialogue`, `pillyCue`, all 4 `reactions`, all 24 `question.scenario` & `question.prompt`), all `buildNpcVnScene().buildDebriefLines(...)` outputs, AND all lines in `src/data/pillyScripts.js` (`ONBOARDING_STEPS`, `ZONE_NARRATIVE_BEATS`, `MILESTONE_NARRATIVE_BEATS`, `CONTEXTUAL_GUIDES`) is **non-empty and `<= 120` characters**.
     - Assert `buildNpcVnScene().buildDebriefLines(eval, { diamondsAwarded: 30, xpAwarded: 20 })` NEVER contains `"diamonds"`, `"XP"`, `"+30"`, or `"+20"`.
   - **Transcript Builder & `DialogueLogDrawer` Checks:**
     - Test `buildDialogueTranscript(priorEntries, currentLines, currentLineIndex)` for chronological ordering, player choice entries (`kind: "choice"`), Pilly portrait resolution, and consecutive deduplication.
     - SSR render `<DialogueLogDrawer isOpen entries={[...]} />` and verify speaker names, portrait thumbnail + `<UserRound />` fallback, `"Your Decision"` choice entry with Tall Man rendering, and `role="dialog"`.
     - SSR render `<VNDialogueBox />` and `<PillyDialogueBox />` verifying `.vn-log-button` (`Log`) is rendered alongside existing Pilly attributes (`data-pilly-dialogue`, `.pilly-nameplate`, `.pilly-next-button`).
   - **Styled Clinical Debrief Card SSR Checks:**
     - SSR render `<NpcEncounterModal />` in `debrief` (both correct with first-assist reward, correct with replay, and incorrect) verifying `.npc-debrief-card`, `.npc-status-pill`, `.npc-drug-pill`, `.npc-source-chip`, `.npc-reward-chip` (`+30`, `+20 XP` or `Practice Replay`), `.npc-no-hearts-chip`, `.npc-clinical-note`, and absence of the old `<ol class="npc-encounter-steps">`.
   - Static CSS checks on `VNDialogueBox.css` and `NpcEncounterModal.css` for `.vn-log-drawer`, `.npc-debrief-card`, `.npc-reward-chip`, `safe-area-inset-bottom`, and `prefers-reduced-motion`.
3. **Static Lint, All Regression Suites & Production Build:**
   - Run `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testPhase411.js scripts/testPhase412.js scripts/testCelebrationEffects.js` → **0 errors, 0 warnings**.
   - Run **all 12 regression scripts** (`testPhase1` through `testPhase412` + `testCelebrationEffects`) → all exit 0.
   - Run `npm run build` → exit 0.
4. **Handoff Log:**
   - Append a `## Phase 4.12 Execution Log` section at the bottom of `docs/thesis-plan/CURRENT_TASK.md` summarizing modified files, exact verification output, and a desktop/mobile browser checklist.

## Phase 4.12 Execution Log

Implemented on `feat/thesis-final-product` on December 3, 2026. Existing uncommitted Phase 4.9–4.11 workspace changes were retained.

### Files created

- `src/components/VNDialogue/DialogueLogDrawer.jsx`: accessible chronological transcript drawer, portrait/fallback thumbnails, Tall Man player decisions, verified/review labels, latest-entry scrolling, focus trap, capture-phase Escape handling, outside-click close, and focus restoration. Uses the existing tutorial interaction boundary so contextual/onboarding guides remain mounted while reading the log.
- `scripts/testPhase412.js`: 442 spoken-beat audits across 12 checkpoints and 24 cases; zero reward-stat narration; transcript ordering/deduplication and explicit-null portrait handling; drawer/VN/Pilly SSR; correct/replay/incorrect/saving/failure debrief SSR; CSS and interaction/cleanup guard assertions.

### Files modified

- `src/components/VNDialogue/VNDialogueBox.jsx`: exported `buildDialogueTranscript`, optional `transcript` / `showLogButton`, top-right Log control, paused typing and advance/skip while history is open, and Log-button focus return. Existing Pilly selectors and props remain compatible.
- `src/components/VNDialogue/VNDialogueBox.css`: responsive history overlay at z-index 9040, header controls, thumbnails, decision rows, thin emerald scrollbars, safe-area spacing, and reduced-motion support.
- `src/components/PharmacyMap/NpcEncounterModal.jsx`: compact three-dot checkpoint header; Clinical Debrief card with status, Tall Man verification, FDA / ISMP source, first-assist/replay reward pills, full clinical rationale, and save/retry states. Records intro, decision prompt, and player choice chronologically; resets history when trying another case.
- `src/components/PharmacyMap/NpcEncounterModal.css`: checkpoint/status/drug/reward/source pills, clinical note, responsive spacing, and reduced-motion-safe reward pop-in.
- `src/services/npcService.js`: concise two-beat debrief without spoken reward totals or concatenated clinical explanations; retains Pre-Mastery sign-off wording. Existing callers may continue supplying the optional reward argument.
- `src/data/npcCases.js`: shortened spoken scenarios and checkpoint cues/reactions; preserves the 12 distinct narratives, 24 medication cases, full explanations, source links, choices, order context, prescriptions, and audio IDs.
- `src/data/pillyScripts.js`: shortened long contextual-guide lines while retaining expressions, step counts, selectors, and gameplay instructions.
- `scripts/testPhase3.js`: replaced only the obsolete ordered-list assertion with status-bar/three-dot checks.
- `scripts/testPhase49.js`: updated deliberate debrief/header expectations for concise dialogue and styled clinical information/rewards; existing gating, artifacts, and cleanup checks retained.
- `docs/thesis-plan/CURRENT_TASK.md`: appended this handoff log.

No packages, SQL migrations, Phase 5 implementation, or progression/mastery/NPC-gating/scoring/persistence changes were introduced by Phase 4.12. Existing submission/reward concurrency guards, analytics, audio playback, retry exclusion, modal cleanup, and Stage 3 / Stage 5 / Unit Mastery continuation logic remain intact.

### Exact verification commands and results

```text
npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testPhase411.js scripts/testPhase412.js scripts/testCelebrationEffects.js
Exit 0; no output (0 errors, 0 warnings).
```

All 12 scripts ran sequentially using `node scripts/<name>` and exited 0. Their exact success output follows (routine mocked-cloud debug output and Vite dependency-optimization notices omitted):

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
Phase 4.11 Learn rail suppression, compact HUD/quest drawer, hub HUD compatibility, slim zone header, NPC medallions, and responsive CSS checks passed.
Phase 4.12 passed: 442 spoken beats audited; 12 checkpoints / 24 cases; zero stat narration; transcript ordering/deduplication; VN/Pilly log compatibility; first-assist/replay/review/save debriefs; keyboard, cleanup, and reduced-motion guards.
Celebration tier palettes/cues, mute, SSR/reduced motion, autoplay rejection, and audio/canvas cleanup checks passed.
```

```text
npm run build
> duoclonego@0.0.0 build
> vite build
vite v8.0.16 building client environment for production...
✓ 2015 modules transformed.
dist/assets/index-DNPSO2nz.css      233.99 kB │ gzip: 38.38 kB
dist/assets/index-BOjuqE4P.js     2,439.88 kB │ gzip: 351.87 kB
✓ built in 1.14s
Exit 0; zero compilation/import errors. All four mobile and desktop zone assets were bundled.
```

Vite retains its existing advisory: `(!) Some chunks are larger than 500 kB after minification.` No dependencies or build-warning thresholds were changed.

### Desktop/mobile visual checklist (manual browser verification pending)

- [ ] Desktop: open Log during Pilly onboarding and a contextual guide. Confirm typing pauses, Tab stays in the drawer, outside clicks close it, and Escape closes only the log, returns focus to Log, and leaves the current guide/scene beat intact.
- [ ] Desktop: visit A/B/C checkpoints across all four zones. Confirm the checkpoint pill/three dots replace the old numbered list; verify all four challenge artifacts and audio replay controls remain usable.
- [ ] NPC history: finish or skip Briefing, choose an answer, then open Log in Debrief. Confirm intro → prompt → Your Decision → reached debrief beats, correct/review labels, portrait fallbacks, and no duplicated consecutive entries. Try Another Case must start a fresh log with a different case.
- [ ] Correct first assist: verify Tall Man drug pill, full rationale, working FDA / ISMP link, Diamond/XP chips, save status, and Stage 3 / Stage 5 / Unit Mastery continuation. Replay must show Practice Replay · Claimed without another award.
- [ ] Incorrect / save failure: confirm amber status and No hearts lost, full explanation, retry/return actions, and Retry Saving Reward without bypassing save completion.
- [ ] Mobile 320 / 375 / 430 / 768px, portrait and short landscape: confirm Log/nameplate spacing, bottom safe area, scrollable transcript and clinical panel, readable wrapped pills, reachable close/continue controls, and no horizontal overflow.
- [ ] Reduced motion: confirm reward chips and log entrance do not animate; dialogue reveals immediately. Recheck 24/24 Platinum and Checkpoint C mastery restrictions remain unchanged.

