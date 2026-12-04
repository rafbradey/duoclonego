# CURRENT TASK — Phase 4.30: Comprehensive Mobile UI Overhaul, Map Toolbar Stacking & Tutorial Spotlight Fix

**Scope:** Implement **Phase 4.30 ONLY** from `docs/thesis-plan/ROADMAP.md` on `feat/thesis-final-product` *(keeping Phase 5 strictly reserved for Auth Enforcement & Administrator Authoring Console)*.
**Constraints:**
- Do **NOT** install npm packages, modify JSON datasets, alter progression/scoring/mastery math, or add raw hardcoded hex/rgba literals in CSS (`node scripts/auditThemeSurfaces.js` and `node scripts/testEncounterThemes.js` must exit 0 with **0 unreviewed literals**).
- Keep desktop (`> 768px`) visual hierarchy and all **Protected Regression Contracts** intact.

---

## Protected Regression Contracts (DO NOT BREAK)

- `scripts/testPhase413.js` L121 & L123:
  - Keep tokens in `Learn.css`: `"height: 100dvh"`, `"max-width: none"`, `"safe-area-inset-bottom"`, `"learn-floating-top-left"`, `"learn-objective-bar"`.
  - Keep tokens in `Learn.jsx`: `"onboardingActive || isZoneMenuOpen"`, `"if (!isZoneMenuOpen || onboardingActive) return"`, `"zoneMenuRef.current?.contains"`, `"handleAttemptLevel(event, objective.level)"`, `"hotspotsDisabled={Boolean(modalOpen || onboardingActive || narrativeBeat)}"`.
- `scripts/testPhase45.js` & `scripts/testPhase46.js`: Keep `shouldStartOnboarding`, `getSpotlightGeometry`, and `resolveOnboardingTarget` signatures in `pillyService.js` intact.
- `scripts/testPhase412.js`: Every spoken line in `src/data/pillyScripts.js` MUST stay `<= 120` chars.
- `scripts/testPhase414.js` & `scripts/testPhase421.js`: Keep `.mobile-quests-toggle-btn` cleanly inside `.app-mobile-header` in `AppLayout.jsx` (do NOT delete the mobile header's quests popover button; only ensure `.pharmacy-zone-actions` in `PharmacyMap.jsx` contains zero Quests buttons).

---

## 1. Fix Mobile Map Toolbar Stacking & Zero Stray Toolbar Icons (`Learn.css`, `PharmacyMap.jsx`, `PharmacyMap.css`)

**Root Cause:** On `@media (max-width: 768px)`, `Learn.css` L28 forced a fixed `height: 86px` and `flex-wrap: wrap` on `.learn-floating-top-left`, causing the `.pharmacy-zone-actions` icon row to collide with and clip the `Zone 1: Storage` selector pill above it and bleed over the top of the map canvas.

**Fix:**
- **`src/pages/Learn/Learn.css` (`@media (max-width: 768px)`):**
  - Replace `.learn-floating-top-left` mobile rule (L28–29) with clean, auto-height vertical flex flow:
    ```css
    .learn-floating-top-left {
        position: sticky;
        top: 0;
        left: auto;
        margin: 0;
        width: 100%;
        max-width: none;
        height: auto;
        padding: 0.5rem 0.65rem;
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 8px;
        background: color-mix(in srgb, var(--bg-page) 92%, transparent);
        backdrop-filter: blur(12px);
        border-bottom: 1px solid color-mix(in srgb, var(--border-color) 65%, transparent);
        z-index: 55;
        pointer-events: auto;
        box-sizing: border-box;
    }
    ```
  - Ensure `.learn-zone-selector` fills Row 1 (`width: 100%; display: flex; align-items: center; gap: 6px;`) with `.learn-zone-selector > .pharmacy-mastery-pill` having `flex: 1; min-width: 0; overflow: hidden;` so long zone titles never wrap awkwardly or clip chevrons at `360px`.
- **`src/components/PharmacyMap/PharmacyMap.jsx` & `PharmacyMap.css`:**
  - Verify `.pharmacy-zone-actions` (L112–116) contains ONLY the 3 clean map buttons (`BRIEFING`, `ZONE INFO`, `FIELD GUIDE`) with **zero** Quests pill/icon inside it.
  - On `@media (max-width: 768px)`, stack `.pharmacy-zone-actions` cleanly as Row 2 (`display: flex; align-items: center; justify-content: flex-start; gap: 6px; width: 100%; flex-wrap: nowrap;`), and keep compact crisp labels visible (`display: inline;` on `.pharmacy-zone-actions button span` inside `@media (max-width: 768px)` with `font-size: 0.62rem; padding: 0.35rem 0.55rem; min-height: 34px; flex: 1 1 0; min-width: 0;`) so all 3 buttons sit evenly in one tidy bar beneath the Zone Selector without overlapping it! *(On ultra-narrow `<= 350px` viewports, allow `gap: 4px; padding: 0.32rem 0.4rem;` so nothing overflows.)*

---

## 2. Fix Locked Zone Banner Covering `STAGE 1` & Update Copy to 3-Star Platinum (`PharmacyMap.jsx`, `PharmacyMap.css`, `pillyScripts.js`)

**Root Cause:** `.pharmacy-gate-banner` used `position: absolute; top: 6.25rem;` on mobile, floating directly over `STAGE 1`'s lock circle near the top of the `9:16` portrait canvas.

**Fix:**
- **`src/components/PharmacyMap/PharmacyMap.css` (`@media (max-width: 768px)`):**
  - Replace `.pharmacy-gate-banner { top: 6.25rem; z-index: 4; }` with normal document flow:
    ```css
    .pharmacy-gate-banner {
        position: static;
        transform: none;
        top: auto;
        left: auto;
        width: calc(100% - 1rem);
        margin: 0.6rem auto 0.5rem;
        z-index: auto;
        box-sizing: border-box;
    }
    ```
    Now the locked banner sits cleanly *above* `.pharmacy-map-canvas`, pushing the canvas down so `STAGE 1` is 100% visible!
- **`src/components/PharmacyMap/PharmacyMap.jsx` (L122):**
  - Update the stale `"Earn 4-Star Platinum (0 errors)..."` string to:
    `Earn 3-Star Platinum (0 errors) in all {prevUnitMastery.totalLevels} stages of Zone {unitIdx} (<strong>{prevUnitMastery.earnedStars}/{prevUnitMastery.maxStars} Stars</strong>) to unlock {zone.zoneName}.`
- **`src/data/pillyScripts.js` (L17):**
  - Update `"The next zone needs 4-Star Platinum in all 6 stages: 24/24 stars. Click 1. Storage to return to your station."` → `"The next zone needs 3-Star Platinum in all 6 stages: 24/24 stars. Click 1. Storage to return to your station."` *(109 chars — keeps `<= 120` chars for `testPhase412.js`!)*.

---

## 3. Fix Mobile Tutorial Spotlight Alignment & Prevent Soft-Locks (`Learn.jsx`, `OnboardingTour.jsx`, `ContextualGuide.jsx`, `PillyDialogueBox.css`)

**Root Cause:** `Learn.jsx` L216 set `const zoneMenuOpen = onboardingActive || isZoneMenuOpen;`, forcing `#learn-zone-menu` (`2. Shelving`) to stay open during Step 5 (`onb_launch_stage_1`), directly covering `STAGE 1` on mobile and causing a click soft-lock!

**Fix:**
- **Step-Aware Dropdown Control (`src/pages/Learn/Learn.jsx` & `src/components/OnboardingTour/OnboardingTour.jsx`):**
  - Update `OnboardingTour.jsx` to forward `onStepChange` and enable `allowSkip`:
    ```jsx
    export default function OnboardingTour({ onStepChange }) {
        useEffect(() => { window.dispatchEvent(new Event("duoclongo:onboarding-started")); }, []);
        return <ContextualGuide guideId="learn" steps={ONBOARDING_STEPS} allowSkip onStepChange={onStepChange} />;
    }
    ```
  - In `Learn.jsx`:
    - Add `const [onboardingStepId, setOnboardingStepId] = useState(null);` and pass `onStepChange={(_, step) => setOnboardingStepId(step?.id || null)}` into `<OnboardingTour />`.
    - Replace line 216 with:
      ```js
      const onboardingNeedsZoneMenu = onboardingActive && (onboardingStepId === "onb_inspect_shelving" || onboardingStepId === "onb_return_storage");
      const zoneMenuOpen = (onboardingActive || isZoneMenuOpen) && (!onboardingActive || onboardingNeedsZoneMenu);
      ```
      *(Preserves the exact `"onboardingActive || isZoneMenuOpen"` token for `testPhase413.js` L123 while guaranteeing `#learn-zone-menu` closes automatically before Step 4 and Step 5 `STAGE 1`!)*
- **Scroll-Then-Recalculate & Anti-Soft-Lock (`src/components/ContextualGuide/ContextualGuide.jsx` & `PillyDialogueBox.css`):**
  - When `target` attaches inside `ContextualGuide.jsx` (around L65–71), after calling `target.scrollIntoView({ block: "center", inline: "nearest", behavior: ... })`, schedule a post-scroll re-measurement timer (`setTimeout(invalidate, 320)`) and clean it up in the effect return so smooth scroll momentum on mobile always finishes with the spotlight ring + arrow locked squarely on `STAGE 1`!
  - Clamp `visualRect` to the visible viewport (`top` >= 0, `bottom` <= `window.innerHeight`) before passing to `getSpotlightGeometry` so off-screen coordinates can never stretch the scrim or arrow off-viewport.
  - On `Escape` keydown inside `ContextualGuide.jsx` (L94): when `allowSkip` is true, call `finish()` instead of trapping the user.
  - Ensure `PillyDialogueBox.css` on `@media (max-width: 768px)` keeps `.pilly-position-top { top: 64px; }` (clearing the `56px` `.app-mobile-header`) and `.pilly-position-bottom { bottom: calc(var(--mobile-nav-height, 64px) + 12px); }` so the floating VN dialogue box never overlaps the top mobile HUD or bottom 5-tab nav bar.

---

## 4. Comprehensive Mobile Viewport Overhaul (`<= 768px` Down to `360px` Across All Screens)

### A. Map, `NodePreviewPopover` & `CURRENT OBJECTIVE` Dock (`Learn.css`, `PharmacyMap.css`, `NodePreviewPopover.jsx`/`.css`)
- **`PharmacyMap.css` (`@media (max-width: 768px)`):**
  - Increase `.learn-layout.learn-adventure > .ui-zone-enter` `scroll-padding-top: 7.5rem; scroll-padding-bottom: 8.5rem;` and `.pharmacy-zone` `padding-bottom: calc(8rem + env(safe-area-inset-bottom, 0px));` so Stage 6 / Unit Mastery and Checkpoint C scroll comfortably above `.learn-objective-bar` and `MobileNav`.
- **`Learn.css` (`@media (max-width: 420px)`):**
  - Tighten `.learn-objective-bar` (`padding: 0.5rem 0.6rem; gap: 0.45rem;`) and `.learn-objective-bar .duo-button` (`max-width: 44%; font-size: 0.64rem; padding: 0.45rem 0.55rem;`) so nothing clips horizontally at `360px`.
- **`NodePreviewPopover.jsx`:**
  - Ensure popover placement keeps `topClearance` >= `64` on mobile (`window.innerWidth <= 768`) so popovers never collide with `.app-mobile-header`, while preserving existing `bottomClearance` above `.learn-objective-bar` and `.mobile-bottom-nav`.

### B. Active Lessons, Tall Man, Feedback Drawer & VN Checkpoints (`LessonSession.css`, `TallManQuestion.css`, `FeedbackDrawer.css`, `NpcEncounterModal.css`, `VNDialogueBox.css`)
- **`LessonSession.css` (`<= 680px` & `<= 420px`):**
  - Ensure `.lesson-runner-content` has `padding-bottom: calc(7rem + env(safe-area-inset-bottom, 0px))` and `width: 100%; box-sizing: border-box;` so choices and Tall Man inputs never get buried behind `.lesson-runner-footer`.
  - Ensure `.lesson-runner-header` keeps `min-width: 0` on `.lesson-runner-progress-track` so `360px` screens never squeeze out the Hearts counter or exit button.
- **`TallManQuestion.css` (`<= 480px`):**
  - Tighten `.tm-target-card` (`grid-template-columns: 32px 1fr 36px; padding: 0.8rem 0.75rem;`) and `.tm-live-bar` (`flex-wrap: wrap; gap: 0.45rem;`) so `GENERIC / BRAND NAME`, monospace drug names, and `SHIFT / CAPS` never overflow `360px`.
- **`FeedbackDrawer.css` (`<= 680px`):**
  - Cap `.feedback-drawer` to `max-height: 75dvh; overscroll-behavior: contain;` with crisp compact padding so `CONTINUE` is always immediately accessible.
- **`VNDialogueBox.css` & `NpcEncounterModal.css` (`<= 768px` & `<= 420px`):**
  - Allow `.npc-encounter-overlay` on mobile to scroll vertically safely (`overflow-y: auto; -webkit-overflow-scrolling: touch;`) when keyboard/small height (`<= 660px`) compresses `100dvh`, ensuring docked `CONFIRM` and `Done Reading — Answer Question →` buttons are never clipped.
  - On `<= 480px`: make `.vn-header-controls` compact (`top: 0.35rem; right: 0.5rem; gap: 0.25rem;`) and `.pilly-nameplate` max-width safe (`max-width: calc(100% - 10.5rem);`) so `Inspect Item` + `Log` never overlap the speaker nameplate at `360px`, and collapse `.npc-evidence-grid` cleanly to 1 column (`grid-template-columns: minmax(0, 1fr);`).

### C. Hubs Down to `360px` (`AppLayout.css`, `Shop.css`, `Practice.css`, `Quests.css`, `Profile.css`)
- **`AppLayout.css` (`<= 420px`):**
  - Ensure `.app-mobile-header` (`padding: 0 0.5rem; gap: 0.3rem;`) fits hamburger + stats (`Lv`, Streak, Hearts, Diamonds, SFX, Quests) in one crisp row with zero horizontal overflow down to `360px`.
- **`Shop.css` (`<= 640px` & `<= 420px`):**
  - Tighten `.shop-container { padding: 1.1rem 0.75rem; }`, enforce `minmax(0, 1fr)` on `.shop-themes-grid`, `.shop-cosmetics-grid`, and `.shop-items-list`, and ensure `.shop-theme-preview-btn` + `.shop-theme-buy-btn` fit cleanly inside `360px` cards (`padding: 0 0.45rem; font-size: 0.74rem; gap: 0.35rem;`).
- **`Practice.css` (`<= 640px` & `<= 420px`):**
  - Tighten `.practice-container { padding: 1.1rem 0.75rem; }`, override `.practice-modes-grid` and `.practice-pairs-grid` to `grid-template-columns: minmax(0, 1fr);` (eliminating `minmax(320px, 1fr)` overflow on `360px` screens!), and make `.practice-start-btn` full-width on mobile.
- **`Quests.css` (`<= 640px` & `<= 420px`):**
  - Tighten `.quests-container { padding: 1.1rem 0.75rem; }`, ensure `.quest-card` stacks cleanly on `<= 480px` with `.quest-right { width: 100%; justify-content: space-between; }` and full-width claim button on narrow phones, and enforce `minmax(0, 1fr)` on `.milestones-grid`.
- **`Profile.css` (`<= 640px` & `<= 420px`):**
  - Tighten `.profile-container { padding: 1.1rem 0.75rem; }`, ensure all grids (`.profile-stats-grid`, `.profile-units-grid`, `.badges-grid`, `.analytics-drivers-grid`) use `minmax(0, 1fr)` with zero overflow at `360px`, keep `.analytics-stage-grid` cleanly 3 columns on `<= 600px` with `min-width: 0`, and wrap `.profile-header-actions` buttons cleanly full-width on `<= 420px`.

---

## Lightweight Verification & Handoff Log

1. Run strict ESLint (`--max-warnings 0`) on all modified JS/JSX files:
   `npx eslint src/pages/Learn/Learn.jsx src/components/PharmacyMap/PharmacyMap.jsx src/components/PharmacyMap/NodePreviewPopover.jsx src/components/OnboardingTour/OnboardingTour.jsx src/components/ContextualGuide/ContextualGuide.jsx src/data/pillyScripts.js --max-warnings 0` → **0 errors, 0 warnings**.
2. Run theme audits:
   - `node scripts/auditThemeSurfaces.js` → **0 unreviewed literals**.
   - `node scripts/testEncounterThemes.js` → **exit 0**.
3. Run regression tests:
   - `node scripts/testPhase4.js`, `node scripts/testPhase45.js`, `node scripts/testPhase46.js`, `node scripts/testPhase412.js`, `node scripts/testPhase413.js`, `node scripts/testPhase414.js`, and `npm run build` → **exit 0**.
4. *(Strict Token Guardrail: no headless browser screenshot loops or custom test wrappers.)*
5. Append a concise `## Phase 4.30 Execution Log` at the bottom of `docs/thesis-plan/CURRENT_TASK.md` and stop.

## Phase 4.30 Execution Log

- Replaced the fixed mobile toolbar height with an auto-height sticky selector/action stack, restored three compact action labels, moved the locked banner into normal mobile flow, and updated Platinum copy to 3 stars without changing mastery math.
- Added step-aware tutorial dropdown visibility, Skip / Escape escape paths, cleaned-up post-scroll remeasurement, viewport-clamped spotlight rectangles, and mobile popover / floating dialogue clearances.
- Added mobile-only safe-area spacing, short-screen VN scrolling, compact Tall Man / feedback layouts, and overflow-safe hub grids / controls. Desktop CSS hierarchy remains unchanged; no packages, datasets, progression, or scoring changes.
- Passed: strict ESLint on all six modified JS/JSX files (0 errors / warnings), theme audit (0 unreviewed literals), `testEncounterThemes.js`, `testPhase4.js`, `testPhase45.js`, `testPhase46.js`, `testPhase412.js`, `testPhase414.js`, and production build (exit 0).
- `testPhase413.js` exits 1 at line 112: its initial-render assertion requires the zone menu / zone-tab-1 to already be visible, conflicting with the specified null initial step and step-aware closed menu. Preserved the requested behavior and protected source tokens; left tests unchanged. No browser loops or custom test wrappers used.
