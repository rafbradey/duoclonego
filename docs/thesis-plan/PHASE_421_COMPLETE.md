# CURRENT TASK — Phase 4.21: Bespoke Pharmacy Iconography (`<AppIcon />`), Matching Flourish & Gameplay SFX Polish, Zone Route Verification & Quest Drawer Clipping Fix

**Scope:** Implement **Phase 4.21 ONLY** from `docs/thesis-plan/ROADMAP.md` on `feat/thesis-final-product` *(keeping Phase 5 strictly reserved for Auth Enforcement & Administrator Authoring Console)*.
**Baseline Note:** Phase 4.20 already resolved app-wide theme surface synchronization (`auditThemeSurfaces.js` = 0 unreviewed literals), implemented the active-zone `ZONE ROUTE` sidebar (`zoneRouteService.js`, `useActiveZoneRoute.js`), and wired core gameplay SFX (`uiSfx.js`, `celebrationEffects.js`). Do **NOT** re-do theme-surface migrations, do **NOT** install new npm packages, do **NOT** add SQL migrations, and do **NOT** alter persistence, scoring, progression/mastery rules, or `/learn` map coordinates.

---

## Already Generated & Verified: `<AppIcon />` Registry (`src/components/icons/`)

All **25 bespoke, multi-layered, resolution-independent pharmacy SVG icons** (`24×24` viewBox, theme-adaptive CSS variables with Cloud Nine contrast support, ESLint 0 warnings, `auditThemeSurfaces.js` 0 unreviewed literals, SSR verified) are already saved in `src/components/icons/`:
- `src/components/icons/AppIcon.jsx` — `<AppIcon name="..." size={20} tone="inherit|primary|secondary|gold|danger|warning|platinum|muted" filled={false} title="" className="" />`
- `src/components/icons/pharmacyIconPaths.jsx` — Exports `PHARMACY_ICONS`, `APP_ICON_NAMES` (25 canonical names), and own-property-safe `hasAppIcon(name)`
- `src/components/icons/AppIcon.css` — Theme-variable styling only (zero unbound hex/rgb literals)
- `src/components/icons/index.js` — Barrel export (`AppIcon`, `APP_ICON_NAMES`, `hasAppIcon`)

**Available Canonical Icon Names:**
- **Navigation & HUD:** `learn`, `practice`, `quests`, `shop`, `profile`, `streak`, `heart`, `diamond`, `xp`, `sound-on`, `sound-off`
- **Map, Modals & Gameplay:** `briefing`, `overview`, `guidebook`, `vn-log`, `citation`, `insight`, `lock`, `trophy`, `hotspot`, `star`, `check-seal`, `alert-seal`, `audio-wave`, `theme-palette`

---

## File-by-File Technical Specification

### 1. Bespoke `<AppIcon />` Replacement App-Wide (Retire Generic Stock Icons & UI Emojis)

Keep small directional/chrome glyphs (`X`, `ArrowRight`, `ArrowLeft`, `ChevronDown`, `ChevronRight`, `Menu`, `ExternalLink`, `Loader2`, `Check`) on Lucide where appropriate, and replace every domain/gamification stock icon and raw UI Unicode emoji (`💎`, `🔥`, `❤️`, `🏆`, `💡`, `🎨`, etc.) with `<AppIcon />`:

1. **Primary Navigation & Persistent HUD:**
   - `src/components/Sidebar/Sidebar.jsx` & `src/components/SidebarNav/SidebarNav.jsx`:
     - Support `iconName` prop (or custom icon element) in `SidebarNav` so desktop nav renders `<AppIcon name="learn" />`, `practice`, `quests`, `shop`, `profile` at `size={22}`.
     - Inside `ZONE ROUTE`, replace `<Lock />` with `<AppIcon name="lock" size={12} />` and `<CheckCircle2 />` with `<AppIcon name="check-seal" size={13} />`.
   - `src/components/MobileNav/MobileNav.jsx`:
     - Replace `BookOpen`, `Dumbbell`, `Trophy`, `ShoppingBag`, `User` with `<AppIcon name="learn" | "practice" | "quests" | "shop" | "profile" size={22} />`.
   - `src/components/Layout/AppLayout.jsx`:
     - Desktop & mobile HUD pills: replace `Flame`, `Heart`, `Gem`, `Trophy`, `Volume2`/`VolumeX`, `Map`, `CheckCircle2` with `<AppIcon name="streak" | "heart" | "diamond" | "quests" | "sound-on" | "sound-off" | "learn" | "check-seal" />`.
     - Replace raw `💎` emojis in mobile Quests popover & desktop Quests drawer reward labels/pills with inline `<AppIcon name="diamond" size={13} tone="secondary" />`.
     - In `RightInfoBar.jsx` (retained for legacy SSR compatibility): swap `Trophy`, `Gem`, `CheckCircle2` to `<AppIcon />` where rendered without breaking `testPhase411`/`testPhase1` assertions.
2. **Learning Map, Popover & VN Encounters:**
   - `src/components/PharmacyMap/PharmacyMap.jsx`:
     - Header actions: `UserRound` (Briefing) → `<AppIcon name="briefing" size={15} />`, `Info` (Overview) → `<AppIcon name="overview" size={15} />`, `BookOpen` (Guidebook) → `<AppIcon name="guidebook" size={15} />`, `Compass` (Quests chip / node quest pin) → `<AppIcon name="quests" size={13} />`.
     - Map nodes & hotspots: `Lock` → `<AppIcon name="lock" />`, `Trophy` → `<AppIcon name="trophy" />`, `Star` → `<AppIcon name="star" filled />`, `CheckCircle2` → `<AppIcon name="check-seal" />`, `Sparkles` on room hotspot pins → `<AppIcon name="hotspot" size={14} />`.
     - Replace `+XX 💎` on NPC meta pills with inline `+{amount}` + `<AppIcon name="diamond" size={12} />` (keeping `"Assisted · Replay"` and `availability.statusLabel` intact).
   - `src/components/PharmacyMap/NodePreviewPopover.jsx`:
     - Replace `<Lock />` with `<AppIcon name="lock" size={14} />`.
     - Replace visual `★`/`☆` spans in `.node-popover-stars` with 4 `<AppIcon name="star" size={15} filled={i < model.stars} />` icons (keeping `aria-label={`${model.stars}/4 stars`}`).
     - Replace raw `💎` in the rendered NPC reward line with structured inline `<AppIcon name="diamond" size={13} />` + `<AppIcon name="xp" size={13} />` while keeping `buildNpcPreviewModel`'s pure return shape (`rewardText`, `ctaLabel`) backward compatible with `testPhase419.js` (add structured `diamondsReward` / `xpReward` fields onto the model for JSX rendering!).
   - `src/pages/Learn/Learn.jsx`:
     - Replace `Lock` / `CheckCircle2` in the zone selector dropdown with `<AppIcon name="lock" size={14} />` and `<AppIcon name="check-seal" size={15} />`, and replace visual `★` icon usage inside pills cleanly without breaking `testPhase413` / `testPhase414` assertions.
   - `src/components/VNDialogue/VNDialogueBox.jsx` & `DialogueLogDrawer.jsx`:
     - Replace `ScrollText` on the `Log` button & drawer header with `<AppIcon name="vn-log" size={14} />`.
   - `src/components/PharmacyMap/NpcEncounterModal.jsx`:
     - Replace `Gem`, `Sparkles`, `CheckCircle2`, `AlertTriangle` in the debrief & reward chips with `<AppIcon name="diamond" | "xp" | "check-seal" | "alert-seal" />`.
3. **Gameplay Lessons, Modals & Completion:**
   - `src/components/FeedbackDrawer/FeedbackDrawer.jsx`:
     - Replace raw `💡` emoji (`feedback-insight-icon`) with `<AppIcon name="insight" size={18} tone="gold" />`!
     - Replace `ShieldCheck` on the Official Reference & Citation trigger with `<AppIcon name="citation" size={15} />`, and `CheckCircle2` with `<AppIcon name="check-seal" size={20} />`.
   - `src/components/QuestionCard/QuestionInfoModal.jsx`:
     - Replace `ShieldCheck` → `<AppIcon name="citation" size={18} />`, `BookOpen` → `<AppIcon name="guidebook" size={17} />`, `AlertTriangle` → `<AppIcon name="alert-seal" size={17} />`.
   - `src/components/GuidebookModal/GuidebookModal.jsx` & `src/components/UnitDescriptionModal/UnitDescriptionModal.jsx`:
     - Use `<AppIcon name="guidebook" />`, `<AppIcon name="overview" />`, `<AppIcon name="citation" />`, `<AppIcon name="check-seal" />`.
   - `src/components/OutOfHeartsModal/OutOfHeartsModal.jsx`:
     - Replace raw `❤️` and `💎` emojis in the CTA labels with inline `<AppIcon name="heart" size={14} tone="danger" />` and `<AppIcon name="diamond" size={14} tone="secondary" />`, and `ShoppingBag` → `<AppIcon name="shop" size={16} />`.
   - `src/components/LessonCompletion/LessonCompletion.jsx` & `src/components/LevelUpToast/LevelUpToast.jsx`:
     - Replace raw `🏆` in `"🏆 UNIT MASTERED"` with `<AppIcon name="trophy" size={16} tone="gold" />` + `"UNIT MASTERED"`, raw `💎` in `"Claim +{diamonds} 💎"` with `<AppIcon name="diamond" size={13} />`, star reveal `<Star />` with `<AppIcon name="star" filled={...} />`, `Volume2`/`VolumeX` with `<AppIcon name="sound-on" | "sound-off" />`, and `Sparkles` in `LevelUpToast` with `<AppIcon name="xp" size={22} tone="gold" />`.
   - `src/components/QuestionCard/SoundAlikeQuestion.jsx` & `AudioPronounceButton.jsx`:
     - Replace `Volume2`/`VolumeX` with `<AppIcon name="sound-on" | "sound-off" />` and audio header cues with `<AppIcon name="audio-wave" />`.
4. **Hub Pages (`/practice`, `/quests`, `/shop`, `/profile`):**
   - `src/components/HubHero/HubHero.jsx` *(optional prop support)*: Allow passing `iconName` (renders `<AppIcon name={iconName} />`) alongside existing `icon` component prop so all 4 hub heroes seamlessly render `practice`, `quests`, `shop`, `profile`!
   - `src/pages/Practice/Practice.jsx`: Hero uses `practice`, Sound-Alike card uses `<AppIcon name="audio-wave" size={24} />`, Quick Practice uses `<AppIcon name="xp" size={24} />`, Reference heading uses `<AppIcon name="guidebook" size={20} />` (keep existing `prop-memory-vial.png` and `prop-quarantine-tray.png` untouched!).
   - `src/pages/Quests/Quests.jsx`: Hero uses `quests`, replace `Gem`, `Flame`, `Crown`, `Trophy`, `CheckCircle2` and raw `💎` inside `.ui-floating-reward` with `<AppIcon name="diamond" | "streak" | "trophy" | "quests" | "check-seal" | "xp" />`.
   - `src/pages/Shop/Shop.jsx` & `src/services/shopService.js`:
     - Hero uses `shop`; Site Themes heading uses `<AppIcon name="theme-palette" size={22} />`; replace raw `💎` in Pilly Costumes / Borders / Avatars / Emblems cost tags with inline `<AppIcon name="diamond" size={13} />`.
     - Strip raw `🎨`, `❤️`, `🔥` prefix emojis from Shop toast messages in `Shop.jsx` (`Equipped "${themeName}" theme!`) and `shopService.js` (`Hearts restored to 5/5!`, `Streak Freeze added to your inventory!`) — verify `testPhase4.js` / `testPhase1.js` / `testPhase415.js` don't depend on those prefix emojis before changing!
   - `src/pages/Profile/Profile.jsx` & `LearningAnalytics.jsx`:
     - Hero uses `profile`; core stats grid uses `<AppIcon name="streak" />`, `<AppIcon name="diamond" />`, `<AppIcon name="xp" />`, `<AppIcon name="trophy" />`; replace raw `🏆` in `"🏆 Mastered"` with `<AppIcon name="trophy" size={14} tone="gold" />` + `"Mastered"`, and `<Lock />` in `LearningAnalytics` with `<AppIcon name="lock" size={13} />`.
     - **Note on Existing Text-Token Tests:** Keep compact inline text strings asserted by legacy tests (`"4★ Platinum"` in `LearningAnalytics.jsx`, `"7/24 ★"` / `"4★"` / `"3★"` in `Sidebar.jsx`, `"Earn 24/24 ★ Platinum in Zone ..."` in `mapObjectiveService.js`) intact so `testPhase4`, `testPhase413`, `testPhase414`, and `testPhase419` stay green without weakening assertions!

---

### 2. Gameplay SFX & Matching Pairs Juice (Completing the 4/4 Flourish & Visual Polish)
**Files:**
- `src/utils/uiSfx.js` *(Edit)*
- `src/components/QuestionCard/MatchingQuestion.jsx` & `MatchingQuestion.css` *(Edit)*
- `src/styles/animations.css` *(Edit)*

Phase 4.20 already wired `playMatchSelectSound`, pitch-escalating `playMatchSuccessSound`, `playMatchMismatchSound`, `playHeartLossSound`, `getStarRevealDelayMs(index)`, and single-owner cues for `Official Reference & Citation`, `Briefing / Overview / Guidebook`, and `CONTINUE`. Complete the remaining matching juice cleanly:
1. **Add 4/4 Completion Flourish (`playMatchCompleteFlourish` in `src/utils/uiSfx.js`):**
   - Export `playMatchCompleteFlourish(options)` — bright resolved major chord arpeggio (`C5 → E5 → G5 → C6` / `[523.25, 659.25, 783.99, 1046.5]`, crisp `~340ms`, gain `0.065`, shared mute-safe context & cleanup).
   - Inside `MatchingQuestion.jsx` when `count === rawPairs.length`: play `playMatchCompleteFlourish()` instead of a plain intermediate chime (while keeping `playMatchSuccessSound({ matchedCount: count, totalPairs: rawPairs.length })` for matches `1..(totalPairs - 1)`), preserving the single `onSelect(JSON.stringify(nextMap))` guard and zero per-mismatch heart/grading side effects!
2. **Matching Pairs Visual Juice (`MatchingQuestion.jsx` & `.css`):**
   - Add an explicit `.animate-shake` class alongside `.wrong` on mismatched tiles (matching the smooth `errorShake` horizontal shake + crisp red danger flash) and a subtle active glow ring on `.matching-tile-btn.selected` using `var(--ui-focus)` / `var(--color-primary)`, plus crisp scale-pop (`matchPulse`) + `<AppIcon name="check-seal" size={17} />` on valid matches and `<AppIcon name="xp" size={15} />` on selected tiles.
   - Respect `@media (prefers-reduced-motion: reduce)` cleanly (zero motion while keeping clear border/icon state).
3. **Preserve All Phase 4.20 Single-Owner SFX Hooks:**
   - Confirm `Official Reference & Citation` open/close, `Briefing / Overview / Guidebook` modal open/close, `CONTINUE`, real-only curriculum heart loss, and synchronized `LessonCompletion` star reveals remain untouched and single-owned when icons are updated.

---

### 3. Verify & Polish `ZONE ROUTE` Active-Zone Sidebar
**Files:**
- `src/components/Sidebar/Sidebar.jsx` & `Sidebar.css` *(Edit — icon integration & polish)*

Phase 4.20 already renamed `CURRICULUM TREE` → `ZONE ROUTE` and wired `src/services/zoneRouteService.js` + `src/hooks/useActiveZoneRoute.js` so Sidebar renders **only the 9 stops of the currently active Zone/Chapter** (updating dynamically on zone switch, deep links, Back/Forward, and late-mounted mobile drawers).
- Keep `zoneRouteService.js`, `useActiveZoneRoute.js`, and `Learn.jsx`'s zone publication untouched.
- Upgrade Sidebar's nav & route stop icons to `<AppIcon />`, ensuring zero horizontal overflow, clean spacing for all 9 stops (`Stage 1 → Stage 2 → A → Stage 3 → Stage 4 → B → Stage 5 → Sign-Off → Unit Mastery`), and full preservation of `ZONE ROUTE` labeling + original full-array unlock indices!

---

### 4. Fix Quest Claim Reward Pop-In & Pill Clipping on `/learn` (Desktop Drawer & Mobile Popover)
**Files:**
- `src/components/Layout/AppLayout.jsx` & `AppLayout.css` *(Edit)*
- `src/pages/Quests/Quests.jsx` & `Quests.css` *(Edit)*
- `src/styles/animations.css` *(Edit)*

**Root Cause Identified:**
- `.ui-floating-reward` in `src/styles/animations.css:26` uses `position: absolute; top: -12px; right: 8px;`.
- Inside `AppLayout.jsx` (`#desktop-quests-drawer` line 362 and `.mobile-quests-popover` line 258), `.desktop-drawer-quests` and `.mobile-quests-popover` have `overflow-y: auto` (`AppLayout.css:472, 499`), which **clips the top half of `.ui-floating-reward` on the first quest card** and collides with/cuts off the `+XX` + diamond icon in narrow rows!
- Meanwhile, `questNotice` (`<p role="status">{questNotice}</p>` / `<div role="status">{questNotice}</div>`) lacks a dedicated styled flex-wrapping pill/banner container, risking awkward splits on narrow widths (`360px`–`390px`).

**Exact Fix:**
1. **In-Flow Non-Clipped Claim Reward Pop-In Inside Drawers & Cards:**
   - Replace the negative-top (`top: -12px`) overflowing absolute badge inside `.desktop-drawer-quest` and `.mobile-hud-quest-row` with an **in-flow celebratory reward pill** (`.drawer-claim-pop`, `display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.3rem; max-width: 100%;`) rendered cleanly inside the quest card's body/status area (using `<AppIcon name="diamond" size={13} />` and `<AppIcon name="xp" size={13} />` inside atomic `white-space: nowrap` chips so `+XX` and its Diamond icon ALWAYS stay paired together and never slice mid-icon or clip at the scroll container's top/side edges!).
   - On `/quests` full-page `.quest-card`, also ensure `.ui-floating-reward` never clips vertically or horizontally (e.g. give `.daily-quests-list` safe top padding OR render `.ui-floating-reward` cleanly in-flow / inside card bounds with `flex-wrap: wrap` + atomic icon-value spans).
2. **Styled Wrapping Quest Notice Banner & Reward Row Flex Rules (`AppLayout.css`):**
   - Give `.desktop-quests-drawer` and `.mobile-quests-popover` a styled `.hud-quest-notice` (`role="status"`) with `display: flex; align-items: center; flex-wrap: wrap; gap: 0.35rem; padding: 0.55rem 0.75rem; border-radius: 10px; overflow-wrap: anywhere; max-width: 100%; box-sizing: border-box;` (no raw `💎` emoji).
   - Ensure `.desktop-drawer-quest > div:not(.desktop-quest-progress)` and `.mobile-hud-quest-top` use `flex-wrap: wrap; gap: 0.35rem 0.5rem;` with `.quest-reward-chip` (`display: inline-flex; align-items: center; gap: 0.25rem; white-space: nowrap; flex-shrink: 0;`) so quest titles wrap gracefully without pushing `+XX` + `<AppIcon name="diamond" />` outside the `min(360px, 92vw)` drawer or `360px` mobile popover!
   - Keep `const [isDesktopQuestsOpen, setIsDesktopQuestsOpen] = useState(false);`, `const [user, setUser] = useState(null);`, `handleMobileQuestClaim(quest)`, and all `testPhase411` / `testPhase414` / `testPhase415` assertions intact!

---

## Verification Checklist (Must Pass Before Finishing Phase 4.21)

1. **Add Dedicated Phase 4.21 Regression Suite (`scripts/testPhase421.js`):**
   - **Bespoke `<AppIcon />` Coverage:**
     - Verify all 25 canonical `APP_ICON_NAMES` render valid `<svg viewBox="0 0 24 24">` with `data-app-icon="<name>"`, proper decorative `aria-hidden="true"` vs. labeled `role="img"` semantics, and safe prototype-key fallback (`hasAppIcon("__proto__") === false`).
     - SSR-render `Sidebar`, `MobileNav`, `AppLayout` (including desktop Quests drawer & mobile Quests popover), `PharmacyMap`, `NodePreviewPopover`, `FeedbackDrawer`, `QuestionInfoModal`, `LessonCompletion`, `Practice`, `Quests`, `Shop`, and `Profile`, asserting presence of bespoke `data-app-icon="..."` tokens and **zero raw decorative Unicode emojis** (`💎`, `💡`, `🏆`, `🎨`, `❤️`, `🔥`) in rendered UI chrome!
   - **Matching 4/4 Flourish & Visual Juice:**
     - Verify `playMatchCompleteFlourish` in `uiSfx.js` respects mute, SSR safety, shared AudioContext cleanup, and schedules its 4-note resolved flourish cleanly; verify `MatchingQuestion.jsx` wires `playMatchCompleteFlourish`, `.animate-shake`, and `<AppIcon name="check-seal" />`.
   - **Active `ZONE ROUTE` Sidebar Confirmation:**
     - Confirm `Sidebar` renders `ZONE ROUTE` with bespoke `<AppIcon />` navigation and exactly 9 active-zone stops per zone fixture.
   - **Quest Drawer Pop-In Non-Clipping Checks:**
     - Verify `AppLayout` desktop drawer & mobile popover render in-flow `.drawer-claim-pop` / `.hud-quest-notice` with `<AppIcon name="diamond" />` and atomic non-wrapping icon-value chips, and verify CSS removes negative-top (`top: -12px`) overflow inside `.desktop-drawer-quests` / `.mobile-quests-popover` while preserving `flex-wrap: wrap` and `max-width: 100%`.
2. **Strict ESLint, Theme Audit, All 23 Regression Suites & Production Build:**
   - Run `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testPhase411.js scripts/testPhase412.js scripts/testPhase413.js scripts/testPhase414.js scripts/testPhase415.js scripts/testPhase416.js scripts/testPhase417.js scripts/testPhase418.js scripts/testPhase419.js scripts/testPhase420.js scripts/testPhase421.js scripts/testCelebrationEffects.js scripts/testNpcViewportFit.js scripts/testEncounterThemes.js scripts/auditThemeSurfaces.js --max-warnings 0` → **0 errors, 0 warnings**.
   - Run `node scripts/auditThemeSurfaces.js` → **0 unreviewed literals**.
   - Run **all 23 regression scripts** (`testPhase1` through `testPhase421` + `testCelebrationEffects` + `testNpcViewportFit` + `testEncounterThemes`) → all exit 0.
   - Run `npm run build` → exit 0.
3. **Handoff Log:**
   - Append a concise `## Phase 4.21 Execution Log` at the bottom of `docs/thesis-plan/CURRENT_TASK.md` summarizing modified files, exact verification outputs, and a desktop (`1280×720`, `1440×900`) + mobile (`360px`, `390px`, `430px`, `768px`) visual QA checklist covering `<AppIcon />` sharpness across themes (including Cloud Nine), 4/4 Matching flourish, `ZONE ROUTE`, and unclipped Quests drawer reward pop-ins.


## Phase 4.21 Execution Log

Implemented on `feat/thesis-final-product`, 2026-12-03 (Asia/Shanghai). Existing uncommitted work was preserved.

### Delivered

- Integrated the existing 25-icon AppIcon registry across navigation, HUD/drawers, map/VN, questions, feedback/modals/completion and hubs; extended icon slots with backward-compatible `iconName` support. Converted domain icons in the auxiliary auth/diagnostic screens as well. Generated registry files and all artwork remain byte-for-byte unchanged.
- Added small presentation-only `IconText` and `RewardChips` helpers. Legacy preview/objective strings stay unchanged in pure services/models while rendered currency uses structured icons. Kept compact star-rating text, Practice energy/prop artwork and existing regression contracts. The VN transcript fallback retains its old avatar CSS class for compatibility while rendering a bespoke SVG.
- Added the shared-context, mute-safe C5/E5/G5/C6 completion flourish (~340ms, gain .065), replacing the last intermediate chime. Matching preserves one completion callback and zero heart/grading/analytics side effects, with explicit wrong/animate-shake classes, selected glow and check-seal/XP icons.
- Replaced escaping absolute reward badges with static, in-flow wrapping pills and atomic value/icon chips. Added wrapping notice banners and a dedicated desktop claim-status row; verified foreground specificity so the legacy gold reward rule cannot override the claimed-pill ink. No negative-top claim offset remains.
- Active-zone store/hook and Learn publication remain intact. Sidebar still shows exactly six stages plus A/B/Sign-Off for the selected zone, with original unlock indices and all existing progression rules.

### Files created

- `scripts/testPhase421.js`
- `src/components/icons/IconText.jsx`
- `src/components/icons/RewardChips.jsx`

### Files modified in this phase

- `src/components/AudioPronounceButton/AudioPronounceButton.jsx`
- `src/components/AuthModal/AuthModal.jsx`
- `src/components/FeedbackDrawer/FeedbackDrawer.jsx`
- `src/components/GuidebookModal/GuidebookModal.jsx`
- `src/components/HubHero/HubHero.jsx`
- `src/components/LasaPairCard/LasaPairCard.jsx`
- `src/components/Layout/AppLayout.css`
- `src/components/Layout/AppLayout.jsx`
- `src/components/LessonCompletion/LessonCompletion.jsx`
- `src/components/LevelUpToast/LevelUpToast.jsx`
- `src/components/MobileNav/MobileNav.jsx`
- `src/components/OutOfHeartsModal/OutOfHeartsModal.jsx`
- `src/components/PharmacyMap/NodePreviewPopover.jsx`
- `src/components/PharmacyMap/NpcEncounterModal.jsx`
- `src/components/PharmacyMap/PharmacyMap.jsx`
- `src/components/QuestionCard/MatchingQuestion.css`
- `src/components/QuestionCard/MatchingQuestion.jsx`
- `src/components/QuestionCard/QuestionInfoModal.jsx`
- `src/components/QuestionCard/QuestionRenderer.jsx`
- `src/components/QuestionCard/SoundAlikeQuestion.jsx`
- `src/components/QuestionCard/TallManQuestion.jsx`
- `src/components/RightInfoBar/RightInfoBar.jsx`
- `src/components/Sidebar/Sidebar.jsx`
- `src/components/SidebarNav/SidebarNav.jsx`
- `src/components/UnitDescriptionModal/UnitDescriptionModal.jsx`
- `src/components/VNDialogue/DialogueLogDrawer.jsx`
- `src/components/VNDialogue/NpcPortraitArt.jsx`
- `src/components/VNDialogue/VNDialogueBox.jsx`
- `src/pages/CompletionPreview/CompletionPreview.jsx`
- `src/pages/Learn/Learn.jsx`
- `src/pages/Lesson/LessonSession.jsx`
- `src/pages/Login/Login.jsx`
- `src/pages/NotFound/NotFound.jsx`
- `src/pages/Practice/Practice.jsx`
- `src/pages/Profile/LearningAnalytics.jsx`
- `src/pages/Profile/Profile.jsx`
- `src/pages/Quests/Quests.css`
- `src/pages/Quests/Quests.jsx`
- `src/pages/Shop/Shop.jsx`
- `src/pages/ThemePreview/ThemePreview.jsx`
- `src/pages/TtsTestPage/TtsTestPage.jsx`
- `src/services/shopService.js`
- `src/styles/animations.css`
- `src/utils/uiSfx.js`
- `docs/thesis-plan/CURRENT_TASK.md`
- `docs/thesis-plan/ROADMAP.md`


### Exact verification results

- Ran the complete strict ESLint command from this specification: exit 0, **0 errors, 0 warnings**.
- `node scripts/auditThemeSurfaces.js`: exit 0; unchanged allowlist, no new exceptions:

```text
Theme surface audit: 261 exact documented exceptions; 0 unreviewed literals.
```

- All **23 regression scripts** exited 0. Existing regression files were not edited or weakened. Final suite result lines (mock transport/optimizer chatter omitted):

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
Phase 4.14 passed: nine active-zone sidebar stops (all four zone fixtures), star/checkpoint states and live-update guards; app-wide HUD/drawers; four ambient HubHero pages with guide, shop, search and 24-stage analytics anchors preserved; NPC event/hash navigation guards.
Phase 4.15 leveling boundaries/milestones, balanced rewards/unlimited hearts, demo reload/reset, dual-gate and cloud failure/concurrency safety, Migration 06/03 alignment, four costume assets, border/HUD/shop/profile SSR, live costume updates and level-up baseline guards passed.
Phase 4.16 exact responsive landmark coordinates, unchanged routes/legacy fields, 12 bounds audits with 4 approved spacing exceptions, four 900×1600 backdrops, SSR variables/fallbacks, live toggle/selection/Escape/modal/close behavior and mobile CSS guards passed.
Phase 4.17 inline/compact Tall Man, all-zone checkpoint handoffs and remediation precedence, PNG/SVG dual-speaker stage, 24 short stage intros and guide collision guards passed.
Phase 4.18 passed: seven RGBA props and safe registry mappings; four CSS/SVG stationery variants without raster frames; all 24 NPC decisions and Rx order fields/choices; scoped >7:1 paper ink, compact Tall Man, Practice props and five Shop pedestals with guide/economy anchors preserved.
Phase 4.19 SFX/mute/clinical-audio separation, shared context/throttle/stale resume, confetti cleanup, edge-clamped stage/NPC/locked previews, live preview-before-launch/native modifiers, HUD controls, onboarding collision and app-wide feedback checks passed.
Phase 4.20 passed: zone resolution/ownership/SSR/late subscribers; match transitions, reverse order, timer cleanup and single completion; escalating SFX/mute/context safety; star schedule and theme/lesson integration guards.
Phase 4.21 passed: 25 accessible bespoke icons; emoji-free navigation/HUD/maps/VN/modals/hubs; all-zone nine-stop route; mute-safe shared four-note flourish and one-time matching completion; in-flow wrapping quest rewards/notices; zero unreviewed theme literals.
Celebration tier palettes/cues, mute, SSR/reduced motion, autoplay rejection, and audio/canvas cleanup checks passed.
NPC briefing checks passed: all 24 scenarios, three live dialogue beats, reward/replay stakes, shared card anchor, responsive framing and reduced-motion guards.
NPC viewport-fit presentation checks passed: all 24 decision cases retain full clinical metadata, controls, Tall Man preview, dual cast and CTA; desktop-only sizing and mobile fallback verified.
Encounter themes passed: default + 15 unlockables, root/body application, all-zone briefing/decision and Pilly SSR, primary/hover/selected/muted contrast >=4.5:1, captured paper-safe accents, responsive/reduced-motion and no stale teal surfaces.
```

- `npm run build`: exit 0, with the following final summary:

```text
vite v8.0.16 building client environment for production...
transforming...✓ 2047 modules transformed.
dist/assets/index-f7vJwISy.css                                290.69 kB │ gzip:  46.44 kB
dist/assets/index-DR2OU_3F.js                               2,502.44 kB │ gzip: 369.92 kB
✓ built in 1.04s
(!) Some chunks are larger than 500 kB after minification. Consider:
```

The pre-existing large-chunk advisory remains; it was not suppressed. No new npm dependencies or SQL migrations were added. Baseline hashes confirm unchanged progression/mastery/NPC services, persistence, clinical audio, zone-route state, map coordinates/objective service, theme foundation, generated icon registry and assets. Shop service changes are restricted to removing five decorative message prefixes; restoring those prefixes in memory reproduces the baseline hash exactly.

### Desktop/mobile visual QA

Automated real-browser checks used installed Edge against the production build in an isolated demo profile. No browser packages were installed and no real user/cloud data was used. Screenshots at 1280×720/default and 390px/Cloud Nine were visually reviewed. Temporary profiles, screenshots and QA helpers are removed after verification.

- [x] **36 settled-state checks:** 1280×720, 1440×900, 360px, 390px, 430px and 768px × default/Cloud Nine/Midnight Galaxy × HUD drawer/popover and full quest board. Each check performed an actual claim and measured the in-flow reward pill after animation completed.
- [x] Result: `clipping: 0, overflow: 0, rawEmoji: 0, consoleErrors: 0`. HUD claim pills also matched the intended active-theme foreground; notice amounts remained paired with icons in atomic chips.
- [x] SSR verified all 25 icons, filled/unfilled and labeled/decorative semantics, prototype-safe fallback, target screen wiring, four active-zone nine-stop fixtures and the full Profile 24-stage matrix.
- [x] Runtime matching harness verified four selections + three intermediate two-note chimes + one final four-note flourish (14 oscillator notes), one completion callback, mismatch shake and timer cleanup; muted/SSR/autoplay-denial/context cleanup checks passed.
- [ ] Final physical-device listening: judge flourish volume/timbre, intermediate-to-final sound distinction and global-mute behavior with headphones/speakers. Headless browser checks were intentionally muted.
- [ ] Human exploratory pass: keyboard/Back/Forward and late drawer navigation, reduced-motion preferences, all themes' icon appearance and long custom/error notices. Automated geometry and existing regression coverage do not replace this usability pass.

---

## Phase 4.21 Visual Polish Addendum (Execute Before Moving to Phase 5)

**Scope:** Implement **only** these three targeted visual refinements on `feat/thesis-final-product`. Do **NOT** install packages, add SQL migrations, change map coordinates/routes, alter gameplay/scoring/progression logic, or touch Phase 5 scope. Preserve all 23 existing regression suites and `auditThemeSurfaces.js` (`0 unreviewed literals`).

### 1. Restore Natural Rounded White Star, Clean Checkmark & Compass Badge on World Map Nodes
**Files:**
- `src/components/PharmacyMap/PharmacyMap.jsx` *(Edit)*
- `src/components/PharmacyMap/PharmacyMap.css` *(Edit)*

1. **Unlocked / Active Normal Stage Nodes (`unlocked && !done && !mastery`):**
   - Replace `<AppIcon name="star" size={26} filled />` inside `.pharmacy-node-circle` with the clean, lightweight rounded white-stroke star (`Star` from `lucide-react`, `size={25}`, `strokeWidth={2.2}`, `fill="none"`, `className="pharmacy-node-star-glyph"` with rounded joins and crisp white stroke inside `.pharmacy-map-node.active .pharmacy-node-circle`).
2. **Completed Stage Nodes (`unlocked && done`):**
   - Replace the glossy green orb `<AppIcon name="check-seal" size={26} />` inside `.pharmacy-node-circle` with a crisp, flat, rounded white checkmark stroke (`Check` from `lucide-react`, `size={25}`, `strokeWidth={2.75}`, `className="pharmacy-node-check-glyph"` — clean white stroke `#ffffff` via CSS/SVG matching the map's hand-drawn flat aesthetic, with zero 3D green orb bubble).
3. **Active Node Quest Badge (`.pharmacy-node-quest`):**
   - Restore the clean `<Compass size={13} />` (from `lucide-react`) inside `.pharmacy-node-quest` on stage nodes.
4. **Preserve `<AppIcon />` Everywhere Else on the Map:**
   - Keep bespoke full-color `<AppIcon />` on Locked nodes (`lock`), Unit Mastery capstone (`trophy`), header action controls (`briefing`, `overview`, `guidebook`, `quests`), room hotspot pins (`hotspot`), NPC reward diamonds (`diamond`), and `StarBadge` mini stars (`star`) so `scripts/testPhase421.js` stays 100% green.

---

### 2. True Silver-Platinum Star Variant (`tone="platinum"` / `tier="platinum"`) for 4-Star Platinum Ratings
**Files:**
- `src/components/icons/AppIcon.jsx` *(Edit)*
- `src/components/icons/pharmacyIconPaths.jsx` *(Edit)*
- `src/components/LessonCompletion/LessonCompletion.jsx` *(Edit)*
- `src/components/PharmacyMap/PharmacyMap.jsx` *(Edit)*
- `src/pages/CompletionPreview/CompletionPreview.jsx` *(Edit — align preview stars if rendered with `<AppIcon name="star" />`)*

1. **`AppIcon.jsx` & `pharmacyIconPaths.jsx` (`star` icon):**
   - Accept optional `tier` prop on `<AppIcon />` (`tier` aliases `tone` when set, e.g., `const resolvedTone = tier || tone;`) so both `tone="platinum"` and `tier="platinum"` work cleanly; expose `data-star-tier={resolvedName === "star" ? (resolvedTone === "platinum" ? "platinum" : "gold") : undefined}` (when `filled`) for clean SSR verification.
   - Upgrade the `star` Platinum gradient in `pharmacyIconPaths.jsx` (`resolvedTone === "platinum"`) to a gleaming **cool silver-platinum & ice-cyan gradient**:
     - Stop 0%: `#F8FAFC` (bright silver-white highlight)
     - Stop 52%: `#BAE6FD` (cool ice-silver midtone)
     - Stop 100%: `#38BDF8` (luminous ice-cyan base)
     - Crisp cool-slate outline (`#334155`) + crisp `#FFFFFF` upper-left specular facet stroke.
   - Keep `1–3★` filled stars in their warm golden-amber 3D gradient (`#FFF499 → #FFC928 → #E08100`) and unfilled stars in their translucent slate well.
2. **Wire Platinum Variant Everywhere 4★ Platinum Renders:**
   - **`LessonCompletion.jsx`:** Pass `tone={bountyInfo.isPlatinum ? "platinum" : "gold"}` (and `tier={bountyInfo.isPlatinum ? "platinum" : "gold"}`) onto all 4 large completion `<AppIcon name="star" />` icons when `bountyInfo.isPlatinum` is true (1–3 star runs remain gold).
   - **`PharmacyMap.jsx` (`StarBadge` & mastery pill):** Pass `tone={stars === 4 ? "platinum" : "gold"}` onto all 4 mini `<AppIcon name="star" />` icons inside `StarBadge` when `stars === 4`, and `tone={unitMastery.isUnitMastered ? "platinum" : "gold"}` on the `.pharmacy-mastery-pill` star icon.
   - **`NodePreviewPopover.jsx`:** Already passes `tone={model.isPlatinum ? "platinum" : "gold"}` — verify it inherits the upgraded `#F8FAFC → #BAE6FD → #38BDF8` silver-platinum gradient automatically.
   - **`CompletionPreview.jsx`:** Pass matching `tone={scenario.isPlatinum ? "platinum" : "gold"}` on its 4-star preview slots so the preview screen stays consistent.

---

### 3. Fix `START +XP` / CTA Button Overflow Inside `NodePreviewPopover`
**File:**
- `src/components/PharmacyMap/NodePreviewPopover.css` *(Edit)*

1. Ensure `.node-preview-popover` and `.node-popover-content` enforce `box-sizing: border-box;` with `overflow-x: hidden;` and `padding-bottom: 4px;` inside `.node-popover-content` so the CTA button's bottom-lip `box-shadow` is cleanly contained and never clipped or overflowing horizontally.
2. Update `.node-popover-cta.duo-button` to:
   - `display: flex; align-items: center; justify-content: center;`
   - `width: 100%; max-width: 100%; box-sizing: border-box;`
   - `padding: 12px 16px; margin: 0.75rem 0 0; min-height: 42px;`
   - `white-space: normal; text-align: center; line-height: 1.2;`
   - Clean theme-synced bottom-lip shadow (`box-shadow: 0 3px 0 var(--vn-theme-shadow);`) with **zero** unbound literal colors (`auditThemeSurfaces.js` must remain 0 unreviewed literals).
3. Verify at desktop (`1280×720`, `1440×900`) and narrow mobile (`360px`, `390px`) that `START +15 XP`, `PRACTICE FOR PLATINUM +8 XP`, and `TALK TO JORDAN →` align symmetrically inside the popover's left and right inner padding with zero right-edge overflow or crowding.

---

### Addendum Verification Checklist
1. Extend `scripts/testPhase421.js` with concise assertions verifying:
   - `<AppIcon name="star" filled tone="platinum" />` and `<AppIcon name="star" filled tier="platinum" />` render the `#F8FAFC` / `#BAE6FD` / `#38BDF8` silver-platinum gradient (`data-star-tier="platinum"`), while default/gold stars remain warm gold.
   - `LessonCompletion` (4★ Platinum vs. 2★) and `PharmacyMap` (`StarBadge` 4★ vs. 3★) pass the Platinum variant exclusively for 4★ Platinum, and active/completed `PharmacyMap` stage nodes render crisp flat white rounded glyphs (not `check-seal` orb) + `<Compass />` quest badge.
   - `NodePreviewPopover.css` enforces `display: flex`, `width: 100%`, `max-width: 100%`, `box-sizing: border-box`, and `padding: 12px 16px` on `.node-popover-cta.duo-button`.
2. Run strict ESLint (`--max-warnings 0`), `node scripts/auditThemeSurfaces.js` (`0 unreviewed literals`), all 23 regression scripts (`testPhase1`–`testPhase421`, `testCelebrationEffects`, `testNpcViewportFit`, `testEncounterThemes`), and `npm run build` → all exit 0.
3. Append a brief `### Visual Polish Addendum Execution Log` beneath this section once verified.

### Visual Polish Addendum Execution Log

Implemented and verified on 2026-12-04 (`feat/thesis-final-product`).

- Modified `AppIcon.jsx` and `pharmacyIconPaths.jsx`: added the `tier` alias, filled-star tier markers and the specified silver/ice-cyan Platinum gradient; retained warm gold for lower ratings and unique per-instance gradient IDs.
- Modified `PharmacyMap.jsx` / `.css`: restored rounded white Star/Check strokes and the Compass quest badge; retained bespoke locks, mastery trophy, controls, hotspots and reward icons. Mini stars and the mastery pill use Platinum only for mastered ratings. Modified `Learn.jsx` to apply the same tone to the actual supplied zone-header/dropdown stars.
- Modified `LessonCompletion.jsx`: wired Platinum tone/tier for four-star results. Inspected `CompletionPreview.jsx`: it has no star-rating slots, so the conditional preview change was unnecessary.
- Modified `NodePreviewPopover.css`: centered the full-width CTA, constrained its border box and contained its themed bottom shadow. Extended `scripts/testPhase421.js` with SVG/SSR tier, map glyph, completion-rating and parsed CSS containment assertions. This log is the only documentation change.
- Baseline hash comparison confirms only those eight source/test files changed during this addendum. Map coordinates/routes, gameplay/scoring, persistence, packages, SQL migrations and the theme-audit allowlist remain unchanged.

Verification results:

- Strict ESLint across `src`, all 23 regression scripts and `auditThemeSurfaces.js`, with `--max-warnings 0`: exit 0, **0 errors, 0 warnings**.
- `node scripts/auditThemeSurfaces.js`: **Theme surface audit: 261 exact documented exceptions; 0 unreviewed literals.**
- All 23 regression commands exited 0: `testPhase1`, `testPhase2`, `testPhase3`, `testPhase4`, `testPhase45`, `testPhase46`, `testPhase48`, `testPhase49`, `testPhase410`–`testPhase421`, `testCelebrationEffects`, `testNpcViewportFit`, and `testEncounterThemes`.
- `npm run build`: exit 0; **2047 modules transformed; built in 1.61s**. Vite retains the existing advisory about chunks larger than 500 kB; no compilation/import errors.
- Production-browser geometry checks: **12 cases passed** (three CTA labels across four viewport sizes), **0 overflow, 0 asymmetric alignment, 0 shadow clipping**. Fixtures used an isolated local demo profile.

Desktop/mobile visual checklist:

- [x] `START +15 XP`, `PRACTICE FOR PLATINUM +8 XP`, and `TALK TO JORDAN →` checked at **1280×720, 1440×900, 360×812 and 390×844**: symmetric inner spacing, contained width and visible bottom shadow.
- [x] SSR checks: active white outlined star, completed flat white check, Compass quest badge and retained mastery trophy; four-star Platinum versus two-/three-star warm gold; both `tone` and `tier` aliases.
- [ ] Human visual pass: confirm stroke appearance and metallic highlights across equipped themes, keyboard focus and physical mobile displays. Automated geometry/SSR checks do not assess subjective appearance.
