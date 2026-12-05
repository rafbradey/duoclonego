# Current Task: Phase 6A — Seen-Term Tracker, Sample-Aware New-Term Detector & Pre-Lesson Briefing Card Deck

**Status:** Implemented & Verified Locally — Migration 08 Ready for Supabase  
**Architectural Pattern:** Option A — In-Stage Pre-Flight Primer inside `LessonSession.jsx` (between `stageIntroActive` and `modeGuideActive`, strictly before graded Question 1).  
**Roadmap Context:** Part 1 of 3 (`Phase 6A` → `Phase 6B` Interactive Tall Man Micro-Warmup → `Phase 6C` Custom Class Zone Support & `"Review Stage Terms"` Replay).

---

## Key Codebase Insight Driving This Spec

Across all 4 curriculum units (`unit_001`–`unit_004`), each stage JSON declares the entire unit's 12–13 `lasaPairIds` as a **pool**, while `prepareSessionLesson(lessonData)` samples the concrete question set for that run—which typically spans **4–5 distinct `lasaId`s**, and can reach **up to ~11 distinct pairs** on runs containing multi-pair `matching` questions (`q.lasaId` + `q.pairs[].lasaId`).

- **Therefore, Phase 6A MUST detect ALL unseen terms from the sampled `prepared.questions` with NO silent truncation cap (`maxTerms` omitted by default),** so learners are never cold-tested on an unseen pair in that run.
- Because the deck can range from 1 to ~11 cards, `<NewTermBriefing />` uses a clean horizontal progress bar + `"Pair X of N"` counter (graceful at both 3 cards and 11 cards) rather than overflowing dot indicators.

---

## Non-Negotiable Architecture & UX Guardrails

1. **Zero Impact on Core Progression, Hearts, Stars, or Map Layout:**
   - Never alter `level_001`–`level_024` IDs, `24/24` Platinum star math, `96`-star total mastery, `hearts`, `session.answers`, `session.correctCount`, `PharmacyMap` coordinates, or the 9-stop `ZONE ROUTE` sidebar.
   - Completing, skipping, or exiting the briefing MUST NEVER deduct hearts, record SRS mistakes, or count toward graded question totals.
2. **Never Interrupt Trial, Practice, or Already-Known Runs:**
   - Do **NOT** auto-trigger `NewTermBriefing` in Safe Trial (`isTrialMode`), Practice Hub (`isPracticeMode`), or Custom Class Zones yet (Custom Zones are scoped cleanly to Phase 6C).
   - Auto-skip immediately when the run's snapshot contains `0` unseen pairs.
3. **Immutable Per-Run Snapshot (NOT `useMemo`):**
   - `useMemo` re-runs whenever `user` updates (e.g., cloud hydration or `duoclongo:user-updated`), which would shrink or close the deck mid-briefing!
   - Capture the briefing card snapshot **once when `prepareSessionLesson()` finishes** inside `loadData()`, keyed explicitly to `{ runId, lessonKey, userId, cards }` so subsequent profile updates cannot mutate or shrink the active deck mid-briefing.
4. **Complete Interaction Blocking, Focus Trap & Non-Destructive Exit:**
   - While `termBriefingActive` is `true`, gate **every** lesson interaction underneath: answer selection (`setSelectedAnswer`), normal submission (`handleCheckAnswer`), continuation (`handleContinue`), lesson keyboard shortcuts, AND **developer answer controls** (`Developer Controls` pass/fail buttons/shortcuts).
   - Trap keyboard focus cleanly inside `<NewTermBriefing />` (`Tab` / `Shift+Tab` cycle within dialog; restore prior focus on dismiss).
   - **No `Enter` Double-Trigger:** Pressing `Enter` while focused on `<AudioPronounceButton />`, `Previous`, `Skip Briefing`, or `Exit to Map` MUST activate **only** that focused button—never also advance the deck! (Use `ArrowLeft` / `ArrowRight` for card navigation when focus is not inside a text input; let native buttons handle `Enter`/`Space`.)
   - **Explicit Non-Destructive Exit:** Provide a clear **`Exit to Map`** (`X`) button inside the briefing header (distinct from **`Skip Briefing`** and **`START STAGE →`**) that navigates back to `/learn` **without** calling `markLasaPairsSeen` so those terms stay unseen for the next attempt.
5. **Educator Workshop & Audio Compatibility:**
   - Resolve pair metadata via `getEffectiveLasaPairRecords()` from `cmsService.js` so Educator Workshop edits to Tall Man forms, therapeutic classes, or clinical safety tips automatically flow into the briefing.
   - Reuse `<TallManText />` and `<AudioPronounceButton />` (which enforces archived static MP3 audio and safely renders `null` when unavailable).
6. **Theme Surface & Responsive Contract:**
   - **Zero hardcoded hex/rgb/rgba/hsl color literals** in `NewTermBriefing.css` (`node scripts/auditThemeSurfaces.js` MUST stay at **`0 unreviewed literals`**).
   - Viewport-fit across `1280×800`, `390×844`, and `360×740` with zero horizontal overflow and full `prefers-reduced-motion` compliance.

---

## File-by-File Implementation Spec

### 1. Persistent `seen_lasa_pairs` Tracking (`src/services/userService.js` & `supabase/migrations/08_phase6_seen_lasa_terms.sql`)

1. **`supabase/migrations/08_phase6_seen_lasa_terms.sql`:**
   - Idempotent migration adding:
     ```sql
     ALTER TABLE public.profiles
     ADD COLUMN IF NOT EXISTS seen_lasa_pairs JSONB NOT NULL DEFAULT '[]'::jsonb;
     ```
2. **`src/services/userService.js`:**
   - Mirror the exact battle-tested persistence & isolation pattern used for `seen_guides` and `seen_narrative_beats`:
     - Add pure normalizer `cleanSeenLasaPairs(value)` → deduplicated array of non-empty trimmed strings.
     - Add `seen_lasa_pairs: []` to normalized profiles (`normalizeUserProfile`, default seed profile, `resetDemoUserProgress`, and `syncToCloud` payload).
     - Cache strictly **per user ID** in `localStorage` (`duoclongo_seen_terms_${user.id}`) inside `mergeNarrativeCache`, `cacheNarrativeState`, and `clearNarrativeCache` (ensuring `activateDemoAccount` and account switching NEVER mix `seen_lasa_pairs` across accounts!).
     - **Extend BOTH Cloud Persistence Compatibility Paths:**
       - `updateCompatibleProfile(payload, authId)`: Increase retry ceiling (e.g. `attempt < 4`) and strip `seen_lasa_pairs` cleanly if Supabase reports a missing `seen_lasa_pairs` column (`code === "42703" || code === "PGRST204"` or `/seen_lasa_pairs/i` in `error.message`) before migration `08` is applied.
       - `syncToCloud(user)`: Include `seen_lasa_pairs: cleanSeenLasaPairs(user.seen_lasa_pairs)` in the full payload passed to `updateCompatibleProfile`, keeping the existing `corePayload` fallback intact if full sync fails.
     - Export **`markLasaPairsSeen(pairIds = [])`**:
       - Preserves the exact queued-write & account-change guard from `markGuideSeen`:
         ```js
         await authReadyPromise;
         const accountId = currentUser?.id;
         return enqueueCloudWrite(() => {
             if (!currentUser || currentUser.id !== accountId) {
                 throw new Error("Your account changed. Please try again.");
             }
             // Merge & deduplicate cleanSeenLasaPairs([...currentUser.seen_lasa_pairs, ...incoming])
             // Fast no-op return currentUser if unchanged
             // Update setUserProfileCache({ seen_lasa_pairs: merged }, { syncCloud: true }) + cacheNarrativeState(user)
         });
         ```

---

### 2. Pure New-Term Detection & Card Builder (`src/services/termPrimerService.js`)

Create a pure, side-effect-free, Node-ESM-testable service `src/services/termPrimerService.js`:
- Imports ONLY `getEffectiveLasaPairRecords`, `DEFAULT_CLINICAL_SAFETY_TIP`, and `decomposeTallManSegments` from `./cmsService.js` (zero circular imports, zero Vite-only asset imports).
- **Exports:**
  1. `getKnownLasaPairIds(user)`:
     - Returns a `Set` containing all valid trimmed string IDs from:
       - `user?.seen_lasa_pairs` (array)
       - `Object.keys(user?.srs_records || {})` + `Object.values(user?.srs_records || {}).map(r => r?.lasaId)` (so returning learners who already practiced pairs before Phase 6 aren't forced to re-brief known pairs).
  2. `extractLessonPairIds(lesson)`:
     - Extracts unique `lasaId`s in appearance order from `lesson?.questions || []`:
       - Checks `q.lasaId`, `q.pairId`, and for `matching` questions checks `(q.pairs || []).map(p => p.lasaId)`.
     - Falls back to `lesson?.lasaPairIds` ONLY if `questions` had zero `lasaId` tags.
  3. `getNewTermsForLesson(lesson, user, { includeKnown = false } = {})`:
     - Returns `[]` immediately when `!lesson || lesson.isPractice || lesson.isTrial || lesson.isClassZone`.
     - Resolves **every** extracted `lasaId` (NO silent `maxTerms` cap!) against `getEffectiveLasaPairRecords({ includeArchived: true })`.
     - Filters out IDs in `getKnownLasaPairIds(user)` unless `includeKnown === true` (preparing cleanly for Phase 6C's on-demand `"Review Stage Terms"`).
  4. `buildTermBriefingCard(pairRecord)`:
     - Returns a clean UI-ready briefing card object:
       ```js
       {
         id: pairRecord.id,
         drugA: {
           tallManName: pairRecord.drugA.tallManName,
           genericName: pairRecord.drugA.genericName,
           classOrIndication: pairRecord.drugA.classOrIndication || "",
           segments: decomposeTallManSegments(pairRecord.drugA.tallManName),
           canonicalAudioId: `${pairRecord.id}_a`
         },
         drugB: {
           tallManName: pairRecord.drugB.tallManName,
           genericName: pairRecord.drugB.genericName,
           classOrIndication: pairRecord.drugB.classOrIndication || "",
           segments: decomposeTallManSegments(pairRecord.drugB.tallManName),
           canonicalAudioId: `${pairRecord.id}_b`
         },
         confusionLabel: pairRecord.verifiedSoundAlike ? "Look-Alike & Sound-Alike" : "Look-Alike Pair",
         highAlert: Boolean(pairRecord.highAlert),
         clinicalAnchor: (pairRecord.riskSummary || "").trim() || DEFAULT_CLINICAL_SAFETY_TIP
       }
       ```

---

### 3. Pre-Lesson Briefing Card Deck UI (`src/components/NewTermBriefing/NewTermBriefing.jsx` & `.css`)

Create a sleek, distraction-free, viewport-fit card deck component rendered inside `LessonSession.jsx` before Question 1 when unseen terms exist:
- **Props:** `{ cards, zoneName, stageLabel, onComplete, onSkip, onExit }`
- **Accessibility & Focus Trap:**
  - `role="dialog"`, `aria-modal="true"`, `aria-labelledby="new-term-briefing-title"`.
  - Traps `Tab` / `Shift+Tab` strictly inside the dialog and restores prior active element on unmount.
  - Keyboard handling:
    - `ArrowRight`: advances to next card when not on final card (never intercepts when focus is in an input/textarea).
    - `ArrowLeft`: returns to previous card when `index > 0`.
    - `Escape`: triggers `onExit()` (non-destructive exit back to `/learn`, leaving terms unseen — OR confirm safe exit; specifically, let `Escape` NOT silently mark terms seen!).
    - **Do NOT bind a global `Enter` listener** that advances the deck, so pressing `Enter` on `<AudioPronounceButton />`, `Previous`, `Skip Briefing`, or `Exit` fires **only** that focused button!
- **Layout & Visual Hierarchy:**
  - Full-stage centered overlay (`z-index` aligned with `VNDialogueBox` stage intro) over `var(--bg-page)` / subtle backdrop blur so the graded question underneath cannot be viewed or clicked until briefing finishes.
  - **Compact Header:**
    - Left: Explicit **`Exit to Map`** (`X`) icon button (`aria-label="Exit to Map"`, calls `onExit` without marking terms seen).
    - Center: Pill badge **`NEW TERMS BRIEFING · {index + 1} OF {cards.length}`** + concise subtitle (`zoneName · stageLabel`).
    - Right: Subtle **`Skip Briefing`** button (calls `onSkip(cards.map(c => c.id))` to mark briefed terms seen and start Question 1 immediately).
  - **Thin Progress Bar:** Smooth fill bar (`width: ${((index + 1) / cards.length) * 100}%`) that scales effortlessly whether the deck has 2 cards or 11 cards!
  - **Spotlight Comparison Card (1 Pair at a Time):**
    - Top meta tags: `Look-Alike Pair` / `Look-Alike & Sound-Alike`, plus optional `High-Alert` warning pill (`var(--ui-danger-ink)`).
    - **Side-by-Side Drug Contrast Grid (2 columns desktop, clean stacked pair on mobile):**
      - Large high-contrast **`<TallManText name={drug.tallManName} />`**
      - Inline **`<AudioPronounceButton drug={drug.tallManName} canonicalId={drug.canonicalAudioId} size={17} />`** (gracefully hidden if no recording)
      - Concise therapeutic class subtitle (`drug.classOrIndication`)
      - Centered `↔` contrast divider between Drug A and Drug B.
    - **1-Line Clinical Anchor Strip:** Compact Pilly avatar (`getPillyAsset("thinking")`, `34×34px`) beside plain-English `clinicalAnchor`.
  - **Footer Controls (`justify-content: space-between`):**
    - Left: `← Previous` (disabled on Card 1).
    - Right: `Next Pair →` on Cards `1..(N-1)`, switching to primary **`START STAGE →`** on the final card `N` (calls `onComplete(cards.map(c => c.id))`).
  - **Zero Hardcoded Colors:** Theme CSS variables and `color-mix(...)` only.

---

### 4. Integration Inside `LessonSession.jsx`

Wire `NewTermBriefing` cleanly into `src/pages/Lesson/LessonSession.jsx`:
1. **Per-Run Immutable Snapshot State:**
   - Store `const [briefingSnapshot, setBriefingSnapshot] = useState({ runId: null, userId: null, cards: [], dismissed: false });`
   - Inside `loadData()`, immediately after `prepareSessionLesson(...)` finishes (for both normal stages `getLessonById` and mastery stages `getMasteryLevelByUnitId`), generate a fresh `runId` (e.g., `${prepared.id}:${Date.now()}:${Math.random().toString(36).slice(2, 6)}`), compute `const cards = getNewTermsForLesson(prepared, userData).map(buildTermBriefingCard);`, and store `{ runId, userId: userData?.id || null, cards, dismissed: false }` in state.
   - For Trial, Practice, and Class Zone loads, set `{ runId, userId: userData?.id || null, cards: [], dismissed: true }`.
   - Because `briefingSnapshot.cards` is captured once per prepared run, subsequent `duoclongo:user-updated` events CANNOT shrink or flicker the deck mid-briefing!
2. **Exact Gate Order (Zero Overlap):**
   - `stageIntroActive` → existing 2-beat Pilly + NPC station intro.
   - `termBriefingActive = Boolean(!loading && lesson && !isPracticeMode && !isTrialMode && !isClassZoneMode && !session?.isCompleted && !stageIntroActive && briefingSnapshot.cards.length > 0 && !briefingSnapshot.dismissed)`.
   - `modeGuideActive = !isTrialMode && !isClassZoneMode && shouldShowGuide({ user, guideId: activeModeGuideId, modalOpen: guideModalOpen || stageIntroActive || termBriefingActive })`.
3. **Complete Interaction Blocking During Briefing:**
   - Guard **ALL** graded session actions while `stageIntroActive || termBriefingActive`:
     - Answer selection handlers (`onSelect` / `setSelectedAnswer` no-op while blocked)
     - `handleCheckAnswer` (`if (stageIntroActive || termBriefingActive) return;`)
     - `handleContinue` (`if (stageIntroActive || termBriefingActive) return;`)
     - Any lesson keyboard shortcuts (`Enter` / number keys `1–4`)
     - **Developer Answer Controls** (hide or disable/guard dev force-pass / force-fail buttons while `termBriefingActive` is `true` so dev controls cannot submit behind the overlay!).
4. **Completion vs. Non-Destructive Exit Handlers:**
   - `handleFinishTermBriefing`: marks `briefingSnapshot.dismissed = true` immediately for crisp transition, and calls `markLasaPairsSeen(briefingSnapshot.cards.map((c) => c.id))` (gracefully catching storage errors so gameplay never blocks).
   - `handleExitFromBriefing`: calls `navigate("/learn")` **without** calling `markLasaPairsSeen`, leaving those terms unseen!

---

## Verification & Acceptance Criteria

1. **Automated Regression Script (`scripts/testPhase6A.js`):**
   - **`termPrimerService.js`:**
     - **No silent truncation:** Construct a deterministic prepared lesson with **11 distinct `lasaId`s** (including multi-pair `matching` questions) and verify `getNewTermsForLesson()` returns **all 11** unseen pairs (not capped at 6!).
     - **Deterministic replay & exclusion checks:**
       1. With a **fixed deterministic prepared question set**, verify `getNewTermsForLesson(fixedRun, user)` returns the exact pairs initially, and after `markLasaPairsSeen(ids)` returns **`[]`** on the exact same fixed run.
       2. Across fresh random Stage 1/2 runs, assert that **none** of the previously briefed pair IDs ever reappear in `getNewTermsForLesson()` (without falsely asserting every random replay must be `[]` when unsampled pool pairs exist!).
     - Returns `[]` for Practice, Trial, and Class Zone modes, and filters out pairs already in `user.srs_records`.
     - Educator Workshop edits via `cmsService.upsertCustomLasaPair` reflect live in `buildTermBriefingCard`.
   - **`userService.js` persistence, migration fallback & account isolation:**
     - `seen_lasa_pairs` normalizes/deduplicates cleanly, persists via `markLasaPairsSeen`, preserves `enqueueCloudWrite` + account-change guard, and clears on `resetDemoUserProgress`.
     - Mocked cloud tests verify **both** `updateCompatibleProfile` AND `syncToCloud` gracefully drop missing `seen_lasa_pairs` column (`42703` / `PGRST204`) without failing the rest of the profile update.
     - **Account-switching isolation test:** Mark pairs seen under Account A, switch to Account B via `activateDemoAccount`, verify Account B has `seen_lasa_pairs: []` (zero cache leak!), then switch back to Account A and verify Account A retains its seen pairs.
   - **`<NewTermBriefing />` SSR markup:**
     - Renders `1 of N` header, progress bar, `<TallManText />` contrast, therapeutic classes, clinical anchor, `Exit to Map`, `Skip Briefing`, and `Next Pair` / `START STAGE` controls cleanly.
2. **Live Headless Chrome Verification (`1280×800` desktop & `390×844` mobile):**
   - Fresh profile → start `/lesson/level_001` → complete/skip Stage Intro → verify **`New Terms Briefing`** opens for all sampled unseen pairs in that run (with Tall Man highlight, audio button, clinical anchor, progress bar).
   - Verify **non-destructive Exit:** Click `Exit to Map` (or `Escape`) → re-enter `/lesson/level_001` → verify the briefing still triggers because terms were NOT marked seen!
   - Verify **keyboard focus trap & `Enter` isolation:** Focus an audio button inside the card and press `Enter` → verify the card index does **NOT** advance; tab through controls and verify focus stays trapped inside the dialog.
   - Step through cards → click **`START STAGE →`** → verify Question 1 loads cleanly with `hearts === 5` and `0` errors recorded, and verify previously briefed pair IDs are persisted in `seen_lasa_pairs` and excluded on subsequent runs.
   - Verify zero horizontal overflow (`scrollWidth <= innerWidth`) and zero console errors at both `1280×800` and `390×844`.
3. **Mandatory Quality Gates:**
   - `node scripts/testPhase6A.js` passes.
   - Existing suites pass: `node scripts/testPhase1.js`, `testPhase4.js`, `testPhase414.js`, `testPhase417.js`, `testPhase5B.js`, `testPhase5C.js`.
   - `node scripts/auditThemeSurfaces.js` → **`0 unreviewed literals`**.
   - `npm run lint` → **`0 errors, 0 warnings`**.
   - `npm run build` → exit `0`.
   - Append a concise `## Phase 6A Implementation Log` to `docs/thesis-plan/CURRENT_TASK.md` and create `docs/thesis-plan/PHASE_6A_COMPLETE.md`.


## Phase 6A Implementation Log
- Added the idempotent migration 08 and normalized seen_lasa_pairs tracking with per-user local caches, hydration/reset handling, queued writes, account-change guards and fast no-op merges. Both compatible-profile and full-sync paths preserve other profile fields when the new column is missing; the retry budget accommodates migrations 04/05/08 together.
- Added the pure sample-aware termPrimerService: all sampled question/pair IDs are covered without a cap, SRS/seen terms are excluded, Workshop metadata is resolved live, and Practice/Trial/Class Zone runs are excluded.
- Added the accessible NewTermBriefing deck with archived pronunciation audio, Tall Man contrasts, therapeutic classes, Pilly clinical anchors and progress bar. Tab focus is trapped; native Enter activates only its focused button; Exit/Escape leave terms unseen; Skip/final Start mark the deck seen. Core and mastery snapshots are captured once per prepared run and cannot shrink on user updates. All graded/developer interaction is gated; the existing Phase 4.17 source contracts remain intact.
- Passed testPhase6A.js (11-pair coverage, fixed/random replay exclusion, SRS, CMS edits, persistence/reset/account isolation and queued-account guards, mocked cloud compatibility, SSR, migration), plus Phase 1, 4, 4.14, 4.17, 5B and 5C regressions. Full lint passed with 0 errors/0 warnings; theme audit found 0 unreviewed literals; build exited 0 with existing non-blocking chunk/deferred-import advisories.
- Live headless Chrome QA passed at 1280x800 and 390x844: stage intro precedes briefing; Escape and explicit Exit return to map without marking additional terms; focus stays trapped; Enter on audio does not advance; live profile updates preserve the deck; Skip/Start persist seen IDs while Question 1 remains at 0 progress, 5 Hearts, 0 answers/errors/SRS records. No app runtime exceptions or horizontal overflow. Screenshots reviewed; all 50 pair cards additionally fit at 360x740.
- No curriculum IDs, grading, star math, map coordinates or live data were changed. Migration 08 is supplied only and must be run in Supabase for cross-device seen-term persistence. No deployment performed.


## Flying Diamond Burst & Practice SRS Due-Badge Log

### Summary of Changes
1. **Flying Diamond Reward Animation:**
   - Added `src/utils/diamondFly.js` (`DIAMOND_FLY_EVENT`, `triggerDiamondFly`, `getDiamondBurstCount`) to dispatch lightweight global diamond burst events from any reward source.
   - Added `src/components/DiamondFlyBurst/DiamondFlyBurst.jsx` and `src/components/DiamondFlyBurst/DiamondFlyBurst.css` (`pointer-events: none; position: fixed; inset: 0; z-index: 520;`), mounted globally inside `<AuthProvider>` in `src/App.jsx`. Dynamically locates the currently visible `[data-hud-diamonds]` target, animates 6–10 staggered `<AppIcon name="diamond" />` particles along quadratic Bézier arcs via `requestAnimationFrame`, applies `.hud-diamonds-pop` (`scale(1.22)` + shimmer) on arrival, and honors `prefers-reduced-motion: reduce`.
   - Tagged mobile and desktop HUD diamond counters with `data-hud-diamonds` in `src/components/Layout/AppLayout.jsx` and wired `triggerDiamondFly` into Active Quests popover/drawer claims (`handleMobileQuestClaim`), full Quests page claims (`src/pages/Quests/Quests.jsx`), and full-screen Lesson completions (`src/components/LessonCompletion/LessonCompletion.jsx`, tagging `.stat-item.gem-accent` with `data-hud-diamonds`).
2. **Spaced-Repetition Due-Date Red Notification Badge on `Practice`:**
   - Added `src/hooks/usePracticeDueCount.js` calling `getDueSrsPairs(user).length` with `duoclongo:user-updated` reactivity, 60-second refresh interval, and window `focus` refresh.
   - Wired red circular due-count badge (`1`–`99+`, hidden when `0`) styled with semantic tokens (`var(--color-danger)` + `var(--ui-on-danger)`) onto `Practice` in `src/components/MobileNav/MobileNav.jsx` + `.css` and `src/components/Sidebar/Sidebar.jsx` + `src/components/SidebarNav/SidebarNav.jsx` + `.css`.
   - Fixed a stale-reference bug in `src/components/Sidebar/Sidebar.jsx` by keying `profileSnapshot.ownerId` on stable `authUser?.id` instead of the `authUser` object reference, ensuring immediate badge updates when `duoclongo:user-updated` fires.

### Verification
- **Headless Chrome (`390×844` mobile & `1280×800` desktop):** Verified Practice badge displays `"3"`, updates reactively to `"99+"`, and hides completely at `0` (`rgb(234, 43, 43)`, `9999px`); verified claiming a quest spawns 7 flying diamonds, triggers `.hud-diamonds-pop`, increments HUD `"500" → "525"`, produces `0px` HUD layout shift (`top: 9 → 9` mobile, `top: 17 → 17` desktop), leaves `0` stray particles, and logs zero console errors.
- **Automated Checks:** `npm run lint` (0 errors/warnings), `node scripts/auditThemeSurfaces.js` (0 unreviewed literals), regression suites (`testPhase1.js`, `testPhase4.js`, `testPhase414.js`, `testPhase5B.js`, `testPhase5C.js`, `testPhase6A.js`), and `npm run build` all passed cleanly.


## Active Quests Floating Dropdown Popover Log

### Summary of Changes
- Converted the desktop Active Quests panel in `src/components/Layout/AppLayout.jsx` and `src/components/Layout/AppLayout.css` from a full-height right-edge modal sidebar (`.desktop-quests-overlay` / `.desktop-quests-backdrop` / `height: 100dvh`) into a compact floating dropdown anchored directly beneath the top-right `Quests` HUD button (`position: absolute; top: calc(100% + 0.5rem); right: 0; width: min(360px, calc(100vw - 1.5rem)); max-height: min(460px, calc(100dvh - 5.5rem)); overflow-y: auto;`) positioned in the HUD bar's stacking context below `.desktop-hud-cluster` (`z-index: 1` vs `2`) so all top HUD stats (`Lv.`, Streak, Hearts, `💎` Diamonds) remain 100% unobstructed and opening/closing never locks scroll or shifts the `/learn` map.
- Unified `.mobile-quests-popover` on `<= 768px` as a fixed floating dropdown (`position: fixed; top: calc(56px + 0.5rem); right: 0.75rem; z-index: 115;` below the 56px mobile header at `z-index: 120`, removing the `position: relative` flow-shifting override).
- Added outside-pointer dismissal (`mousedown` / `touchstart` outside trigger + popover) alongside `Escape` and `Open Full Quest Board` link closure for both desktop and mobile popovers, while preserving `DiamondFlyBurst` reward animations into the visible `[data-hud-diamonds]` counter.
- Used semantic `var(--shadow-lg, 0 14px 36px color-mix(in srgb, var(--bg-page) 65%, transparent))` shadows so `auditThemeSurfaces.js` stays at `0 unreviewed literals`.

### Verification
- **Headless Chrome (`/learn` at `1280×800` & `390×844`):** Verified anchored dropdown geometry (`360×460` at `top: 62px` below `54px` HUD on desktop; `360×408` at `top: 64px` below `56px` mobile header), `0px` `/learn` map shift, unobstructed `[data-hud-diamonds]`, `7` flying diamonds + `.hud-diamonds-pop` + `"500" → "525"` on claim, reliable outside-click and `Escape` closure, and zero console errors.
- **Automated Checks:** `npm run lint` (`0 errors, 0 warnings`), `node scripts/auditThemeSurfaces.js` (`0 unreviewed literals`), `testPhase1.js`, `testPhase4.js`, `testPhase414.js`, `testPhase5B.js`, `testPhase5C.js`, `testPhase6A.js`, and `npm run build` (`✓ built in 1.26s`) all passed.


## Map-Node Return Flying Diamond Burst Log

### Summary of Changes
- Added one-time map-reward handoff helpers (`queueMapDiamondReward`, `peekMapDiamondReward`, `clearMapDiamondReward`) with user-scoped TTL in `src/utils/diamondFly.js`.
- Updated `src/components/LessonCompletion/LessonCompletion.jsx` to queue `{ completedNodeId, diamondsEarned }` in `sessionStorage` when a non-practice stage/mastery earns diamonds (`deltaGems > 0`) and pass the same reward metadata via React Router `state` on `/learn` return links.
- Updated `src/components/PharmacyMap/NpcEncounterModal.jsx` to forward `{ completedNodeId, diamondsEarned }` to `onCompleted` on first-time diamond-earning NPC checkpoints.
- Added `data-node-id` attributes to stage nodes and NPC checkpoint pins in `src/components/PharmacyMap/PharmacyMap.jsx`.
- Wired a one-time, StrictMode-safe reward effect in `src/pages/Learn/Learn.jsx` that waits until the map is visible and unobstructed, settles `200ms`, locates `[data-node-id="..."]`'s `.pharmacy-node-circle` / `.pharmacy-npc-medallion` (scrolling into view first on mobile if off-screen), fires `triggerDiamondFly({ fromRect, count, diamonds })` straight into `[data-hud-diamonds]`, and immediately clears `sessionStorage` and `location.state` so refreshes or zone switches never replay it.
- Hardened `src/components/DiamondFlyBurst/DiamondFlyBurst.jsx` to clamp Bézier control points inside the top viewport (`Math.max(12, ...)`) and automatically clear orphaned runs when a previous route's target unmounts.

### Verification
- **Headless Chrome E2E (`level_004` completion → Return to `/learn` → reload check):**
  - **Desktop (`1280×800`):** Exact node-center match (`nodeCenter=(952, 252)` === `origin=(952, 252)`), `10` flying diamonds, `.hud-diamonds-pop` triggered, HUD `"565"`, `0` remaining particles, `sessionStorage` cleared, `0` replay particles on refresh, zero console errors.
  - **Mobile (`390×844`):** Exact node-center match (`nodeCenter=(179, 389)` === `origin=(179, 389)`), `10` flying diamonds, `.hud-diamonds-pop` triggered, HUD `"565"`, `0` remaining particles, `sessionStorage` cleared, `0` replay particles on refresh, zero console errors.
- **Automated Checks:** `npm run lint` (`0 errors, 0 warnings`), `node scripts/auditThemeSurfaces.js` (`0 unreviewed literals`), `testPhase1.js`, `testPhase3.js`, `testPhase4.js`, `testPhase414.js`, `testPhase5B.js`, `testPhase5C.js`, `testPhase6A.js`, and `npm run build` (`✓ built in 1.54s`) all passed.


## Beta Feature Flag System (Class Codes & Custom Zones) Log

### Summary of Changes
- Added centralized feature flag helper `src/config/featureFlags.js` exporting `isBetaEnabled()` and `FEATURE_FLAGS.classZones` (strictly `false` in production builds unless `VITE_ENABLE_BETA="true"` is explicitly set; enabled locally via `.env.local`).
- Documented `VITE_ENABLE_BETA=false` in `.env.example`, set `VITE_ENABLE_BETA=false` in `.env.production`, and enabled `VITE_ENABLE_BETA=true` in gitignored `.env.local`.
- Guarded `/class/:classCode/stage/:stageId`, `/class/:classCode`, and `/class/*` in `src/App.jsx` to redirect cleanly to `/learn` when `FEATURE_FLAGS.classZones` is `false`.
- Gated all Class Code & Custom Class Zone UI surfaces in `src/pages/Learn/Learn.jsx` (desktop `CLASS CODE` button, Zone Selector `CLASS ZONES` section, `?activeClass=`/`?classCode=`/`?classPayload=` query-param stripping, and class modals), `src/components/Layout/AppLayout.jsx` (mobile drawer `Class Code` button), and `src/pages/Admin/AdminConsole.jsx` (`Custom Zones` tab, `+ Create Custom Zone` CTA, and wizard modal, defaulting `/admin` to `Stages & NPCs` when disabled).
- Added a semantic `.beta-feature-pill` (`BETA`) style in `src/index.css` displayed beside Class Code / Custom Zone controls when beta mode is enabled.

### Verification
- **Headless Chrome (`1280×800` & `390×844`):**
  - **`VITE_ENABLE_BETA=false`:** Verified zero `CLASS CODE` buttons on desktop and mobile drawer, zero `CLASS ZONES` options in the Zone Selector dropdown, `?activeClass=TEST99&classCode=TEST99` stripped cleanly to `/learn`, `/class/TEST/stage/stage_1` redirected to `/learn`, and zero console errors.
  - **`VITE_ENABLE_BETA=true`:** Verified `CLASS CODE` button, Zone Selector `CLASS ZONES` section, and mobile drawer `Class Code` button all render with `"BETA"` pills and zero console errors.
- **Automated Checks:** `npm run lint` (`0 errors, 0 warnings`), `node scripts/auditThemeSurfaces.js` (`0 unreviewed literals`), `testPhase1.js`, `testPhase4.js`, `testPhase414.js`, `testPhase5B.js`, `testPhase5C.js`, `testPhase6A.js`, and `npm run build` (`✓ built in 854ms`) all passed.


## Profile Redesign & Plain-Language Sweep Log
- **Redesigned Profile Page (`src/pages/Profile/Profile.jsx`, `src/pages/Profile/Profile.css`):**
  - Replaced the `"Intern Safety Passport"` hero banner with a clean **`My Profile`** header featuring the learner's equipped Pilly mascot (`public/assets/pilly/...`), `UserAvatar`, display name, `@username`, and level/XP progress bar.
  - Kept Demo-only reset/role-toggle controls strictly behind `IS_DEMO_MODE` so live accounts only see clean learner actions (and Admin Workshop when signed in as an admin).
  - Added clickable **`(i)`** helper tooltips (`ProfileInfoTip`) for `Day Streak`, `Stars`, `Total XP`, `Diamonds`, and `LASA Drug Pairs`, with viewport-safe mobile positioning (`<= 640px`).
  - Added a single clean **`LASA Drug Pairs`** summary card (`Mastered`, `Practicing`, `Learning`) + **`View All Pairs`** trigger, compact Wardrobe Quick-Equip strip, and native click-to-expand `<details>` cards for `Zone Progress & Detailed Stats` (`LearningAnalytics.jsx`) and `Achievements & Badges`.
- **Interactive Drug Pair Inspector (`src/pages/Profile/MasteredPairsModal.jsx`, `src/pages/Profile/MasteredPairsModal.css`):**
  - Displays all 50 LASA pairs with tier filters (`All`, `Mastered`, `Practicing`, `Learning`), a clickable `(i)` 3-tier key, search, and click-to-expand rows showing each drug's plain-English use, audio pronunciation button, and 1-sentence safety takeaway.
- **Codebase-Wide Role-Neutral & Plain-Language Sweep (`src/`):**
  - Removed user-facing `"Intern"`, `"Student"`, `"Educator"`, `"Passport"`, `"Clinical Admin"`, `"Consolidating"`, `"Initial"`, `"Acoustic Discrimination"`, `"Clinical Recall"`, and `"Sign-Off"` labels across Profile, Learn, Practice, PharmacyMap, Sidebar, AppLayout, Auth, Admin Workshop, and data/service copy (preserving internal DB role values `"student"`/`"admin"` and asset keys `"costume_intern"`).
  - Updated legacy UI-copy assertions in `scripts/testPhase4.js`, `scripts/testPhase414.js`, and `scripts/testPhase5C.js`.
- **Verification (All Passed):**
  - Headless Chrome at `390×844` (mobile) and `1280×800` (desktop) across `/profile` and `/learn`: zero `"Intern"`, `"Student"`, `"Educator"`, `"Passport"`, `"Consolidating"`, `"Sign-Off"`, or `"Clinical Admin"` strings rendered; equipped Pilly visible; all 5 `(i)` tooltips open without horizontal overflow; `MasteredPairsModal` tier help, filters, expandable drug pair cards, and Escape close all verified with zero console errors.
  - `npm run lint`: `0 errors, 0 warnings`.
  - `node scripts/auditThemeSurfaces.js`: `0 unreviewed literals`.
  - Regression tests (`testPhase1.js`, `testPhase3.js`, `testPhase4.js`, `testPhase414.js`, `testPhase5B.js`, `testPhase5C.js`, `testPhase6A.js`): all passed.
  - `npm run build`: succeeded (`✓ built in 998ms`).

## Profile Mobile & Visual Wardrobe Polish Log
- Removed the duplicate Pilly companion from the profile identity header, retaining the framed avatar, display name, handle and compact XP progress. Mobile stats now remain a 2x2 grid through 768px, with 0.65rem gaps and 0.75rem padding; verified actual mobile tile height is 68px after resolving a shared duo-card padding override.
- Replaced text-only wardrobe pills with real 56px costume thumbnails and live UserAvatar frame previews. Active cards have a tinted surface/border plus check-seal Equipped text and aria-pressed state; existing ownership and equip services remain unchanged. Tooltips render through a body portal, stay inside mobile bounds above navigation/safe-area clearance, and close on Escape, outside clicks, scroll and resize.
- Headless Chrome checks and screenshot review passed at 390x844 and 1280x800: one header avatar/no duplicate companion, mobile 2x2 stats above the fold, all four stat tooltips visible without clipping, all five costume images loaded, five real frame previews, and correct state updates after equipping Ward Doctor and Apothecary Gold Aura. No horizontal overflow or app runtime exceptions.
- Passed npm run lint (0 errors/warnings), strict Profile ESLint, theme audit (0 unreviewed literals), Phase 4/4.14/4.18 regressions, and npm run build (exit 0; existing chunk-size/deferred-import advisories). Phase 4.15 stops before its assertions because its git clean-file guard detects the pre-existing mapObjectiveService.js FINAL CHECK copy change; that unrelated file and the test were left untouched.
- Edited only Profile.jsx, Profile.css and this log for this request. No deployment or live account changes.

## Unified Profile Card & Mobile Drawer Log
- Moved all four summary stats and the visual Wardrobe Quick-Equip section into the main Profile Card beneath the header/XP bar. Desktop uses four unboxed inline stats and subtle dividers; wardrobe has no standalone outer card. Existing real costume images, live avatar-frame previews, Equipped indicators and Shop link are retained.
- Added a mobile-only Stats & Wardrobe toggle (<=768px), collapsed by default, with aria-expanded/aria-controls, an inert/aria-hidden closed panel, smooth grid expansion and reduced-motion support. Expanded mobile stats remain 2x2; closing the panel dismisses any open tooltip. Desktop content remains visible through breakpoint changes.
- Checked the auth/layout fallback sources and searched src: no Pharmacy Student or pharmacy_student literals remain. Added LASA Learner / learner defensive display fallbacks in Profile without renaming saved accounts.
- Headless Chrome screenshots and interaction checks passed at 390x844 and 1280x800: mobile drawer starts at 0px height with LASA Drug Pairs visible, smoothly expands/collapses, desktop renders four stats and wardrobe inside the card, loaded previews and working tooltips, equip state updates, zero horizontal overflow and runtime exceptions. Restarted the local Vite server after regression servers invalidated its optimizer cache (504 Outdated Optimize Dep); rendered checks then passed.
- Passed npm run lint (0 errors/warnings), strict Profile ESLint, theme audit (0 unreviewed literals), Phase 4/4.14/4.18/5C regressions and npm run build (existing non-blocking bundling advisories). Phase 4.15 remains blocked before assertions by its git clean-file guard on the unrelated pre-existing mapObjectiveService.js change; neither file nor test was altered.
- Request changes are limited to Profile.jsx, Profile.css and this log. No deployment or live account changes.

## Profile Toggle & Shop HUD Clearance Log
- Retained the compact desktop Profile header: one set of four stats beside avatar/name (0.95rem values, 0.72rem labels), immediate XP bar and compact side-by-side wardrobe groups. Made the mobile drawer action an explicit functional-state toggle; it remains default-collapsed with aria-expanded/controls and an inert closed panel.
- Removed the Shop sticky wallet markup and dead CSS while preserving hero balances and global HUD counters. Category bar sticks at var(--top-hud-height, 64px) on desktop and var(--mobile-header-height, 56px) on mobile, z-index 20 below HUD/dropdowns. Tabs use the full available width, smooth horizontal scrolling, focus padding and reduced-motion handling.
- Headless Chrome screenshots and top/scrolled checks passed for /profile and /shop at 1280x800 and 390x844. Profile mobile toggle alternated true/false across six actual pointer clicks and returned collapsed after two native Enter activations. All four helper tooltips remained inside each viewport; desktop stats occupy the top-right header; previews and Equipped states remain intact.
- Measured scrolled Shop bounds: desktop filter top 64px vs HUD bottom 54px; mobile filter top 56px vs HUD bottom 56px. No overlap, duplicate wallet or horizontal overflow. All five mobile category tabs are reachable (scrollLeft 266px; final tab fully visible); no app runtime exceptions.
- Passed npm run lint (0 errors/warnings), theme audit (0 unreviewed literals), Phase 4/4.14/4.18/5C regressions and npm run build (existing non-blocking bundling advisories). The previously reported Phase 4.15 guard limitation on unrelated mapObjectiveService.js is unchanged. No deployment or live account changes.

## Profile Wardrobe Natural-Width Layout Log
- Replaced desktop half-width wardrobe columns with wrapping, natural-width flex groups (1.75rem / 2.25rem gaps), a semantic-token Frame divider with 2rem inset, and compact 112px cards capped at 124px. Removed the obsolete intermediate-width column override; mobile styling and toggle logic remain unchanged.
- Headless Chrome /profile checks and screenshot review passed at 1280x800 and 390x844 using isolated local demo data: desktop groups sit side-by-side with 112px cards; mobile groups remain stacked without the divider or horizontal overflow. The drawer starts collapsed and alternates open/closed across four real pointer clicks. No app runtime exceptions.
- Final npm run lint passed (0 errors, 0 warnings), theme audit passed with 0 unreviewed literals, and npm run build passed with existing bundling advisories. The initial lint run found two unrelated StageLoadingScreen.jsx export errors; after an external workspace update to that file, the final lint rerun passed. No changes to that file were made for this request.
- Changed only Profile.css and this execution log for this request. No deployment or live account changes.

## Profile Avatar Quick-Equip Log
- Added Avatar beside Pilly and Frame using the existing owned/default avatar catalog, 56px UserAvatar thumbnails, plain-language labels, active surfaces, aria-pressed state and check-seal Equipped indicators. Avatar cards remain 112-124px wide; desktop groups wrap their cards within natural-width flex groups with matching dividers, while mobile groups stack inside the existing repeatable accordion.
- Reused equipAvatar's ownership/account guards, queued local/cloud persistence and user-updated notification. Avatar selection immediately updates the Profile header, every Frame preview, sidebar portrait and Wardrobe updated confirmation without a reload; no additional persistence or sidebar code was needed.
- Headless Chrome checks and screenshot review passed at 1280x800 and 390x844 using isolated demo data: three desktop groups align side-by-side, no horizontal overflow, mobile starts collapsed and repeatedly toggles, defaults plus owned options render correctly (including all seven avatars), image/illustrated avatar switching synchronizes all previews, and the selected avatar survives reload. No app runtime exceptions.
- Passed npm run lint (0 errors/warnings), strict Profile ESLint, theme audit (0 unreviewed literals), existing Phase 4/4.14/4.18 regressions and npm run build (existing bundling advisories). Phase 4 includes mocked cloud persistence/concurrency checks. Changed only Profile.jsx, Profile.css and this log for this request; no live account or deployment changes.

## Profile Summary & Wardrobe Pods Log
- Removed Total XP and Diamonds from Profile summary stats, retaining Day Streak/Stars and their tooltips. Moved account actions into a separate far-right header sibling with auto margin; desktop Sign Out has 24px clearance from stats, while mobile actions wrap neatly below identity. Existing auth and equip persistence behavior is retained.
- Replaced wrapping wardrobe groups/dividers with three semantic-token rounded pods in a desktop 3-column grid, stacked in the mobile drawer. Each pod has a single horizontal snap track, two compact visible cards, highlighted Equipped state, and accessible previous/next buttons. Scroll/ResizeObserver updates disable arrows at either end or when all cards fit; native keyboard/touch scrolling and reduced-motion stepping are supported. Avatar catalog labels are now short and role-neutral, including Classic A/B; IDs, costs and ownership rules are unchanged.
- Headless Chrome /profile checks and screenshot review passed at 1280x800 and 390x844: no horizontal page overflow or card wrapping, balanced desktop pods, separate Sign Out (cloud-style UI fixture with browser-only transport stub), working start/next/end/previous controls for all three pods, all-fit disabled states, native ArrowRight scrolling, reduced-motion auto behavior, both viewport-safe tooltips, repeated mobile collapse/reopen, and immediate avatar/header/frame/sidebar sync. Also checked admin action spacing. No app runtime exceptions or live account writes.
- Passed npm run lint (0 errors/warnings), strict ESLint on modified JS/JSX, auditThemeSurfaces (0 unreviewed literals), Phase 4/4.14/4.18 regressions and npm run build (existing bundling advisories). Request edits are limited to Profile.jsx, Profile.css, avatar labels in customizations.js and this log. No deployment.

## Shop Dock, Pair Reference, Cloud Nine & Stage Preview UX Log
- Added a Shop sentinel/IntersectionObserver docking state. Desktop sticks at 0.75rem, z-index 35, reserving at least 26rem and measuring the actual HUD for clearance; mobile sticks below the 56px HUD. Headless measurements: desktop top 12px with 13px between tabs and HUD; mobile top 61.6px. All tabs remain horizontally reachable.
- Fixed pair-modal flex shrink: all 50 rows remain at least 56px high in browser checks, scroll through the final pair, filter by tier/name, and expand without clipping at 1280x800 and 390x844.
- Cloud Nine completed nodes now use dark teal with white checks. Added slate shadow tokens and scoped replacements for light-surface glows, including map floor shadows/objective dock/loading art. Computed box/text/drop-shadow scans, including pseudo-elements, found no white shadows on Learn/Practice/Shop/Profile at either viewport. Other palettes and map coordinates remain unchanged.
- Added a default-ON, persistent per-stage Pair Preview switch beside popover stars. Launch URLs preserve the setting even when storage is blocked; direct launches use the stored preference. Previews cover actual sampled pairs, including known/replayed terms, then offer a zero-penalty capital-letter warm-up. OFF opens Question 1 directly. Frozen Class Zone metadata is supported without writing core seen/progress state or using recordings for renamed drugs; Safe Trial/Practice remain excluded. Verified known-term replay, ON/OFF persistence, class launch and unchanged Hearts/XP/Diamonds/SRS/stars/analytics/completions after wrong/right warm-up taps.
- Rebuilt Zone Info and Field Guide as scrollable tabbed reference sheets with short copy, before/after Tall Man spotlights, show/hide-capitals interaction, audio, optional safety details and unboxed habits. Field Guide now uses actual zone pair IDs (Storage: 13), with search. Simplified zone/stage briefing copy and corrected its remaining 4-Star wording to 3-Star Platinum.
- Passed npm run lint (0 errors/warnings), strict modified-file ESLint, theme audit (0 unreviewed literals), Phase 4/4.6/4.14/4.18/6A and encounter-theme regressions, inline preference/storage checks, and npm run build (existing bundling advisories). Desktop/mobile screenshots and interaction checks passed with no app runtime exceptions. Four pre-existing tests stop before affected assertions: Phase 4.5 expects BRIEFING inside PharmacyMap (toolbar is in Learn); 4.12 flags an existing 122-character NPC case line; 4.13 expects PRE-MASTERY SIGN-OFF instead of FINAL CHECK; 4.21 expects the removed drawer-claim-pop marker. Verified the corresponding conditions already exist at HEAD; unrelated tests/data were left unchanged. No live account writes or deployment.


## Production NPC Checkpoint Diamonds & Synthesized Web Audio Chimes Log
- **Root Cause & Fix for Production NPC Checkpoint Diamonds (`src/services/userService.js`, `supabase/migrations/09_phase6_npc_checkpoint_rewards.sql`, `src/components/PharmacyMap/NpcEncounterModal.jsx`, `src/pages/Learn/Learn.jsx`):**
  - Diagnosed why NPC checkpoints (`Alex`, `Sam`, `Jordan`, `Taylor` — `_a` / `_b` / `_c` IDs) failed to grant diamonds in production: the deployed `02_phase3_npc_completion.sql` RPC `claim_quest_reward` only whitelisted the 4 legacy base NPC IDs and threw `"Unknown NPC encounter"` on all 12 checkpoint-suffixed IDs.
  - Added a production-resilient, cloud-idempotent fallback in `claimQuestReward()` (`src/services/userService.js`) so when `supabase.rpc("claim_quest_reward")` rejects a valid `getNpcCaseById(npcId)` checkpoint with `"Unknown NPC encounter"` (or missing RPC), it verifies cloud ledger idempotency, credits `diamonds` & `xp`, records `completed_npcs` & `claimed_quests`, persists to both `localStorage` (`duoclongo_completed_npcs_<id>`) and Supabase `profiles` (`await writeCloudProfile(...)`), and updates `[data-hud-diamonds]` immediately.
  - Added migration `supabase/migrations/09_phase6_npc_checkpoint_rewards.sql` updating `public.claim_quest_reward` to natively allow all 12 `_a/_b/_c` checkpoint IDs alongside legacy base IDs.
  - Queued the one-time `sessionStorage` flying-diamond handoff (`queueMapDiamondReward`) immediately inside `NpcEncounterModal.saveCompletion()` and shared its token with `Learn.jsx` so flying diamonds survive React remounts or cleared `history.state` without ever double-firing.
- **Synthesized Web Audio API Diamond Chimes (`src/services/audioService.js`, `src/components/DiamondFlyBurst/DiamondFlyBurst.jsx`):**
  - Added zero-dependency Web Audio synthesizers respecting global SFX mute (`isCelebrationMuted()`): `playDiamondLaunch()` (`880Hz → 1320Hz` sine + `1320Hz → 1980Hz` triangle airy crystal sweep, ~120ms) and `playDiamondHit(index)` (`C6 1046.5Hz → E6 1318.5Hz → G6 1568Hz → C7 2093Hz` bell-like ascending sparkle with 2x harmonic overtone, 180ms decay, and 45ms anti-clip throttle), plus aliases `playDiamondSparkle` / `playDiamondCollect`.
  - Wired both into `DiamondFlyBurst.jsx` so Quest claims, stage completions, and NPC checkpoint rewards all play the sparkling diamond audio smoothly.
- **Verification (All Passed):**
  - Cloud legacy-RPC fallback test (`npc_storage_assistant_a` against mocked `"Unknown NPC encounter"` RPC): exact `+20` diamonds credited, persisted to cloud profile + reload, idempotent on replay.
  - Production bundle (`npm run build` + `vite preview`) headless Chrome E2E at `390×844` and `1280×800`: completed Alex Checkpoint A, confirmed `[data-hud-diamonds]` updated `1200 → 1220`, persisted at `1220` after reload, `DiamondFlyBurst` launched cleanly, and Web Audio oscillators synthesized both launch (`880Hz/1320Hz`) and ascending hit (`1047Hz/1319Hz/1568Hz/2093Hz`) frequencies with zero console errors.
  - `npm run lint` (`0 errors, 0 warnings`), `node scripts/auditThemeSurfaces.js` (`0 unreviewed literals`), regression suite (`testPhase1.js`, `testPhase3.js`, `testPhase4.js`, `testPhase414.js`, `testPhase418.js`, `testPhase5B.js`, `testPhase5C.js`, `testPhase6A.js`), and `npm run build` all passed.


## NPC Role Simplification & Resilient Encounter ID Lookup Log
- **NPC ID Normalization & Reward Defaults (`src/services/cmsService.js`, `src/services/userService.js`):**
  - Hardened `npcKey()` in `cmsService.js` to normalize whitespace/casing and guard prototype keys across all 12 canonical checkpoint IDs (`_a/_b/_c`) and 4 legacy base aliases.
  - Updated `completeNpcEncounter()` in `userService.js` to normalize incoming IDs and default omitted reward figures to the resolved checkpoint's configured `diamondsReward` and `xpReward`, backed by the cloud fallback in `claimQuestReward()` so live Supabase deployments never get stuck on `"Unknown NPC encounter"` / `"Retry Saving Reward"`.
- **Plain-Language NPC Guide Roles & Safety Takeaway (`src/data/pharmacyZones.js`, `src/components/PharmacyMap/NpcEncounterModal.jsx`):**
  - Replaced `"Pharmacy Assistant"`, `"Nurse"`, `"Fellow Pharmacist"`, and `"Patient"` nameplate roles with **`Stockroom Guide`** (Alex) and **`Zone Guide`** (Sam, Jordan, Taylor).
  - Replaced `"Clinical takeaway"` with **`Safety takeaway`** (`SAFETY TAKEAWAY`), `"Clinical Verification"` with **`Label Verification`**, `"Inspect clinical evidence item"` with **`Inspect verification item`**, and `"Choose your clinical decision above."` with **`Choose your answer above.`**.
- **Verification (All Passed):**
  - `npm run build` (`✓ built in 989ms`) + headless Chrome against `npm run preview` at `390×844` and `1280×800`: Checkpoint A (`Morning Stockroom Intake`) shows `Stockroom Guide` and `Safety takeaway`, zero `"Unknown NPC encounter"` / `"Retry Saving Reward"` / `"Pharmacy Assistant"` / `"Clinical takeaway"` strings, awards `+20` diamonds (`1200 → 1220`), persists `1220` after reload, and plays `DiamondFlyBurst` + Web Audio chimes cleanly.
  - `npm run lint` (`0 errors, 0 warnings`), `node scripts/auditThemeSurfaces.js` (`0 unreviewed literals`), and full regression suite (`testPhase1.js`, `testPhase3.js`, `testPhase4.js`, `testPhase414.js`, `testPhase418.js`, `testPhase5B.js`, `testPhase5C.js`, `testPhase6A.js`) all passed.


## Micro-Chunked 2-Pair Cycle Flow Implementation Log
- **Research Grounding (`docs/thesis-plan/RESEARCH_BACKING.md`):**
  - Applied the Canonical Micro-Chunked 2-Pair Cycle Blueprint backed by Castro-Alonso et al. (2021), Endres et al. (2025), Corbeil et al. (2021), Lohmeyer et al. (2023), Sumeracki & Castillo (2022), Thompson & Hughes (2023), and Serra et al. (2025).
- **2-Pair Cycle Sequencer (`src/services/termPrimerService.js`):**
  - Added `MAX_PAIRS_PER_CYCLE = 2` and `buildMicroChunkPlan(lesson, cards)` to partition every stage's questions into sequential 2-pair micro-preview + immediate retrieval cycles (`_stagePhase: "cycle_practice"`, `_cycleNumber`), promoting repeated-pair contrast items and multi-pair `matching` boards to the end-of-stage **Interleaved Discrimination Check** (`_stagePhase: "interleaved_check"`).
  - Strictly caps every micro-preview at at most 2 pairs (`<= 2` cards per cycle), preserves 100% of stage questions, and yields `cycles = []` when `Pair Preview` is toggled `OFF` (preventing the Expertise Reversal Effect).
- **Multi-Cycle Briefing & Lesson Runner (`src/components/NewTermBriefing/NewTermBriefing.jsx`, `src/pages/Lesson/LessonSession.jsx`, `src/pages/Lesson/LessonSession.css`, `src/components/PharmacyMap/NodePreviewPopover.jsx`):**
  - Updated `NewTermBriefing` with optional `cycleNumber`, `totalCycles`, and `isCapstonePrep` props (`CYCLE N OF M · PAIR PREVIEW · 1 OF 2` and learner-paced `Continue to Practice →` CTA), running the interactive Tall Man visual-cue warm-up on Cycle 1 and keeping Cycle 2+ previews streamlined.
  - Wired cycle-triggered micro-previews into `LessonSession.jsx`, marking each cycle's 2 pairs seen progressively (`markLasaPairsSeen`) and displaying subtle `CYCLE N` / `MIXED CHECK` header badges.
  - Updated the map node `Pair Preview` toggle subtitle in `NodePreviewPopover.jsx` to `2-pair chunks`.
- **Verification (All Passed):**
  - Verified `buildMicroChunkPlan` across all 24 curriculum stages (`<= 2` pairs per cycle, 0 lost questions, 0 preview cycles when `Pair Preview = OFF`).
  - Verified live in headless Chrome at `390×844` (mobile) and `1280×800` (desktop): Cycle 1 (`1 OF 2` → `2 OF 2` → Quick Warm-Up → `Continue to Practice →` → `CYCLE 1` Q1–Q2) → Cycle 2 (`1 OF 2` → `2 OF 2` → `Continue to Practice →` → `CYCLE 2` Q3), plus `Pair Preview = OFF` landing directly on Question 1 with zero console errors and zero overflow.
  - `npm run lint` (`0 errors, 0 warnings`), `node scripts/auditThemeSurfaces.js` (`0 unreviewed literals`), regression suite (`testPhase1.js`, `testPhase3.js`, `testPhase4.js`, `testPhase414.js`, `testPhase418.js`, `testPhase5B.js`, `testPhase5C.js`, `testPhase6A.js`), and `npm run build` all passed.



## Research-Backed Pedagogical Overhaul Log
- **Visual Assets & Seductive Details Avoidance (`public/assets/pilly/dance/dance-1.png`..`4.png`, `src/components/DancingPillySprite/`, `src/components/StageLoadingScreen.jsx`, `src/components/LessonCompletion/LessonCompletion.jsx`, `src/utils/drugCategoryCue.js`, `src/components/DrugCategoryCue/`):**
  - Verified all 4 RGBA transparent celebratory dancing Pilly frames normalized at `256×256` and extracted a reusable `<DancingPillySprite />` (`prefers-reduced-motion` safe, semantic tokens only) used strictly on `StageLoadingScreen` and `LessonCompletion` victory screens—never during active Micro-Previews or question retrieval.
  - Added minimalist representational dual-coding SVG category cues (`DrugCategoryCue`) covering all 8 drug domains across all 50 LASA pairs, rendered beside each drug's 1-line plain-English distinction on Micro-Preview cards.
- **Automated Stage Cognitive-Load Audit (`scripts/auditStageCognitiveLoad.js`, `docs/thesis-plan/RESEARCH_BACKING.md`):**
  - Added automated audit verifying all 20 regular stages (`<= 2` pairs per cycle), all 4 Unit Mastery stages (`100%` zone pair coverage), all 50 LASA pairs (orthographic/Tall Man distinction, verified audio keys + MP3 files on disk, 1-line plain-English copy free of role jargon, category cues), and all 4 `256×256` RGBA dance frames.
  - Logged Bhat & Gutzwiller (2026, DOI `10.1016/j.hfh.2026.100123`) and Mayer's Seductive Details avoidance / dual-coding signaling into `docs/thesis-plan/RESEARCH_BACKING.md`.
- **Synchronized Diff-Beam Preview, Capstone Interleaving, Diff-Lock Feedback & Unassisted Unit Mastery (`src/utils/orthographicDiff.js`, `src/services/termPrimerService.js`, `src/components/AudioPronounceButton/AudioPronounceButton.jsx`, `src/components/NewTermBriefing/`, `src/components/FeedbackDrawer/`, `src/pages/Lesson/LessonSession.jsx`):**
  - Upgraded `NewTermBriefing` with `STEP X OF Y · PAIR PREVIEW`, `<DrugCategoryCue />`, calm static Pilly (`pilly-thinking.png`), `100dvh` zero-scroll framing, and synchronized orthographic Diff-Beam pulse (`@keyframes tmlSignalPulse` + `@keyframes tmlSharedDim`) firing on card entry and pronunciation tap (`onPlayStart`).
  - Enhanced `buildMicroChunkPlan` to guarantee every regular multi-pair stage finishes with a `MIXED CHECK` capstone drawing across earlier chunks (`rawPoolQuestions`), and added `buildZoneMasteryInterleavedQuestions` so Unit Mastery skips all Micro-Previews (`UNIT MASTERY · ALL PAIRS`) and interleaves 100% of unique Zone pairs unassisted.
  - Added side-by-side **Diff-Lock Error Comparison** (`data-testid="diff-lock-comparison"`, `@keyframes diffLockBracket`) inside `FeedbackDrawer` on wrong answers, contrasting `Your pick` vs `Correct drug` with animated highlight brackets under differing Tall Man/orthographic letters and 1-line plain-English distinctions.
- **Verification (All Passed):**
  - `node scripts/auditStageCognitiveLoad.js`: PASSED (`20 regular stages (all <= 2 pairs/cycle), 4 Unit Mastery stages (100% zone pair coverage), 50 LASA pairs (Tall Man + audio + 1-line plain copy + category cues), and 4 dance sprites verified.`).
  - Headless Chrome (`390×844` mobile & `1280×800` desktop): verified Cycle 1 Diff-Beam + Category Cues + `100dvh` zero-overflow framing + zero Dancing Pilly during encoding/retrieval → wrong-answer Diff-Lock brackets (`DEPO vs ALPRAZ` / `DOCE vs SONE`) → Cycle 2 → Capstone `MIXED CHECK` → Stage Complete 4-frame `DancingPillySprite` → Unit Mastery unassisted `UNIT MASTERY · ALL PAIRS` with zero console errors.
  - `npm run lint` (`0 errors, 0 warnings`), `node scripts/auditThemeSurfaces.js` (`0 unreviewed literals`), regression suite (`testPhase1.js`, `testPhase3.js`, `testPhase4.js`, `testPhase414.js`, `testPhase418.js`, `testPhase5B.js`, `testPhase5C.js`, `testPhase6A.js`), and `npm run build` (`✓ built in 888ms`) all passed. No Supabase SQL migrations were changed.


## ElevenLabs Multi-Voice HVPT Audio & 1-by-1 Spoken Tall Man Highlight Log
- **Archive & 4-Voice HVPT Asset Generation (`archive/audio/azure-jenny-v1/`, `scripts/generateElevenLabsAudio.js`, `public/audio/lasa/{matilda,roger,alice,charlie}/`, `src/data/audioVoices.json`, `src/data/audioMapping.json`, `src/data/audioManifest.json`, `scripts/validateLasaAudio.js`):**
  - Archived all 100 original Azure `en-US-JennyNeural` MP3s (plus prior `audioManifest.json` and `audioMapping.json`) outside `public/` under `archive/audio/azure-jenny-v1/`.
  - Generated 400 static ElevenLabs `eleven_multilingual_v2` (`mp3_22050_32`) HVPT pronunciation clips across 4 distinct speakers (`Matilda` US-F, `Roger` US-M, `Alice` UK-F, `Charlie` AU-M; `1.90 MB` total across all 400 clips, `388` API calls / `3,932` chars with intra-voice deduplication, zero runtime API calls).
  - Updated `scripts/validateLasaAudio.js` to audit all 4 voice folders (`400/400` valid files, `0` orphans).
- **Multi-Voice HVPT Rotation & Audio-Locked 1-by-1 Tall Man Highlight (`src/services/audioService.js`, `src/components/AudioPronounceButton/AudioPronounceButton.jsx`, `src/components/NewTermBriefing/NewTermBriefing.jsx`, `src/components/NewTermBriefing/NewTermBriefing.css`):**
  - Added multi-voice HVPT rotation (`getHvptVoices`, `getMedicationAudioVariants`, `voiceMode: "hvpt"`) in `audioService.js` so drug pronunciations rotate across Matilda, Roger, Alice, and Charlie without repeating the same speaker back-to-back.
  - Updated `AudioPronounceButton` with `onPlayEnd`, `voiceMode`, and `isExternallyPlaying` props.
  - Replaced simultaneous Pair Preview highlighting in `NewTermBriefing` with strictly **1-by-1 audio-locked Tall Man background highlighting** (`speakingSide: "A" | "B" | null`): neither Tall Man run has a background highlight when idle; ONLY Drug 1's differing letters highlight while Drug 1 is spoken, and ONLY Drug 2's differing letters highlight while Drug 2 is spoken, with an automatic `1 → 2` card-entry walkthrough plus a `"Listen 1 → 2"` replay pill.
- **English-Only `eleven_turbo_v2` Standard American (`en-US`) HVPT Voice Refinement:**
  - Archived British/Australian (`archive/audio/elevenlabs-non-us/`) and `eleven_multilingual_v2` (`archive/audio/elevenlabs-multilingual-v2/`) clips outside `public/` after diagnosing that `eleven_multilingual_v2` auto-detected standalone pharmaceutical names into non-English accents.
  - Regenerated all 400 static MP3 clips on ElevenLabs' strictly **English-only `eleven_turbo_v2`** (`langs: 1`, `stability: 0.85`, `similarity_boost: 0.80`) across 4 Standard American voices: **Bella** (US-F default), **Eric** (US-M), **Matilda** (US-F), and **Brian** (US-M) — `1.82 MB` total, `0` orphans.
- **Verification (All Passed):**
  - `node scripts/validateLasaAudio.js`: `400/400` valid MP3 clips (`1.82 MB`) across `bella, eric, matilda, brian`, `0` orphans.
  - `node scripts/auditStageCognitiveLoad.js`: PASSED (`20` regular stages, `4` Unit Mastery stages, `50` pairs, `4` dance sprites).
  - Headless Chrome (`390×844` & `1280×800`): verified `seqStep1: [true, false]`, `seqStep2: [false, true]`, `idleAfterEnd: 0`, all 4 English-only Standard American voices (`bella`, `brian`, `eric`, `matilda`) rotated cleanly with zero audio/console errors and zero viewport overflow.
  - `npm run lint` (`0 errors, 0 warnings`), `node scripts/auditThemeSurfaces.js` (`0 unreviewed literals`), `testPhase6A.js`, and `npm run build` (`✓ built in 1.54s`) all passed. No Supabase SQL migrations were changed.


## Blocked-by-Stage Acquisition & Multi-Talker HVPT Transfer Log
- **1 Consistent Voice Per Regular Stage → Full 4-Voice HVPT on Mastery & Practice (`src/services/audioService.js`, `src/pages/Lesson/LessonSession.jsx`, `src/components/NewTermBriefing/NewTermBriefing.jsx`, `src/components/AudioPronounceButton/AudioPronounceButton.jsx`):**
  - Added `resolveStageVoiceKey(lesson)`, `setSessionVoice(voiceKey)`, and `getSessionVoice()` in `audioService.js` and aligned `collectStageAudioUrls` so `StageLoadingScreen` preloads the stage's exact voice MP3s.
  - Balanced all 20 regular stages evenly across the 4 English-only Standard American speakers (`bella: 5, eric: 5, matilda: 5, brian: 5`), pinning 1 consistent speaker across every Pair Preview card and retrieval question within each regular stage (eliminating mid-stage talker-normalization friction while retaining 1-by-1 audio-locked Tall Man highlighting).
  - Unit Mastery (`4/4` mastery stages) and Practice Hub (SRS review) clear the stage voice lock (`null`) to run full **4-voice mixed HVPT rotation** for speaker-independent transfer.
- **Verified Post-2020 HVPT References Recorded (`docs/thesis-plan/RESEARCH_BACKING.md`, `AGENTS.md`, `GEMINI.md`):**
  - Added verified APA 7th citations and DOIs for Fuhrmeister & Myers (2020, `10.3758/s13414-019-01925-y`), Zhang, Cheng, & Zhang (2021, `10.1044/2021_JSLHR-21-00181`), and Uchihara, Karas, & Thomson (2025, `10.1017/S0272263125100879`), plus updated `AGENTS.md` and `GEMINI.md` recall notes for all future agents.
