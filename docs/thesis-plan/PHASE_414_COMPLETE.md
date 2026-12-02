# CURRENT TASK — Phase 4.14: Curriculum Tree Sync & App-Wide Aesthetic Unification

**Scope:** Implement **Phase 4.14 ONLY** from `docs/thesis-plan/ROADMAP.md` on `feat/thesis-final-product`.
**CRITICAL DO-NOT-TOUCH RULE:**
- **Do NOT alter the `/learn` adventure map path, coordinates, SVG Bezier floor guides, station nodes, NPC medallions, or interactive room hotspots!** Do **NOT** modify `src/data/pharmacyZones.js`, `src/services/mapObjectiveService.js`, or `src/components/PharmacyMap/PharmacyMap.jsx` & `.css`.
- **Do NOT implement** Phase 5 (Auth enforcement / Admin console), do **NOT** install new npm packages, do **NOT** add SQL migrations, and do **NOT** modify progression/mastery/NPC-gating/shop/quest/analytics business logic.

---

## Core Objectives
1. **Sync Left Sidebar `CURRICULUM TREE` to the True 9-Stop Chapter Sequence:**
   - Interleave all **3 NPC Checkpoints** (`A` after Stage 2, `B` after Stage 4, `Sign-Off` after Stage 5) alongside Stages `1–5` and `Mastery Challenge` across all 4 zones in `Sidebar.jsx` (`36` total tree entries: `4 zones × 9 stops`), complete with per-zone `X/24 ★` summary, per-stage star status (`4★` cyan Platinum / `1–3★` gold / `Current` / `Locked`), distinct subtle NPC checkpoint badges (`A` / `B` / `Sign-Off`), and click-to-jump / launch support.
2. **Retire the Legacy Docked `RightInfoBar` App-Wide:**
   - Replace the bulky `230px–340px` `.app-hud-column` (`RightInfoBar`) on `/practice`, `/quests`, `/shop`, and `/profile` with the **exact same compact floating top-right glassmorphic HUD pill + slide-over Quests drawer** used on `/learn`, reclaiming full-width breathing room across every hub (and eliminating the duplicate Active Quests panel on `/quests`!).
3. **Unify `/practice`, `/quests`, `/shop`, and `/profile` with the `/learn` Adventure Aesthetic:**
   - Introduce a shared ambient pharmacy backdrop hero component (`<HubHero />`) using our existing `zone-*.webp` illustrations (`src/config/zoneAssets.js`), glassmorphic overlays, emerald/platinum accents, and contextual Pilly poses (`src/config/pillyAssets.js` via `<Mascot />`) across all 4 hubs—keeping every `data-guide-target` anchor and responsive mobile (`<= 768px`) layout 100% intact.

---

## File-by-File Technical Specification

### 1. Sync Sidebar `CURRICULUM TREE` to All 9 Stops Per Zone
**Files:**
- `src/components/Sidebar/Sidebar.jsx` *(Edit)*
- `src/components/Sidebar/Sidebar.css` *(Edit)*
- `src/pages/Learn/Learn.jsx` *(Edit — ONLY add `#npc_` hash + `duoclongo:navigate-npc` listener; do NOT touch map layout/chrome/coordinates!)*

#### `Sidebar.jsx` & `Sidebar.css`:
1. **Live Progress Reactivity:**
   - Keep `const { user: authUser } = useAuth();` AND subscribe to `duoclongo:user-updated` (with initial `getCurrentUser()` fallback if `authUser` is stale/null) so stage stars (`level_stars`), unlocked states, and completed NPC checkpoints (`completed_npcs`) refresh immediately in the sidebar after completing a stage or VN encounter.
2. **True 9-Stop Interleaved Sequence Per Zone (All 4 Units):**
   - Import `getZoneNpcPins` from `../../data/pharmacyZones.js`, `isLevelUnlocked`, `getUnitMasteryStatus`, `isUnitMasterySignedOff` from `../../services/lessonService.js`, and `isNpcAvailable` from `../../services/npcService.js`.
   - For each unit (`unitIdx = 0..3`):
     - Compute `isUnitUnlocked = unitIdx === 0 || getUnitMasteryStatus(allUnits[unitIdx - 1], liveUser).isUnitMastered`, `unitMastery = getUnitMasteryStatus(unit, liveUser)`, and `pins = getZoneNpcPins(zone)`.
     - **Unit Header Row (`.sidebar-unit-title-row`):** Keep `U{unitNum}` pill + `{zone.zoneName}` AND show a compact right-aligned star pill `{unitMastery.earnedStars}/{unitMastery.maxStars} ★` (cyan when `unitMastery.isUnitMastered`, subtle `<Lock size={11} />` when `!isUnitUnlocked`).
     - **Interleave Stages & NPC Checkpoints in Exact 9-Stop Order** (`1.1 → 1.2 → NPC A → 1.3 → 1.4 → NPC B → 1.5 → NPC Sign-Off → 1.M Mastery`):
       - **Stages `1.1`–`1.5` & `1.M Mastery`:**
         - Show actual `unlocked = isUnitUnlocked && isLevelUnlocked(lvl, liveUser)` and `stars = Math.min(4, Math.max(0, Number(liveUser?.level_stars?.[lvl.id]) || 0))`.
         - Right-side indicator:
           - If completed & `stars === 4`: `<span className="sidebar-star-pill platinum">4★</span>`
           - Else if completed & `stars > 0`: `<span className="sidebar-star-pill">{stars}★</span>`
           - Else if completed: `<CheckCircle2 size={13} className="sidebar-level-check" />`
           - Else if active (`isActive` or next unlocked): `<span className="sidebar-level-active-badge">Current</span>`
           - Else if unlocked: subtle open dot / ready state
           - Else: `<Lock size={12} className="sidebar-level-lock" />` (and tooltip `"Pre-Mastery Sign-Off Needed"` if mastery is only waiting on Checkpoint C!).
       - **NPC Checkpoints (`pin` inserted right after `pin.pathInsertAfterIndex`):**
         - Compute `availability = isNpcAvailable(pin, unit, liveUser, isUnitUnlocked)` and `npcCompleted = (liveUser?.completed_npcs || []).includes(pin.id)`.
         - Render `<button type="button" data-sidebar-npc-id={pin.id} className={`sidebar-level-item npc-item ${pin.gatesMastery ? "premastery-item" : ""} ${npcCompleted ? "completed" : availability.available ? "npc-ready" : "locked"}`} onClick={() => handleNpcClick(unit, pin, availability.available)} title={`${pin.name} — ${pin.sceneTitle} (${availability.available ? (npcCompleted ? "Assisted · Replay" : "Click to launch") : availability.statusLabel})`}>`:
           - Left badge pill (`.sidebar-npc-badge`): `A`, `B`, or `Sign-Off` (warm gold tint for `Sign-Off`, zone-accent tint for `A`/`B`).
           - Label (`.sidebar-level-label`): `{pin.name.split(" (")[0]} · {pin.sceneTitle}`.
           - Right status: `<CheckCircle2 size={13} className="sidebar-level-check" />` if completed, `<span className="sidebar-npc-status-pill">{pin.gatesMastery ? "Sign-Off" : "Assist"}</span>` if available & uncompleted, or `<Lock size={12} className="sidebar-level-lock" />` if locked.
3. **Click-to-Jump / Launch Handler (`handleNpcClick`):**
   - If already on `/learn`: dispatch `window.dispatchEvent(new CustomEvent("duoclongo:navigate-npc", { detail: { unitId: unit.id, npcId: pin.id, openEncounter: Boolean(isAvailable) } }))` and call `onNavigate?.()`.
   - If on another route (e.g., mobile drawer on `/shop`): `navigate(\`/learn#npc_${pin.id}\`)` and call `onNavigate?.()`.
4. **Sidebar CSS Polish (`Sidebar.css`):**
   - Style `.sidebar-level-item.npc-item` subtly indented or with a crisp left accent border (`border-left: 2px solid ...`), compact `.sidebar-npc-badge`, `.sidebar-npc-status-pill`, `.sidebar-star-pill` (warm gold + cyan `.platinum` variant), `.sidebar-unit-stars`, and thin emerald scrollbar matching the `/learn` aesthetic.

#### `Learn.jsx` (Targeted Event/Hash Hook ONLY — Zero Visual/Map Changes):
- Extend hash detection to also recognize `#npc_<npcId>` (resolving the owning unit index so clicking an NPC from another route switches straight to that zone and opens `selectedNpc` if `isNpcAvailable` is true, or focuses the zone cleanly if locked!).
- Add a `duoclongo:navigate-npc` event listener that switches to the pin's unit (`setSelectedZoneIdx(idx)`), clears any stale replay/hash, and sets `selectedNpc` when `openEncounter` is true and the pin is available!
- **Do NOT alter** `Learn.jsx`'s floating Zone Selector, bottom Objective Bar, or `<PharmacyMap />` props/layout!

---

### 2. Retire Docked `RightInfoBar` App-Wide (Unified Floating Top-Right HUD Everywhere)
**Files:**
- `src/components/Layout/AppLayout.jsx` *(Edit)*
- `src/components/Layout/AppLayout.css` *(Edit)*
- *(Keep `src/components/RightInfoBar/RightInfoBar.jsx` on disk without importing it in `AppLayout.jsx` so existing static-audit checks in `testPhase3.js` & `testPhase45.js` continue passing cleanly.)*

#### `AppLayout.jsx` & `AppLayout.css`:
1. **Remove `.app-hud-column` (`<RightInfoBar />`) from `AppLayout.jsx` completely across ALL routes** (`/learn`, `/practice`, `/quests`, `/shop`, `/profile`, etc.)!
2. **Render the Compact Floating Top-Right HUD Cluster & Slide-Over Quests Drawer App-Wide on Desktop (`> 768px`):**
   - Render `<header className="desktop-learn-hud-bar">` (with `.desktop-hud-cluster` + `data-onboarding-target="hud-stats-bar"`, Streak, Hearts, Diamonds, and clickable `.desktop-quests-trigger` opening `#desktop-quests-drawer`) unconditionally on ALL desktop routes inside `AppLayout.jsx` — not gated behind `isLearnMap`!
   - Keep `#desktop-quests-drawer` + backdrop + focus trap + Escape/route/onboarding auto-close + `duoclongo:layout-overlay` broadcast working identically on every desktop route!
   - On `/learn`, keep `.app-layout-root.learn-map-shell` and `.app-main-viewport.is-learn-map` untouched so the full-bleed `100dvh` adventure canvas renders identically to Phase 4.13.
   - On non-`/learn` desktop routes (`.app-main-viewport:not(.is-learn-map)`), give `.ui-route-enter` comfortable top clearance (`padding-top: 3.85rem` on `min-width: 769px`, `0` on `<= 768px` where `.app-mobile-header` handles mobile HUD) so the fixed/floating top-right HUD pill never overlaps hub hero banners or action buttons!

---

### 3. Shared Ambient Pharmacy Hub Hero & Cohesive Card Styling Across All 4 Hubs
**Files:**
- `src/components/HubHero/HubHero.jsx` *(Create New)*
- `src/components/HubHero/HubHero.css` *(Create New)*
- `src/pages/Practice/Practice.jsx` & `Practice.css` *(Edit)*
- `src/pages/Quests/Quests.jsx` & `Quests.css` *(Edit)*
- `src/pages/Shop/Shop.jsx` & `Shop.css` *(Edit)*
- `src/pages/Profile/Profile.jsx` & `Profile.css` *(Edit)*

#### `src/components/HubHero/HubHero.jsx` & `.css`:
Create a clean, reusable ambient pharmacy hero header matching `/learn`'s glassmorphic adventure look:
- Props: `({ zoneKey, eyebrow, title, subtitle, icon: Icon, pillyExpression = "neutral", mascotSlot = null, accentColor = "var(--color-primary)", children = null, className = "" })`
- Renders:
  - Ambient illustrated backdrop image via `getZoneBackdropAsset(zoneKey)` (`aria-hidden="true"`, subtle `opacity: 0.24`, `object-fit: cover`) layered beneath a sleek directional dark-emerald glassmorphic scrim (`linear-gradient(105deg, color-mix(in srgb, var(--bg-surface) 94%, transparent) 38%, color-mix(in srgb, var(--bg-page) 68%, transparent) 100%)`) and crisp `1px solid color-mix(in srgb, var(--hub-accent) 32%, var(--border-color))` border (`border-radius: 22px`).
  - Left content column: crisp uppercase eyebrow pill (`{eyebrow}` with optional `<Icon size={15} />`), `<h1>` title, concise 1-sentence subtitle, and `{children}` slot (for live KPI chips, balance pills, or clearance badges).
  - Right visual anchor: either `{mascotSlot}` (e.g. `<UserAvatar />` + emblem on Profile) or Pilly via `<Mascot mascotType={pillyExpression} size={136} animationType="float" className="hub-hero-pilly" />` (responsive `88px–136px`, hidden or compact horizontal row on `<= 640px` so it never crowds mobile screens!).

#### Upgrade Each Hub Page Cleanly (Zero Broken Functional Logic or `data-guide-target` Selectors!):
1. **`/practice` (`Practice.jsx` & `Practice.css`):**
   - Expand container to `max-width: 1140px`.
   - Replace `.practice-header` with `<HubHero zoneKey="shelving" eyebrow="CLINICAL TRAINING LAB" title="Practice Hub" subtitle="Strengthen LASA recall with spaced review, mistake drills, and audio practice—zero heart penalty." icon={Dumbbell} pillyExpression="thinking" accentColor="#488bd6">` containing compact glass KPI chips (`Due Today`, `Mistakes`, `Mastered`).
   - Harmonize `.practice-mode-card` and reference filter/search bar with crisp glassmorphic borders, emerald hover elevation, and clean responsive 2-column / 1-column grids.
   - **MUST PRESERVE:** `data-guide-target="practice-modes"`, `data-guide-target="practice-reference-search"`, Level `1–5` filter tabs, search input, remediation alert banner, and `icon-energy.png` usage.
2. **`/quests` (`Quests.jsx` & `Quests.css`):**
   - Expand container to `max-width: 1140px`.
   - Replace top header with `<HubHero zoneKey="prescription_counter" eyebrow="ROTATION MISSIONS" title="Quests & Achievements" subtitle="Complete zone milestones, daily safety checks, and global achievements to earn diamonds and XP." icon={Trophy} pillyExpression="happy" accentColor="#ba8451">` containing compact live summary chips (`Claimable Rewards`, `Completed Quests`, `Diamonds`).
   - Harmonize `.quest-card` rows and tier section headers with glassmorphic depth, crisp emerald/platinum progress tracks, and tactile claim buttons.
   - **MUST PRESERVE:** `data-guide-target="quests-progression"`, `data-guide-target="quests-daily"`, all 3 quest tiers, `claimQuestReward` handler, and toast feedback.
3. **`/shop` (`Shop.jsx` & `Shop.css`):**
   - Expand container to `max-width: 1140px`.
   - Replace top header with `<HubHero zoneKey="storage" eyebrow="APOTHECARY SUPPLY" title="Pharmacy Item Shop" subtitle="Stock up on Heart Refills, Streak Freezes, interface themes, avatars, and clinical emblems." icon={ShoppingBag} pillyExpression="neutral" accentColor="#2dab69">` containing the existing balance pills block (`data-guide-target="shop-balances"` with live Diamonds & Hearts!).
   - Harmonize `.shop-card`, theme preview cards, avatar cards, and emblem cards with glassmorphic surfaces, emerald/platinum active-equipped rings, and clean 3-col desktop / 2-col tablet / 1-col mobile grids.
   - **MUST PRESERVE:** `data-guide-target="shop-balances"`, `data-guide-target="shop-powerups"`, `data-guide-target="shop-customizations"`, `"Profile Avatars"`, `"Profile Emblems"`, and all purchase/equip handlers.
4. **`/profile` (`Profile.jsx` & `Profile.css`):**
   - Expand container to `max-width: 1140px`.
   - Upgrade top identity banner into the unified ambient pharmacy hero style (`zone-counseling-booth.webp` backdrop via `<HubHero zoneKey="counseling_booth" ... mascotSlot={<UserAvatar ... />} />` or ambient backdrop styling on `.profile-hero-card`) showcasing `<UserAvatar />`, display name, `@username`, equipped emblem badge, total `X / 96 ★ Platinum` clearance pill, and clean Sign Out / Reset controls without clutter.
   - Harmonize stat cards, SRS retention cards, `LearningAnalytics` cards, and achievements grid with the cohesive emerald/platinum glassmorphic surface language.
   - **MUST PRESERVE:** `data-guide-target="profile-analytics"`, `data-guide-target="profile-stage-matrix"`, all 24 `data-stage-id` entries, `"LASA Memory & Retention"`, `"Achievements & Badges"`, and all `testPhase4.js` assertions!

---

## Verification Checklist (Must Pass Before Finishing Phase 4.14)

1. **Confirm `/learn` Map Untouched:**
   - Verify `git diff src/data/pharmacyZones.js src/services/mapObjectiveService.js src/components/PharmacyMap/PharmacyMap.jsx src/components/PharmacyMap/PharmacyMap.css` is **empty** (zero edits!).
2. **Align Phase 4.11 Layout Test Cleanly:**
   - Update `scripts/testPhase411.js` lines 35–45 where `/shop` previously expected `.app-hud-column` (`RightInfoBar`) so it now verifies `/shop` (and `/practice`, `/quests`, `/profile`) ALSO omit `.app-hud-column` and render the unified floating `.desktop-learn-hud-bar` + `.desktop-hud-cluster` + `#desktop-quests-drawer`!
3. **Add Dedicated Phase 4.14 Regression Suite (`scripts/testPhase414.js`):**
   - **9-Stop Sidebar Curriculum Tree SSR Checks:**
     - Render `<Sidebar />` inside `<MemoryRouter initialEntries={["/learn"]}>` and assert:
       - All 4 units render **24 stage buttons (`data-sidebar-level-id`)** AND **12 NPC checkpoint buttons (`data-sidebar-npc-id`)** = **36 total stops**.
       - Exact 9-stop DOM order inside each unit: `Stage 1 < Stage 2 < NPC-A < Stage 3 < Stage 4 < NPC-B < Stage 5 < NPC-C < Mastery`.
       - Per-zone `X/24 ★` summary, `4★` Platinum pill on 4-star stages, `A` / `B` / `Sign-Off` badges, `"Assist"` / `"Sign-Off"` active state when prerequisite stages are cleared, and completed checkmark when in `completed_npcs`.
   - **App-Wide Floating HUD Checks (`AppLayout`):**
     - Render `<AppLayout />` at `/learn`, `/practice`, `/quests`, `/shop`, and `/profile`: assert **EVERY** route omits `.app-hud-column` / `RightInfoBar` and renders `.desktop-hud-cluster` (`data-onboarding-target="hud-stats-bar"`), Streak, Hearts, Diamonds, and `.desktop-quests-trigger` (plus `#desktop-quests-drawer` when open).
   - **Unified `<HubHero />` & 4 Hub SSR Checks:**
     - Render `<HubHero />` for each of the 4 zone keys (`storage`, `shelving`, `prescription_counter`, `counseling_booth`) verifying the ambient `zone-*.webp` backdrop image, Pilly portrait (`pilly-*.png`, never `icon-energy.png`), eyebrow, and title.
     - Render `Practice`, `Quests`, `Shop`, and `Profile` confirming `.hub-hero` renders on all 4 hubs AND every `data-guide-target` selector (`practice-modes`, `practice-reference-search`, `quests-progression`, `quests-daily`, `shop-balances`, `shop-powerups`, `shop-customizations`, `profile-analytics`, `profile-stage-matrix`) remains intact!
   - **Static Checks:** Confirm `Learn.jsx` handles `duoclongo:navigate-npc` and `#npc_` hash without altering map coordinates/components, and `HubHero.css` / `AppLayout.css` respect `prefers-reduced-motion` and mobile (`<= 768px`) responsiveness.
4. **Static Lint, All Regression Suites & Production Build:**
   - Run `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testPhase411.js scripts/testPhase412.js scripts/testPhase413.js scripts/testPhase414.js scripts/testCelebrationEffects.js` → **0 errors, 0 warnings**.
   - Run **all 14 regression scripts** (`testPhase1` through `testPhase414` + `testCelebrationEffects`) → all exit 0.
   - Run `npm run build` → exit 0.
5. **Handoff Log:**
   - Append a `## Phase 4.14 Execution Log` section at the bottom of `docs/thesis-plan/CURRENT_TASK.md` summarizing modified files, exact verification output, and a desktop/mobile browser checklist.

## Phase 4.14 Execution Log

Implemented on `feat/thesis-final-product` on December 3, 2026. Existing task/roadmap edits and `PHASE_413_COMPLETE.md` were retained.

### Files created

- `src/components/HubHero/HubHero.jsx` and `HubHero.css`: reusable illustrated pharmacy hero with zone asset resolution, directional glass scrim, contextual Pilly pose or custom avatar slot, eyebrow/title/subtitle, live KPI/controls slot, mobile sizing and reduced-motion support.
- `scripts/testPhase414.js`: protected-map empty-diff assertion; actual Sidebar SSR for 24 stage + 12 NPC entries in exact nine-stop order, per-zone/star/checkpoint states and completed/replay variants; app-wide HUD/drawer SSR across all five routes; HubHero assets/poses/slot checks; all four hub pages with preserved guide/search/shop/24-stage analytics anchors; live-update and NPC navigation source guards.

### Files modified

- `src/components/Sidebar/Sidebar.jsx`: live profile snapshot with auth fallback, progress event subscription and late-fetch/unmount guards; nine interleaved stops per zone using existing progression/NPC services; X/24 summary, Platinum/gold/Current/locked states, sign-off tooltip, and NPC jump/launch navigation. Locked entries remain preview navigation and do not launch encounters.
- `src/components/Sidebar/Sidebar.css`: compact star and checkpoint badges, zone-accent NPC rows, warm Sign-Off accent, ready indicator, and thin emerald tree scrollbar.
- `src/pages/Learn/Learn.jsx`: targeted NPC hash ownership resolution and `duoclongo:navigate-npc` listener only. Both entry points recheck existing zone mastery and NPC availability. Hash consumption prevents reward/profile updates from reopening a dismissed encounter; locked hash targets clear stale encounters and focus the zone selector. Existing floating selector, objective bar, map props and layout markup were retained unchanged.
- `src/components/Layout/AppLayout.jsx`: retired the RightInfoBar import and docked column; rendered the existing desktop HUD and Quests drawer on every layout route. Existing claims, focus trap, Escape/route/onboarding close, mobile header, and layout-overlay broadcast remain intact.
- `src/components/Layout/AppLayout.css`: removed obsolete rail rules; added desktop hub top clearance and fixed floating HUD on non-Learn hubs. Learn shell/viewport/HUD geometry remains unchanged, and mobile top clearance remains zero.
- `src/pages/Practice/Practice.jsx` and `Practice.css`: Shelving Training Lab hero with thinking Pilly, Due Today/Mistakes/Mastered/Reviews KPIs, 1140px container and glass mode/search surfaces. Existing remediation, energy icon, guide targets, search and Levels 1–5 remain.
- `src/pages/Quests/Quests.jsx` and `Quests.css`: Prescription Counter mission hero with happy Pilly and live claimable/completed/diamond chips; 1140px container and cohesive quest surfaces/progress. All tiers, claim handler and toast remain.
- `src/pages/Shop/Shop.jsx` and `Shop.css`: Storage supply hero with neutral Pilly and existing live balance block; 1140px container, glass purchase/customization cards, equipped accents and responsive 3/2/1 grids. Purchase/equip handlers and all guide targets remain.
- `src/pages/Profile/Profile.jsx` and `Profile.css`: Counseling Booth identity hero with live UserAvatar/emblem, display name, username, X/96 Platinum clearance and existing account controls; 1140px container and cohesive retention/analytics/badge cards. Mounted its existing contextual guide alongside loaded analytics targets, rather than inside the loading-only branch. Analytics calculations and all 24 matrix entries remain unchanged.
- `scripts/testPhase411.js`: intentionally replaced retired hub rail expectations with shared HUD/drawer assertions for Practice, Quests, Shop and Profile, preserving Learn/HUD/claim/medallion coverage.
- `docs/thesis-plan/CURRENT_TASK.md`: appended this log.

No protected map file, gameplay/progression/mastery/NPC/shop/quest/analytics service, package manifest, SQL migration, or Phase 5 functionality was changed. `RightInfoBar.jsx` remains on disk unchanged for existing static audits.

### Exact verification output

```text
git diff src/data/pharmacyZones.js src/services/mapObjectiveService.js src/components/PharmacyMap/PharmacyMap.jsx src/components/PharmacyMap/PharmacyMap.css
Exit 0; empty output (zero edits to all four protected map files).
```

Git was invoked with the workspace safe-directory setting where needed. The Phase 4.14 suite independently checks the same protected diff using `--exit-code`.

```text
npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testPhase411.js scripts/testPhase412.js scripts/testPhase413.js scripts/testPhase414.js scripts/testCelebrationEffects.js
Exit 0; no output (0 errors, 0 warnings).
```

All 14 scripts ran sequentially with `node scripts/<name>`: `testPhase1.js`, `testPhase2.js`, `testPhase3.js`, `testPhase4.js`, `testPhase45.js`, `testPhase46.js`, `testPhase48.js`, `testPhase49.js`, `testPhase410.js`, `testPhase411.js`, `testPhase412.js`, `testPhase413.js`, `testPhase414.js`, and `testCelebrationEffects.js`. Each exited 0. Exact success output, excluding routine mocked-cloud debug dumps and Vite optimization notices:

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
Phase 4.14 passed: protected map diff empty; 36 interleaved sidebar stops, star/checkpoint states and live-update guards; app-wide HUD/drawers; four ambient HubHero pages with guide, shop, search and 24-stage analytics anchors preserved; NPC event/hash navigation guards.
Celebration tier palettes/cues, mute, SSR/reduced motion, autoplay rejection, and audio/canvas cleanup checks passed.
```

```text
npm run build
> duoclonego@0.0.0 build
> vite build
vite v8.0.16 building client environment for production...
✓ 2016 modules transformed.
dist/assets/index-B20c40VP.css      239.19 kB │ gzip: 39.80 kB
dist/assets/index-DjDGRoxk.js     2,446.53 kB │ gzip: 355.18 kB
✓ built in 1.03s
Exit 0; zero compilation/import errors.
```

The existing Vite advisory remains: `(!) Some chunks are larger than 500 kB after minification.` No thresholds were changed. `git diff --check` also passed.

### Desktop/mobile visual checklist (manual browser verification pending)

No live visual browser pass is claimed in this phase. Automated checks cover SSR, data/selector parity and source guards; keyboard/event interaction and viewport appearance remain manual checks.

- [ ] Desktop 1280×720 / 1440×900: inspect Practice, Quests, Shop and Profile heroes, contextual Pilly poses/avatar, glass cards, 1140px width, HUD top clearance and persistent HUD while scrolling. Confirm there is no docked right column or duplicate Active Quests card.
- [ ] Mobile 320×568 / 375×667 / 390×844 / 768×1024: check hero text/portrait spacing, profile identity/emblem, card grids, wrapped balances, readable search/filter tabs, thumb-sized actions, mobile HUD/navigation and zero horizontal overflow.
- [ ] Curriculum: expand all four zone trees and confirm Stage 1 → Stage 2 → A → Stage 3 → Stage 4 → B → Stage 5 → Sign-Off → Mastery; verify per-zone X/24, cyan 4★ and gold 1–3★, live Current/locked status, and C-only waiting tooltip.
- [ ] Navigation: click available and locked NPCs from Learn and the mobile drawer on another hub; verify zone switching, eligible encounter launch, locked preview focus, direct `#npc_<npcId>` links, dismissal without reopening after profile updates, and existing stage/hash navigation.
- [ ] Reactivity/gates: complete a lesson and NPC encounter, then confirm sidebar stars/checkmarks refresh immediately; verify locked-zone and Checkpoint C rules remain enforced and no launch/preview changes progress.
- [ ] HUD drawer on all five routes: test trigger/backdrop/Escape, keyboard focus return/trap, route/onboarding auto-close, instant claim feedback and updated balances. Check the mobile Quests popover independently.
- [ ] Hub functionality: run Practice search and Level 1–5 filters/remediation, claim each quest tier, buy/equip themes/avatars/emblems and verify Profile identity, inspect all 24 analytics cells, and exercise all existing guide targets without overlap.
- [ ] Learn regression: visually compare the working adventure paths, room coordinates, floor-guide states, station rings, NPC medallions, hotspots, floating selector and objective bar; complete onboarding steps and a VN/audio encounter.
- [ ] Reduced motion: verify hero float and existing UI motion stop when requested; keyboard focus remains visible throughout sidebar, hub controls and drawer.

