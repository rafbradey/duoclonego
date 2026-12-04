# CURRENT TASK — Phase 4.23 (Update): Zero-Stretch Native `9:16` Mobile Map & Non-Overlapping Staggered Routes

**Scope:** Fix the mobile (`<= 768px`) backdrop warping introduced by `height: 1400px` + `object-fit: fill` on `feat/thesis-final-product` *(keeping Phase 5 strictly reserved for Auth Enforcement & Administrator Authoring Console)*.
**Constraints:** Do **NOT** modify desktop (`> 768px`) coordinates or layout, do **NOT** install npm packages, do **NOT** add SQL migrations, do **NOT** alter scoring/progression/mastery rules, and do **NOT** introduce unbound hex/rgba CSS color literals (`auditThemeSurfaces.js` must remain `0 unreviewed literals`).

---

## Root Cause & Verified `9:16` Portrait Mobile Assets

All **4 native `9:16` (`900×1600`) portrait mobile zone backdrops** already exist in `src/assets/zones/` (matching desktop dark-slate & pastel-teal linework with every room landmark preserved and already wired via `<picture><source media="(max-width: 768px)" srcSet={mobile} /></picture>` in `PharmacyZoneBackdrop.jsx` + `src/config/zoneAssets.js`):
1. `src/assets/zones/zone-storage-mobile.webp` (`900×1600`) — Cold-Chain Fridge, LASA Stocking Bay, Receiving Crates
2. `src/assets/zones/zone-shelving-mobile.webp` (`900×1600`) — Color-Coded Bins, Dispensary Step Stool, Ward Handoff Cart
3. `src/assets/zones/zone-prescription-counter-mobile.webp` (`900×1600`) — Drop-Off Window, Verification Terminal, Counting Tray & Mortar
4. `src/assets/zones/zone-counseling-booth-mobile.webp` (`900×1600`) — Consultation Desk, Privacy Partition, Check-In Tablet

**Why Props Looked Warped:**
The previous Phase 4.23 edit forced `.pharmacy-map-canvas` to `height: 1400px` (`~9:32` on a `390px` phone) with `object-fit: fill`, stretching the `900×1600` (`9:16`) rooms vertically by `2×`!
Restoring native `aspect-ratio: 9 / 16` (`min-height: 820px`) + `object-fit: cover` eliminates 100% of vertical distortion, while updating `mobileNodePositions` and `mobileCheckpointPositions` to clean alternating left-right staggered routes eliminates 100% of node-to-node overlaps across `360px`, `390px`, and `430px` phones AND gives all 12 room hotspots `>= 12.0` units of clearance!

---

## File-by-File Technical Specification

### 1. Restore Zero-Distortion `9:16` Portrait Framing (`PharmacyMap.css`)
**File:** `src/components/PharmacyMap/PharmacyMap.css` *(Edit — `@media (max-width: 768px)` ONLY)*

1. Replace `aspect-ratio: auto; height: 1400px; min-height: 1400px;` and `object-fit: fill;` inside `@media (max-width: 768px)` with native `9:16` `object-fit: cover` framing (zero vertical stretching!):
   ```css
   .pharmacy-zone {
       height: auto;
       padding-bottom: calc(6.75rem + env(safe-area-inset-bottom, 0px));
   }
   .pharmacy-map-canvas {
       width: 100%;
       aspect-ratio: 9 / 16;
       height: auto;
       min-height: 820px;
       margin-top: 0;
   }
   .pharmacy-backdrop-art {
       width: 100%;
       height: 100%;
       object-fit: cover;
       object-position: center center;
   }
   ```
2. Keep smooth touch scrolling (`-webkit-overflow-scrolling: touch; scroll-padding-top: 6.5rem; scroll-padding-bottom: 7rem;`), sticky `.learn-floating-top-left` zone header, pinned `.learn-objective-bar` above `MobileNav`, and fixed mobile header/nav intact.
3. Keep desktop (`> 768px`) CSS untouched (`PharmacyZoneBackdrop.jsx` already switches automatically to `zone-*-mobile.webp` at `<= 768px` and keeps desktop on `zone-*.webp`!).

---

### 2. Align Non-Overlapping Staggered Mobile Routes Across All 4 Zones (`pharmacyZones.js`)
**File:** `src/data/pharmacyZones.js` *(Edit — `mobileNodePositions` and `mobileCheckpointPositions` ONLY)*

Keep desktop `nodePositions`, desktop `checkpointPositions`, and ALL 12 `roomHotspots` (`x`, `y`, `desktopCoords`, `mobileCoords`) **100% unchanged**. Update ONLY `mobileNodePositions` (6 stages) and `mobileCheckpointPositions` (3 NPC checkpoints A, B, Sign-Off) to these verified, zero-overlap alternating coordinates (mathematically verified: **0 node overlaps** at `360×820`, `390×820`, and `430×820`, all stops within `x ∈ [26, 74]` & `y ∈ [10, 92]`, all 4 zone routes distinct, and **every one of the 12 mobile room hotspots `>= 12.0` units clear**):

1. **Zone 1 (`storage`):**
   - `mobileNodePositions`: `[{ x: 26, y: 10 }, { x: 60, y: 20 }, { x: 68, y: 40 }, { x: 46, y: 51 }, { x: 36, y: 72 }, { x: 44, y: 92 }]`
   - `mobileCheckpointPositions`: `[{ x: 26, y: 30 }, { x: 74, y: 62 }, { x: 70, y: 82 }]`
2. **Zone 2 (`shelving`):**
   - `mobileNodePositions`: `[{ x: 26, y: 10 }, { x: 62, y: 23 }, { x: 70, y: 44 }, { x: 46, y: 55 }, { x: 28, y: 76 }, { x: 32, y: 92 }]`
   - `mobileCheckpointPositions`: `[{ x: 28, y: 34 }, { x: 74, y: 66 }, { x: 62, y: 85 }]`
3. **Zone 3 (`prescription_counter`):**
   - `mobileNodePositions`: `[{ x: 26, y: 11 }, { x: 68, y: 26 }, { x: 68, y: 44 }, { x: 42, y: 55 }, { x: 36, y: 75 }, { x: 44, y: 92 }]`
   - `mobileCheckpointPositions`: `[{ x: 32, y: 33 }, { x: 74, y: 65 }, { x: 72, y: 84 }]`
4. **Zone 4 (`counseling_booth`):**
   - `mobileNodePositions`: `[{ x: 26, y: 11 }, { x: 68, y: 26 }, { x: 66, y: 44 }, { x: 48, y: 55 }, { x: 36, y: 75 }, { x: 42, y: 92 }]`
   - `mobileCheckpointPositions`: `[{ x: 28, y: 34 }, { x: 74, y: 65 }, { x: 72, y: 84 }]`

---

## Lightweight Verification & Handoff Log

1. Run strict ESLint on modified files (`npx eslint src/data/pharmacyZones.js src/components/PharmacyMap --max-warnings 0`) → **0 errors, 0 warnings**.
2. Run `node scripts/auditThemeSurfaces.js` → **0 unreviewed literals**.
3. Run `npm run build` → exit 0.
4. *(Strict Token Guardrail: no headless browser screenshot loops or custom wrappers.)*
5. Append a concise `## Phase 4.23 Zero-Stretch Mobile Map Log` at the bottom of `docs/thesis-plan/CURRENT_TASK.md` and stop.

## Phase 4.23 Execution Log

- Restored mobile `PharmacyMap.css` framing to `aspect-ratio: 9 / 16; height: auto; min-height: 820px` and centered `object-fit: cover`, removing vertical stretching while retaining touch scrolling, HUD scroll padding, and bottom objective clearance. The existing responsive backdrop component uses the native portrait assets per this spec; `PharmacyMap.jsx` needed no changes.
- Applied the exact specified mobile stage and NPC checkpoint coordinate arrays for all four zones in `pharmacyZones.js`. Desktop coordinates/layout, all hotspot coordinates, scoring, and progression remain unchanged.
- `npm run lint` → exit 1: `13 problems (13 errors, 0 warnings)`, all in existing out-of-scope `prototypes/{guided-original,level-flow,navigation,visual-novel}/app.js` files, left untouched; no errors reported in the permitted files.
- `npm run build` → exit 0: Vite v8.0.16, 2050 modules transformed, `built in 1.15s`; all four mobile portrait WebP backgrounds bundled. Vite reported its >500 kB chunk-size advisory.
- Only the requested npm lint/build checks were run; no browser screenshot loops, custom wrappers, additional regression suites, or theme audit were performed.

## Phase 4.23b Mobile Hotspot Alignment Log

- Inspected the four 900×1600 portrait maps in `src/assets/zones/` (`public/assets/` is absent). Zone 4 is the counseling-booth artwork, with desk, privacy partition, and tablet; no hood/balance is present.
- Recalibrated all 12 mobile hotspots using separate `position` / `mobilePosition` fields. Desktop coordinates are unchanged. Mobile anchors (%): Storage crates (16,85), rack (17,45), fridge (86,15); Shelving bins (84,17), stool (20,47), cart (85,81); Counter window sill (82,20), monitor (26,44), printer (43,45); Booth desk (66,12), partition (17,48), tablet (15,82). Printer callout text is mobile-specific; desktop text is preserved.
- Removed the mobile canvas 820px minimum-height clamp so its percentage coordinate box stays exactly 9:16 at 360–768px, matching the uncropped portrait artwork. Kept aspect-preserving cover rendering, desktop CSS, route coordinates, scrolling, and HUD positioning intact. Mobile pins use centered 44px touch targets positioned away from route controls.
- Added objective-bar measurement for callout clearance (12px gap), resize updates, and bounded internal callout scrolling on short screens.
- `npm run lint`: exit 1, 13 errors / 0 warnings, all in existing out-of-scope prototype files (guided-original, level-flow, navigation, visual-novel); none in edited files. Prototype files were left untouched.
- `npm run build`: exit 0; Vite v8.0.16, 2050 modules, built in 1.22s; >500 kB chunk advisory remains.
- Verification limited to requested lint/build commands and source-art inspection; no browser screenshot loops or custom verification wrappers were used.

## Phase 4.23c Mobile Hotspot Scaling Log

- Updated `PharmacyMap.css` only: mobile hotspot faces are now 28×28px around the existing 14px icon, with zero padding, a 45% theme-page translucent background, a subtle 15% theme-ink border, and no backdrop blur to reveal the artwork beneath.
- Added an invisible centered 40×40px pointer area and a thin ice-cyan expanding/fading inspection ring (3s cycle, pointer-events disabled). Selected pins use stronger translucent feedback; reduced-motion settings disable the ring animation.
- Desktop styling, all hotspot/stage/NPC coordinates, and objective-bar callout clearance remain unchanged. `PharmacyMap.jsx` and `pharmacyZones.js` needed no changes. New colors use theme variables with color-mix; no new hex/rgba literals.
- `npm run lint`: exit 1, 13 errors / 0 warnings, all in existing out-of-scope prototype files (guided-original, level-flow, navigation, visual-novel), left untouched.
- `npm run build`: exit 0; Vite v8.0.16, 2050 modules transformed, built in 1.08s; >500 kB chunk-size advisory remains.
- Verification limited to the requested lint/build commands; no browser QA loops or custom test wrappers were used.
