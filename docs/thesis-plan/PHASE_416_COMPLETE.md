# CURRENT TASK — Phase 4.16: Mobile Hotspot Backdrop Alignment & Responsive Micro-Tip Popover

**Scope:** Implement **Phase 4.16 ONLY** from `docs/thesis-plan/ROADMAP.md` on `feat/thesis-final-product` *(keeping Phase 5 reserved for Auth Enforcement & Administrator Authoring Console)*.
**Do NOT install** new npm packages, do **NOT** add SQL migrations, and do **NOT** modify desktop stage coordinates, progression/mastery rules, NPC encounters, leveling, or shop logic.

---

## Regenerated Landmark-Consistent Mobile Backdrops Already Saved in `src/assets/zones/`
All 4 portrait (`9:16`, `900×1600` WebP) mobile zone backdrops have been regenerated to match their desktop counterparts' exact cel-shaded ink linework, lighting, and pharmacy furniture palette, with every zone's 3 interactive landmarks framed cleanly along the left/right pockets around the unobstructed center 9-stop corridor:
- `src/assets/zones/zone-storage-mobile.webp` (`900×1600`, 56 KB) — Upper-right **Cold-Chain Fridge**, mid-left **LASA Stocking Bay**, lower-left **Receiving Crates**.
- `src/assets/zones/zone-shelving-mobile.webp` (`900×1600`, 78 KB) — Upper-right **Color-Coded Bins**, mid-left **Dispensary Step Stool**, lower-right **Ward Handoff Cart**.
- `src/assets/zones/zone-prescription-counter-mobile.webp` (`900×1600`, 42 KB) — Upper-right **Drop-Off Window**, mid-left **Verification Terminal**, lower-left **Counting Tray & Mortar**.
- `src/assets/zones/zone-counseling-booth-mobile.webp` (`900×1600`, 69 KB) — Upper-right **Consultation Desk**, mid-left **Privacy Partition**, lower-left **Check-In Tablet**.

*(All 4 files overwrite the previous `-mobile.webp` files in place, keeping `src/config/zoneAssets.js` and `scripts/testPhase2.js` 100% compatible without renaming.)*

---

## File-by-File Technical Specification

### 1. Add Separate `desktopCoords` & `mobileCoords` for All 12 Room Hotspots
**File:** `src/data/pharmacyZones.js` *(Edit)*

Keep top-level `x` and `y` on every `roomHotspots` item for backward compatibility AND add explicit `desktopCoords: { x, y }` and `mobileCoords: { x, y }` measured directly from the regenerated `900×1600` mobile landmark grid:

1. **Zone 1 (`storage`):**
   - `storage_crates` (*Receiving Crates*): `desktopCoords: { x: 9, y: 80 }`, `mobileCoords: { x: 20, y: 81 }`
   - `storage_bay` (*LASA Stocking Bay*): `desktopCoords: { x: 34, y: 20 }`, `mobileCoords: { x: 22, y: 46 }`
   - `storage_fridge` (*Cold-Chain Fridge*): `desktopCoords: { x: 88, y: 23 }`, `mobileCoords: { x: 83, y: 15 }`
2. **Zone 2 (`shelving`):**
   - `shelving_bins` (*Color-Coded Bins*): `desktopCoords: { x: 21, y: 17 }`, `mobileCoords: { x: 72, y: 15 }`
   - `shelving_stool` (*Dispensary Step Stool*): `desktopCoords: { x: 13, y: 80 }`, `mobileCoords: { x: 29, y: 50 }`
   - `shelving_cart` (*Ward Handoff Cart*): `desktopCoords: { x: 92, y: 82 }`, `mobileCoords: { x: 82, y: 82 }`
3. **Zone 3 (`prescription_counter`):**
   - `counter_window` (*Drop-Off Window*): `desktopCoords: { x: 27, y: 13 }`, `mobileCoords: { x: 68, y: 14 }`
   - `counter_terminal` (*Verification Terminal*): `desktopCoords: { x: 69, y: 13 }`, `mobileCoords: { x: 27, y: 45 }`
   - `counter_tray` (*Counting Tray*): `desktopCoords: { x: 89, y: 87 }`, `mobileCoords: { x: 15, y: 86 }`
4. **Zone 4 (`counseling_booth`):**
   - `booth_desk` (*Consultation Desk*): `desktopCoords: { x: 50, y: 12 }`, `mobileCoords: { x: 65, y: 13 }`
   - `booth_glass` (*Privacy Partition*): `desktopCoords: { x: 11, y: 24 }`, `mobileCoords: { x: 35, y: 50 }`
   - `booth_tablet` (*Check-In Tablet*): `desktopCoords: { x: 90, y: 84 }`, `mobileCoords: { x: 17, y: 83 }`

*(Preserve every existing `id`, `label`, `observation`, desktop `nodePositions`, `mobileNodePositions`, `checkpointPositions`, and `mobileCheckpointPositions` untouched!)*

---

### 2. Wire Responsive Hotspot Coordinates & Mobile Canvas Aspect-Ratio Fit
**Files:**
- `src/components/PharmacyMap/PharmacyMap.jsx` *(Edit)*
- `src/components/PharmacyMap/PharmacyMap.css` *(Edit)*

#### `PharmacyMap.jsx`:
- Update the `.pharmacy-room-hotspot` button inline style to emit CSS custom properties matching the exact responsive pattern already used by `.pharmacy-map-node` and `.pharmacy-npc-node`:
  ```jsx
  const desktopPos = hotspot.desktopCoords || { x: hotspot.x, y: hotspot.y };
  const mobilePos = hotspot.mobileCoords || desktopPos;
  <button
    key={hotspot.id}
    type="button"
    className={`pharmacy-room-hotspot ${observation?.id === hotspot.id ? "is-selected" : ""}`}
    style={{
      "--hotspot-x": `${desktopPos.x}%`,
      "--hotspot-y": `${desktopPos.y}%`,
      "--hotspot-mobile-x": `${mobilePos.x}%`,
      "--hotspot-mobile-y": `${mobilePos.y}%`
    }}
    aria-label={`Inspect ${hotspot.label}`}
    aria-pressed={observation?.id === hotspot.id}
    onClick={() => setObservation((prev) => (prev?.id === hotspot.id ? null : { ...hotspot, zoneKey: zone.zoneKey }))}
  >
    <Sparkles size={13} />
    <span>{hotspot.label}</span>
  </button>
  ```
  *(Tapping the active hotspot a second time cleanly toggles its observation bubble closed!)*

#### `PharmacyMap.css`:
1. **Desktop Hotspot Positioning (`> 768px`):**
   - `.pharmacy-room-hotspot { position: absolute; left: var(--hotspot-x); top: var(--hotspot-y); z-index: 2; transform: translate(-50%, -50%); ... }`
   - Add crisp active highlight state `.pharmacy-room-hotspot.is-selected { border-color: var(--zone-accent); background: color-mix(in srgb, var(--zone-accent) 32%, #0b242b); color: #fff; }` so learners clearly see which landmark is currently inspected.
2. **Fix Mobile Canvas Aspect-Ratio Cropping & 1:1 Landmark Alignment (`@media (max-width: 768px)`):**
   - **Why the old mobile pins drifted:** `.pharmacy-map-canvas { height: max(1500px, 200dvh); margin-top: -86px; }` stretched a `390px` phone canvas to `1500px` tall (`ratio 0.26`), forcing `object-fit: cover` on a `9:16` (`ratio 0.5625`) backdrop to crop off `x < 27%` and `x > 73%`, while `.pharmacy-room-hotspot { translate: 0 -70px; }` shifted pins arbitrarily upward!
   - **Clean Responsive Fix on `@media (max-width: 768px)`:**
     - Size `.pharmacy-map-canvas` to preserve the `9:16` room framing cleanly with minimal edge crop across `360px–768px`:
       ```css
       .pharmacy-map-canvas {
         width: 100%;
         aspect-ratio: 9 / 16;
         height: auto;
         min-height: 760px;
         margin-top: 0;
       }
       .pharmacy-backdrop-art {
         width: 100%;
         height: 100%;
         object-fit: cover;
         object-position: center center;
       }
       ```
       *(At `360px–430px` phones, `min-height: 760px` keeps `x = 8%..92%` visible so every landmark `x ∈ [15, 83]` stays 100% uncropped; at `430px–768px`, `aspect-ratio: 9 / 16` yields exact `0%` horizontal crop!)*
     - **Remove the old `.pharmacy-room-hotspot { translate: 0 -70px; }` hack** and position hotspots cleanly via:
       ```css
       .pharmacy-room-hotspot {
         left: var(--hotspot-mobile-x);
         top: var(--hotspot-mobile-y);
         width: 34px;
         height: 34px;
         translate: none;
       }
       ```
       *(34px touch-friendly target cleanly centered on each prop without overlapping adjacent stage circles!)*
     - Tune compact mobile stage circle / title spacing slightly on narrow screens (`@media (max-width: 480px)`) so all 9 stops fit comfortably inside the `760px–820px` `9:16` corridor with zero node/label collisions (`width: 46px; height: 46px;` on `.pharmacy-node-circle` and `.pharmacy-npc-medallion`).
3. **Clean Mobile Pilly Micro-Tip Popover (`.pharmacy-hotspot-bubble` on `<= 768px`):**
   - Anchor `.pharmacy-hotspot-bubble` cleanly **above** the bottom `.learn-objective-bar` and `MobileNav` so it never overflows horizontally on `360px–430px` screens, never clips behind bottom chrome, and never blocks stage nodes:
     ```css
     .pharmacy-hotspot-bubble {
       position: fixed;
       left: 0.75rem;
       right: 0.75rem;
       width: auto;
       max-width: 420px;
       margin-inline: auto;
       bottom: calc(var(--mobile-nav-height, 64px) + 5.75rem + env(safe-area-inset-bottom, 0px));
       z-index: 62;
       padding: 0.65rem 0.75rem;
       box-sizing: border-box;
     }
     .pharmacy-hotspot-bubble > div {
       min-width: 0;
       flex: 1;
     }
     .pharmacy-hotspot-bubble p {
       overflow-wrap: anywhere;
       font-size: 0.76rem;
       line-height: 1.42;
     }
     ```
   - Ensure the hover tooltip `<span>` on `.pharmacy-room-hotspot` stays hidden on touch-only mobile (`@media (max-width: 768px) { .pharmacy-room-hotspot > span { display: none; } }`) so tapping a prop shows ONLY the clean Pilly observation popover without a stray clipped floating label near screen edges!

---

## Verification Checklist (Must Pass Before Finishing Phase 4.16)

1. **Align Phase 4.14 Task-Boundary Diff Check Cleanly:**
   - `scripts/testPhase414.js` currently asserts an empty `git diff` on `pharmacyZones.js`, `PharmacyMap.jsx`, and `PharmacyMap.css` (a one-time Phase 4.14 scope guardrail). Update `scripts/testPhase414.js` cleanly to remove ONLY that temporary Phase-4.14 `git diff` guard while keeping 100% of its Sidebar 36-stop tree, App-wide HUD, HubHero, and NPC navigation assertions intact!
2. **Add Dedicated Phase 4.16 Regression Suite (`scripts/testPhase416.js`):**
   - **Data & Bounds Audit (`pharmacyZones.js`):**
     - Assert all 12 `roomHotspots` across all 4 zones define both `desktopCoords: { x, y }` and `mobileCoords: { x, y }`, with `desktopCoords` matching `{ x, y }`, every `mobileCoords.x` inside `12..88` and `mobileCoords.y` inside `10..90`, and every mobile hotspot maintaining safe visual separation from that zone's 9 mobile stage/NPC waypoints (`distance >= 12` percentage units!).
     - Assert all 4 regenerated mobile backdrop files (`src/assets/zones/zone-*-mobile.webp`) exist on disk and resolve via `getZoneBackdropAssets(zoneKey).mobile`.
   - **SSR Render & CSS Checks:**
     - Render `<PharmacyMap />` for all 4 zones (unlocked) and assert all 3 `.pharmacy-room-hotspot` elements per zone emit `--hotspot-x`, `--hotspot-y`, `--hotspot-mobile-x`, `--hotspot-mobile-y`, and `aria-pressed`.
     - Static CSS assertions on `PharmacyMap.css` verifying `--hotspot-mobile-x`, `--hotspot-mobile-y`, `aspect-ratio: 9 / 16`, absence of `translate: 0 -70px`, mobile `.pharmacy-hotspot-bubble` `right: 0.75rem`, `safe-area-inset-bottom`, `overflow-wrap: anywhere`, and `prefers-reduced-motion` preservation.
3. **Static Lint, All Regression Suites & Production Build:**
   - Run `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testPhase411.js scripts/testPhase412.js scripts/testPhase413.js scripts/testPhase414.js scripts/testPhase415.js scripts/testPhase416.js scripts/testCelebrationEffects.js` → **0 errors, 0 warnings**.
   - Run **all 16 regression scripts** (`testPhase1` through `testPhase416` + `testCelebrationEffects`) → all exit 0.
   - Run `npm run build` → exit 0 (bundling the 4 updated `zone-*-mobile-*.webp` assets cleanly).
4. **Handoff Log:**
   - Append a `## Phase 4.16 Execution Log` section at the bottom of `docs/thesis-plan/CURRENT_TASK.md` summarizing modified files, exact verification output, and a `360px / 375px / 390px / 430px / 768px / 1440px` manual browser visual checklist.

## Phase 4.16 Execution Log

Implemented on `feat/thesis-final-product` on December 3, 2026, preserving the existing uncommitted Phase 4.15 workspace and supplied regenerated mobile backdrops.

### Files created/modified in this phase

- `src/data/pharmacyZones.js`: added the exact 12 `desktopCoords` / `mobileCoords` pairs. Preserved every legacy hotspot `x`/`y`, ID, label and observation, every stage/checkpoint coordinate array, and all progression metadata.
- `src/components/PharmacyMap/PharmacyMap.jsx`: responsive hotspot CSS variables with legacy-coordinate fallbacks, `aria-pressed`, selected styling and functional second-click toggle. Existing encounter, stage, path, modal-suppression and observation cleanup logic remain unchanged.
- `src/components/PharmacyMap/PharmacyMap.css`: replaced the 1500px stretch, negative canvas margin and arbitrary hotspot translation with the specified 9:16 / 760px-minimum canvas and responsive hotspot positioning. Added 34px mobile hotspots, selected highlighting, hidden mobile hover labels, compact <=480px stage/NPC circles and labels, and bounded safe-area micro-tip placement. Added bottom scroll clearance so the last stop can clear the objective bar; observation text passes pointer events through while its close button remains interactive.
- `scripts/testPhase414.js`: removed only the expired task-boundary Git diff guard, its unused import/constant, and the corresponding obsolete success-message claim. All Sidebar/HUD/HubHero/NPC navigation assertions remain intact.
- `scripts/testPhase415.js`: narrowed its additional one-time protected-file diff guard to the unchanged `mapObjectiveService.js`; this was also necessary because Phase 4.16 explicitly authorizes map UI/hotspot edits. All leveling, economy, persistence, migration, asset, wardrobe and UI assertions remain intact. Phase 4.16 adds a stricter semantic baseline comparison of the zone data outside the two new hotspot coordinate fields.
- `scripts/testPhase416.js` (new): exact coordinate/bounds audit, unchanged-route and legacy-field comparison against HEAD, explicitly approved spacing exceptions, four WebP dimension/asset-resolution checks, real Map SSR, fallback coordinates, live component toggle/selection/Escape/modal/close interactions, and responsive CSS assertions.
- `docs/thesis-plan/CURRENT_TASK.md`: appended this handoff log.

The following assets were already regenerated by the user and are consumed unchanged by this implementation: `zone-storage-mobile.webp`, `zone-shelving-mobile.webp`, `zone-prescription-counter-mobile.webp`, and `zone-counseling-booth-mobile.webp`. Their 900×1600 dimensions are verified by the new suite. `zoneAssets.js` and `testPhase2.js` required no changes.

No new packages, SQL migrations, Phase 5 features, desktop stage coordinates, progression/mastery rules, encounter mechanics, leveling logic or shop logic were introduced/changed by Phase 4.16. Existing Phase 4.15 modifications remain in the workspace.

### Approved specification conflict: exact coordinates vs separation threshold

The exact requested coordinates conflict with the specification’s universal `distance >= 12` percentage-unit assertion. The user explicitly selected **“Preserve exact coordinates; document spacing exceptions”**. All exact coordinates were retained, with these measured nearest-waypoint exceptions:

| Hotspot | Nearest mobile stop | Distance in percentage units |
| --- | --- | ---: |
| `shelving_bins` | Stage 2 | 7.000 |
| `shelving_stool` | Stage 3 | 8.062 |
| `counter_terminal` | Checkpoint A | 11.402 |
| `booth_glass` | Stage 3 | 6.083 |

The regression suite pins these four exact measured exceptions and enforces >=12 for every other hotspot. No universal >=12 separation or live zero-overlap result is claimed. Inspect these four landmarks especially carefully in the manual mobile pass.

### Exact verification results

```text
npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testPhase411.js scripts/testPhase412.js scripts/testPhase413.js scripts/testPhase414.js scripts/testPhase415.js scripts/testPhase416.js scripts/testCelebrationEffects.js
Exit 0; no output (0 errors, 0 warnings).
```

All 16 scripts ran sequentially using `node scripts/<name>`: `testPhase1.js`, `testPhase2.js`, `testPhase3.js`, `testPhase4.js`, `testPhase45.js`, `testPhase46.js`, `testPhase48.js`, `testPhase49.js`, `testPhase410.js`, `testPhase411.js`, `testPhase412.js`, `testPhase413.js`, `testPhase414.js`, `testPhase415.js`, `testPhase416.js`, and `testCelebrationEffects.js`. Every script exited 0. Exact success output, excluding routine mocked-cloud debug dumps and Vite optimization notices:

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
Phase 4.11 Learn rail suppression, compact HUD/quest drawer, app-wide floating HUD compatibility, slim zone header, NPC medallions, and responsive CSS checks passed.
Phase 4.12 passed: 442 spoken beats audited; 12 checkpoints / 24 cases; zero stat narration; transcript ordering/deduplication; VN/Pilly log compatibility; first-assist/replay/review/save debriefs; keyboard, cleanup, and reduced-motion guards.
Phase 4.13 bespoke desktop/mobile routes, 12 observations, objective priorities/replays/clearance, Bezier geometry, responsive floor paths, diegetic stations, onboarding selectors, hotspot isolation, and full-bleed HUD checks passed.
Phase 4.14 passed: 36 interleaved sidebar stops, star/checkpoint states and live-update guards; app-wide HUD/drawers; four ambient HubHero pages with guide, shop, search and 24-stage analytics anchors preserved; NPC event/hash navigation guards.
Phase 4.15 leveling boundaries/milestones, balanced rewards/unlimited hearts, demo reload/reset, dual-gate and cloud failure/concurrency safety, Migration 06/03 alignment, four costume assets, border/HUD/shop/profile SSR, live costume updates and level-up baseline guards passed.
Phase 4.16 exact responsive landmark coordinates, unchanged routes/legacy fields, 12 bounds audits with 4 approved spacing exceptions, four 900×1600 backdrops, SSR variables/fallbacks, live toggle/selection/Escape/modal/close behavior and mobile CSS guards passed.
Celebration tier palettes/cues, mute, SSR/reduced motion, autoplay rejection, and audio/canvas cleanup checks passed.
```

```text
npm run build
> duoclonego@0.0.0 build
> vite build
vite v8.0.16 building client environment for production...
✓ 2024 modules transformed.
dist/assets/zone-prescription-counter-mobile-BbtbzYzA.webp 43.07 kB
dist/assets/zone-storage-mobile-_P_mhLUm.webp              57.90 kB
dist/assets/zone-counseling-booth-mobile-NUYePq5M.webp     70.87 kB
dist/assets/zone-shelving-mobile-XC6qUxun.webp             79.93 kB
dist/assets/index-C_LAMjqx.css                           246.26 kB │ gzip: 41.31 kB
dist/assets/index-u9naNOwK.js                          2,460.97 kB │ gzip: 359.36 kB
✓ built in 1.26s
Exit 0; zero compilation/import errors; all four regenerated mobile backdrops bundled.
```

The existing Vite advisory remains: `(!) Some chunks are larger than 500 kB after minification.` No dependency or warning-threshold changes were made. `git diff --check` passed.

### Mobile/desktop visual checklist (manual browser pass pending)

Automated checks cover data, WebP metadata, SSR, actual component event handlers and CSS guards. No live browser geometry/visual pass is claimed.

- [ ] **360px / 375px / 390px / 430px:** inspect all four portrait rooms from top to bottom. Confirm all three landmarks are framed, the pins match their props, hover tooltip text stays hidden, and no horizontal overflow occurs.
- [ ] **All narrow mobile widths:** inspect the four approved close-spacing cases above, compact 46px stage/NPC controls, labels and quest badges. Confirm adjacent controls remain distinguishable and tappable without node/label collisions.
- [ ] Tap each hotspot to open its observation, tap again to close, then switch directly to another hotspot. Confirm one selected highlight / `aria-pressed=true` at a time and the matching Pilly micro-tip text.
- [ ] Check micro-tip placement above the objective bar and MobileNav, including bottom safe areas, wrapping text and the close button. Stage/NPC taps through the noninteractive bubble text must remain usable; the last Mastery stop must scroll clear of the fixed objective bar.
- [ ] Confirm Close, Escape and nine-second auto-dismiss; switching zones or opening onboarding, Briefing, Overview, Guidebook, Quests or a VN encounter must dismiss/hide the tip without returning afterward.
- [ ] **768px:** inspect the 9:16 room framing, mobile floor guides, all nine stops, center/bounded micro-tip and internal scrolling. Confirm the full room remains reachable above bottom chrome.
- [ ] **1440px:** verify desktop stage/checkpoint/floor-guide positions and furniture remain unchanged, legacy hotspot placement is identical, and selected highlighting / second-click close work with mouse and keyboard.
- [ ] Enable reduced motion and confirm existing floor/node/hotspot animation suppression remains. Recheck onboarding anchors, 24/24 Platinum and Checkpoint C restrictions, and unchanged NPC encounters/leveling/shop behavior.
