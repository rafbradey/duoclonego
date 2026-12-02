# CURRENT TASK — Phase 4.5 (Adviser Revision): Pilly VN Dialogue Box, Forceful Onboarding Spotlight & Lightweight 4-Zone Narrative Arc

**Scope:** Implement the **Thesis Adviser Revision ONLY** (logged in `docs/thesis-plan/ROADMAP.md` as Phase 4.5) on top of the current Phase 4 workspace before Phase 5.  
**Do NOT implement** Phase 5 (Auth enforcement / `ProtectedRoute` lockout / `AdminRoute` / `/admin` console / CMS overlays) in this task.

---

## Adviser Requirements Covered
1. **Visual Novel (VN) Dialogue Box for Mascot "Pilly":**
   - Whenever Pilly speaks, render a Visual Novel–style dialogue box featuring Pilly's portrait/sprite slot, `"Pilly"` nameplate, typewriter text animation with click-to-complete / click-to-advance, keyboard support, and clean dismissal.
2. **Forceful First-Time User Onboarding Spotlight:**
   - On a user's very first open (`has_completed_onboarding === false`, persisted in Supabase `profiles` + `localStorage` fallback), Pilly forcefully guides the user step-by-step through the core interface on `/learn`.
   - Everything on screen is dimmed and **uninteractable** (`pointer-events` blocked), **EXCEPT** the exact highlighted target button the user is instructed to click.
   - The active target button visually stands out via an elevated spotlight cutout, a **throbbing/pulsing ring animation**, and an **animated bouncing directional arrow**.
3. **Lightweight 4-Zone Narrative Arc (Duolingo-Inspired, Non-Intrusive):**
   - Frame the 4 pharmacy zones as a Pharmacy Intern earning safety clearance across **Storage → Shelving → Prescription Counter → Counseling Booth**.
   - Keep it crisp and non-intrusive: brief 2–3 line zone intro beats (and a final all-zones mastery beat) delivered via `<PillyDialogueBox />`, each shown **only once** per user (`seen_narrative_beats`), with an optional `"Briefing"` button in each unlocked zone to replay on demand. Do **not** slow down drills or add story-heavy interruptions.

---

## Context & Constraints
- **Existing Mascot Assets:** Reuse the bundled assets in `src/assets/mascot/` (`mascot_main.png`, `mascot_energy.png`, `mascot_fill.png`) with expression-specific portrait styling/badges — zero external image dependencies.
- **Stacking-Context-Safe Spotlight:** Because `AppLayout.jsx` (`Sidebar`, `RightInfoBar`, mobile sticky header) and `PharmacyMap.jsx` use sticky/overflow/positioned containers, do **NOT** rely solely on raising a target's CSS `z-index` above a single full-screen overlay (which breaks across stacking contexts). Use a **4-panel cutout scrim** (`top`, `bottom`, `left`, `right` fixed backdrop blockers around the target's `getBoundingClientRect()`) so the target stays 100% natively clickable inside the cutout while every pixel outside the cutout is dimmed and click-blocked.
- **Zero Soft-Lock Guarantee:**
  - Never block the user if a target element is briefly unmounted (wait via `requestAnimationFrame`/`MutationObserver` and handle responsive desktop vs. mobile fallback selectors cleanly).
  - Never trigger the forceful tour on `/lesson/*`, `/unit/*/mastery`, `/login`, or `/` — only on `/learn` when `user && !user.has_completed_onboarding`.
  - If `prefers-reduced-motion: reduce` is active, disable typewriter delay (reveal text immediately) and tone down pulse/bounce animations while preserving clear visual highlight borders.
- **No Regressions:** Preserve all Phase 1–4 mechanics, existing modals (`GuidebookModal`, `UnitDescriptionModal`, `OutOfHeartsModal`, `NpcEncounterModal`), and all 4 existing regression suites (`scripts/testPhase1.js`–`testPhase4.js`).

---

## File-by-File Technical Specification

### 1. Minimal SQL Migration & Persistence Alignment
**Files:**
- `supabase/migrations/04_adviser_onboarding_narrative.sql` *(Create New)*
- `src/data/supabase_schema.sql` *(Edit — append Migration 04 section)*
- `src/data/user.json` *(Edit)*
- `src/services/userService.js` *(Edit)*

#### `supabase/migrations/04_adviser_onboarding_narrative.sql`
Idempotent PostgreSQL migration:
```sql
-- Phase 4.5 (Adviser Revision): Pilly first-time onboarding & lightweight zone narrative state.
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS has_completed_onboarding BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS seen_narrative_beats JSONB NOT NULL DEFAULT '[]'::jsonb;
```
Append the exact same statement to `src/data/supabase_schema.sql`.

#### `src/data/user.json`
Add default seed fields:
- `"has_completed_onboarding": false`
- `"seen_narrative_beats": []`

#### `src/services/userService.js`
1. Normalize and persist `has_completed_onboarding` (boolean, default `false`) and `seen_narrative_beats` (deduplicated string array, default `[]`) in `normalizeUserData`, `DEFAULT_GUEST_PROFILE`, `fetchCloudProfile`, and `syncToCloud`.
2. **Cloud Reload Safety Fallback:** Cache `duoclongo_onboarding_completed_${userId}` and `duoclongo_seen_beats_${userId}` in `localStorage` and merge with cloud state in `fetchCloudProfile` (`Boolean(data.has_completed_onboarding || cachedOnboarding)`, union of `seen_narrative_beats`) so a Cloud Mode test user is never trapped in an onboarding loop if migration 04 hasn't been applied yet.
3. Export two dedicated helpers (routed through the serialized profile save/sync flow):
   - `export async function markOnboardingComplete()` — sets `has_completed_onboarding: true`, persists locally + syncs to cloud, dispatches `duoclongo:user-updated`, and returns updated user.
   - `export async function markNarrativeBeatSeen(beatId)` — idempotently adds `beatId` to `seen_narrative_beats`, persists locally + syncs to cloud, dispatches `duoclongo:user-updated`, and returns updated user.
4. Update `resetDemoUserProgress()` and `resetUserProgress()` so both clear the cached onboarding/narrative keys and reset `has_completed_onboarding: false` and `seen_narrative_beats: []` (enabling clean onboarding replays during thesis defense demos via "Reset Demo Data").

---

### 2. Pilly Narrative & Onboarding Script Registry
**File:** `src/data/pillyScripts.js` *(Create New)*

Export:
1. **`ONBOARDING_STEPS`** — 5 forceful, responsive steps executed on `/learn`:
   - **Step 1 (`onb_welcome`):**
     - `targetSelector`: `'[data-onboarding-target="zone-selector"]'`
     - `requireTargetClick`: `false` (advance via Pilly VN box `Next ▸`)
     - `expression`: `"excited"`
     - `lines`: 2 short lines introducing **Pilly**, the user's Pharmacy Intern mentor, and the 4-zone clearance path (**Storage → Shelving → Prescription Counter → Counseling Booth**).
   - **Step 2 (`onb_inspect_shelving`):**
     - `targetSelector`: `'[data-onboarding-target="zone-tab-2"]'`
     - `requireTargetClick`: `true` (**Forceful click** — user must click Zone 2 "Shelving"; clicking switches to Zone 2 and advances to Step 3!)
     - `expression`: `"guide"`
     - `actionPrompt`: `"Click Zone 2 (Shelving) to inspect the clearance gate."`
     - `lines`: 1 crisp line instructing the intern to click **2. Shelving** to see how zone clearance works.
   - **Step 3 (`onb_return_storage`):**
     - `targetSelector`: `'[data-onboarding-target="zone-tab-1"]'`
     - `requireTargetClick`: `true` (**Forceful click** — while Zone 2's 24/24 Platinum gate banner is visible, user must click Zone 1 "Storage" to return!)
     - `expression`: `"alert"`
     - `actionPrompt`: `"Click Zone 1 (Storage) to return to your station."`
     - `lines`: 1 crisp line explaining that unlocking the next zone requires **4-Star Platinum (24/24 stars)** across all 6 stages, then directing them back to **1. Storage**.
   - **Step 4 (`onb_hud_safety`):**
     - `targetSelector`: `'[data-onboarding-target="hud-stats-bar"]'`
     - `mobileTargetSelector`: `'[data-onboarding-target="mobile-hud-stats"]'` (auto-selected when desktop target is hidden / `offsetParent === null` on `<= 768px`)
     - `requireTargetClick`: `false` (advance via Pilly VN box `Next ▸`)
     - `expression`: `"default"`
     - `lines`: 2 short lines explaining the HUD's **5 Hearts**, **Diamonds**, and **Active Quests** — plus that the Practice Hub restores lost hearts with zero penalty.
   - **Step 5 (`onb_launch_stage_1`):**
     - `targetSelector`: `'[data-onboarding-target="first-stage-node"]'`
     - `requireTargetClick`: `true` (**Forceful click** — clicking Stage 1 marks onboarding complete via `markOnboardingComplete()` and naturally navigates into `/lesson/level_001`!)
     - `expression`: `"proud"`
     - `actionPrompt`: `"Click Stage 1 to start your first LASA drill!"`
     - `lines`: 1 crisp line clearing the intern for their first Storage drill and pointing straight to Stage 1.

2. **`ZONE_NARRATIVE_BEATS`** — keyed by `zoneKey` (`storage`, `shelving`, `prescription_counter`, `counseling_booth`), each with:
   - `beatId` (e.g., `"zone_intro_storage"`, `"zone_intro_shelving"`, `"zone_intro_prescription_counter"`, `"zone_intro_counseling_booth"`)
   - `title` (e.g., `"Zone 1 Briefing · Storage"`, `"Zone 2 Clearance · Shelving"`, `"Zone 3 Clearance · Prescription Counter"`, `"Zone 4 Rotation · Counseling Booth"`)
   - `lines`: 2–3 short, punchy mentor lines from Pilly framing the clinical safety focus of that zone (no long paragraphs).

3. **`MILESTONE_NARRATIVE_BEATS`**:
   - `milestone_all_zones_mastered`: 3 short congratulatory lines from Pilly when all 4 zones reach 24/24 Platinum (96/96 total stars), awarding full LASA Safety Clearance.

---

### 3. Visual Novel Dialogue Box Component (`<PillyDialogueBox />`)
**Files:**
- `src/components/PillyDialogue/PillyDialogueBox.jsx` *(Create New)*
- `src/components/PillyDialogue/PillyDialogueBox.css` *(Create New)*

Implement a clean, reusable Visual Novel dialogue box:
- **Props:**
  ```js
  {
    lines = [],               // [{ text, expression = "default", speaker = "Pilly" }]
    badgeText = "",           // Optional small context pill e.g. "Step 2 of 5" or "Zone 1 Briefing"
    actionPrompt = "",        // Optional highlighted instruction when waiting on a spotlight click
    hideContinueButton = false,
    allowSkip = false,        // False during forceful onboarding; true for optional zone narrative beats
    position = "bottom",      // "bottom" | "top"
    onComplete,               // Called when final line advances / dismissed
    onSkip                    // Called when Skip is clicked (only when allowSkip === true)
  }
  ```
- **Portrait & Expression Wiring:**
  - Map `expression` to bundled mascot sprites + CSS portrait frame accent:
    - `"default"` / `"guide"` / `"proud"` → `mascot_main.png` (with subtle theme/gold/cyan accent frame)
    - `"excited"` → `mascot_energy.png` (energetic bounce)
    - `"alert"` → `mascot_fill.png` (amber safety alert frame)
  - Render the **"Pilly"** nameplate badge (with subtitle `"Pharmacy Mentor"`) anchored cleanly to the top edge of the VN card.
- **Typewriter Animation & Interaction:**
  - Reveals `currentLine.text` character-by-character (~20–24ms interval), cleanly clearing timers on unmount/line change.
  - Respects `window.matchMedia("(prefers-reduced-motion: reduce)")` (instant full text when reduced motion is preferred).
  - Clicking the dialogue box text area (or pressing `Enter`/`Space` when not focused on another button):
    - If still typing → immediately completes the current line's text.
    - If line is fully revealed and `!hideContinueButton` → advances to the next line, or calls `onComplete()` on the last line.
  - When `hideContinueButton` is `true` and typing finishes, display the `actionPrompt` pill (e.g., pulsing `"Click the highlighted button to continue"`) instead of a Next button so the user knows to click the spotlighted element.
- **Accessible & Responsive:** `role="dialog"` / `aria-live="polite"`, fixed centered card (`max-width: 680px`, `width: calc(100% - 1.5rem)`), cleanly readable down to `320px` width without overlapping mobile navigation.

---

### 4. Forceful First-Time Onboarding Spotlight (`<OnboardingTour />`)
**Files:**
- `src/components/OnboardingTour/OnboardingTour.jsx` *(Create New)*
- `src/components/OnboardingTour/OnboardingTour.css` *(Create New)*

Implement the spotlight orchestrator mounted inside `Learn.jsx` when `!loading && user && !user.has_completed_onboarding`:
- **Target Resolution & Live Tracking:**
  - Resolves `activeStep.targetSelector` (falling back to `activeStep.mobileTargetSelector` if the primary selector is missing or hidden via `rect.width === 0 && rect.height === 0`).
  - Smoothly scrolls the target into view (`scrollIntoView({ behavior: "smooth", block: "center" })`) when the step changes.
  - Tracks `getBoundingClientRect()` continuously on `window` `resize`, `scroll` (capture phase), `ResizeObserver`, and `MutationObserver` so the cutout stays pixel-aligned if the layout shifts.
  - Computes `dialoguePosition = (targetRect.top + targetRect.height / 2) > window.innerHeight * 0.52 ? "top" : "bottom"` so `<PillyDialogueBox />` automatically moves to the opposite half of the screen and never covers the highlighted button!
- **4-Panel Cutout Click-Blocking Scrim:**
  - Renders 4 fixed blocker divs (`top`, `bottom`, `left`, `right`) covering the entire viewport except the exact padded cutout rect around the target element (`padding: 8px`).
  - Blocker divs have `pointer-events: auto; z-index: 9000; background: rgba(7, 13, 18, 0.78)` and call `e.preventDefault(); e.stopPropagation();` on click/mousedown/touchstart so nothing outside the spotlight can be clicked.
  - When `activeStep.requireTargetClick === false` (Steps 1 and 4), also place a transparent click-blocker over the cutout rect itself so the user can only advance via Pilly's VN box (`Next ▸`).
  - When `activeStep.requireTargetClick === true` (Steps 2, 3, and 5), leave the cutout open AND attach a capture-phase `click` listener on the target element:
    - On Steps 2 and 3: lets the native button click execute (switching to Zone 2 or back to Zone 1), then advances `stepIndex + 1`.
    - On Step 5 (`first-stage-node`): calls `markOnboardingComplete()` and lets the `<Link to="/lesson/level_001">` navigate straight into Stage 1!
- **Spotlight Visuals:**
  - **Throbbing / Pulsing Highlight Ring** (`pointer-events: none; z-index: 9002`) tightly framing the target rect with animated glowing pulse (`@keyframes pillySpotlightPulse`).
  - **Animated Directional Arrow** (`pointer-events: none; z-index: 9003`) positioned cleanly pointing toward the target (above if space allows, else below) with a smooth `@keyframes pillyArrowBounce` animation.
- **Keyboard Safety:** Intercepts `Escape` (does NOT dismiss forceful onboarding) and prevents accidental Tabbing to obscured elements outside the active target and VN box.

---

### 5. DOM Target Anchors & Lightweight Narrative Integration
**Files:**
- `src/pages/Learn/Learn.jsx` *(Edit)*
- `src/components/PharmacyMap/PharmacyMap.jsx` *(Edit)*
- `src/components/PharmacyMap/PharmacyMap.css` *(Edit)*
- `src/components/RightInfoBar/RightInfoBar.jsx` *(Edit)*
- `src/components/Layout/AppLayout.jsx` *(Edit)*

#### Exact `data-onboarding-target` Attributes to Add:
1. `Learn.jsx`:
   - `data-onboarding-target="zone-selector"` on `<nav className="learn-zone-selector">`.
   - `data-onboarding-target={`zone-tab-${entry.unitNumber}`}` on each zone selector `<button>` (`zone-tab-1`, `zone-tab-2`, etc.).
2. `PharmacyMap.jsx`:
   - `data-onboarding-target={level.id === "level_001" ? "first-stage-node" : undefined}` on Stage 1's clickable `<Link className="pharmacy-node-circle">` (only when unlocked).
   - Add a compact `"BRIEFING"` button (with a subtle Pilly/message icon) next to `OVERVIEW` and `GUIDEBOOK` in `.pharmacy-zone-actions` when `isUnitUnlocked` is true, calling `onOpenBriefing()` so users/evaluators can replay that zone's 2-line Pilly intro anytime.
3. `RightInfoBar.jsx`:
   - `data-onboarding-target="hud-stats-bar"` on `<div className="user-stats-bar">`.
4. `AppLayout.jsx`:
   - `data-onboarding-target="mobile-hud-stats"` on `<div className="mobile-header-stats">`.

#### Narrative Beat Integration in `Learn.jsx`:
- Mount `<OnboardingTour />` when `!loading && user && !user.has_completed_onboarding`.
- When `user.has_completed_onboarding === true` (never overlapping with onboarding or open modals like `selectedNpc`, `selectedUnitForModal`, `guidebookState`, `remediationModal`):
  - Check if all 4 zones are mastered (`units.length === 4 && units.every((u) => getUnitMasteryStatus(u, user).isUnitMastered)`) and `milestone_all_zones_mastered` is not in `user.seen_narrative_beats` → show the milestone beat in `<PillyDialogueBox allowSkip={true} />` and call `markNarrativeBeatSeen("milestone_all_zones_mastered")` on complete/skip.
  - Otherwise, if the currently viewed zone is **unlocked** and its `ZONE_NARRATIVE_BEATS[zone.zoneKey].beatId` is not in `user.seen_narrative_beats` → show that zone's brief 2–3 line intro in `<PillyDialogueBox allowSkip={true} />` and call `markNarrativeBeatSeen(beat.beatId)` on complete/skip.
  - Clicking `"BRIEFING"` in `PharmacyMap` opens that zone's beat in `<PillyDialogueBox allowSkip={true} />` on demand without blocking progression.

---

## Verification Checklist (Must Pass Before Finishing Phase 4.5)

1. **Static & Build Checks:**
   - `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js` passes with **0 errors and 0 warnings**.
   - `npm run build` succeeds cleanly.
2. **Automated Regression Tests:**
   - `node scripts/testPhase1.js`, `node scripts/testPhase2.js`, `node scripts/testPhase3.js`, and `node scripts/testPhase4.js` all pass with zero regressions.
   - Add `scripts/testPhase45.js` covering:
     - `PillyDialogueBox` rendering (Pilly nameplate, portrait expression mapping, typewriter reveal, `allowSkip` vs forceful `hideContinueButton` mode).
     - `ONBOARDING_STEPS` and `ZONE_NARRATIVE_BEATS` schema integrity (every selector matches actual attributes rendered in `Learn.jsx`, `PharmacyMap.jsx`, `RightInfoBar.jsx`, `AppLayout.jsx`).
     - `markOnboardingComplete()`, `markNarrativeBeatSeen(beatId)` idempotency, persistence across reload, cloud fallback merge, and clean reset via `resetDemoUserProgress()`.
     - Narrative triggers respect `!has_completed_onboarding` isolation (never show zone narrative simultaneously with onboarding) and never unlock locked zones.
     - SQL migration `04_adviser_onboarding_narrative.sql` matches appended `supabase_schema.sql`.
3. **Handoff Log:**
   - Append a `## Phase 4.5 Execution Log` section at the bottom of `docs/thesis-plan/CURRENT_TASK.md` detailing every file created/modified, exact SQL migration steps (`04_adviser_onboarding_narrative.sql`), verification results, and a concise manual browser test checklist for desktop and mobile (`<= 768px`).

## Phase 4.5 Execution Log

Implemented on `feat/thesis-final-product` over the uncommitted Phase 4 workspace. Existing Phase 4 changes were preserved; no commit or Phase 5 implementation was made.

### Files created

- `supabase/migrations/04_adviser_onboarding_narrative.sql`: idempotent profile columns for onboarding completion and seen narrative beats.
- `src/data/pillyScripts.js`: five onboarding steps, four zone briefings, and the 96/96 Platinum milestone.
- `src/services/pillyService.js`: shared dialogue transitions, route/modal/onboarding narrative guards, responsive target resolution, and spotlight geometry.
- `src/components/PillyDialogue/PillyDialogueBox.jsx` and `.css`: bundled expression portraits, Pilly nameplate, 22 ms typewriter, reveal/advance keyboard and pointer controls, reduced motion, forced target instructions, and optional Skip.
- `src/components/OnboardingTour/OnboardingTour.jsx` and `.css`: body portal, four fixed cutout panels, noninteractive-step cutout blocker, pulsing ring, bouncing arrow, continuous RAF tracking plus resize/scroll/ResizeObserver/MutationObserver handling, responsive fallback, keyboard containment, and native target activation. Missing targets release blockers while resolution continues.
- `scripts/testPhase45.js`: rendered dialogue/map assertions, shared reveal/advance transitions, selector alignment, responsive fallback/geometry, narrative isolation and mastery checks, concurrent persistence/idempotency, reload/reset, corrupt/unavailable storage, account isolation, missing-column cloud compatibility, and migration alignment.

### Files modified

- `src/data/supabase_schema.sql`: appended the exact migration 04 SQL.
- `src/data/user.json`: defaults for both new fields.
- `src/services/userService.js`: normalized fields, serialized mark helpers, per-user reload caches, cloud payloads, compatibility retry without migration 04 while retaining Phase 4 fields, and both demo/cloud reset paths.
- `src/pages/Learn/Learn.jsx`: exact zone anchors, guarded tour/one-time narrative mounting, milestone priority, unlocked-zone Briefing replay, and modal/layout-overlay isolation. Local dismissals prevent redisplay while a save is queued and clear on reset.
- `src/components/PharmacyMap/PharmacyMap.jsx` and `.css`: Stage 1 Link anchor and compact unlocked-zone BRIEFING control using existing responsive actions.
- `src/components/RightInfoBar/RightInfoBar.jsx`: desktop HUD anchor; HUD remains persistent in AppLayout.
- `src/components/Layout/AppLayout.jsx`: mobile HUD anchor and drawer/quest-popover coordination with onboarding/narrative.
- `scripts/testPhase4.js`: migration 03 alignment checks containment so appending migration 04 preserves the existing assertion.
- `docs/thesis-plan/CURRENT_TASK.md`: this execution log.

### SQL migration steps

1. For an existing database, ensure migrations 01–03 are already applied, including `03_phase4_customizations_analytics.sql` from the uncommitted Phase 4 workspace.
2. In the intended Supabase project's SQL Editor, execute the complete contents of `supabase/migrations/04_adviser_onboarding_narrative.sql`:

```sql
-- Phase 4.5 (Adviser Revision): Pilly first-time onboarding & lightweight zone narrative state.
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS has_completed_onboarding BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS seen_narrative_beats JSONB NOT NULL DEFAULT '[]'::jsonb;
```

3. Confirm both columns exist on `public.profiles`, with non-null defaults `false` and `[]`. Re-running migration 04 is safe. Fresh database setup uses the synchronized `src/data/supabase_schema.sql`.
4. Complete onboarding and skip a briefing with a Cloud Mode test account, then reload and confirm persistence. Before migration 04 is available, the per-account browser cache prevents repeat onboarding and profile writes retry without the two unavailable columns.

Migration SQL was verified locally against the schema append; it was not executed against a live Supabase project.

### Verification results

- `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js`: exit 0, **0 errors and 0 warnings**.
- `node scripts/testPhase1.js`: exit 0; demo persistence and mocked cloud regression assertions passed.
- `node scripts/testPhase2.js`: exit 0; all four zone component-render checks passed.
- `node scripts/testPhase3.js`: exit 0; NPC pools, rendering, randomization, rewards, replay, and mastery regression checks passed. Re-run alone passed without the Vite HMR port collision emitted during the initial concurrent test run.
- `node scripts/testPhase4.js`: exit 0; search, cosmetics, cloud failure/concurrency, analytics, reset, and Profile matrix checks passed.
- `node scripts/testPhase45.js`: exit 0; dialogue, selectors, spotlight fallback, narrative isolation/mastery, persistence/reload/reset, cloud compatibility, and migration checks passed.
- `npm run build`: exit 0, 1,990 modules transformed; zero build errors. Vite retains its existing advisory for minified chunks larger than 500 kB (main JS approximately 2,400.32 kB / 338.99 kB gzip).

### Manual browser checklist (pending; automated checks do not verify browser hit testing)

- [ ] Desktop: Reset Demo Data, open `/learn`, finish welcome text with mouse and Enter/Space; verify nameplate, portraits, reveal-before-advance, and no Skip during onboarding.
- [ ] Follow highlighted Shelving → Storage controls; confirm native zone switching, visible 24/24 gate, blocked outside clicks, Tab containment, and Escape cannot dismiss the tour.
- [ ] Verify desktop HUD fallback, pulse/arrow alignment during scrolling/resizing, then activate Stage 1 and confirm `/lesson/level_001`; with zero hearts, confirm the existing OutOfHearts flow remains intact.
- [ ] Mobile at 320 px, 375 px, and 768 px: confirm mobile HUD highlighting, selector reflow, native target taps, opposite-side scrollable dialogue, and no overlap with mobile navigation. Rotate/resize across the desktop breakpoint during the HUD step.
- [ ] Temporarily hide/unmount a target: confirm no click/keyboard lock while missing, then restore it and verify spotlight recovery. Enable reduced motion and confirm instant text with stable highlight borders.
- [ ] Reload after completion: no repeat tour. Confirm no onboarding on `/`, `/login`, `/lesson/*`, or `/unit/*/mastery`.
- [ ] Complete/skip a zone briefing, revisit/reload, and confirm it stays dismissed; use BRIEFING to replay. Locked-zone previews expose no Briefing or lesson navigation. Verify all-four-zone 96/96 milestone once.
- [ ] Open Guidebook, Overview, NPC, OutOfHearts, navigation drawer, and mobile quest popover: verify no simultaneous Pilly narrative/tour; close and verify pending briefings resume.
- [ ] Cloud account: test before/after migration 04, reload persistence and account isolation, then successful cloud reset; repeat demo reset and confirm clean onboarding replay. Verify cosmetic/analytics state still syncs with missing migration 04.
