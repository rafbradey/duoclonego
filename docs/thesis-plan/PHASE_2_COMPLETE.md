# CURRENT TASK — Phase 2: 2D Interactive Pharmacy-Themed Learning Map

**Scope:** Implement **Phase 2 ONLY** from `docs/thesis-plan/ROADMAP.md`.  
**Do NOT implement** Phase 3 (5-part NPC encounter challenge modal / randomized NPC question banks / Dispensing Defense drill), Phase 4 (Practice search / Shop avatars / Profile analytics), or Phase 5 (Admin console) in this task. NPC pins on the map must be **cleanly rendered and clickable with a lightweight preview popover/stub** ready for Phase 3 to hook into directly.

---

## Thesis Requirements Covered (Proposal pp. 14–15, 63–65, 72, 78)
- **Two-Dimensional, Node-Based Learning Map** (not open-world 3D movement) serving as the primary curriculum navigation interface in `/learn`.
- **4 Pharmacy-Themed Zones**, each representing 1 curriculum unit (6 sequential stages per zone = 24 total levels):
  1. **Unit 1 — Storage:** Pharmacy storage environment (medication inventory areas, stock cabinets, cold-chain/stockroom visuals).
  2. **Unit 2 — Shelving:** Organized medication shelving environment (alphabetical shelves, Tall Man shelf dividers, look-alike bin separation).
  3. **Unit 3 — Prescription Counter:** Pharmacy dispensing environment (prescription trays, order verification terminals, label printers).
  4. **Unit 4 — Counseling Booth:** Patient consultation environment (private booth desk, counseling guides, verification station).
- **Interactive Map Elements per Zone:**
  - Pharmacy-themed 2D SVG/CSS architectural backdrop (responsive, crisp at any resolution, compatible with active site themes).
  - **6 Interactive Level Nodes** (5 normal stages + 1 Unit Mastery capstone) connected by an SVG path showing completed vs. locked segments, current active node pulse, star ratings (`0–3 Gold ★` or `4★ Platinum`), and lock state.
  - **Zone Mastery Gate:** Displays `X / 24 Stars` and `Y / 6 Platinum` progress; locked zones (Units 2–4 until preceding unit reaches 24/24 Platinum) remain inspectable as a locked zone preview with a clear lock banner, while all level nodes inside remain strictly non-navigable.
  - **Quest Markers:** Visual map indicators highlighting stages/zones tied to active unclaimed **Progression Quests** from `questService.js`.
  - **NPC Interaction Pins (Phase 3 Stub):** Designated map pins for the 4 thesis NPC categories placed in their thematic zones:
    - Unit 1 (Storage): **Pharmacy Assistant** (`npc_storage_assistant` — Look-Alike Spotter preview)
    - Unit 2 (Shelving): **Nurse** (`npc_shelving_nurse` — Tall Man Rescue preview)
    - Unit 3 (Prescription Counter): **Fellow Pharmacist** (`npc_counter_pharmacist` — Dispensing Defense preview)
    - Unit 4 (Counseling Booth): **Patient** (`npc_booth_patient` — Sound-Alike Detector preview)

---

## Context & Constraints
- **Persistent HUD:** `RightInfoBar` is already mounted globally in `AppLayout.jsx` (from Phase 1 QA). Do **NOT** re-mount `RightInfoBar` inside `Learn.jsx`.
- **Single Source of Truth for Progression:** Always use `isLevelUnlocked(level, user)` and `getUnitMasteryStatus(unit, user)` from `src/services/lessonService.js`. Never duplicate unlock logic.
- **No Regression Rule:** Preserve `GuidebookModal`, `UnitDescriptionModal`, `OutOfHeartsModal` (hearts === 0 check before entering a stage), and `Sidebar.jsx` curriculum tree navigation (`/learn#level_XXX` and `duoclongo:active-level` CustomEvent).
- **Zero External Image Dependencies Required:** Build the 4 pharmacy zone backdrops as lightweight, crisp inline SVG/CSS architectural scene components (`PharmacyZoneBackdrop.jsx`) so there are no broken asset URLs, no bundle bloat, and smooth responsiveness across desktop and mobile.

---

## File-by-File Technical Specification

### 1. Pharmacy Zone & Map Coordinate Metadata
**File:** `src/data/pharmacyZones.js` *(Create New)*

Export a canonical `PHARMACY_ZONES` array (indexed 0..3 matching `unit_001`..`unit_004`) and helper `getZoneByUnitId(unitId)`:

```js
export const PHARMACY_ZONES = [
  {
    unitId: "unit_001",
    unitNumber: 1,
    zoneKey: "storage",
    zoneName: "Storage",
    zoneSubtitle: "Medication Inventory & Stockroom",
    accentColor: "#2dab69",
    // Normalized 0..100 percentage coordinates on the 2D map canvas (desktop viewBox 900x520)
    // 6 nodes: indices 0..4 = normal levels, index 5 = unit mastery capstone
    nodePositions: [
      { x: 14, y: 76 },
      { x: 29, y: 54 },
      { x: 46, y: 72 },
      { x: 62, y: 46 },
      { x: 77, y: 64 },
      { x: 86, y: 28 } // Capstone
    ],
    npcPin: {
      id: "npc_storage_assistant",
      role: "Pharmacy Assistant",
      name: "Alex (Pharmacy Assistant)",
      challengeMode: "Look-Alike Spotter",
      teaser: "Help verify stockroom vials with visually similar labels before restocking.",
      x: 38,
      y: 28,
      unlockAfterLevelIndex: 1 // Visually available once Stage 1 is cleared (or shown locked before)
    },
    progressionQuestIds: ["prog_u1_stages_1_3", "prog_u1_mastery"]
  },
  // unit_002 -> zoneKey: "shelving", zoneName: "Shelving", npcPin: Nurse (Tall Man Rescue), progressionQuestIds: ["prog_u2_stages_1_3", "prog_u2_mastery"]
  // unit_003 -> zoneKey: "prescription_counter", zoneName: "Prescription Counter", npcPin: Fellow Pharmacist (Dispensing Defense), progressionQuestIds: ["prog_u3_mastery"]
  // unit_004 -> zoneKey: "counseling_booth", zoneName: "Counseling Booth", npcPin: Patient (Sound-Alike Detector), progressionQuestIds: ["prog_u4_mastery"]
];
```
- Give each of the 4 zones distinct, visually balanced S-curve / winding 2D node coordinates (`x` between `12` and `88`, `y` between `24` and `80`) so nodes, star pills, titles, and the NPC pin never overlap on desktop.

---

### 2. Illustrated 2D Pharmacy Zone Backdrops
**File:** `src/components/PharmacyMap/PharmacyZoneBackdrop.jsx` *(Create New)*

Create a clean, lightweight SVG backdrop component accepting `{ zoneKey, isLocked }`:
- Renders an accessible decorative `<svg viewBox="0 0 900 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` with subtle, readable architectural floor-plan / isometric-flat pharmacy scenery tailored to each `zoneKey`:
  - **`storage`**: Stock cabinets, cold-storage refrigerator outline, inventory crates, safety floor stripes.
  - **`shelving`**: Rows of organized pharmacy shelving aisles, Tall Man shelf-divider tags, bin bays.
  - **`prescription_counter`**: Dispensing counter, prescription verification monitors, mortar/tray silhouette, intake window.
  - **`counseling_booth`**: Private consultation booth partition, counseling desk, patient seating, medication safety display board.
- Keep contrast low/atmospheric (`opacity` / muted surface strokes using CSS variables or soft translucent tones) so the interactive path, level nodes, star badges, quest markers, and NPC pins always pop with high readability across all site themes.
- When `isLocked` is true, apply a subtle desaturated/dimmed visual treatment.

---

### 3. Interactive 2D Pharmacy Map Component
**Files:**
- `src/components/PharmacyMap/PharmacyMap.jsx` *(Create New)*
- `src/components/PharmacyMap/PharmacyMap.css` *(Create New)*

Build the core 2D node-based map component accepting:
```js
{
  unit,
  unitIdx,
  zone,
  user,
  isUnitUnlocked,
  unitMastery,
  prevUnitMastery,
  activeProgressionQuests, // unclaimed progression quests for this zone
  onAttemptLevel,          // (e, level) => checks hearts <= 0 -> OutOfHeartsModal
  onOpenOverview,          // () => setSelectedUnitForModal(unit)
  onOpenGuidebook,         // () => setGuidebookState(...)
  onSelectNpc              // (npcPin) => opens Phase 3 stub preview modal
}
```

#### Required UI & Behavior in `PharmacyMap.jsx`:
1. **Zone Header Banner:**
   - Displays Zone Name (e.g., `ZONE 1 • STORAGE`) + Unit Title/Subtitle.
   - Displays `★ {unitMastery.earnedStars} / {unitMastery.maxStars} Stars` and `{unitMastery.platinumLevels}/{unitMastery.totalLevels} Platinum` pill (matching Phase 1 QA).
   - Preserves **OVERVIEW** (`onOpenOverview`) and **GUIDEBOOK** (`onOpenGuidebook`) action buttons.
   - Shows a compact **Zone Quest Banner / Marker Chip** if `activeProgressionQuests` has an active or claimable quest for this zone (clicking navigates to `/quests` or highlights the target stages).
2. **Locked Zone Banner:**
   - If `unitIdx > 0 && !isUnitUnlocked && prevUnitMastery`, display the clear mastery-gate banner:
     `"Earn 4-Star Platinum (0 errors) in all {prevUnitMastery.totalLevels} stages of Zone {unitIdx} ({prevUnitMastery.earnedStars}/{prevUnitMastery.maxStars} Stars) to unlock {zone.zoneName}."`
3. **2D Map Canvas (Desktop & Tablet `> 768px`):**
   - Relative-positioned container (`aspect-ratio: 900 / 520`, min-height `440px`) hosting:
     1. `<PharmacyZoneBackdrop zoneKey={zone.zoneKey} isLocked={!isUnitUnlocked} />`
     2. **SVG Path Overlay (`viewBox="0 0 100 100"`, `preserveAspectRatio="none"`):** Draws smooth curved `<path>` segments between consecutive node positions (`nodePositions[i]` → `nodePositions[i+1]`). Completed segments render in primary/gold accent; locked segments render dashed/muted.
     3. **6 Positioned Level Nodes (`id={level.id}`):**
        - Placed at `left: ${pos.x}%`, `top: ${pos.y}%` with `transform: translate(-50%, -50%)`.
        - Node states:
          - **Completed:** Gold/accent circle (`CheckCircle`), clickable `<Link to={route}>`, displays star pill underneath (`4★ Platinum` cyan 4-star badge when `stars === 4`, or `0–3` gold/empty stars).
          - **Active (Unlocked & Not Completed):** Pulsing primary circle (`Star` or `Trophy` for mastery capstone), clickable `<Link to={route} onClick={(e) => onAttemptLevel(e, level)}>`, displays `+XP` tag.
          - **Locked:** Muted non-clickable `<button disabled>` with `Lock` icon.
        - **Quest Marker Badge:** If an unclaimed Progression Quest targets this stage (e.g., `prog_u1_stages_1_3` for stages 1–3, or `prog_u*_mastery` for any stage with `< 4` stars), show a small floating Quest marker badge (`Compass` / `!` pill) on the node with an accessible `title`.
     4. **NPC Interaction Pin (`zone.npcPin`):**
        - Positioned at `left: ${npcPin.x}%`, `top: ${npcPin.y}%`.
        - Renders a distinct character marker pill/button showing NPC icon + role label (e.g., `Pharmacy Assistant`, `Nurse`, `Fellow Pharmacist`, `Patient`), completed checkmark if `user.completed_npcs.includes(npcPin.id)`, or a subtle `"NPC"` indicator.
        - Clicking calls `onSelectNpc(zone.npcPin)`.
4. **Responsive Mobile Layout (`<= 768px`):**
   - On narrow viewports (`<= 768px`), absolute 2D coordinates can crowd labels. Use a clean responsive CSS layout where the zone backdrop remains as a compact atmospheric header/card background while the 6 level nodes and the NPC pin reflow into a clean, thumb-friendly **winding 2-column / staggered vertical map path** (zero horizontal overflow, zero overlapping text, all `id={level.id}` anchors preserved).

---

### 4. NPC Preview Stub Modal (Clean Phase 3 Integration Hook)
**File:** `src/components/PharmacyMap/NpcPreviewModal.jsx` *(Create New)*

Create a clean, accessible modal (Escape to close, backdrop click to close) shown when a learner clicks an NPC pin on the map:
- Displays the NPC's name, role category (**Patient**, **Fellow Pharmacist**, **Pharmacy Assistant**, **Nurse**), zone name, target challenge mode (**Sound-Alike Detector**, **Dispensing Defense**, **Look-Alike Spotter**, **Tall Man Rescue**), and clinical scenario teaser.
- Displays status badge: `"Completed"` if already in `user.completed_npcs`, or `"Phase 3 Encounter Coming Next"` / `"Preview"` badge with a helpful note that full randomized 5-part NPC encounters unlock in Phase 3, plus a `"Close"` button.
- Keeping this component isolated means Phase 3 can swap `NpcPreviewModal` directly for `NpcEncounterModal` without refactoring `PharmacyMap.jsx` or `Learn.jsx`.

---

### 5. Refactor `Learn.jsx` to Zone-Based 2D Map Navigation
**Files:**
- `src/pages/Learn/Learn.jsx` *(Edit)*
- `src/pages/Learn/Learn.css` *(Edit)*
- `src/components/Sidebar/Sidebar.jsx` *(Edit — minimal sync update)*

#### `src/pages/Learn/Learn.jsx` & `Learn.css`
1. Add a **4-Zone Selector Bar** at the top of `/learn` showing all 4 pharmacy zones:
   - `1. Storage`
   - `2. Shelving`
   - `3. Prescription Counter`
   - `4. Counseling Booth`
   Each zone tab shows its star progress (`X/24 ★`), a `Lock` icon if locked (still clickable so students/evaluators can inspect locked zone requirements without entering stages), or a cyan Platinum check if mastered (`24/24`).
2. Default the active zone to the **highest unlocked zone** containing the learner's next uncompleted stage (or Zone 1 if all are complete/fresh).
3. **Sidebar & Hash Sync (Critical):**
   - If `location.hash` targets a level (e.g. `/learn#level_008`), automatically switch `activeZoneIdx` to the unit containing that level, then smoothly scroll to and focus `document.getElementById(targetId)`.
   - Listen for a custom event `duoclongo:navigate-level` (dispatched by `Sidebar.jsx` when already on `/learn` and clicking a level in another unit) so clicking any level in the Sidebar Curriculum Tree switches to that zone and scrolls to the node immediately!
   - Dispatch `duoclongo:active-level` for the active zone's current level so `Sidebar.jsx` highlights it cleanly.
4. Render the active zone using `<PharmacyMap ... />` plus a compact bottom **Zone Switcher Footer** (`← Previous Zone` / `Next Zone →`).
5. Preserve `GuidebookModal`, `UnitDescriptionModal`, `OutOfHeartsModal`, and add `NpcPreviewModal`.
6. Use `useLocalToday()` + `getProgressionQuests(user)` from `questService.js` to pass each zone's active unclaimed progression quests into `PharmacyMap`.

#### `src/components/Sidebar/Sidebar.jsx` *(Minimal Edit)*
- In `handleLevelClick(levelId)`: when already on `/learn`, dispatch `window.dispatchEvent(new CustomEvent("duoclongo:navigate-level", { detail: { levelId } }))` (in addition to `scrollIntoView` if already in DOM) so clicking a level in a different zone smoothly switches `Learn.jsx` to that zone!
- Update the Sidebar unit pill/label tooltip or subtitle to reflect the zone name (`U1 Storage`, `U2 Shelving`, `U3 Rx Counter`, `U4 Counseling`) if space permits without breaking the compact layout.

---

## Verification Checklist (Must Pass Before Finishing Phase 2)

1. **Static & Regression Checks:**
   - `npx eslint src scripts/testPhase1.js` passes with **0 errors and 0 warnings**.
   - `npm run build` succeeds cleanly.
   - `node scripts/testPhase1.js` continues to pass with zero regressions.
2. **2D Map & Zone Navigation:**
   - `/learn` displays the 4-zone selector (`Storage`, `Shelving`, `Prescription Counter`, `Counseling Booth`) with live `X / 24 ★` progress and lock/mastered states.
   - Each zone renders its themed SVG pharmacy backdrop, curved SVG path, 6 positioned level nodes, 4-star Platinum badges, quest markers, and its designated NPC pin.
   - Clicking a level in a different zone from `Sidebar.jsx` switches to that zone and focuses the node.
   - Locked zones (Units 2–4 before 24/24 Platinum) can be inspected, display the mastery-gate banner, and keep all 6 stage buttons strictly disabled.
3. **Zero Regressions on Modals & Responsive UI:**
   - `OVERVIEW` opens `UnitDescriptionModal`; `GUIDEBOOK` opens `GuidebookModal`; attempting an unlocked stage at `0` hearts opens `OutOfHeartsModal`.
   - Clicking an NPC pin opens `NpcPreviewModal` cleanly and closes on button click, backdrop click, or `Escape`.
   - At mobile width (`<= 768px`), the map reflows cleanly with zero horizontal scroll and zero overlapping node labels.
4. **Handoff Log:**
   - Append a `## Phase 2 Execution Log` section at the bottom of `docs/thesis-plan/CURRENT_TASK.md` with files created/modified, verification results, and a short manual browser test checklist.


---

## Phase 2 Execution Log

**Branch:** `feat/thesis-final-product`
**Date:** 2026-12-02
**Status:** Phase 2 implemented; required static/build/Phase 1 regression checks passed. Interactive browser verification remains manual because the browser access host was unavailable.

### Files Created
- `src/data/pharmacyZones.js` — Canonical metadata for Storage, Shelving, Prescription Counter, and Counseling Booth; distinct six-node coordinate sets, four NPC anchors/scenario previews, progression quest mappings, and `getZoneByUnitId`.
- `src/components/PharmacyMap/PharmacyZoneBackdrop.jsx` — Four decorative inline SVG architectural scenes using theme-aware surfaces, low-contrast floor grids/furniture, and dimmed locked previews. No external image dependencies.
- `src/components/PharmacyMap/PharmacyMap.jsx` — Zone header, overview/guidebook actions, star and Platinum counters, preceding-zone mastery gate, unclaimed progression quest chips and stage markers, curved completed/dashed path segments, six stage/capstone nodes, four-star badges, and clickable NPC preview pins. All nodes in locked zone previews stay disabled, including historical completed nodes. Uses the shared unlock service.
- `src/components/PharmacyMap/PharmacyMap.css` — Map, badge, pin, scene, and modal styles; staggered two-column mobile reflow at `<= 768px`; compact desktop container sizing; reduced-motion support.
- `src/components/PharmacyMap/NpcPreviewModal.jsx` — Isolated preview-only native dialog with scenario details, role/zone/challenge labels, completed/Phase 3 status, focus containment/restoration, scroll locking, and Close/Escape/backdrop dismissal. No encounter gameplay or rewards.
- `scripts/testPhase2.js` — Real Vite-transformed component-render assertions for all four zones, metadata, six anchors, SVG segment states, Platinum badges, locked-stage navigation blocking, progression quest markers, canonical capstone routes, and NPC preview content.

### Files Modified
- `src/pages/Learn/Learn.jsx` — Replaced the vertical unit tree with the four-zone selector, one active map, and Previous/Next Zone footer. Defaults to the highest unlocked zone with a next uncompleted stage. Resolves hash and `duoclongo:navigate-level` requests across zones, scrolls/focuses anchors, and broadcasts `duoclongo:active-level`. Preserves the three existing modals and hearts check, and reevaluates progression markers with profile/calendar updates. Does not mount the persistent HUD.
- `src/pages/Learn/Learn.css` — Replaced obsolete vertical-tree styles with scoped zone selector, page, and footer styles and narrow-screen spacing.
- `src/components/Sidebar/Sidebar.jsx` — Dispatches cross-zone navigation events while on Learn, retains existing off-page hash navigation, displays pharmacy zone names, and lists the mastery capstone once. Capstone map links use canonical unit IDs so Zone 4 cannot accidentally open the section-local Unit 1 challenge.
- `docs/thesis-plan/CURRENT_TASK.md` — Appended this execution log. Existing user edits to `ROADMAP.md` and `PHASE_1_COMPLETE.md` were preserved.

### Exact Verification Results
- `npx eslint src scripts/testPhase1.js`: **PASS**, exit `0`, **0 errors / 0 warnings**.
- `npx eslint src scripts/testPhase1.js scripts/testPhase2.js`: **PASS**, exit `0`, **0 errors / 0 warnings** (includes the added Phase 2 verification script).
- `npm run build`: **PASS**, exit `0`, **1979 modules transformed**, **0 errors**. Vite retains the existing advisory that some minified chunks exceed 500 kB; the build is not warning-free.
- `node scripts/testPhase1.js`: **PASS**, exit `0`; demo persistence and mocked-cloud regression assertions remain unchanged and pass.
- `node scripts/testPhase2.js`: **PASS**, exit `0`; component-render checks passed for **all 4 zones**. These assertions verify markup/state, not browser geometry or interactive focus behavior.
- Interactive desktop/mobile browser checks were attempted but could not run: the browser tool reported **“The browser access host is unavailable.”** No browser-rendered visual pass is claimed.

### Manual Browser Test Checklist
1. **Desktop (`> 768px`):** Open `/learn`; inspect all four zone selectors, themed backdrops, five normal nodes plus one capstone, curved connectors, progression markers, NPC role pins, and `X/24 Stars` / `Y/6 Platinum` counters. Confirm the global HUD remains visible and does not duplicate.
2. **Cross-zone navigation:** Click Sidebar stages and capstones in another zone; confirm the zone switches, the hash updates, the node receives focus, and Sidebar highlighting follows. Test direct `/learn#level_008`, `/learn#level_004_mastery`, repeated clicks on the same target, and browser Back/Forward.
3. **Gates and stars:** At 23/24 stars, inspect the next locked zone and confirm its gate banner and all six disabled nodes. At 24/24, confirm it opens. Replay a completed stage and verify four cyan stars for Platinum; open Zone 4's capstone and confirm it is the Unit 4 challenge.
4. **Existing modals:** Test OVERVIEW, GUIDEBOOK, and an unlocked stage attempt at zero hearts. Confirm their contents and close behavior, and that quest links reach `/quests`.
5. **NPC previews:** Open each role's pin, verify zone/mode/teaser and preview status, then close by button, Escape, and backdrop. Check keyboard focus stays in the modal and returns to the pin. Confirm no encounter challenge starts or reward is awarded.
6. **Mobile (`<= 768px`, including 320/375/768px):** Confirm the selector, atmospheric scene header, NPC pin, and staggered two-column path have readable nonoverlapping labels and no horizontal page scroll. Test Sidebar drawer navigation to another zone, all modal controls, and the existing mobile HUD quest toggle.
