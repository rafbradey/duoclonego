# CURRENT TASK — Phase 4.13: Full `/learn` UI & Adventure Map Overhaul

**Scope:** Implement **Phase 4.13 ONLY** from `docs/thesis-plan/ROADMAP.md` on `feat/thesis-final-product`.
**Do NOT implement** Phase 5 (Auth enforcement / Admin console), do **NOT** install new npm packages, do **NOT** add SQL migrations, and do **NOT** modify Supabase progress persistence, 24/24 Platinum gating, Checkpoint C Pre-Mastery Sign-Off rules, or VN NPC encounter scoring/mechanics.

---

## Architecture Overview
Transform `/learn` from a boxed dashboard + repetitive sine-wave curve into a **full-bleed `100dvh` 2D pharmacy adventure canvas** with:
1. **4 Unique Room-Tailored Spatial Routes (Desktop + Mobile)** aligned directly to the illustrated furniture in `zone-storage.webp`, `zone-shelving.webp`, `zone-prescription-counter.webp`, and `zone-counseling-booth.webp` (plus their `-mobile.webp` portrait variants).
2. **Sleek Animated Architectural Floor-Guide SVG Path** (smooth cubic Bezier curves: glowing completed segments, animated dashed active next segment, muted dotted locked segments).
3. **Diegetic Station Nodes & 3 Interactive Room Inspection Hotspots Per Zone** (clicking a subtle room prop hotspot opens a lightweight 1-line Pilly observation bubble without blocking gameplay or colliding with VN modals/onboarding).
4. **Floating Glassmorphic HUD Chrome** (Top-Left Zone Selector dropdown/pill + `Briefing` / `Guidebook` / `Overview` icon buttons, Top-Right Stats & Quests pill + slide-over Quests drawer, and Bottom-Center **"Current Objective"** quick-launch bar).
5. **100% Forceful Onboarding Preservation:** All 5 `OnboardingTour` target selectors (`zone-selector`, `zone-tab-1`, `zone-tab-2`, `hud-stats-bar`, `mobile-hud-stats`, `first-stage-node`) remain live and spotlightable.

---

## File-by-File Technical Specification

### 1. 4 Bespoke Zone Routes (Desktop + Mobile) & Interactive Room Hotspots
**File:** `src/data/pharmacyZones.js` *(Edit)*

Replace the identical sine-wave coordinates across all 4 zones with **4 unique, furniture-aligned waypoint maps** (keeping `nodePositions.length === 6` with every desktop `{ x, y }` strictly inside `x: 12..88, y: 24..80` so `testPhase2.js` bounds stay green!). Also add `mobileNodePositions` (6 `{ x, y }` entries in `x: 24..76, y: 12..88`), `mobilePos: { x, y }` on each entry in `npcPins`, `routeStyle` metadata, and `roomHotspots` (3 per zone, each with `<= 120` char Pilly observation line!):

1. **Zone 1 (`storage` — Perimeter Stockroom Inspection Loop):**
   - Desktop `nodePositions` (Stages 1–5 + Mastery):
     `[{ x: 18, y: 74 }, { x: 18, y: 44 }, { x: 50, y: 31 }, { x: 68, y: 34 }, { x: 76, y: 74 }, { x: 40, y: 58 }]`
   - Desktop `npcPins` (`A`, `B`, `C`):
     - `A` (`pathInsertAfterIndex: 1`): `{ x: 32, y: 34 }`
     - `B` (`pathInsertAfterIndex: 3`): `{ x: 80, y: 46 }`
     - `C` (`pathInsertAfterIndex: 4`): `{ x: 56, y: 74 }`
   - Mobile `mobileNodePositions`:
     `[{ x: 28, y: 12 }, { x: 26, y: 24 }, { x: 56, y: 44 }, { x: 72, y: 54 }, { x: 68, y: 74 }, { x: 50, y: 90 }]`
   - Mobile `npcPins[].mobilePos`:
     - `A`: `{ x: 40, y: 34 }`, `B`: `{ x: 74, y: 64 }`, `C`: `{ x: 48, y: 81 }`
   - `roomHotspots` (3):
     - `storage_crates` (`x: 9, y: 80`, label `"Receiving Crates"`): `"Fresh delivery crates! Check every outer carton label before unpacking look-alikes."`
     - `storage_bay` (`x: 34, y: 20`, label `"LASA Stocking Bay"`): `"Look-alike cartons never share a bin—one glance too fast can mix up hydrALAZINE and hydrOXYzine."`
     - `storage_fridge` (`x: 88, y: 23`, label `"Cold-Chain Fridge"`): `"Cold-chain storage holds high-alert injectables and insulins—verify full names before opening."`

2. **Zone 2 (`shelving` — Winding Aisle-by-Aisle Dispensary Sweep):**
   - Desktop `nodePositions`:
     `[{ x: 19, y: 36 }, { x: 42, y: 34 }, { x: 81, y: 42 }, { x: 64, y: 56 }, { x: 22, y: 58 }, { x: 74, y: 76 }]`
   - Desktop `npcPins`:
     - `A`: `{ x: 64, y: 34 }`, `B`: `{ x: 42, y: 54 }`, `C`: `{ x: 46, y: 76 }`
   - Mobile `mobileNodePositions`:
     `[{ x: 28, y: 12 }, { x: 72, y: 22 }, { x: 28, y: 42 }, { x: 72, y: 52 }, { x: 28, y: 72 }, { x: 50, y: 90 }]`
   - Mobile `npcPins[].mobilePos`:
     - `A`: `{ x: 54, y: 32 }`, `B`: `{ x: 50, y: 62 }`, `C`: `{ x: 50, y: 81 }`
   - `roomHotspots` (3):
     - `shelving_bins` (`x: 21, y: 17`, label `"Color-Coded Bins"`): `"Color-coded bins and Tall Man dividers physically break visual look-alike habits on the shelf."`
     - `shelving_stool` (`x: 13, y: 80`, label `"Dispensary Step Stool"`): `"Never grab a high-shelf vial by memory—bring it to eye level and read the emphasized letters."`
     - `shelving_cart` (`x: 92, y: 82`, label `"Ward Handoff Cart"`): `"Sam’s ward cart carries bedside preparations—every label needs crystal-clear Tall Man contrast."`

3. **Zone 3 (`prescription_counter` — U-Shaped Dispensing Workflow):**
   - Desktop `nodePositions`:
     `[{ x: 22, y: 36 }, { x: 18, y: 60 }, { x: 48, y: 76 }, { x: 54, y: 52 }, { x: 82, y: 40 }, { x: 68, y: 76 }]`
   - Desktop `npcPins`:
     - `A`: `{ x: 28, y: 76 }`, `B`: `{ x: 66, y: 34 }`, `C`: `{ x: 82, y: 64 }`
   - Mobile `mobileNodePositions`:
     `[{ x: 26, y: 12 }, { x: 26, y: 24 }, { x: 48, y: 44 }, { x: 68, y: 54 }, { x: 74, y: 72 }, { x: 50, y: 90 }]`
   - Mobile `npcPins[].mobilePos`:
     - `A`: `{ x: 30, y: 34 }`, `B`: `{ x: 72, y: 63 }`, `C`: `{ x: 54, y: 81 }`
   - `roomHotspots` (3):
     - `counter_window` (`x: 27, y: 13`, label `"Drop-Off Window"`): `"Every safe dispense starts at intake—read the full prescription order, never just the first letters."`
     - `counter_terminal` (`x: 69, y: 13`, label `"Verification Terminal"`): `"Jordan’s monitor flags LASA alerts, but an independent human double-check is irreplaceable."`
     - `counter_tray` (`x: 89, y: 87`, label `"Counting Tray"`): `"Before counting tablets on the tray, match the bottle’s full name, strength, and dosage to the order."`

4. **Zone 4 (`counseling_booth` — Focused Consultation Arc):**
   - Desktop `nodePositions`:
     `[{ x: 24, y: 74 }, { x: 16, y: 52 }, { x: 40, y: 40 }, { x: 60, y: 40 }, { x: 82, y: 54 }, { x: 48, y: 66 }]`
   - Desktop `npcPins`:
     - `A`: `{ x: 24, y: 34 }`, `B`: `{ x: 76, y: 34 }`, `C`: `{ x: 66, y: 68 }`
   - Mobile `mobileNodePositions`:
     `[{ x: 50, y: 12 }, { x: 28, y: 24 }, { x: 36, y: 44 }, { x: 64, y: 54 }, { x: 72, y: 72 }, { x: 50, y: 90 }]`
   - Mobile `npcPins[].mobilePos`:
     - `A`: `{ x: 28, y: 34 }`, `B`: `{ x: 70, y: 63 }`, `C`: `{ x: 54, y: 81 }`
   - `roomHotspots` (3):
     - `booth_desk` (`x: 50, y: 12`, label `"Consultation Desk"`): `"Quiet privacy lets patients ask about sound-alike drug names without feeling rushed."`
     - `booth_glass` (`x: 11, y: 24`, label `"Privacy Partition"`): `"Acoustic privacy keeps spoken read-backs clear—have the patient repeat the full name aloud."`
     - `booth_tablet` (`x: 90, y: 84`, label `"Check-In Tablet"`): `"Reviewing clinic notes beside the spoken name catches sound-alike swaps like ZyPREXA and ZyrTEC."`

Export helper `getZoneHotspots(zone)` returning `Array.isArray(zone?.roomHotspots) ? zone.roomHotspots : []`.

---

### 2. Pure "Current Objective" & Bezier Path Geometry Service
**File:** `src/services/mapObjectiveService.js` *(Create New — pure, testable)*

Export two pure helpers:
1. **`getCurrentZoneObjective({ unit, unitIdx, zone, user, isUnitUnlocked, allUnits })`:**
   Computes the single highest-priority next stop for the active zone:
   - **If `!isUnitUnlocked`:** `{ kind: "locked_zone", badge: "ZONE LOCKED", title: "Earn 24/24 ★ Platinum in Zone ${unitIdx}", ctaLabel: "Go to Zone ${unitIdx}", targetZoneIdx: Math.max(0, unitIdx - 1) }`
   - **If Checkpoint C (`gatesMastery: true`) is available (`isNpcAvailable === true`) and NOT yet completed:** `{ kind: "npc", badge: "PRE-MASTERY SIGN-OFF", title: "${pin.name.split(' (')[0]} · ${pin.sceneTitle}", ctaLabel: "Meet ${pin.name.split(' (')[0]}", pin }`
   - **If Checkpoint A or B is available and NOT yet completed AND the stage immediately following it is not yet completed:** `{ kind: "npc", badge: pin.checkpointLabel, title: "${pin.name.split(' (')[0]} · +${diamonds} 💎", ctaLabel: "Assist ${pin.name.split(' (')[0]}", pin }`
   - **If an unlocked stage (Stages 1–5 or Unit Mastery) is NOT yet completed:** `{ kind: "stage", badge: isMastery ? "UNIT MASTERY" : "STAGE ${stageNum}", title: level.title, ctaLabel: isMastery ? "Start Mastery" : "Start Stage ${stageNum}", route, level }`
   - **If all 6 stages are completed, but unit is NOT yet 24/24 Platinum (`stars < 4` on any stage):** Pick the first stage with `stars < 4` → `{ kind: "stage", badge: "STAGE ${stageNum} · ${stars}/4 ★", title: "${level.title} · Replay for 4★ Platinum", ctaLabel: "Continue: Stage ${stageNum}", route, level, stars }`
   - **If unit is 24/24 Platinum Mastered:**
     - If another zone exists (`unitIdx + 1 < allUnits.length`): `{ kind: "next_zone", badge: "24/24 ★ MASTERED", title: "Ready for Zone ${unitIdx + 2}: ${nextZone.zoneName}", ctaLabel: "Enter ${nextZone.zoneName}", targetZoneIdx: unitIdx + 1 }`
     - Else (all 4 zones mastered): `{ kind: "all_complete", badge: "96/96 ★ CLEARANCE", title: "Full LASA Safety Clearance Earned!", ctaLabel: "Practice Hub", route: "/practice" }`

2. **`buildSmoothFloorSegmentPath(from, to, prev, next)`:**
   Computes a smooth Catmull-Rom-derived cubic Bezier SVG path string (`M x1 y1 C cx1 cy1, cx2 cy2, x2 y2`) between consecutive waypoints `(from → to)` using optional `prev` and `next` tangent neighbors (tension `0.22`) so curved perimeter loops, U-turns, and arcs bend gracefully around room corners instead of rigid horizontal S-kinks!

---

### 3. Full-Bleed Adventure Canvas, Floating HUD Chrome & Bottom Objective Bar
**Files:**
- `src/components/Layout/AppLayout.jsx` *(Edit)*
- `src/components/Layout/AppLayout.css` *(Edit)*
- `src/pages/Learn/Learn.jsx` *(Edit)*
- `src/pages/Learn/Learn.css` *(Edit)*

#### `AppLayout.jsx` & `AppLayout.css`:
- Keep right `.app-hud-column` suppressed on `/learn` (preserving Phase 4.11 behavior!).
- Turn `.desktop-learn-hud-bar` on `/learn` (`> 768px`) from a solid block header into a **transparent floating glassmorphic overlay rail** anchored at the top-right (`position: fixed` or `position: absolute; top: 0.75rem; right: 1rem; z-index: 60; pointer-events: none;` with `pointer-events: auto` on `.desktop-hud-cluster`) so the pharmacy backdrop fills the full `100dvh` height behind it!
  - Preserve `.desktop-hud-cluster` with `data-onboarding-target="hud-stats-bar"`, Streak, Hearts, Diamonds, clickable `Quests` trigger (`aria-controls="desktop-quests-drawer"`), and the slide-over `#desktop-quests-drawer` 100% intact!
  - Keep `.app-mobile-header` on `<= 768px` (with `data-onboarding-target="mobile-hud-stats"`), and ensure `.app-main-viewport.is-learn-map` removes excess padding on `/learn` so the adventure canvas fills the full viewport cleanly.

#### `Learn.jsx` & `Learn.css`:
1. **Full-Bleed Viewport Adventure Container (`.learn-layout.learn-adventure`):**
   - Desktop (`> 768px`): `height: 100dvh; max-height: 100dvh; width: 100%; max-width: none; padding: 0; overflow: hidden; position: relative;` — zero boxed borders, zero double-header chrome, zero footer bar pushing the map off-screen!
   - Mobile (`<= 768px`): fills viewport height between `.app-mobile-header` (`56px`) and `MobileNav` (`var(--mobile-nav-height)`), with clean internal scrolling for the tall vertical portrait room.
2. **Floating Top-Left Glassmorphic Zone Selector Dropdown + Action Icons (`.learn-floating-top-left`):**
   - Anchored at `top: 0.75rem; left: 0.9rem; z-index: 55;` (desktop) / sticky top inside the mobile adventure viewport (`<= 768px`).
   - **Zone Selector Pill Button (`data-onboarding-target="zone-selector"`):**
     - Displays `Zone {zone.unitNumber}: {zone.zoneName} · {unitMastery.earnedStars}/{unitMastery.maxStars} ★` + chevron `<ChevronDown />` (`aria-expanded`, `aria-haspopup="menu"`).
     - Clicking toggles `isZoneMenuOpen` (and **automatically renders open whenever `onboardingActive` is true** so `OnboardingTour` Steps 1–3 can always spotlight & click `[data-onboarding-target="zone-tab-2"]` and `[data-onboarding-target="zone-tab-1"]` with zero regressions!).
     - Popover menu lists all 4 zones with `data-onboarding-target={`zone-tab-${entry.unitNumber}`}`, zone color dot, lock/Platinum icon, and `X/24 ★` count (Escape and outside-click close it when not in onboarding).
   - **Compact Glass Icon/Pill Actions right beside the Zone Pill:**
     - `Briefing` button (when `isUnitUnlocked`, `<UserRound size={15} />` + label on `> 960px`, icon + `aria-label="Zone Briefing"` on compact widths)
     - `Overview` icon button (`<Info size={15} />`, `aria-label="Zone Overview"`)
     - `Guidebook` icon button (`<BookOpen size={15} />`, `aria-label="Zone Guidebook"`)
     - Optional compact inline Quest chip (`<Link to="/quests">`) when a zone quest is ready/active (preserving `href="/quests"`).
3. **Bottom-Center Floating "Current Objective" Quick-Launch Bar (`.learn-objective-bar`):**
   - Rendered cleanly at the bottom-center of the adventure canvas (`bottom: 0.9rem; left: 50%; transform: translateX(-50%); z-index: 55;` on desktop; pinned cleanly above `MobileNav` on `<= 768px` with `safe-area-inset-bottom`).
   - Driven by `getCurrentZoneObjective(...)`:
     - Displays crisp objective eyebrow (`STAGE 1 · 3/4 ★` / `PRE-MASTERY SIGN-OFF` / `ZONE LOCKED`), concise title, and a tactile primary CTA button/link (`Continue: Stage 1 →`, `Meet Alex →`, `Enter Shelving →`).
     - Stage links invoke `handleAttemptLevel` (respecting the `hearts <= 0` remediation modal!); NPC objectives open `<NpcEncounterModal />`; locked/next-zone objectives call `selectZone(targetZoneIdx)`.
   - Also include subtle `<` / `>` zone quick-step buttons flanking or tucked cleanly next to the Zone Selector pill (replacing the old bottom `.learn-zone-footer` that wasted vertical space!).

---

### 4. Diegetic Station Nodes, Animated Floor-Guide Path & Room Hotspots
**Files:**
- `src/components/PharmacyMap/PharmacyMap.jsx` *(Edit)*
- `src/components/PharmacyMap/PharmacyMap.css` *(Edit)*

#### `PharmacyMap.jsx`:
1. **Remove the Old Boxed `.pharmacy-zone-header` & `.pharmacy-map-caption` Chrome** (or render only a slim floating locked-zone notice pill inside the canvas when `unitIdx > 0 && !isUnitUnlocked` so locked zones still explain the `24/24 ★ Platinum` requirement clearly!).
   - Keep `BRIEFING`, `OVERVIEW`, `GUIDEBOOK`, and single mastery summary accessible via the floating Top-Left HUD (passed cleanly or rendered inside `PharmacyMap` floating controls so standalone `<PharmacyMap />` SSR tests in `testPhase2.js`, `testPhase45.js`, and `testPhase411.js` continue seeing `BRIEFING`, `★ Platinum`, and `href="/quests"`!).
   - **Important Test Preservation:** Keep rendering the floating top-left zone pill/controls (including the single `.pharmacy-mastery-pill` with `★ Platinum`, `BRIEFING` when `isUnitUnlocked`, and `.pharmacy-header-quest-chip` `href="/quests"` when `activeProgressionQuests.length > 0`) inside `PharmacyMap` (or as a unified floating bar owned by `PharmacyMap` with optional `zoneSelectorSlot` prop from `Learn.jsx`) so standalone SSR renders of `<PharmacyMap />` in `testPhase2.js`, `testPhase45.js`, `testPhase410.js`, and `testPhase411.js` stay 100% self-contained!
2. **Animated Architectural Floor-Guide SVG Path (Desktop & Mobile):**
   - Compute 9-stop desktop `pathPoints` AND 9-stop mobile `mobilePathPoints` from `zone.nodePositions` / `zone.mobileNodePositions` + `zone.npcPins`.
   - Classify each of the 8 segments into 3 distinct states:
     - `segment-completed`: solid glowing architectural floor guide (`stroke: var(--zone-accent)` with soft SVG drop-shadow/glow stroke beneath it).
     - `segment-active`: the **exact next segment** leading from the last cleared stop to the current active unlocked stage or active unlocked NPC checkpoint — animated flowing dashed line (`stroke-dasharray: 7 7; animation: floorPathFlow 1.2s linear infinite;`, disabled under `prefers-reduced-motion`).
     - `segment-locked`: subtle muted architectural dotted line (`stroke-dasharray: 2 7; opacity: 0.48`).
   - Render smooth Bezier paths using `buildSmoothFloorSegmentPath(from, to, prev, next)` on desktop (and a matching mobile `<svg className="pharmacy-path-overlay mobile-path">` on `<= 768px`!).
3. **Diegetic Grounded Station Nodes & NPC Medallions:**
   - **Stage Nodes (`.pharmacy-map-node`):**
     - Pass both desktop (`--node-x`, `--node-y`) and mobile (`--mobile-x`, `--mobile-y`) CSS custom properties so mobile positions every stop smoothly along the zone's bespoke portrait path!
     - Ground every station node with a soft elliptical floor shadow (`.pharmacy-station-shadow`) and concentric grounded ring (`.pharmacy-node-circle`):
       - **4★ Platinum (`platinum`):** Cyan-mint iridescent ring + subtle platinum floor glow + crisp `4★ Platinum` pill.
       - **Completed 1–3★ (`completed`):** Warm gold grounded ring + star count badge (`3★`, `2★`, `1★`).
       - **Active Next (`active`):** Elevated emerald station beacon with smooth pulse + visible title pill.
       - **Locked (`locked`):** Subtle slate floor marker (`disabled`, `"Locked"` / `"Sign-Off Needed"`).
     - **Clean Floating Labels:** Always show crisp compact label pills on active/capstone/mobile nodes, and smoothly reveal/elevate full stage title pills on `:hover` / `:focus-visible` (keeping stage titles accessible and legible without cluttering the room art!).
   - **NPC Medallions (`.pharmacy-npc-node`):**
     - Preserve `.pharmacy-npc-medallion`, `.pharmacy-checkpoint-badge` (`A` / `B` / `Sign-Off`), `.pharmacy-npc-name-pill`, `.pharmacy-npc-meta-pill`, and grounded floor shadow—matching the diegetic scale of the circular stage stations on both desktop and mobile!
4. **Interactive Room Inspection Hotspots (2–3 per zone):**
   - Render `getZoneHotspots(zone)` as subtle, tasteful diegetic floor/prop beacons (`.pharmacy-room-hotspot`, `28px` glassmorphic pulsing dot with `<Sparkles size={13} />` / `<Search size={13} />`, desktop positioned at `hotspot.x%, hotspot.y%`, hidden cleanly on locked zones or when `!isUnitUnlocked`).
   - Clicking a hotspot opens a **lightweight 1-line Pilly observation bubble** (`.pharmacy-hotspot-bubble`, anchored near the bottom-left/above the objective bar, featuring a `32px` circular `pilly-thinking.png` thumbnail via `getPillyAsset("thinking")`, prop title, crisp 1-line clinical observation, and click/Escape/auto-close `X` button).
   - Opening a hotspot bubble NEVER locks scroll, NEVER slows down clicking a stage/NPC node, and auto-dismisses when switching zones or opening any modal/VN encounter!

---

## Verification Checklist (Must Pass Before Finishing Phase 4.13)

1. **Align Existing Regression Suites Cleanly (Zero Weakened Gameplay Invariants):**
   - **`scripts/testPhase410.js`:** Update lines 32–33 (which previously asserted identical sine-wave coordinates across all 4 zones) to verify all 4 zones have **4 distinct bespoke `nodePositions` and `npcPins` coordinate maps** within valid room bounds while keeping all 12 checkpoints, 24 cases, staged gating, and sign-off assertions untouched.
   - **`scripts/testPhase411.js`:** Align CSS token checks if the old boxed canvas height clamp (`max-height: calc(100dvh - 215px)`) is superseded by the full-bleed `100dvh` adventure canvas, while keeping all rail-suppression, `hud-stats-bar`, quest drawer, medallion, and single-mastery-pill assertions green.
2. **Add Dedicated Phase 4.13 Regression Suite (`scripts/testPhase413.js`):**
   - **4 Bespoke Routes & Hotspots Data Checks:**
     - Assert all 4 zones have distinct `nodePositions` (`Set.size === 4`), distinct `mobileNodePositions` (`Set.size === 4`), 6 coordinates each inside valid bounds (`desktop x: 12..88, y: 24..80`; `mobile x: 20..80, y: 10..92`), distinct `npcPins` coordinates + `mobilePos`, and `3` `roomHotspots` per zone (`12` total, every observation `<= 120` chars).
   - **Pure Service Unit Tests (`mapObjectiveService.js`):**
     - Test `getCurrentZoneObjective` across all 6 states: locked zone, Stage 1 fresh, Checkpoint A active after Stage 2, Checkpoint C Pre-Mastery Sign-Off after Stage 5, non-Platinum replay (`3/4 ★`) when all stages cleared, 24/24 next-zone transition, and 96/96 final clearance.
     - Test `buildSmoothFloorSegmentPath` emits valid `M ... C ...` cubic Bezier path syntax with finite numbers.
   - **SSR Render Checks:**
     - `<PharmacyMap />` renders `segment-active` / `segment-completed` / `segment-locked` Bezier paths, `pharmacy-station-shadow`, `pharmacy-room-hotspot` buttons (hidden when locked), and `data-onboarding-target="first-stage-node"`.
     - `<Learn />` (or floating chrome + objective bar) preserves `data-onboarding-target="zone-selector"`, `data-onboarding-target="zone-tab-1"`, `data-onboarding-target="zone-tab-2"`, and renders `.learn-objective-bar`.
   - **Static CSS Checks:** Verify `100dvh` full-bleed canvas, `floorPathFlow`, `backdrop-filter`, `prefers-reduced-motion`, and mobile `--mobile-x` / `--mobile-y` positioning.
3. **Static Lint, All Regression Suites & Production Build:**
   - Run `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testPhase411.js scripts/testPhase412.js scripts/testPhase413.js scripts/testCelebrationEffects.js` → **0 errors, 0 warnings**.
   - Run **all 13 regression scripts** (`testPhase1` through `testPhase413` + `testCelebrationEffects`) → all exit 0.
   - Run `npm run build` → exit 0.
4. **Handoff Log:**
   - Append a `## Phase 4.13 Execution Log` section at the bottom of `docs/thesis-plan/CURRENT_TASK.md` summarizing modified files, exact verification output, and a desktop (`1280×720`, `1440×900`) + mobile (`320×568`, `375×667`, `390×844`, `768×1024`) manual browser checklist.

## Phase 4.13 Execution Log

Implemented on `feat/thesis-final-product` on December 3, 2026. Pre-existing Phase 1–4.12 workspace changes were preserved.

### Files created

- `src/services/mapObjectiveService.js`: pure objective selection for locked zones, optional A/B assists, mandatory Checkpoint C sign-off, fresh stages/mastery, non-Platinum replays, next-zone entry, and final clearance. Eligibility delegates to `isLevelUnlocked`, `getUnitMasteryStatus`, and `isNpcAvailable`. Added Catmull-Rom-derived cubic Bezier segments with tension `0.22`.
- `scripts/testPhase413.js`: distinct/bounded desktop/mobile routes and checkpoint positions, 12 concise room observations, objective priorities and legacy completion IDs, replay/star/mastery transitions, immutable progress inputs, finite Bezier geometry, real Map/Learn SSR, onboarding auto-open selector parity, hotspot dismissal/isolation, and responsive CSS guards.

### Files modified

- `src/data/pharmacyZones.js`: all four exact desktop/mobile waypoint sets from the specification, bespoke checkpoint coordinates and `mobilePos`, descriptive `routeStyle`, three furniture observation hotspots per zone, and `getZoneHotspots`. Mobile mastery uses the specified `y: 90` coordinate and the verification section’s `10..92` mobile bounds.
- `src/components/Layout/AppLayout.jsx`: `/learn` shell and `is-learn-map` viewport classes. Existing HUD anchors, quest trigger/drawer, layout-overlay events, Escape/focus handling, and instant quest claims remain intact.
- `src/components/Layout/AppLayout.css`: full-height Learn viewport, top-right transparent floating HUD rail and glass cluster, mobile header/navigation spacing, and overlaid mobile quest popover.
- `src/pages/Learn/Learn.jsx`: shared floating zone selector slot with menu auto-open during onboarding, outside-click/Escape dismissal otherwise, previous/next quick steps, and objective quick-launch CTA. Stage launches retain the zero-heart remediation handler; NPC launches use the existing encounter modal; locked/next-zone launches only select a zone preview. Removed the redundant heading and bottom zone footer.
- `src/pages/Learn/Learn.css`: full-bleed adventure sizing, desktop/mobile floating controls, zone menu, objective bar, mobile internal scrolling/safe areas, and compact-width spacing.
- `src/components/PharmacyMap/PharmacyMap.jsx`: self-contained floating mastery/actions/quest chrome; responsive nine-stop Bezier floor guides with completed/active/locked states; mobile coordinate variables; grounded station shadows and Platinum state; prop hotspot observations with a Pilly thumbnail. Observations close on node activation, zone change, Escape, timeout, or modal/onboarding/narrative activation, without scroll locking.
- `src/components/PharmacyMap/PharmacyMap.css`: removed boxed header/caption and old grid/dashed pseudo-connectors; introduced diegetic station rings, frosted labels, mobile absolute waypoint placement, animated floor guides, hotspot/bubble styling, and reduced-motion guards. NPC medallions and A/B/Sign-Off identities remain.
- `scripts/testPhase410.js`: replaced identical-route assertions with four distinct bounded routes; recognizes the new active segment state and mobile coordinate positioning. All 12-checkpoint/24-case/scoring/mastery/reward assertions remain.
- `scripts/testPhase411.js`: replaced obsolete boxed-height/max-width CSS expectations with full-height/max-width-none expectations; retained rail, HUD, quest drawer, medallion and single-mastery-pill checks.
- `scripts/testPhase49.js`: replaced only the obsolete mobile CSS grid-placement token with mobile coordinate placement; all gameplay/VN assertions remain.
- `docs/thesis-plan/CURRENT_TASK.md`: appended this handoff log.

No new packages or migrations were added. Phase 5, Supabase progress persistence, 24/24 Platinum gating, Checkpoint C rules, and VN NPC encounter mechanics/scoring were not changed by Phase 4.13.

### Exact verification results

```text
npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testPhase411.js scripts/testPhase412.js scripts/testPhase413.js scripts/testCelebrationEffects.js
Exit 0; no output (0 errors, 0 warnings).
```

Ran each of these sequentially with `node scripts/<name>`: `testPhase1.js`, `testPhase2.js`, `testPhase3.js`, `testPhase4.js`, `testPhase45.js`, `testPhase46.js`, `testPhase48.js`, `testPhase49.js`, `testPhase410.js`, `testPhase411.js`, `testPhase412.js`, `testPhase413.js`, `testCelebrationEffects.js`. All 13 exited 0. Exact success lines (mock-cloud debug dumps and Vite dependency-optimization notices omitted):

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
Phase 4.13 bespoke desktop/mobile routes, 12 observations, objective priorities/replays/clearance, Bezier geometry, responsive floor paths, diegetic stations, onboarding selectors, hotspot isolation, and full-bleed HUD checks passed.
Celebration tier palettes/cues, mute, SSR/reduced motion, autoplay rejection, and audio/canvas cleanup checks passed.
```

```text
npm run build
> duoclonego@0.0.0 build
> vite build
vite v8.0.16 building client environment for production...
✓ 2016 modules transformed.
dist/assets/index-BgAqKmDD.css      235.43 kB │ gzip: 39.08 kB
dist/assets/index-DoR6nQjP.js     2,448.46 kB │ gzip: 354.80 kB
✓ built in 1.41s
Exit 0; zero compilation/import errors. All four desktop and mobile zone backdrops bundled.
```

The existing Vite advisory remains: `(!) Some chunks are larger than 500 kB after minification.`

`git diff --check` exited 0 (only the existing Windows LF/CRLF normalization notice).

### Desktop/mobile manual browser checklist

Browser inspection was attempted against the local dev server, but the browser tool returned `The browser access host is unavailable`. The temporary servers started for this attempt were stopped; no live visual pass is claimed. The following checks remain pending:

- [ ] **Desktop 1280×720 and 1440×900:** inspect all four illustrated rooms, their distinct nine-stop routes, furniture alignment, full-height backdrop, floating controls/HUD, and bottom objective CTA. Confirm no clipped Mastery/Sign-Off labels or chrome collisions, including narrower desktop widths.
- [ ] **Mobile 320×568, 375×667, 390×844, and 768×1024:** scroll each portrait corridor from Stage 1 to Mastery. Confirm the mobile SVG matches every node/checkpoint, sticky selector/actions remain usable, all stops are reachable above the objective bar/MobileNav, safe areas are respected, and no horizontal overflow occurs.
- [ ] **Objectives:** verify fresh Stage 1, A after Stage 2, B after Stage 4, C after Stage 5, Mastery only after sign-off, first non-Platinum replay after all stages clear, next-zone entry at 24/24, and final Practice Hub clearance at 96/96. At zero hearts, stage/objective links must open the existing remediation modal.
- [ ] **Onboarding:** complete all five steps on desktop/mobile; confirm the menu stays auto-open so Zone 2 and Zone 1 remain spotlightable, then verify both HUD target variants and Stage 1. Outside onboarding, check menu toggle, outside-click/Escape closure, and previous/next zone preview controls.
- [ ] **Room props:** inspect all 12 hotspots; confirm concise Pilly observations, thumbnail and title, Close/Escape/9-second dismissal, and uninterrupted stage/NPC clicks. Switching zones or opening Guidebook, Overview, Briefing, an NPC/VN, or Quests must dismiss/hide observations.
- [ ] **HUD and compatibility:** open/close Quests via trigger, backdrop and Escape; claim a ready reward and confirm immediate HUD refresh. Verify Guidebook/Overview, VN log/audio/scoring/replays, hash/sidebar cross-zone navigation, and normal right HUD rails on other hubs.
- [ ] **Motion/accessibility:** test keyboard focus/labels and reduced motion. Active floor dashes and station/prop pulses must stop with reduced motion; completed/active/locked routes and Platinum/gold/slate station states remain distinguishable.

