# CURRENT TASK — Phase 4.11: Layout & Visual Clutter Overhaul (Desktop & Mobile Map Cleanup)

**Scope:** Implement **Phase 4.11 ONLY** from `docs/thesis-plan/ROADMAP.md` on `feat/thesis-final-product`.
**Do NOT implement** Phase 5 (Auth enforcement / Admin console), do **NOT** install new npm packages, do **NOT** add SQL migrations, and do **NOT** change gameplay/progression/mastery/NPC-gating/VN-dialogue business logic.

---

## Problems Addressed
1. **Desktop Right Sidebar Squeezing the 9-Stop Map:** On `/learn`, the permanent `230px–340px` `.app-hud-column` (`RightInfoBar`) squeezes the map canvas horizontally and repeats the `Pharmacy Student` identity card already available in the left `Sidebar`.
2. **Duplicate Zone Header Rows Pushing the Map Below the Fold:** `PharmacyMap.jsx` currently stacks a tall multi-line `.pharmacy-zone-header` (eyebrow + title + verbose subtitle + `16 / 24 Stars · 4/6 Platinum` pill) PLUS a second `.pharmacy-zone-quests` bar repeating `Storage Platinum Mastery · 16/24`, clipping the bottom of the 9-stop map on desktop viewports.
3. **Oversized Rectangular NPC Cards:** `.pharmacy-npc-node` renders as a wide dark rectangle (`280px` on mobile, boxy `108px` card on desktop) with excessive padding that competes visually with the clean circular stage nodes.

---

## File-by-File Technical Specification

### 1. Reclaim Desktop Map Width + Compact Top-Right HUD & Slide-Over Quests Drawer
**Files:**
- `src/components/Layout/AppLayout.jsx` *(Edit)*
- `src/components/Layout/AppLayout.css` *(Edit)*
- `src/components/RightInfoBar/RightInfoBar.jsx` *(Edit)*
- `src/components/RightInfoBar/RightInfoBar.css` *(Edit)*

#### `AppLayout.jsx` & `AppLayout.css`:
1. Detect the map route: `const isLearnMap = location.pathname === "/learn";`.
2. **Suppress Right Sidebar Column on `/learn`:**
   - Render `{!isLearnMap && <div className="app-hud-column"><RightInfoBar /></div>}` so `/learn` reclaims the full desktop width to the right of the left `Sidebar` (`~230px–340px` recovered).
3. **Compact Desktop Top-Right HUD Bar on `/learn` (`> 768px` only):**
   - Inside `.app-main-viewport` above `<Outlet />` (only when `isLearnMap` is true), render a slim desktop HUD header row (`.desktop-learn-hud-bar`, hidden on `<= 768px` where `.app-mobile-header` already handles mobile HUD):
     - **Left side:** Compact map label (`<Map size={16} /> <span>PHARMACY LEARNING MAP</span>`) — allowing `Learn.jsx` to avoid duplicating a second tall heading row on desktop!
     - **Right side (`data-onboarding-target="hud-stats-bar"`):** Compact single-row HUD pill cluster (`.desktop-hud-cluster`):
       - **Streak pill:** `<Flame size={15} /> {user?.streak ?? 0}` (title `"Current Day Streak"`)
       - **Hearts link (`/shop`):** `<Heart size={15} /> {user?.hearts ?? 5}/5`
       - **Diamonds link (`/shop`):** `<Gem size={15} /> {user?.diamonds ?? 0}`
       - **Clickable Quests Pill Button (`.desktop-quests-trigger`):** `<Trophy size={15} /> <span>Quests</span>` + compact count pill showing `{claimableCount} ready` (highlighted primary/gold when `claimableCount > 0`) or `{activeUnclaimedCount}` active count. Clicking toggles `isDesktopQuestsOpen`.
   - **Onboarding Compatibility Guarantee:** Putting `data-onboarding-target="hud-stats-bar"` on `.desktop-hud-cluster` ensures `OnboardingTour` Step 4 (`onb_hud_safety`) spotlights the live top-right HUD cluster on `/learn` desktop with zero breakage to `scripts/testPhase45.js`!
4. **Slide-Over Desktop Quests Drawer (`.desktop-quests-drawer`):**
   - When `isDesktopQuestsOpen` is true (on desktop `/learn`), render a clean right-anchored slide-over panel (`width: min(360px, 92vw)`, `height: 100dvh`, `z-index: 410`) with a subtle click-outside dimmed backdrop (`role="dialog" aria-modal="true" aria-label="Active Quests"`):
     - Header (`Active Quests` + close `<X />` button).
     - Reuses `mobileActiveQuests` (`getHudActiveQuests(user, 5, today)`) and `handleMobileQuestClaim` (`claimQuestReward`) so learners can claim ready quest rewards instantly without leaving the map.
     - Footer link (`Open Full Quest Board →` linking to `/quests`).
   - Include `isDesktopQuestsOpen` in:
     - Route-change auto-close (`prevPath !== location.pathname`).
     - `duoclongo:onboarding-started` auto-close.
     - `duoclongo:layout-overlay` broadcast (`open: isDrawerOpen || isMobileQuestsOpen || isDesktopQuestsOpen`) so opening the drawer cleanly pauses Pilly guides/briefings.
     - `Escape` key handler and `prefers-reduced-motion`-safe slide-in animation.

#### `RightInfoBar.jsx` & `RightInfoBar.css`:
- **Remove the redundant `.user-profile-card` ("Pharmacy Student" card)** from `RightInfoBar.jsx` (Profile navigation & user identity already live in the left `Sidebar`!). Clean up unused `UserAvatar` / `getEmblemById` imports inside `RightInfoBar.jsx` so ESLint stays at 0 warnings.
- Keep `user-stats-bar` (`data-onboarding-target="hud-stats-bar"`) and `hud-quests-card` intact for non-`/learn` desktop hubs (`/practice`, `/shop`, `/quests`, `/profile`).

---

### 2. Slim Single-Row Zone Header & Compact Map Spacing
**Files:**
- `src/pages/Learn/Learn.jsx` *(Edit)*
- `src/pages/Learn/Learn.css` *(Edit)*
- `src/components/PharmacyMap/PharmacyMap.jsx` *(Edit)*
- `src/components/PharmacyMap/PharmacyMap.css` *(Edit)*

#### `Learn.jsx` & `Learn.css`:
1. Expand `.learn-layout` desktop container width from `max-width: 1160px` to `max-width: 1280px` and tighten outer padding (`padding: 0.5rem 1.25rem 1rem` on desktop; `0.75rem 0.75rem` on mobile) so the full 9-stop map sits high in the viewport.
2. Hide the redundant `.learn-map-heading` on desktop (`> 768px`, since `.desktop-learn-hud-bar` displays `PHARMACY LEARNING MAP` alongside the HUD cluster on one shared row) or keep it compact on mobile only.
3. Slim `.learn-zone-selector` tabs on desktop (`gap: 0.45rem; margin-bottom: 0.65rem;`, `.learn-zone-tab { padding: 0.45rem 0.65rem; gap: 0.2rem; flex-direction: row; align-items: center; justify-content: space-between; }` on desktop `> 960px` so the 4 zone tabs take only `~40px` vertical height instead of `~76px`!). Keep comfortable touch targets (`min-height: 54px`) on mobile (`<= 768px`).
4. Slim `.learn-zone-footer` (`margin-top: 0.65rem;`, buttons `min-height: 36px` on desktop, `44px` on mobile).

#### `PharmacyMap.jsx` & `PharmacyMap.css`:
1. **Consolidate `.pharmacy-zone-header` into ONE Slim Single-Row Bar (Desktop):**
   - Remove the verbose `.pharmacy-unit-subtitle` paragraph from the header bar (the full unit description is already shown inside the **Overview** modal!) and **remove the separate duplicate `.pharmacy-zone-quests` row** completely!
   - Structure `.pharmacy-zone-header` as one tight horizontal flex bar (`align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.65rem 1rem;`):
     - **Left cluster (`.pharmacy-zone-identity`):**
       - Compact eyebrow + title inline/tight stack: `ZONE 1 • STORAGE` + `<h1>Medication Inventory & Stockroom</h1>` (`font-size: clamp(0.98rem, 1.45vw, 1.2rem); margin: 0;`).
     - **Inline status pills (`.pharmacy-zone-meta`):**
       - **Single Mastery Pill:** `<div className="pharmacy-mastery-pill ...">` displaying `<Star size={13} fill="currentColor" /> <span>{unitMastery.earnedStars} / {unitMastery.maxStars} ★ Platinum</span>` (with `title={`${unitMastery.platinumLevels}/${unitMastery.totalLevels} stages at 4★ Platinum`}` — zero repetition!).
       - **Optional Compact Quest Link Chip (only when `activeProgressionQuests.length > 0`):** One compact inline `<Link to="/quests" className={`pharmacy-header-quest-chip ${hasClaimableQuest ? "claimable" : ""}`}>` showing `<Compass size={13} />` + `{hasClaimableQuest ? "Quest Ready" : `${activeProgressionQuests.length} Quest${activeProgressionQuests.length > 1 ? "s" : ""}`}` (NEVER repeating `Storage Platinum Mastery · 16/24`! Preserves `href="/quests"` for `scripts/testPhase2.js` while costing zero extra vertical height!).
     - **Right action buttons (`.pharmacy-zone-actions`):**
       - Compact single-row buttons (`BRIEFING`, `OVERVIEW`, `GUIDEBOOK`, `min-height: 34px; padding: 0.35rem 0.6rem; font-size: 0.68rem;` on desktop; comfortable `min-height: 40px` on mobile).
2. **Fit Full 9-Stop Canvas Cleanly Inside Desktop Viewport:**
   - Replace `.pharmacy-map-canvas { min-height: 580px; }` with responsive viewport-aware sizing on desktop: `aspect-ratio: 900 / 500; min-height: clamp(440px, 60dvh, 540px); max-height: calc(100dvh - 215px);` so on standard `1280×720`, `1366×768`, and `1440×900` desktop monitors the entire 9-stop map (including the bottom `y: 74%` stage titles) stays cleanly visible without bottom clipping!
   - Slightly pull the bottom wave row in `.pharmacy-map-canvas` / verify label clearance so `y: 74%` nodes never get clipped by the bottom rounded border at `440px–540px` canvas height (e.g., keep `.pharmacy-map-node` compact vertical `gap: 3px`, `padding-bottom` safe margin).
   - Keep `.pharmacy-map-caption` ultra-slim (`margin: 0.45rem 0 0; font-size: 0.68rem;`).

---

### 3. Compact Medallion-Style NPC Nodes (Desktop & Mobile)
**Files:**
- `src/components/PharmacyMap/PharmacyMap.jsx` *(Edit)*
- `src/components/PharmacyMap/PharmacyMap.css` *(Edit)*

Redesign `renderNpcNode(pin)` and `.pharmacy-npc-node` to ditch the oversized dark rectangular card in favor of a crisp **avatar medallion** matching the scale and visual language of `.pharmacy-map-node`:

1. **Markup Structure (`PharmacyMap.jsx`):**
   ```jsx
   <button
     type="button"
     key={pin.id}
     className={`pharmacy-npc-node ${!npcAvailable ? "locked" : npcCompleted ? "completed" : "active"}${pin.gatesMastery ? " premastery is-premastery" : ""}`}
     disabled={!npcAvailable}
     style={{ "--node-x": `${pin.x}%`, "--node-y": `${pin.y}%`, "--node-order": orderIndex }}
     onClick={() => onSelectNpc(pin)}
     aria-label={`${pin.name}: ${!npcAvailable ? availability.statusLabel : npcCompleted ? "Assisted · Replay" : pin.checkpointLabel}`}
   >
     <span className="pharmacy-npc-medallion">
       <span className="pharmacy-npc-node-portrait">
         {!npcAvailable ? <Lock size={22} /> : getNpcPortraitAsset(pin.id) ? <img src={getNpcPortraitAsset(pin.id)} alt="" /> : <UserRound size={24} />}
       </span>
       <span className="pharmacy-checkpoint-badge">
         {pin.gatesMastery ? "Sign-Off" : pin.checkpointKey?.toUpperCase()}
       </span>
       {npcAvailable && npcCompleted && (
         <CheckCircle2 className="pharmacy-npc-completed-mark" size={16} />
       )}
     </span>
     <span className="pharmacy-npc-name-pill">{pin.name.split(" (")[0]}</span>
     <span className={`pharmacy-npc-meta-pill ${npcAvailable && !npcCompleted ? "is-reward" : ""}`}>
       {!npcAvailable
         ? availability.statusLabel
         : npcCompleted
         ? "Assisted · Replay"
         : `+${getNpcCaseById(pin.id)?.diamondsReward || 0} 💎 · ${pin.gatesMastery ? "Sign-Off" : "Assist"}`}
     </span>
   </button>
   ```
   *(Notice: preserves `pharmacy-npc-node`, `locked`/`active`/`completed`/`premastery`/`is-premastery`, `disabled={!npcAvailable}`, `"Unlocks after Stage 2/4/5"`, `"Zone Locked"`, `"Assisted · Replay"`, and NPC name/role accessibility so ALL existing Phase 2, 4.9, and 4.10 assertions remain green!)*

2. **Medallion Styling (`PharmacyMap.css`):**
   - **Zero Outer Rectangular Box:**
     - `.pharmacy-npc-node { position: absolute; left: var(--node-x); top: var(--node-y); transform: translate(-50%, -50%); width: 120px; max-width: 135px; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 0; border: none; background: transparent; color: var(--text-white); text-align: center; cursor: pointer; }`
   - **Circular Portrait Medallion (`.pharmacy-npc-medallion` + `.pharmacy-npc-node-portrait`):**
     - `position: relative; width: 56px; height: 56px; flex-shrink: 0;` (`64px × 64px` on mobile `<= 768px`, proportional to `.pharmacy-node-circle` `60px` / `68px`!).
     - `.pharmacy-npc-node-portrait`: `width: 100%; height: 100%; border-radius: 50%; display: grid; place-items: center; background: var(--bg-surface); border: 3px solid var(--zone-accent); box-shadow: 0 4px 0 color-mix(in srgb, var(--zone-accent) 55%, #000); overflow: hidden;`
     - `.pharmacy-npc-node.active .pharmacy-npc-node-portrait`: subtle pulsing halo (`animation: pharmacy-npc-pulse 2.2s ease-in-out infinite`, disabled under `prefers-reduced-motion`).
     - `.pharmacy-npc-node.premastery .pharmacy-npc-node-portrait`: warm gold ring (`border-color: #e8c86d; box-shadow: 0 4px 0 #8d7327;`).
     - `.pharmacy-npc-node.locked .pharmacy-npc-node-portrait`: dashed muted ring (`border-style: dashed; border-color: var(--border-color); box-shadow: 0 3px 0 var(--border-color); opacity: 0.78;`).
     - `.pharmacy-npc-node.completed .pharmacy-npc-node-portrait`: emerald/gold ring (`border-color: var(--color-primary);`).
   - **Crisp Corner Checkpoint Badge (`.pharmacy-checkpoint-badge`):**
     - `position: absolute; top: -6px; right: -8px; min-width: 22px; height: 20px; padding: 0 5px; display: inline-flex; align-items: center; justify-content: center; border-radius: 999px; background: var(--zone-accent); color: #fff; border: 2px solid var(--bg-page); font-size: 0.56rem; font-weight: 900; letter-spacing: 0.04em; text-transform: uppercase; white-space: nowrap;`
     - `.pharmacy-npc-node.premastery .pharmacy-checkpoint-badge`: warm gold pill (`background: #e8c86d; color: #2a2106;`).
     - `.pharmacy-npc-node.locked .pharmacy-checkpoint-badge`: muted slate pill (`background: var(--bg-surface); color: var(--text-muted); border-color: var(--border-color);`).
   - **Compact Pills Underneath (`.pharmacy-npc-name-pill`, `.pharmacy-npc-meta-pill`):**
     - Semi-opaque frosted dark pill (`background: color-mix(in srgb, var(--bg-surface) 92%, transparent); backdrop-filter: blur(4px); border-radius: 7px; padding: 2px 7px; max-width: 100%;`) matching `.pharmacy-node-title` and `.pharmacy-xp-tag` legibility over the illustrated floor backdrops!
     - `.pharmacy-npc-meta-pill.is-reward`: accented primary/gold text (`color: var(--color-primary); font-weight: 800;`).
   - **Mobile Medallion Layout (`@media (max-width: 768px)`):**
     - `.pharmacy-npc-node { grid-row: calc(var(--node-order) + 1); grid-column: 1 / -1; position: relative; left: auto; top: auto; transform: none; justify-self: center; width: auto; max-width: 165px; margin: 0.2rem 0 0.45rem; padding: 0.2rem; }` — tight, centered medallion (`<= 165px` wide, zero bloated rectangle!) sitting gracefully between the staggered stage circles!
     - Remove the stray vertical dashed `::after` line if it crowds the pill below, or keep it cleanly centered with `height: 14px` and `top: calc(100% + 2px)`.

---

## Verification Checklist (Must Pass Before Finishing Phase 4.11)

1. **Automated Unit & SSR Regression Suite (`scripts/testPhase411.js` + Existing Suites):**
   - Create `scripts/testPhase411.js` verifying:
     - `<AppLayout />` rendered via `MemoryRouter` at `initialEntries={["/learn"]}` omits `.app-hud-column` / `<RightInfoBar />`, renders `.desktop-learn-hud-bar` + `.desktop-hud-cluster` with `data-onboarding-target="hud-stats-bar"`, Streak, Hearts, Diamonds, and the clickable `Quests` pill badge.
     - `<AppLayout />` rendered at `initialEntries={["/shop"]}` still renders `.app-hud-column` (`<RightInfoBar />`) and omits the redundant `.user-profile-card` (`"Pharmacy Student"` duplicate card).
     - `<PharmacyMap />` renders the slim single-row header (no `.pharmacy-zone-quests` duplicate bar, no `.pharmacy-unit-subtitle`, single `.pharmacy-mastery-pill`, compact inline quest link when quests are active) and medallion NPC nodes (`.pharmacy-npc-medallion`, `.pharmacy-checkpoint-badge` with `A` / `B` / `Sign-Off`, `.pharmacy-npc-name-pill`, `.pharmacy-npc-meta-pill`).
     - Static CSS assertions on `PharmacyMap.css` and `AppLayout.css` verifying borderless medallion `.pharmacy-npc-node`, mobile `max-width: 165px`, desktop `max-width: 135px` (or `<= 135px`), viewport-aware desktop canvas sizing, and `prefers-reduced-motion` compliance.
   - Verify all 10 existing regression scripts (`testPhase1` through `testPhase410` + `testCelebrationEffects`) still pass with **zero regressions** (adjusting only if a Phase 2/4.9/4.10 assertion checks a removed duplicate class while keeping every progression, gating, quest, onboarding, and VN invariant 100% intact).
2. **Static Lint & Production Build:**
   - Run `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testPhase411.js scripts/testCelebrationEffects.js` → **0 errors, 0 warnings**.
   - Run all 11 regression scripts (`testPhase1` through `testPhase411` + `testCelebrationEffects`) → all exit 0.
   - Run `npm run build` → exit 0.
3. **Handoff Log:**
   - Append a `## Phase 4.11 Execution Log` section at the bottom of `docs/thesis-plan/CURRENT_TASK.md` summarizing files modified, exact verification output, and a desktop (`1280×720`, `1440×900`) + mobile (`320×568`, `375×667`, `390×844`, `768×1024`) visual checklist.

## Phase 4.11 Execution Log

Implemented on `feat/thesis-final-product`. No gameplay, progression, mastery, NPC-gating, VN dialogue, reward-service or persistence business logic was changed. No Phase 5 features, new packages, SQL migrations, or asset edits were introduced. Existing workspace changes were preserved; no commit was made.

### Files modified/created

- `src/components/Layout/AppLayout.jsx`: suppresses the right HUD rail only on `/learn`; adds the compact desktop map heading and live Streak/Hearts/Diamonds/Quests cluster with the existing `hud-stats-bar` anchor. Adds a right-anchored quest drawer using the existing quest selection/claim handler, five active quest rows, claim feedback, and full-board navigation. Includes route/Escape/onboarding auto-close, overlay broadcast, focus containment/restoration, body-scroll restoration, and breakpoint auto-close.
- `src/components/Layout/AppLayout.css`: compact desktop top bar, HUD pills and ready count, responsive right drawer/backdrop, quest rows, slide entrance and reduced-motion handling. Existing mobile HUD remains active below the breakpoint.
- `src/components/RightInfoBar/RightInfoBar.jsx` and `.css`: removes the redundant profile card, imports and profile-only styles; stats and quest HUD stay available on other hubs.
- `src/pages/Learn/Learn.jsx` and `.css`: shared map label copy, expanded 1280px container, tighter desktop spacing/zone tabs/footer, mobile-only local heading and comfortable mobile touch targets. All map navigation and encounter callbacks remain unchanged.
- `src/components/PharmacyMap/PharmacyMap.jsx`: one compact identity/meta/actions header, single Platinum pill, one inline quest chip instead of a second quest row, and NPC medallion markup with circular portrait/corner badge/frosted name and reward pills. All original checkpoint states, disabled rules, handlers, path order and segment-completion formulas remain intact.
- `src/components/PharmacyMap/PharmacyMap.css`: viewport-aware desktop canvas sizing, compact bottom-row label spacing, slim header/actions, borderless medallions with portrait-only halo, gold C badge, mobile maximum 165px/desktop maximum 135px, and preserved reduced-motion/inline nine-stop mobile layout. Removed obsolete tall canvas minimums and duplicated quest-row styling.
- Created `scripts/testPhase411.js`: SSR checks for Learn rail suppression, correct HUD anchor and quest trigger, non-Learn HUD preservation without duplicate profile, open drawer/claim markup, compact header/quest link, all medallion parts, and static responsive/overlay/keyboard integration checks.
- `docs/thesis-plan/CURRENT_TASK.md`: this log.

### Exact verification results

`npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testPhase411.js scripts/testCelebrationEffects.js` exited **0**, with **0 errors and 0 warnings** (no diagnostics).

All eleven regression scripts exited **0**:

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
Celebration tier palettes/cues, mute, SSR/reduced motion, autoplay rejection, and audio/canvas cleanup checks passed.
```

Final `npm run build` exited **0**:

```text
vite v8.0.16 building client environment for production...
transforming...✓ 2014 modules transformed.
dist/assets/index-B04Qk6XU.css  228.30 kB │ gzip: 37.40 kB
dist/assets/index-CGdlRT_M.js  2,436.10 kB │ gzip: 351.12 kB
✓ built in 1.02s
```

Zero compilation/import errors. Existing Vite advisory for minified chunks larger than 500 kB remains. All existing assets and static audio remain bundled/available. No existing regression assertions needed weakening or removal for this phase.

### Desktop/mobile visual checklist (pending live verification)

- [ ] **1280×720 and 1440×900 desktop:** confirm Learn uses the recovered right-rail width, shared top heading/HUD row, slim four-zone selector, one zone identity/status/actions bar, and full nine-stop canvas with bottom labels visible inside rounded corners. Other hubs retain the stats/quest rail without the duplicate identity card.
- [ ] Open Quests from the desktop top bar: confirm right slide-over/backdrop, ready count, five prioritized quest rows, and instant Claim reward updates. Test errors, full-board link, click outside, Escape, keyboard Tab containment, focus restoration and body-scroll restoration.
- [ ] Open/close the quest drawer during a pending optional briefing: confirm `duoclongo:layout-overlay` pauses/resumes Pilly content without overlap. Starting onboarding or changing route closes the drawer; resizing to mobile does not leave an invisible overlay or locked body.
- [ ] **320×568, 375×667, 390×844 and 768×1024 mobile:** confirm existing mobile HUD/quest popover remains available, desktop bar/drawer stay hidden, zone tabs/action buttons remain touchable, and three centered NPC medallions stay within 165px without label/connector collisions or horizontal overflow.
- [ ] Inspect locked, active, completed and Pre-Mastery medallions: dashed muted locked circles with unchanged Stage 2/4/5 labels, portrait-only active pulse, corner A/B/Sign-Off badges, completed check marks/replay label, and frosted names/reward pills. Verify gold sign-off styling and disabled checkpoint safety.
- [ ] Replay onboarding Step 4 on desktop/mobile: verify the new desktop HUD cluster is spotlighted, with mobile fallback still selecting `mobile-hud-stats`. Confirm VN encounters, quest markers/chip navigation, mastery Sign-Off Needed labels and 24/24 gates behave unchanged.
- [ ] Enable reduced motion and inspect drawer/portrait halos, focus rings and label contrast over all four desktop/mobile zone backdrops.

Automated checks verify SSR structure, preserved behavioral regressions, CSS requirements and build compatibility. Live visual fit, drawer interaction and viewport geometry checks above remain pending.
