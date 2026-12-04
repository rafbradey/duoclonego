# CURRENT TASK — Phase 4.17: Dual-Speaker VN Stage, Inline Tall Man Builder, NPC Progression Gate & Stage Intros

**Scope:** Implement **Phase 4.17 ONLY** from `docs/thesis-plan/ROADMAP.md` on `feat/thesis-final-product` *(keeping Phase 5 reserved for Auth Enforcement & Administrator Authoring Console)*.
**Do NOT install** new npm packages, do **NOT** add SQL migrations, and do **NOT** modify Supabase persistence, 24/24 Platinum gating, Checkpoint C Pre-Mastery Sign-Off math, or `/learn` adventure map coordinates.

---

## Asset Status Note (NPC Portraits)
- `src/assets/npcs/npc-pharmacy-assistant.png` (**Alex**, Zone 1 Storage) is present and auto-resolved by `src/config/npcAssets.js`.
- `npc-nurse.png` (**Sam**, Zone 2), `npc-fellow-pharmacist.png` (**Jordan**, Zone 3), and `npc-patient.png` (**Taylor**, Zone 4) hit the image-generator rolling quota (`HTTP 429`, resets in ~4h).
- **Immediate Solution in Phase 4.17:** Build a dedicated **`<NpcPortraitArt />`** component (`src/components/VNDialogue/NpcPortraitArt.jsx`) that renders the PNG whenever `getNpcPortraitAsset(npcId)` returns a URL AND renders bespoke, colorful **cel-shaded hand-drawn SVG bust portraits** (matching Alex's curved bust vignette, espresso outlines, and zone palettes—Sam in sky-blue scrubs + stethoscope, Jordan in white lab coat + glasses + gold Rx pin, Taylor in lavender knit cardigan + folded clinic note) when the PNG is absent. Dropping the generated PNGs into `src/assets/npcs/` later swaps them automatically with zero code changes!

---

## File-by-File Technical Specification

### 1. Fix Inline Tall Man Word Construction & Modernize NPC Decision GUI
**Files:**
- `src/components/QuestionCard/TallManQuestion.jsx` *(Edit)*
- `src/components/QuestionCard/TallManQuestion.css` *(Edit)*
- `src/components/PharmacyMap/NpcEncounterModal.jsx` & `NpcEncounterModal.css` *(Edit)*
- `src/components/VNDialogue/VNDialogueBox.css` *(Edit)*

#### `TallManQuestion.jsx` & `TallManQuestion.css`:
1. **Fix Broken 3-Line Vertical Stacking (Root Cause: missing `.tm-guided-frame` / `.tm-affix` flex rules):**
   - Pass CSS custom property `--tm-seg-len: Math.max(4, expectedSegment.length || 5)` on `.tm-segment-input`.
   - Remove the `<Edit3 />` overlay icon inside `.tm-guided-input-wrapper` (it overlapped short 3–4 letter inputs like `DOP` / `NEPH`).
   - Style `.tm-guided-frame` as a **single seamless inline word**:
     ```css
     .tm-guided-frame {
       display: inline-flex;
       flex-wrap: nowrap;
       align-items: center;
       justify-content: center;
       gap: 0.14rem;
       max-width: 100%;
       padding: 0.55rem 0.9rem;
       border-radius: 14px;
       background: color-mix(in srgb, var(--bg-page) 88%, transparent);
       border: 1.5px solid color-mix(in srgb, var(--color-primary) 34%, var(--border-color));
       box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.25);
     }
     .tm-affix {
       font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
       font-size: clamp(1.1rem, 3.8vw, 1.45rem);
       font-weight: 700;
       color: var(--text-muted);
       letter-spacing: 0.03em;
       white-space: nowrap;
     }
     .tm-guided-input-wrapper {
       display: inline-flex;
       align-items: center;
     }
     .tm-segment-input {
       width: clamp(4.2ch, calc(var(--tm-seg-len, 5) * 1.28ch + 1.1rem), 13ch);
       min-width: 0;
       min-height: 40px;
       padding: 0.25rem 0.5rem;
       text-align: center;
       background: color-mix(in srgb, var(--color-primary) 14%, var(--bg-surface));
       border: 2px solid var(--color-primary);
       border-radius: 10px;
       color: var(--text-white);
       font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
       font-size: clamp(1.1rem, 3.8vw, 1.4rem);
       font-weight: 900;
       letter-spacing: 0.08em;
       text-transform: uppercase;
       box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-primary) 20%, transparent);
     }
     ```
   - Clicking anywhere on `.tm-guided-frame` focuses `inputRef.current` smoothly for instant typing.
   - Keep the live synchronized preview (`.tm-preview-deck`) directly below showing `<TallManText name={liveReconstructed} />` updating on every keystroke (`epiNEPHrine`, `CARBOplatin`, `DOPamine`).
2. **Cohesive Emerald/Teal Glassmorphic Refresh:**
   - Replace the dated `#1c1c1e` / `#2c2c2e` hardcoded colors in `TallManQuestion.css` with theme-aligned emerald/teal glass surfaces (`color-mix(in srgb, var(--bg-surface) 92%, transparent)`, `backdrop-filter: blur(12px)`, crisp emerald borders).
   - Accept an optional `compact = false` prop on `TallManQuestion` (passed as `compact` inside `NpcEncounterModal` via `QuestionRenderer` or direct prop) that hides the redundant `.tm-header` pill when rendered inside an NPC clinical card so the inline word builder + live preview + handoff context fit cleanly without clutter!
3. **Modernize `.vn-clinical-slot` & NPC Decision Cards (`VNDialogueBox.css`, `NpcEncounterModal.css`):**
   - Give `.vn-clinical-slot`, `.npc-order-context > div`, `.npc-rx-order`, `.npc-spoken-order`, and `.vn-choice` cohesive emerald/teal glass surfaces (`background: color-mix(in srgb, var(--bg-surface) 92%, transparent); border: 1px solid color-mix(in srgb, var(--zone-accent, var(--color-primary)) 26%, var(--border-color)); backdrop-filter: blur(14px);`) so every NPC decision card matches our `/learn` and `<HubHero />` visual system.

---

### 2. Fix "Continue to Next Level" Bypassing NPC Checkpoints
**Files:**
- `src/services/npcService.js` *(Edit)*
- `src/components/LessonCompletion/LessonCompletion.jsx` *(Edit)*

#### `src/services/npcService.js`:
Export pure helper `getPendingPostLevelNpcPin(unit, completedLevelId, user)`:
- Normalizes `completedLevelId` (`lesson_` → `level_`).
- Finds its index `normalIdx` in `unit?.normalLevels` (returns `null` if not a normal level, e.g., Practice or Unit Mastery).
- Looks up `zone = getZoneByUnitId(unit.id)` and finds the pin in `getZoneNpcPins(zone)` with `pin.pathInsertAfterIndex === normalIdx` (**Stage 2 → A**, **Stage 4 → B**, **Stage 5 → C Sign-Off**).
- If no pin exists at that boundary, OR `(user?.completed_npcs || []).includes(pin.id)`, returns `null`.
- Builds an effective user snapshot with `completedLevelId` included in `completed_lessons` and checks `isNpcAvailable(pin, unit, effectiveUser, true).available`.
- Returns `pin` when unlocked and not yet assisted, else `null`.

#### `src/components/LessonCompletion/LessonCompletion.jsx`:
1. Compute `pendingNpcPin = !isPractice && currentUnit ? getPendingPostLevelNpcPin(currentUnit, lesson.id, user) : null`.
2. **Primary Footer CTA Priority (`footer.completion-footer-actions`):**
   - **Priority 1 (`user?.hearts === 0 && !isPractice`):** `"RESTORE HEARTS IN PRACTICE HUB"` → `/practice?mode=mistakes` *(unchanged — zero-heart gate preserved!)*.
   - **Priority 2 (`isPractice`):** `"RETURN TO PRACTICE HUB"` → `/practice` *(unchanged!)*.
   - **Priority 3 (`pendingNpcPin`):**
     - Route: **`/learn#npc_${pendingNpcPin.id}`** *(already wired in `Learn.jsx` Phase 4.14 to switch straight to the owning zone and auto-launch `<NpcEncounterModal />` for that checkpoint!)*.
     - Label: **`MEET ${pendingNpcPin.name.split(" (")[0].toUpperCase()} (${pendingNpcPin.gatesMastery ? "SIGN-OFF" : pendingNpcPin.checkpointLabel.toUpperCase()})`** + `<ArrowRight size={18} />`.
   - **Priority 4 (`nextLevelInfo?.isUnlocked`):** `"CONTINUE TO NEXT LEVEL"` → `nextLevelInfo.route`.
   - **Priority 5 (fallback):** `"CONTINUE TO DASHBOARD"` → `/learn`.
3. **Checkpoint Callout Clarity:**
   - When `pendingNpcPin` is present and `!pendingNpcPin.gatesMastery` (Stage 2 → A or Stage 4 → B), show a sleek compact `.completion-npc-checkpoint-note` (`role="status"`): `"NPC Checkpoint Unlocked: ${pendingNpcPin.name} — ${pendingNpcPin.sceneTitle}!"`.
   - When `pendingNpcPin?.gatesMastery` is true (Stage 5 → Checkpoint C), preserve the existing `"Pre-Mastery Sign-Off Ready:"` + `preMasteryPin.name` callout so `testPhase410.js` stays 100% green while the primary button now routes directly to `/learn#npc_${pendingNpcPin.id}`!

---

### 3. Dual-Character VN Stage (Left & Right Portraits + Active Speaker Focus)
**Files:**
- `src/components/VNDialogue/NpcPortraitArt.jsx` *(Create New)*
- `src/components/VNDialogue/VNDialogueBox.jsx` *(Edit)*
- `src/components/VNDialogue/VNDialogueBox.css` *(Edit)*
- `src/components/PharmacyMap/NpcEncounterModal.jsx` *(Edit)*

#### `NpcPortraitArt.jsx`:
- Props: `({ npcId, alt = "", className = "" })`
- Resolves `const src = getNpcPortraitAsset(npcId)`.
- If `src` exists (`npc-pharmacy-assistant.png`, or any future generated PNG placed in `src/assets/npcs/`): renders `<img src={src} alt={alt} className={className} />`.
- Otherwise, renders a bespoke, warm cel-shaded **hand-drawn SVG bust portrait** (`viewBox="0 0 200 200"`, `className={`vn-fallback-portrait ${className}`}`, `role="img" aria-label={alt}`) matching Alex's curved-arc bust framing and espresso outline style for:
  - `npc_shelving_nurse` (**Sam — Nurse**): dark hair in neat bun, warm smile, pastel sky-blue scrubs (`#5aa0d6`), teal/silver stethoscope, ID badge.
  - `npc_counter_pharmacist` (**Jordan — Fellow Pharmacist**): neat glasses, dark wavy hair, white pharmacist coat over slate-navy collar, gold Rx lapel pin.
  - `npc_booth_patient` (**Taylor — Patient**): soft shoulder-length chestnut hair, gentle smile, lavender-periwinkle knit cardigan (`#8d80c8`) over cream top, folded pharmacy note.
  - Generic fallback for unknown IDs: `<UserRound className="vn-fallback-portrait" size={48} />`.

#### `VNDialogueBox.jsx` & `VNDialogueBox.css`:
1. Add optional **`stageCast`** prop:
   ```js
   stageCast = {
     left: { speakerName: "Pilly", speakerRole: "Pharmacy Mentor", accentColor: "var(--color-primary)" },
     right: { speakerName: "Sam", speakerRole: "Nurse", npcId: "npc_shelving_nurse", accentColor: "#488bd6" }
   }
   ```
2. **Dual-Speaker Stage Rendering (when `stageCast` is provided):**
   - Render `.vn-dual-stage` directly above/anchored cleanly onto `.pilly-dialogue-box`:
     - **Left Character Slot (`.vn-cast-slot.slot-left`):** Renders **Pilly** using `getPillyAsset(pillyExpression, equippedCostume)` (remembering the last Pilly expression when Pilly is listening, defaulting to `"neutral"` / `"guide"`!) so the player's equipped Pilly costume from Phase 4.15 is ALWAYS live on the left!
     - **Right Character Slot (`.vn-cast-slot.slot-right`):** Renders the **Zone NPC** using `<NpcPortraitArt npcId={stageCast.right.npcId} alt={stageCast.right.portraitAlt || stageCast.right.speakerName} />`.
   - **Active Speaker Focus:**
     - `isLeftActive = speakerName === stageCast.left.speakerName` (true when Pilly speaks; false when NPC speaks).
     - Active slot gets class `is-speaking` (`opacity: 1; transform: scale(1.04) translateY(-4px); filter: drop-shadow(0 8px 18px color-mix(in srgb, var(--slot-accent) 38%, transparent));`).
     - Listening slot gets class `is-listening` (`opacity: 0.55; transform: scale(0.96); filter: saturate(0.75);`).
     - Align `.pilly-nameplate` smoothly to the active side (`data-speaker-side={isLeftActive ? "left" : "right"}` — left when Pilly speaks, right-aligned or clearly badged when the NPC speaks, keeping `.vn-log-button` unobstructed!).
     - Inside `.pilly-dialogue-box` when `stageCast` is active, omit the duplicate inner `.pilly-portrait` thumbnail (since both full bust portraits are prominently displayed on `.vn-dual-stage` above!) while keeping `.pilly-nameplate`, `.pilly-dialogue-text`, `.vn-log-button`, and `.pilly-dialogue-actions` crisp and spacious.
   - **Mobile (`<= 768px`) Responsiveness:**
     - Both bust slots sit cleanly side-by-side (`justify-content: space-between; padding-inline: 0.5rem;`), sized `width: clamp(78px, 24vw, 108px); height: clamp(78px, 24vw, 108px);` so neither character clips or pushes the dialogue card off-screen on `360px–430px` phones.
   - **100% Backward Compatibility:** When `stageCast` is omitted (tutorials, `<PillyDialogueBox />`, `OnboardingTour`, `ContextualGuide`, locked fallback), `<VNDialogueBox />` renders its exact existing single-portrait layout with zero regressions!
3. **Wire `stageCast` in `NpcEncounterModal.jsx`:**
   - Pass `stageCast={{ left: { speakerName: "Pilly", speakerRole: "Pharmacy Mentor", accentColor: "var(--color-primary)" }, right: { speakerName: npcPin.name.split(" (")[0], speakerRole: npcPin.role, npcId: npcPin.id, portraitAlt: npcPin.name, accentColor: zoneAccent } }}` to `<VNDialogueBox />`!

---

### 4. Brief NPC + Pilly VN Intro Before Every Curriculum Level
**Files:**
- `src/data/stageIntros.js` *(Create New — pure data & scene builder)*
- `src/pages/Lesson/LessonSession.jsx` *(Edit)*

#### `src/data/stageIntros.js`:
Export `buildStageIntroScene({ lesson, unit, zone })`:
- Returns `null` if `!lesson || lesson.isPractice || !zone`.
- Resolves the zone's lead NPC (`npc = zone.npcPin`: Alex, Sam, Jordan, Taylor) and builds a **2–3 beat dual-speaker VN intro** (EVERY line strictly `<= 120` chars!) tailored to the unit's pharmacy station and the specific stage (`Stage 1`–`Stage 5` or `Unit Mastery`):
  - **Stage 1–5 (2 punchy beats):**
    1. **Zone NPC (Right):** Warm, station-grounded intro referencing the stage's title/focus (e.g., Alex for Storage, Sam for Shelving, Jordan for Prescription Counter, Taylor for Counseling Booth).
    2. **Pilly (Left, `"guide"` or `"happy"`):** Encouraging 1-line LASA safety cue matching that stage's challenge focus.
  - **Unit Mastery / Stage 6 (3 punchy beats):**
    1. **Zone NPC (Right):** Congratulates the intern on reaching the station capstone.
    2. **Pilly (Left, `"happy"`):** Reminds them that `0 errors` earns `4-Star Platinum` station clearance.
    3. **Zone NPC (Right):** Quick send-off (`"Take a breath, check every syllable, and show us your mastery!"`).
- Returns `{ stageCast, badgeText: \`${zone.zoneName} · ${isMastery ? "Unit Mastery" : \`Stage ${stageNum}\`}\`, lines }`.

#### `src/pages/Lesson/LessonSession.jsx`:
1. Add `const [introDismissedKey, setIntroDismissedKey] = useState(null);` where `currentLessonKey = lesson?.id || unitId || lessonId || ""`, and `stageIntroActive = Boolean(!loading && lesson && !isPracticeMode && !session?.isCompleted && introScene && introDismissedKey !== currentLessonKey)`.
2. Compute `introScene = useMemo(() => buildStageIntroScene({ lesson, unit: lessonUnit, zone: lessonZone }), [lesson, lessonUnit, lessonZone])`.
3. **Zero Collision with Challenge Mode Guides:**
   - Update `modeGuideActive` to pass `modalOpen: guideModalOpen || stageIntroActive` into `shouldShowGuide(...)` so the first-time challenge-mode `<ContextualGuide />` NEVER overlaps the stage VN intro—it triggers cleanly right after the player finishes or skips the 2-beat intro!
   - Guard `handleCheckAnswer` / answer selection when `stageIntroActive` is true (matching `modeGuideActive`).
4. When `stageIntroActive` is true, render `<VNDialogueBox key={`stage-intro:${currentLessonKey}`} sceneMode stageCast={introScene.stageCast} lines={introScene.lines} badgeText={introScene.badgeText} allowSkip showLogButton onComplete={() => setIntroDismissedKey(currentLessonKey)} onSkip={() => setIntroDismissedKey(currentLessonKey)} onClose={() => setIntroDismissedKey(currentLessonKey)} />`!

---

## Verification Checklist (Must Pass Before Finishing Phase 4.17)

1. **Add Dedicated Phase 4.17 Regression Suite (`scripts/testPhase417.js`):**
   - **Inline Tall Man Builder Checks:**
     - SSR render `<TallManQuestion />` (guided & compact NPC modes) verifying `.tm-guided-frame`, `.tm-affix`, `--tm-seg-len`, live synchronized `<TallManText />` preview, and CSS checks confirming `.tm-guided-frame { display: inline-flex; flex-wrap: nowrap; }` (no 3-line vertical stacking!) and zero legacy `#1c1c1e` hardcoded backgrounds.
   - **Post-Level NPC Progression Gate Checks:**
     - Unit-test `getPendingPostLevelNpcPin` across all 4 zones: Stage 1 → `null`, Stage 2 → Checkpoint A, Stage 3 → `null`, Stage 4 → Checkpoint B, Stage 5 → Checkpoint C, Unit Mastery → `null`, and already-completed NPC → `null`.
     - SSR render `<LessonCompletion />` after Stage 2 (uncompleted A), Stage 4 (uncompleted B), Stage 5 (uncompleted C), Stage 2 (already completed A → normal `"CONTINUE TO NEXT LEVEL"`), and Stage 2 at `0` hearts (still `"RESTORE HEARTS IN PRACTICE HUB"`!). Verify links point to `/learn#npc_<id>` and button text reads `MEET <NPC>`.
   - **Dual-Character VN Stage & Bespoke NPC Portraits Checks:**
     - SSR render `<NpcPortraitArt />` for all 4 NPCs: Alex renders `<img ... npc-pharmacy-assistant>`, while Sam, Jordan, and Taylor render rich `<svg class="vn-fallback-portrait" ...>` busts (never bare icon-only placeholders, never `icon-energy.png`).
     - SSR render `<VNDialogueBox sceneMode stageCast={...} />` verifying `.vn-dual-stage`, `.slot-left` (Pilly with equipped costume support), `.slot-right` (Zone NPC), and `.is-speaking` / `.is-listening` focus toggling when Pilly vs NPC speaks!
   - **Stage VN Intro Checks (`stageIntros.js` & `LessonSession.jsx`):**
     - Verify `buildStageIntroScene` generates valid 2–3 beat dual-speaker intros across all **24 curriculum stages** (all 4 zones × 6 stages), every spoken beat `<= 120` chars, and returns `null` for Practice sessions.
     - Verify `LessonSession.jsx` guards `modeGuideActive` behind `stageIntroActive` so stage intros and contextual guides never collide.
   - **Static CSS Checks:** Verify `.vn-dual-stage`, `.is-speaking`, `.is-listening`, `opacity: 0.55`, `prefers-reduced-motion`, and mobile dual-stage responsiveness.
2. **Static Lint, All Regression Suites & Production Build:**
   - Run `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testPhase411.js scripts/testPhase412.js scripts/testPhase413.js scripts/testPhase414.js scripts/testPhase415.js scripts/testPhase416.js scripts/testPhase417.js scripts/testCelebrationEffects.js` → **0 errors, 0 warnings**.
   - Run **all 17 regression scripts** (`testPhase1` through `testPhase417` + `testCelebrationEffects`) → all exit 0.
   - Run `npm run build` → exit 0.
3. **Handoff Log:**
   - Append a `## Phase 4.17 Execution Log` section at the bottom of `docs/thesis-plan/CURRENT_TASK.md` summarizing modified files, exact verification output, and a desktop/mobile browser checklist.


## Phase 4.17 Execution Log

Implemented on `feat/thesis-final-product` (2026-12-03).

Files created:
- `src/components/VNDialogue/NpcPortraitArt.jsx`: PNG-first portraits; original cel-shaded Sam/Jordan/Taylor SVG busts, checkpoint alias support and unknown-NPC icon fallback.
- `src/data/stageIntros.js`: pure dual-cast scene builder for all 24 stages; two normal-stage beats and three mastery beats, each <=120 characters; no Practice intro.
- `scripts/testPhase417.js`: all-zone post-stage/legacy-ID/prerequisite/replay checks; completion SSR including A/B/C links and zero-heart precedence; inline/compact Tall Man preview; PNG/SVG portraits; dual-speaker focus; all 24 short intros, Practice exclusion and collision guards.

Files modified:
- `src/components/QuestionCard/TallManQuestion.jsx` and `.css`: seamless nowrap affix/input word, segment-length sizing, click-frame focus, existing live TallManText preview, compact header suppression, emerald surfaces and reduced-motion support. Guided Edit3 overlay removed; mastery input/scoring preserved.
- `src/components/QuestionCard/QuestionRenderer.jsx`: forwards optional compact mode to TallManQuestion.
- `src/services/npcService.js`: pure `getPendingPostLevelNpcPin`, using existing availability checks and a non-mutating effective completion projection.
- `src/components/LessonCompletion/LessonCompletion.jsx` and `.css`: pending A/B/C handoff CTA and compact A/B callout; zero-heart remediation, Practice routing, existing C sign-off callout and reward/telemetry guards retained.
- `src/components/VNDialogue/VNDialogueBox.jsx` and `.css`: optional dual stage, equipped Pilly and expression retention, active/listening portrait focus, responsive cast sizes, speaker-side nameplate; legacy single-portrait mode/log behavior retained. Clinical surfaces refreshed.
- `src/components/PharmacyMap/NpcEncounterModal.jsx` and `.css`: passes dual stageCast and compact Tall Man mode; matching handoff/order glass surfaces. Encounter/scoring/reward persistence unchanged.
- `src/pages/Lesson/LessonSession.jsx`: curriculum stage intro with Next/Skip/Escape and dialogue log; answer, developer override and check controls blocked during intro; question stage inert; contextual mode guide waits for intro dismissal and dialog cleanup.
- `scripts/testPhase416.js`: fixed commit-sensitive baseline comparison by removing new coordinate fields from BOTH comparison projections. Exact coordinate checks and every original route/landmark/interaction assertion retained. This allows the already-committed Phase 4.16 workspace to pass without touching map data.
- `docs/thesis-plan/CURRENT_TASK.md`: appended this handoff log; existing task content retained.

Scope verification: no edits to `pharmacyZones.js`, `mapObjectiveService.js`, `PharmacyMap.jsx`, `PharmacyMap.css`, `userService.js`, `lessonService.js`, `lessonEngine.js`, schema, package files or migrations. No new packages or Phase 5 work. Existing ROADMAP edits and PHASE_416_COMPLETE.md were left intact.

Verification commands and exact success output (debug transport chatter omitted):

```text
npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testPhase411.js scripts/testPhase412.js scripts/testPhase413.js scripts/testPhase414.js scripts/testPhase415.js scripts/testPhase416.js scripts/testPhase417.js scripts/testCelebrationEffects.js --max-warnings 0
(no output; exit 0: 0 errors, 0 warnings)

node scripts/testPhase1.js
Phase 1 regression assertions passed (demo persistence and mocked cloud transport).
node scripts/testPhase2.js
Phase 2 component-render checks passed for all 4 zones.
node scripts/testPhase3.js
Phase 3 NPC pools, rendering, randomization, rewards, replay, and mastery regression checks passed.
node scripts/testPhase4.js
Phase 4 search, cosmetics, cloud failure/concurrency, analytics, reset, and Profile matrix checks passed.
node scripts/testPhase45.js
Phase 4.5 dialogue, selectors, spotlight fallback, narrative isolation/mastery, persistence/reload/reset, cloud compatibility, and migration checks passed.
node scripts/testPhase46.js
Phase 4.6 guide normalization, compatibility, concurrency/reload/reset, cloud fallback, all hub/mode selectors, rendering, pause guards, animations, and migration checks passed.
node scripts/testPhase48.js
Phase 4.8 duration/pace, triggered quests, Pilly moods, count-up SSR, completion rendering, zero-heart/mastery gates, award invariants, and responsive CSS checks passed.
node scripts/testPhase49.js
Phase 4.9 Checkpoint gating, multi-speaker scripts, shared VN/Pilly markup, nine-stop map states, all decision artifacts, save retry, and cleanup guards passed.
node scripts/testPhase410.js
Phase 4.10 twelve checkpoints, 24 verified cases, distinct scripts/rewards, staged unlocking, sign-off/mastery replay, portrait aliases, nine-stop map and dynamic debrief/CTA checks passed.
node scripts/testPhase411.js
Phase 4.11 Learn rail suppression, compact HUD/quest drawer, app-wide floating HUD compatibility, slim zone header, NPC medallions, and responsive CSS checks passed.
node scripts/testPhase412.js
Phase 4.12 passed: 442 spoken beats audited; 12 checkpoints / 24 cases; zero stat narration; transcript ordering/deduplication; VN/Pilly log compatibility; first-assist/replay/review/save debriefs; keyboard, cleanup, and reduced-motion guards.
node scripts/testPhase413.js
Phase 4.13 bespoke desktop/mobile routes, 12 observations, objective priorities/replays/clearance, Bezier geometry, responsive floor paths, diegetic stations, onboarding selectors, hotspot isolation, and full-bleed HUD checks passed.
node scripts/testPhase414.js
Phase 4.14 passed: 36 interleaved sidebar stops, star/checkpoint states and live-update guards; app-wide HUD/drawers; four ambient HubHero pages with guide, shop, search and 24-stage analytics anchors preserved; NPC event/hash navigation guards.
node scripts/testPhase415.js
Phase 4.15 leveling boundaries/milestones, balanced rewards/unlimited hearts, demo reload/reset, dual-gate and cloud failure/concurrency safety, Migration 06/03 alignment, four costume assets, border/HUD/shop/profile SSR, live costume updates and level-up baseline guards passed.
node scripts/testPhase416.js
Phase 4.16 exact responsive landmark coordinates, unchanged routes/legacy fields, 12 bounds audits with 4 approved spacing exceptions, four 900×1600 backdrops, SSR variables/fallbacks, live toggle/selection/Escape/modal/close behavior and mobile CSS guards passed.
node scripts/testPhase417.js
Phase 4.17 inline/compact Tall Man, all-zone checkpoint handoffs and remediation precedence, PNG/SVG dual-speaker stage, 24 short stage intros and guide collision guards passed.
node scripts/testCelebrationEffects.js
Celebration tier palettes/cues, mute, SSR/reduced motion, autoplay rejection, and audio/canvas cleanup checks passed.
(All 17 scripts exited 0.)

npm run build
> duoclonego@0.0.0 build
> vite build
vite v8.0.16 building client environment for production...
transforming...✓ 2026 modules transformed.
✓ built in 1.34s
(exit 0; no compilation/import errors)
```

Vite retains the existing advisory: `Some chunks are larger than 500 kB after minification.` No dependency or bundling changes were introduced to suppress it.

Desktop/mobile visual checklist — manual checks still pending (automated SSR/service checks above completed):
- [ ] Desktop: complete Stage 2/4/5 in each zone; A/B/Sign-Off CTA jumps to the correct NPC. Completed checkpoints restore normal next-stage CTA; 0 hearts always points to remediation.
- [ ] Desktop: advance a stage intro and all three encounter acts; verify equipped Pilly on the left, Alex PNG/Sam/Jordan/Taylor SVG on the right, and correct active/listening focus. Verify Log pauses typing and Escape closes only Log before closing the scene.
- [ ] Desktop: normal stages show two short beats, mastery three; Next/Skip/Escape dismiss; first-time mode guide starts afterward, with no answer/override submission during either overlay. Practice opens without a stage intro.
- [ ] Desktop and 360/390/430px mobile: tap the Tall Man word frame, type distinguishing letters, verify one inline word, synchronized TallManText preview, compact NPC header suppression, keyboard submission, and unchanged independent mastery input.
- [ ] Mobile: both portraits remain visible above the dialogue, clinical slot scrolls without horizontal overflow, action buttons stay reachable with the keyboard and safe-area insets, nameplate never collides with Log.
- [ ] Reduced motion: portrait state changes remain readable without motion; existing onboarding/contextual guides retain their single-portrait layout. Confirm MP3 pronunciation and correct/incorrect feedback still play normally.


## NPC Encounter Desktop Viewport Fit Fix

- Updated `src/components/VNDialogue/VNDialogueBox.jsx` with an optional scene class hook and `src/components/PharmacyMap/NpcEncounterModal.jsx` with NPC-only scene/stage classes. Shared onboarding, contextual guides and curriculum intro layouts keep their existing rules.
- Updated `src/components/PharmacyMap/NpcEncounterModal.css`: desktop-only 100dvh shell (12px/20px padding, 10px gaps, hidden outer overflow), full-height flex stage, non-scrolling clinical card (12px/16px padding), compact 10px/14px choices, proportionally shrinking portraits capped at 135px, and compact dialogue (96px minimum, 12px/18px padding). Sam's prompt/input/live preview use tighter spacing. Metadata is now flat inline label/value text with bullet separators; all prescription/order values remain readable without ellipsis. Long clinical text wraps naturally rather than being removed to force one line. Mobile retains clinical scrolling and safe-area behavior.
- Added `scripts/testNpcViewportFit.js`: renders all 24 cases across all four zones/checkpoints, verifies every metadata value survives, checks choices/Tall Man preview/dual cast/CTA and desktop/mobile CSS boundaries. Includes optional read-only browser fixtures (`NPC_VIEWPORT_PREVIEW=1 node scripts/testNpcViewportFit.js`, localhost:5187 `/__npc-fit?case=0` through `23`). Fixture server stopped after the attempted visual check. Gameplay, scoring, rewards, progression, audio and persistence were not changed.
- Verification: `npx eslint src` plus every Phase 1–4.17 regression script, `testCelebrationEffects.js` and `testNpcViewportFit.js`, with `--max-warnings 0`: exit 0, no diagnostics (0 errors, 0 warnings). All 17 existing regression scripts exited 0; `node scripts/testNpcViewportFit.js` exited 0 with: `NPC viewport-fit presentation checks passed: all 24 decision cases retain full clinical metadata, controls, Tall Man preview, dual cast and CTA; desktop-only sizing and mobile fallback verified.`
- `npm run build`: exit 0; `transforming...✓ 2026 modules transformed.` / `✓ built in 1.06s`. Existing >500 kB chunk-size advisory remains. `git diff --check`: exit 0.
- Visual verification limitation: browser inventory reported `The browser access host is unavailable`. Native Firefox fallback was then stopped by Computer Use: `browser URL policy enforcement is not yet supported for the current Windows browser`. No browser interaction continued after that stop. SSR/CSS checks do not prove pixel-level viewport fit; the following visual checks remain pending.
- [ ] At 1366×768 and 1920×1080, inspect all four zones' A/B/C decisions, especially both Jordan cases per checkpoint and Sam's populated Tall Man input/preview. Confirm top card, portraits, VN dialogue, Close and bottom CTA fit without clipping or internal scrolling.
- [ ] At <=768px (360/390/430px), confirm complete metadata, portrait visibility, reachable CTA, safe-area spacing and usable clinical scrolling with the on-screen keyboard.
- [ ] Check intro/debrief, dialogue Log, Escape, MP3 playback and correct/incorrect feedback; confirm shared Pilly onboarding/contextual guides and stage intros retain their prior layout.


## NPC Briefing Scene Card & VN Framing Polish

- `NpcEncounterModal.jsx`: Briefing now fills the upper slot with a glass scene/objective card: zone/checkpoint tag, scene title, existing case scenario, challenge badge, reward pills (or Claimed replay state), and live `Beat N of 3` dots. Case text, rewards, scoring and persistence remain unchanged.
- `VNDialogueBox.jsx`: optional render-function `topSlot` receives the actual dialogue line index and count, so beat progress follows Next/Skip/typewriter behavior without duplicate dialogue state or parent-state synchronization effects. Existing element-based slots and single-portrait Pilly callers remain compatible.
- `NpcEncounterModal.css`: shared centered 680px upper slot with 200ms fade/slide; same top anchor for Briefing/Decision. Desktop framing is bounded to the available viewport and 820px on taller displays. Briefing portraits reach 175px and sit directly above the VN box; Decision retains the compact 135px cap and settles into place. Mobile uses a compact card and modestly larger briefing portraits. Reduced-motion disables the new entrance, beat pulse and portrait-settle effects.
- `scripts/testNpcViewportFit.js`: extended coverage to all 24 briefing scenarios at each of three dialogue beats, exactly one current beat dot, read-dot counts, claimed replay rewards, and absence of decision choices during Briefing. Original 24-case decision metadata/input/CTA checks remain.
- Verification: full ESLint command over `src`, all Phase 1–4.17 scripts, celebration effects and viewport-fit tests with `--max-warnings 0`: exit 0, no output (0 errors, 0 warnings). All 17 existing regression scripts exited 0. Added checks passed with exact output: `NPC briefing checks passed: all 24 scenarios, three live dialogue beats, reward/replay stakes, shared card anchor, responsive framing and reduced-motion guards.` The existing 24-case viewport-fit presentation checks also passed. After the final CSS framing adjustment, re-ran `node scripts/testNpcViewportFit.js` and `npm run build`: both exit 0; `transforming...✓ 2026 modules transformed.` / `✓ built in 744ms`. Existing >500 kB chunk advisory remains.
- Manual visual checklist (pending; browser access remains unavailable as recorded above): at 1366×768, 1920×1080 and <=768px, open all four zone Briefings, advance all three beats, verify rewards/replay and card-to-decision transition, then check Sam's full Tall Man preview and Jordan's prescription remain visible. Check Skip, Log/Escape and reduced motion. Automated checks validate rendering/state/CSS rules, not measured browser geometry.
