# CURRENT TASK — Phase 4.6 (UX Polish & Contextual Guidance): Smooth Animations, Multi-Page Pilly Guides & First-Time Challenge Briefings

**Scope:** Implement **Phase 4.6 ONLY** from `docs/thesis-plan/ROADMAP.md` on `feat/thesis-final-product`.
**Do NOT implement** Phase 5 (Auth enforcement / `ProtectedRoute` lockout / `AdminRoute` / `/admin` console / CMS overlays) and do **NOT** install new heavy animation packages (keep zero new npm dependencies — use pure GPU-composited CSS transitions & keyframes matching `package.json`).

---

## Requirements Covered
1. **Smooth UI Animations & Transitions (Zero New Dependencies):**
   - Cohesive, fast (`180ms–260ms`), GPU-composited CSS animations (`transform` & `opacity`) for `<PillyDialogueBox />` entrance/expression swap, spotlight ring transitions between steps, route/zone transitions, dialog entrances, and tactile micro-interactions on buttons, cards, and map nodes.
   - Strict `@media (prefers-reduced-motion: reduce)` compliance across every animation.
2. **Unified Per-Context `seen_guides` State & Multi-Page Forceful Pilly Guides:**
   - Extend onboarding persistence from a single boolean (`has_completed_onboarding`) to a unified `seen_guides` map (`{ learn: true, shop: true, practice_hub: true, quests_board: true, profile_analytics: true, mode_look_alike: true, ... }`) persisted in Supabase `profiles` + `localStorage` fallback, **100% backward-compatible** with `has_completed_onboarding`.
   - On a user's first visit to **Shop**, **Practice Hub**, **Quests**, or **Profile**, automatically trigger a concise (1–3 step) forceful Pilly spotlight tour dimming & blocking outside clicks while pulsing/arrow-pointing at the page's core controls.
3. **First-Time Encounter Guides for Unseen Levels / Challenge Modes (`LessonSession.jsx`):**
   - Track seen challenge modes / capstone types inside `seen_guides` (`mode_look_alike`, `mode_sound_alike`, `mode_tall_man`, `mode_matching`, `mode_dispensing_defense`, `mode_unit_mastery`).
   - Whenever a learner enters a challenge mode (or Unit Mastery capstone) they have never seen before, Pilly pauses gameplay interaction at the start of that question/level and delivers a quick, forceful VN spotlight briefing highlighting the primary interaction area/button before gameplay proceeds.

---

## Context & Constraints
- **Stack Check (`package.json`):** React 19, Vite 8, React Router 8, Lucide React, Supabase JS. **No Framer Motion / GSAP installed** — implement all animations cleanly with native CSS `@keyframes` and transitions in `src/styles/animations.css` so bundle size stays lean.
- **Asset Configs:** Continue using `src/config/pillyAssets.js` (`pilly-neutral.png`, `pilly-happy.png`, `pilly-thinking.png`, `pilly-warning.png`, `pilly-silhouette.png`) — never reference `icon-energy.png` as Pilly.
- **Zero Soft-Lock & Non-Overlap Rules:**
  - Never trigger a contextual guide on a page while a modal is open (`GuidebookModal`, `OutOfHeartsModal`, `NpcEncounterModal`, etc.).
  - Never trigger a secondary guide on `/learn` while `learn` onboarding is still incomplete.
  - On narrow/mobile screens where a target selector may not exist or be hidden, always provide a responsive fallback selector (or gracefully fall back to a centered Pilly VN briefing if no DOM element is visible) so no user can ever be trapped.
  - Preserve **all 5 existing regression suites** (`scripts/testPhase1.js` through `scripts/testPhase45.js`) with zero regressions.

---

## File-by-File Technical Specification

### 1. Minimal SQL Migration & Backward-Compatible `seen_guides` Persistence
**Files:**
- `supabase/migrations/05_contextual_guides_ux.sql` *(Create New)*
- `src/data/supabase_schema.sql` *(Edit — append Migration 05)*
- `src/data/user.json` *(Edit)*
- `src/services/userService.js` *(Edit)*

#### `supabase/migrations/05_contextual_guides_ux.sql`
Idempotent PostgreSQL migration:
```sql
-- Phase 4.6 (UX Polish & Contextual Guidance): per-page and per-challenge-mode seen_guides map.
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS seen_guides JSONB NOT NULL DEFAULT '{}'::jsonb;
```
Append this exact migration to `src/data/supabase_schema.sql`.

#### `src/data/user.json`
Add default seed field:
- `"seen_guides": {}`

#### `src/services/userService.js`
1. Add helper `normalizeSeenGuides(rawSeenGuides, hasCompletedOnboarding)`:
   - Coerces valid string keys with truthy values into `{ [key]: true }`.
   - **Graceful backward compatibility:** If `Boolean(hasCompletedOnboarding)` is true, automatically ensures `seen_guides.learn = true`. Conversely, in `normalizeUserData`, set `has_completed_onboarding: Boolean(raw.has_completed_onboarding || normalizedSeenGuides.learn)`.
2. Update `DEFAULT_GUEST_PROFILE`, `fetchCloudProfile`, and `syncToCloud` to include `seen_guides`.
3. **Cloud Reload Safety Fallback:** Cache `duoclongo_seen_guides_${userId}` in `localStorage` and union-merge with cloud `data.seen_guides` in `fetchCloudProfile` (preserving existing `duoclongo_onboarding_completed_${userId}` fallback too) so a Cloud Mode user never replays finished guides even if migration 05 hasn't been applied yet.
4. Export `markGuideSeen(guideId)`:
   - Validates non-empty string `guideId`.
   - Idempotently sets `seen_guides = { ...currentUser.seen_guides, [guideId]: true }`.
   - If `guideId === "learn"`, also sets `has_completed_onboarding: true`.
   - Persists to `localStorage`, queues serialized `syncToCloud`, dispatches `duoclongo:user-updated`, and returns updated user.
   - Refactor `markOnboardingComplete()` to delegate directly to `markGuideSeen("learn")` so all Phase 4.5 callers and tests remain 100% compatible.
5. Update `resetDemoUserProgress()` and `resetUserProgress()` to clear `seen_guides: {}` and remove `duoclongo_seen_guides_${userId}` from `localStorage`.

---

### 2. Reusable `<ContextualGuide />` Spotlight Engine & Guide Helper
**Files:**
- `src/components/ContextualGuide/ContextualGuide.jsx` *(Create New)*
- `src/components/ContextualGuide/ContextualGuide.css` *(Create New)*
- `src/components/OnboardingTour/OnboardingTour.jsx` *(Edit — thin wrapper around `<ContextualGuide />`)*
- `src/services/pillyService.js` *(Edit)*

#### `src/services/pillyService.js`
Add and export pure helper functions:
1. `hasSeenGuide(user, guideId)` — returns `Boolean(user?.seen_guides?.[guideId] || (guideId === "learn" && user?.has_completed_onboarding))`.
2. `shouldShowGuide({ user, guideId, loading = false, modalOpen = false, enabled = true })` — returns `Boolean(enabled && !loading && user && guideId && !modalOpen && !hasSeenGuide(user, guideId))`.
3. `getChallengeModeGuideId({ lesson, question })`:
   - Maps the active session/question to its canonical first-encounter guide key:
     - If `lesson?.isMasteryLevel || lesson?.type === "unit_mastery"` and the user hasn't seen `"mode_unit_mastery"` → `"mode_unit_mastery"`
     - Else maps `classifyQuestionDriver(question)` (from `analyticsService.js` / `userService.js`):
       - `"look_alike"` → `"mode_look_alike"`
       - `"sound_alike"` → `"mode_sound_alike"`
       - `"tall_man"` → `"mode_tall_man"`
       - `"matching"` → `"mode_matching"`
       - `"dispensing_defense"` → `"mode_dispensing_defense"`
4. Keep `shouldStartOnboarding`, `resolveOnboardingTarget`, `getPendingNarrativeBeat`, `advancePillyDialogue`, and `getSpotlightGeometry` fully intact and backward-compatible.

#### `src/components/ContextualGuide/ContextualGuide.jsx` & `ContextualGuide.css`
Extract and enhance the battle-tested 4-panel cutout scrim spotlight engine from `OnboardingTour.jsx`:
- **Props:**
  ```js
  {
    guideId,               // string key in seen_guides (e.g. "learn", "shop", "practice_hub", "mode_tall_man")
    steps = [],            // array of guide step objects
    onComplete,            // optional callback after markGuideSeen(guideId) finishes
    onStepChange,          // optional callback (stepIndex, step)
    badgePrefix = "Step",  // e.g. "Step 1 of 3" or "First-Time Briefing" when steps.length === 1
    persistOnFinish = true // calls markGuideSeen(guideId) when final step finishes
  }
  ```
- **Smooth Step-to-Step Spotlight Transitions:**
  - Add a `.spotlight-transitioning` class briefly (`280ms`) when `step.id` changes so `.onboarding-highlight` and `.onboarding-arrow` smoothly morph (`top`, `left`, `width`, `height`) from the previous button to the next target! Remove the transition class immediately during scroll/resize so frame tracking stays locked with zero rubber-banding.
  - Keep all 4 cutout scrim panels (`pointer-events: auto`, capture-phase click/mousedown/touchstart blocker, Tab focus trap, Escape blocked on forceful tours) intact.
  - **Missing Target Grace:** If a step has `allowFloatingFallback: true` and its target is not mounted/visible after a short check (`~250ms`), display a centered dimmed backdrop + `<PillyDialogueBox />` with `Next ▸` so the learner still gets the briefing and can never get stuck!
  - If the final step has `requireTargetClick: true`, allow the native target click to proceed while calling `markGuideSeen(guideId)`; if `requireTargetClick: false`, clicking `Next ▸` on the final line calls `markGuideSeen(guideId)` and unmounts cleanly.

#### `src/components/OnboardingTour/OnboardingTour.jsx`
- Refactor into a clean thin wrapper around `<ContextualGuide guideId="learn" steps={ONBOARDING_STEPS} />` while still dispatching `window.dispatchEvent(new Event("duoclongo:onboarding-started"))` on mount so all Phase 4.5 tests pass unchanged.

---

### 3. Contextual Guide Scripts Registry (`src/data/pillyScripts.js`)
**File:** `src/data/pillyScripts.js` *(Edit)*

Keep `ONBOARDING_STEPS`, `ZONE_NARRATIVE_BEATS`, and `MILESTONE_NARRATIVE_BEATS` intact, and add `CONTEXTUAL_GUIDES`:

1. **Secondary Hub Guides (Forceful Spotlight Tours):**
   - **`shop`** (3 concise steps):
     1. `[data-guide-target="shop-balances"]` (`excited`, `requireTargetClick: false`): Introduces Hearts & Diamonds balance earned from stages, quests, and NPCs.
     2. `[data-guide-target="shop-powerups"]` (`guide`, `requireTargetClick: false`): Explains Heart Refills and Streak Freezes.
     3. `[data-guide-target="shop-customizations"]` (`proud`, `requireTargetClick: false`): Highlights collectible Site Themes, Profile Avatars, and Emblems.
   - **`practice_hub`** (2 concise steps):
     1. `[data-guide-target="practice-modes"]` (`excited`, `requireTargetClick: false`): Explains the 4 zero-penalty review modes (Spaced Review, Mistakes, Quick Practice, Audio) and +1 Heart restoration.
     2. `[data-guide-target="practice-reference-search"]` (`guide`, `requireTargetClick: false`): Highlights the searchable 50-pair FDA/ISMP Confusable Medication Pairs Reference across Levels 1–5.
   - **`quests_board`** (2 concise steps):
     1. `[data-guide-target="quests-progression"]` (`guide`, `requireTargetClick: false`): Explains Progression Quests tied to your 4 Pharmacy Zones.
     2. `[data-guide-target="quests-daily"]` (`proud`, `requireTargetClick: false`): Explains midnight-resetting Daily Quests and one-time Global Achievements.
   - **`profile_analytics`** (2 concise steps):
     1. `[data-guide-target="profile-analytics"]` (`guide`, `requireTargetClick: false`): Highlights Longitudinal Accuracy and Error Vulnerability Patterns so interns can target weak LASA drivers.
     2. `[data-guide-target="profile-stage-matrix"]` (`proud`, `requireTargetClick: false`): Explains the 24-Stage Pharmacy Zone Star Matrix tracking progress toward 24/24 Platinum clearance.

2. **First-Time Challenge Mode & Capstone Briefings (1–2 quick steps in `LessonSession.jsx`):**
   - **`mode_look_alike`**: Targets `[data-guide-target="lesson-question-stage"]` (`guide`) + `[data-guide-target="lesson-check-btn"]` (`proud`, `allowFloatingFallback: true`). Explains comparing every syllable visually and pressing **CHECK** (or `Enter`) to submit.
   - **`mode_sound_alike`**: Targets `[data-guide-target="lesson-question-stage"]` (`thinking`). Explains playing the spoken audio clip (and using replay/speed controls) to distinguish sound-alike drug names by ear.
   - **`mode_tall_man`**: Targets `[data-guide-target="lesson-question-stage"]` (`alert`). Explains typing exact FDA/ISMP **TALLman** uppercase/lowercase letters on the distinguishing syllable — capitalization counts!
   - **`mode_matching`**: Targets `[data-guide-target="lesson-question-stage"]` (`guide`). Explains tapping a drug on one side and its commonly confused LASA counterpart on the other to link all pairs.
   - **`mode_dispensing_defense`**: Targets `[data-guide-target="lesson-question-stage"]` (`alert`). Explains reviewing the Simulated Prescription Order card (indication, dosage, quantity) carefully to reject dangerous look-alike substitutions.
   - **`mode_unit_mastery`**: Targets `[data-guide-target="lesson-progress-header"]` (`proud`). Explains the Unit Mastery Capstone: unassisted recall across the unit's high-risk pairs, aiming for **0 errors (4-Star Platinum)** to unlock the next zone.

---

### 4. Wire Target Anchors & `<ContextualGuide />` Into Hubs & `LessonSession.jsx`
**Files:**
- `src/pages/Shop/Shop.jsx` *(Edit)*
- `src/pages/Practice/Practice.jsx` *(Edit)*
- `src/pages/Quests/Quests.jsx` *(Edit)*
- `src/pages/Profile/Profile.jsx` & `src/pages/Profile/LearningAnalytics.jsx` *(Edit)*
- `src/pages/Lesson/LessonSession.jsx` *(Edit)*

#### Wiring Details:
1. **`Shop.jsx`**:
   - Add `data-guide-target="shop-balances"` on `.shop-balances-group`, `data-guide-target="shop-powerups"` on the Power-Ups section, and `data-guide-target="shop-customizations"` on the Customizations/Themes section.
   - Render `<ContextualGuide guideId="shop" steps={CONTEXTUAL_GUIDES.shop} />` when `shouldShowGuide({ user, guideId: "shop" })` is true.
2. **`Practice.jsx`**:
   - Add `data-guide-target="practice-modes"` on `.practice-modes-section` and `data-guide-target="practice-reference-search"` on the reference search/filter header.
   - Render `<ContextualGuide guideId="practice_hub" steps={CONTEXTUAL_GUIDES.practice_hub} />` when `shouldShowGuide({ user, guideId: "practice_hub", loading })` is true.
3. **`Quests.jsx`**:
   - Add `data-guide-target="quests-progression"` on the Progression Quests section and `data-guide-target="quests-daily"` on the Daily Quests section.
   - Render `<ContextualGuide guideId="quests_board" steps={CONTEXTUAL_GUIDES.quests_board} />` when `shouldShowGuide({ user, guideId: "quests_board" })` is true.
4. **`Profile.jsx` & `LearningAnalytics.jsx`**:
   - Add `data-guide-target="profile-analytics"` on the Longitudinal Accuracy / Vulnerability container and `data-guide-target="profile-stage-matrix"` on the 24-Stage Star Matrix container.
   - Render `<ContextualGuide guideId="profile_analytics" steps={CONTEXTUAL_GUIDES.profile_analytics} />` when `shouldShowGuide({ user, guideId: "profile_analytics" })` is true.
5. **`LessonSession.jsx` (First-Time Challenge Mode Briefing + Pause Guard):**
   - Load and subscribe to `user` state (`getCurrentUser()` + `duoclongo:user-updated` listener) cleanly alongside existing `hearts` state.
   - Add `data-guide-target="lesson-progress-header"` on `.lesson-runner-header`, `data-guide-target="lesson-question-stage"` on `.lesson-runner-content`, and `data-guide-target="lesson-check-btn"` on `.lesson-check-btn`.
   - Compute `activeModeGuideId = (!loading && lesson && session && !session.isCompleted && !currentEvaluation && currentQuestion) ? getChallengeModeGuideId({ lesson, question: currentQuestion, user }) : null`.
   - When `activeModeGuideId && shouldShowGuide({ user, guideId: activeModeGuideId })` is true:
     - Render `<ContextualGuide guideId={activeModeGuideId} steps={CONTEXTUAL_GUIDES[activeModeGuideId]} badgePrefix="Mode Guide" />`.
     - Guard `handleCheckAnswer` and `handleDeveloperOverride` so answers cannot be submitted while the guide overlay is active (pausing gameplay action until Pilly finishes the quick briefing!).

---

### 5. Cohesive Lightweight UI Animations & Transitions
**Files:**
- `src/styles/animations.css` *(Create New)*
- `src/index.css` *(Edit — `@import './styles/animations.css';`)*
- `src/components/PillyDialogue/PillyDialogueBox.css` *(Edit)*
- `src/components/Layout/AppLayout.jsx` *(Edit — key route transition wrapper on `location.pathname`)*
- `src/pages/Learn/Learn.jsx` *(Edit — key zone transition wrapper on `zone.zoneKey`)*
- `src/components/PharmacyMap/PharmacyMap.css` *(Edit — tactile node/tab hover & zone transition polish)*
- `src/components/PharmacyMap/NpcEncounterModal.css` *(Edit — smooth dialog entrance)*

#### Animation Specifications (`src/styles/animations.css`):
- `@keyframes uiViewEnter`: `from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); }` (`220ms cubic-bezier(0.22, 1, 0.36, 1)`).
- `@keyframes pillyBoxEnterBottom` / `@keyframes pillyBoxEnterTop`: Crisp `240ms cubic-bezier(0.22, 1, 0.36, 1)` slide + fade entrance for `<PillyDialogueBox />`.
- `@keyframes pillyPortraitPop`: Subtle `200ms ease-out` scale/fade refresh (`0.94 → 1`) whenever Pilly's expression changes (`key={expression}` on portrait `<img>`).
- `@keyframes dialogPopIn`: Smooth `200ms cubic-bezier(0.22, 1, 0.36, 1)` entrance (`opacity: 0; transform: scale(0.96) translateY(8px)`) for native `<dialog>` modals (`.npc-encounter-dialog[open]`).
- **Tactile Micro-Interactions:** Subtle `140ms ease` GPU-composited hover lift (`translateY(-2px)`) and press compress (`translateY(1px) scale(0.985)`) on `.duo-button:not(:disabled)`, `.learn-zone-tab`, `.pharmacy-node-circle[href]`, `.pharmacy-npc-pin`, `.quest-card`, `.shop-item-card`, `.shop-theme-card`, and `.practice-mode-card`.
- **Global Accessibility Override:**
  ```css
  @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.01ms !important;
      }
  }
  ```

---

## Verification Checklist (Must Pass Before Finishing Phase 4.6)

1. **Static & Build Checks:**
   - `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js` passes with **0 errors and 0 warnings**.
   - `npm run build` succeeds cleanly with zero new packages added to `package.json`.
2. **Automated Regression Tests:**
   - `node scripts/testPhase1.js`, `testPhase2.js`, `testPhase3.js`, `testPhase4.js`, and `testPhase45.js` all pass with zero regressions.
   - Add `scripts/testPhase46.js` covering:
     - `seen_guides` normalization, bidirectional backward compatibility with `has_completed_onboarding`, `markGuideSeen(guideId)` idempotency, localStorage + mocked Cloud Mode merge, and full reset via `resetDemoUserProgress()`.
     - `shouldShowGuide` and `getChallengeModeGuideId` for every hub (`shop`, `practice_hub`, `quests_board`, `profile_analytics`) and every challenge mode (`mode_look_alike`, `mode_sound_alike`, `mode_tall_man`, `mode_matching`, `mode_dispensing_defense`, `mode_unit_mastery`).
     - Target selector parity: every `targetSelector` in `CONTEXTUAL_GUIDES` matches an actual `data-guide-target` rendered by `Shop.jsx`, `Practice.jsx`, `Quests.jsx`, `Profile.jsx`/`LearningAnalytics.jsx`, and `LessonSession.jsx`.
     - `<ContextualGuide />` renders Pilly dialogue with smooth spotlight styling, never renders `icon-energy.png`, and `05_contextual_guides_ux.sql` matches appended `supabase_schema.sql`.
3. **Handoff Log:**
   - Append a `## Phase 4.6 Execution Log` section at the bottom of `docs/thesis-plan/CURRENT_TASK.md` detailing every file created/modified, exact SQL migration steps (`05_contextual_guides_ux.sql`), verification results, and a concise manual browser test checklist for desktop & mobile (`<= 768px`).

## Phase 4.6 Execution Log

Implemented on `feat/thesis-final-product` over the existing Phase 1–4.5 and generated-assets workspace. No Phase 5 work, package changes, asset/config edits, or commit was made.

### Files created

- `supabase/migrations/05_contextual_guides_ux.sql`: idempotent `seen_guides` JSONB profile column.
- `src/components/ContextualGuide/ContextualGuide.jsx` and `.css`: reusable four-panel spotlight engine, native forced-target activation, focus containment, 280 ms transition window, scroll/resize transition cancellation, live target tracking, and centered floating fallback after 250 ms. Recovery also handles a target disappearing after it was initially resolved. Oversized sections receive a bounded visual focus so VN controls remain reachable.
- `src/hooks/useGuideModalOpen.js`: shared visibility guard for native/custom dialogs and mobile HUD overlays, tracked with MutationObserver.
- `src/styles/animations.css`: route/zone entrances, Pilly entrances and expression refresh, dialog entrances, composited tactile interactions, and global reduced-motion override.
- `scripts/testPhase46.js`: guide normalization and legacy compatibility, concurrent marking, local/cloud reload and reset, account isolation/corrupt caches, migration 05-only and 04+05 compatibility retries, all hub/mode IDs and selector declarations, rendered floating guides and analytics anchors, answer-pause guards, CSS rules, and migration alignment.

### Files modified

- `src/data/supabase_schema.sql`, `src/data/user.json`: exact migration append and empty `seen_guides` seed.
- `src/services/userService.js`: bidirectional legacy onboarding normalization, per-account guide cache merge/write/cleanup, serialized `markGuideSeen`, legacy helper delegation, compatible cloud payload retries that retain cosmetic/analytics fields, and clean demo/cloud resets.
- `src/services/pillyService.js`: `hasSeenGuide`, `shouldShowGuide`, and canonical challenge-mode/capstone mapping. Existing Phase 4.5 helpers remain available.
- `src/data/pillyScripts.js`: hub guides for Shop, Practice, Quests, and Profile, plus all six first-time challenge/capstone guide banks; existing onboarding/narrative registries retained.
- `src/components/OnboardingTour/OnboardingTour.jsx` and `.css`: thin learn-guide wrapper retaining the onboarding-start event; spotlight styles moved to ContextualGuide.
- `src/components/PillyDialogue/PillyDialogueBox.jsx` and `.css`: expression-keyed portrait refresh and combined entrance/portrait animations; existing `getPillyAsset` registry retained.
- `src/pages/Shop/Shop.jsx`, `src/pages/Practice/Practice.jsx`, `src/pages/Quests/Quests.jsx`, `src/pages/Profile/Profile.jsx`, `src/pages/Profile/LearningAnalytics.jsx`: guide mounts, target anchors, modal guards; Practice now subscribes to profile updates so completed guides stay dismissed.
- `src/pages/Lesson/LessonSession.jsx`: profile load/subscription, mode guide selection, three lesson anchors, and guards for answer selection, normal submission, CHECK, and developer overrides while a briefing is active. Mastery briefing is shown first; unseen question drivers can receive their own briefings afterward.
- `src/components/Layout/AppLayout.jsx`, `src/pages/Learn/Learn.jsx`: pathname-keyed route entrance and zone-keyed map entrance, retaining the persistent HUD and existing modal ownership.
- `src/index.css`, `src/components/PharmacyMap/PharmacyMap.css`, `src/components/PharmacyMap/NpcEncounterModal.css`: shared animation import, focus polish, and native-dialog entrance.
- `scripts/testPhase45.js`: migration 04 alignment assertion now checks containment because migration 05 follows it; all other Phase 4.5 assertions retained.
- `docs/thesis-plan/CURRENT_TASK.md`: this handoff log.

### Exact SQL migration steps

1. Confirm migrations 01–04 have been applied to the intended Supabase project.
2. Open that project's SQL Editor and execute the entire `supabase/migrations/05_contextual_guides_ux.sql` file:

```sql
-- Phase 4.6 (UX Polish & Contextual Guidance): per-page and per-challenge-mode seen_guides map.
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS seen_guides JSONB NOT NULL DEFAULT '{}'::jsonb;
```

3. Confirm `public.profiles.seen_guides` is JSONB, NOT NULL, with default `{}`. The statement can be safely re-run. Fresh schema setup includes the exact same migration in `src/data/supabase_schema.sql`.
4. With a Cloud Mode account, finish one hub and one mode guide, reload, and verify the map retains both keys. Existing `has_completed_onboarding = true` accounts automatically receive `seen_guides.learn = true`; completing learn also updates the legacy boolean.

Migration SQL/schema alignment and missing-column behavior were tested locally with mocked transport. No live Supabase migration was executed.

### Verification results

- `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js`: exit 0, **0 errors and 0 warnings**.
- `node scripts/testPhase1.js`: exit 0; progression, rewards, demo persistence, and mocked cloud regression assertions passed.
- `node scripts/testPhase2.js`: exit 0; all four zone component-render checks passed.
- `node scripts/testPhase3.js`: exit 0; NPC pools, rendering, randomization, rewards, replay, and mastery checks passed.
- `node scripts/testPhase4.js`: exit 0; search, cosmetics, cloud failure/concurrency, analytics, reset, and Profile matrix checks passed.
- `node scripts/testPhase45.js`: exit 0; dialogue, selectors, responsive fallback, narrative isolation/mastery, persistence/reset, cloud compatibility, and migration checks passed.
- `node scripts/testPhase46.js`: exit 0; normalization, backward compatibility, concurrent persistence/reload/reset, migration compatibility, hub/mode IDs/selectors, guide rendering, pause guards, animations, and schema alignment passed.
- `npm run build`: exit 0; 2,005 modules transformed; zero build errors. Existing Vite advisory for chunks larger than 500 kB remains (main JS approximately 2,411.48 kB / 342.54 kB gzip).
- `git diff -- package.json package-lock.json`: empty; **zero new dependencies**.

### Manual desktop/mobile browser checklist (pending)

- [ ] Desktop: clear demo progress and complete the original five-step Learn tour. Verify native Shelving → Storage switching and Stage 1 launch, persistent HUD, and unchanged 24/24 Platinum gates.
- [ ] First visits to Shop (3 steps), Practice (2), Quests (2), and Profile (2): verify Pilly highlights the intended targets, blocks outside clicks, contains Tab focus, ignores Escape, and persists completion. Reload/revisit each page to confirm no repeat.
- [ ] Enter all five challenge drivers plus Unit Mastery: verify the proper first-time briefing and that CHECK, Enter, answer selection, and developer overrides cannot submit during it. Finish the briefing, answer normally, and verify normal hearts/rewards/telemetry. Revisit a seen mode; verify no repeat briefing.
- [ ] On a mixed-mode session, confirm new drivers are introduced once; on a capstone, confirm the mastery guide precedes any unseen question-mode guide.
- [ ] Resize/scroll during each step: confirm live ring/arrow alignment and transition cancellation during movement. Hide/unmount a target initially and after resolution; confirm centered fallback after about 250 ms and working Next. Restore the target and confirm recovery.
- [ ] Mobile at 320 px, 375 px, and 768 px: verify readable VN content and reachable controls, mobile HUD fallback, bounded highlights on tall sections, and no overlap with bottom navigation. Rotate across the desktop breakpoint.
- [ ] Open Guidebook, Overview, NPC, OutOfHearts, mobile navigation, or quest popover: confirm no overlapping guide. Close the modal and confirm the pending guide resumes.
- [ ] Enable reduced motion: confirm instant typewriter text, minimal transitions, and stable accessible highlights. Confirm generated Pilly portraits and existing Zone/NPC art remain intact.
- [ ] Cloud Mode before/after migration 05: finish guides, reload, switch accounts, and reset progress. Confirm cached completion prevents repeats while the migration is pending and cosmetic/analytics updates continue syncing. Verify both cloud reset and Reset Demo Data clear guides and legacy onboarding state.
