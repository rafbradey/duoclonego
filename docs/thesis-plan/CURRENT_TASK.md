# Current Task — Pre-Handoff Audit and Context Sync

**Status: [DONE] repository audit and documentation sync; [PENDING] full regression and remote release certification.**
Verified **2026-12-05 (Asia/Shanghai)**, branch `master`, HEAD `43a14ae`, with the audit changes still uncommitted.

The active task was to audit the current repository, database dependencies, audio, instructional flow and UI, repair issues within the audit scope, and synchronize the five context documents. This file replaces the superseded Phase 6A prompt and accumulated historical status claims. Previous prompts/logs remain in Git history; they are not the current implementation specification.

## Read-first sources

- [AGENT_HANDOFF.md](./AGENT_HANDOFF.md): current feature/file inventory, database matrix, all regression outcomes, viewport evidence and next actions.
- [RESEARCH_BACKING.md](./RESEARCH_BACKING.md): corrected bibliography, actual instructional implementation and evidence limits.
- [AGENTS.md](../../AGENTS.md), [GEMINI.md](../../GEMINI.md): workspace rules, database warning protocol and verification policy.

## Verified current state

| Area | Status |
| --- | --- |
| Git | [DONE] All 802 tracked files exist. Prior engine/audio work is committed in 43a14ae. Only pre-existing untracked archive/audio/ was present initially. |
| Profile | [DONE] Unified card, Day Streak/Stars, XP bar, three wardrobe pods and steppers. Mobile accordion repeatedly opens/closes; pair library renders 50 rows and expandable details. Live-only Sign Out is conditional, not visible in demo. |
| Shop / Cloud Nine | [DONE] Scroll-aware .is-stuck filter beside desktop HUD/below mobile header; no duplicate wallet. cloud_nine slate tokens and high-contrast completed nodes are wired. |
| Map / guides | [DONE] Stage Pair Preview toggle; redesigned Zone Info/Field Guide; desktop and mobile map chrome remain implemented. Class routes use the room map when Beta enabled. |
| Stage pedagogy | [DONE] Sample-aware two-pair cycles, audio-locked highlighting, warmup, error comparison, unassisted full-zone mastery. Planner truncation repaired in this audit. Runtime currently previews known terms too when ON. |
| Audio / effects | [DONE] 400 static ElevenLabs MP3s, four voices; synthesized SFX, diamond-fly effects, four RGBA dance frames used only by loading/victory. |
| Missing optional assets/features | [PENDING] No bgmService.js, BGM toggle/ducking or public/assets/cues/ directory. Category cues already use inline vectors, so missing cue image files are not broken imports. No PairPreviewPrimer.jsx or progressService.js exists. |
| Azure | [PENDING] Key present in ignored local configuration, eastasia endpoint returns HTTP 401. No synthesis performed; bundled playback is independent of Azure. |
| Research | [DONE] Corrected misattributed references and overstated conclusions; exact two-pair budget and app efficacy remain design hypotheses, not published validation. |

## Supabase Migration Status (`01–09` — Owner-Confirmed Applied 2026-12-05)

- **Owner-confirmed applied (2026-12-05):** Project owner confirmed `supabase/migrations/01`–`09` (including `08_phase6_seen_lasa_terms.sql` and `09_phase6_npc_checkpoint_rewards.sql`) are already applied in Supabase SQL Editor. No new SQL migrations exist after `09`.
- **Local audit boundary:** Local env files do not enable live Supabase, and anon probes cannot inspect remote table/RPC bodies (`42501`); authenticated production flows on `lasaquest.vercel.app` have not yet been smoke-tested by the agent. Never replay legacy `src/data/supabase_schema.sql` or run `02` after `09` on production. Any future migration (`10+`) still requires the mandatory `⚠️ DATABASE ACTION REQUIRED` warning block per `AGENTS.md`.

## Quality results

| Command / inventory | Result |
| --- | --- |
| npm run lint | PASS, exit 0, 0 errors / 0 warnings |
| node scripts/auditThemeSurfaces.js | PASS, 232 documented exceptions / 0 unreviewed literals |
| node scripts/auditStageCognitiveLoad.js | PASS, 20 regular stages, four runtime full-zone mastery queues, 50 pairs, four dance frames; deterministic matching-only preview guard |
| node scripts/validateLasaAudio.js | PASS, 400/400 files, zero orphans, 1,909,080 bytes |
| All 28 existing scripts/test*.js | **15 pass / 13 fail**; exact per-script results and first failure are in AGENT_HANDOFF |
| npm run build | PASS; existing chunk-size and ineffective dynamic-import warnings remain |

There is no npm test script. Initial complete regression run was 14 pass / 14 fail; fixing one overlong NPC scenario made testPhase412 pass. The other 13 failures largely assert superseded markup/copy, inspect-state behavior, four visible stars or old instant-feedback matching. Their downstream assertions are still unverified; do not waive or call them passing.

Local headless Chrome checked Profile, Shop, map launch/guides, primer and feedback at 1280×800 and 390×844, plus primer at 360×740. Repeated accordion toggles, avatar equip feedback, safe tooltip bounds, 56px pair rows, HUD docking and primer footer clearance were observed without runtime exceptions or horizontal overflow in those flows. A representative Bella MP3 decoded successfully. This is not an exhaustive cloud, pronunciation, accessibility or all-NPC end-to-end certification.

## Next Actions Queue

1. [PENDING] Smoke-test authenticated production flows (`lasaquest.vercel.app`) and Vercel env/Beta flags (migrations `01–09` are owner-confirmed applied).
2. [PENDING] Modernize the 13 failing legacy regression scripts while preserving behavioral/security assertions.
3. [PENDING] Review SQL security findings: client-supplied power-up costs, writable profile currency/rewards, non-atomic NPC compatibility fallback.
4. [PENDING] Human pronunciation review; decide archive/audio/ preservation and provider credential lifecycle. The archive has 702 untracked files / 6,126,521 bytes and must not be silently deleted or staged.
5. [PENDING] Resolve sidebar 4★ copy, base-only Diff-Lock metadata, browser-wide class progress/account scope and absent class seen-term tracking.
6. [PENDING] Apply corrected research citations to manuscript drafts; no measured LASA-Quest efficacy is established.
7. [PENDING, only if requested] Commit/deploy audit changes. No commit, push, deployment or Supabase writes were performed.

## Pre-Handoff Audit Execution Log — 2026-12-05

- Audited Git history/status, file inventory, current Profile/Shop/map/lesson behavior, audio registries/assets, environment variable presence, all nine migrations plus legacy SQL, and cloud table/RPC callers.
- Fixed capstone preview truncation: every sampled matching term now receives a batch of at most two cards before the board. Extended cognitive audit to validate preview-before-use coverage and actual mastery queues; 400 supplementary sampled runs had zero omitted terms after the fix.
- Shortened one 122-character NPC scenario; Phase 4.12 now passes. Corrected obsolete Azure-only comments in audio service/button.
- Replaced stale handoff/current-task/research claims and synchronized AGENTS/GEMINI. Preserved the database warning policy and historical information in Git.
- Lint/theme/cognitive/audio/build pass; full regression status is explicitly **15/28**, with 13 failures retained as actionable debt rather than weakened assertions.
- Stopped the audit's temporary dev server/headless browser and removed its disposable profile. Kept pre-existing untracked audio archives unchanged.


## Studio ElevenLabs SFX Pack & Backup Log
- **Backup (`archive/sfx-backup-v1/`):** Saved verbatim copies of original `audioService.js`, `uiSfx.js`, and `celebrationEffects.js` outside `src/`/`public/` for instant revert (plus `STUDIO_SFX_ENABLED` master switch in `src/services/sfxBankService.js`).
- **Generated 12 Industry-Grade 44.1 kHz / 128 kbps MP3 Cues (`public/audio/sfx/`, `src/data/sfxManifest.json`, `scripts/generateElevenLabsSfx.js`):** `nav_tap`, `correct`, `incorrect`, `heart_loss`, `diamond_launch`, `quest_claim`, `purchase`, `equip_whoosh`, `match_success`, `match_complete`, `victory_standard`, `victory_platinum` (`193.2 KB` total).
- **Zero-Latency AudioBuffer Engine (`src/services/sfxBankService.js`):** Preloads/decodes cues via Web Audio `AudioContext.decodeAudioData` (warmed in `assetPreloadService.js` and on first user gesture) with per-cue studio gain leveling, pitch-escalating `match_success`, click-free stop fades, strict mute compliance, and seamless Web Audio synth fallback for SSR/offline/Node unit tests (`testCelebrationEffects.js` passes untouched).


## Guided Tall Man Segment Typing Fix Log
- **Fix (`src/components/QuestionCard/TallManQuestion.jsx`, `src/components/QuestionCard/TallManQuestion.css`, `src/services/lessonEngine.js`, `scripts/testPhase3.js`):**
  - Normalized Guided Mode inline Tall Man blank (`"Type the distinguishing Tall Man letters:"`, `.tm-segment-input`) input to uppercase directly in React state (`raw.toUpperCase()`) with `autoCapitalize="characters"`, `autoComplete="off"`, `autoCorrect="off"`, and `spellCheck={false}`.
  - Updated Guided Mode evaluation in `evaluateAnswer()` to compare normalized uppercase strings (`inputUpper === expectedSegment.toUpperCase()`) and reconstruct full drug names on wrong segment picks for clear Side-by-Side Diff-Lock comparison, while keeping Unit Mastery full-word typing (`.tm-full-input`) strictly case-sensitive with explicit `text-transform: none` and `autoCapitalize="none"`.
  - Updated `scripts/testPhase3.js` to verify Guided Mode accepts lowercase/uppercase segment input, rejects wrong letters, and Unit Mastery remains strictly case-sensitive.
- **Verification:** Passed `npm run lint` (`0 errors, 0 warnings`), `auditThemeSurfaces.js` (`0 unreviewed literals`), `auditStageCognitiveLoad.js`, `testPhase1/3/4/414/418/5B/5C/6A`, `npm run build` (`1.31s`), and live headless Chrome at `390×844` & `1280×800`.


## Clinical IPA Pronunciation Regeneration & Flagged SFX Revert Log
- **SFX Reverts (`src/services/sfxBankService.js`, `src/pages/AudioTestPage/AudioTestPage.jsx`):**
  - Reverted the 7 user-flagged SFX cues (`nav_tap`, `correct`, `incorrect`, `heart_loss`, `diamond_launch`, `quest_claim`, `equip_whoosh`) to the original Web Audio synthesizers via `DISABLED_STUDIO_SFX_CUES`, while keeping the 5 approved ElevenLabs studio MP3s (`purchase`, `match_success`, `match_complete`, `victory_standard`, `victory_platinum`) active across the app (and still A/B testable in `/test-audio`).
- **Azure Jenny Baseline + IPA-Guided ElevenLabs HVPT (`src/data/lasaIpaDictionary.json`, `scripts/generateElevenLabsAudio.js`, `public/audio/lasa/{jenny,eric,matilda,brian}/`):**
  - Restored all 100 original Azure `en-US-JennyNeural` MP3s into `public/audio/lasa/jenny/` as Voice #1 (default clinical baseline) and archived prior non-IPA `eleven_turbo_v2` clips to `archive/audio/elevenlabs-turbo-v2-raw/`.
  - Authored verified 97-drug American English clinical IPA dictionary (`src/data/lasaIpaDictionary.json`) cross-checked against Drugs.com, Merriam-Webster, and MedlinePlus/Cancer.gov, and regenerated all 300 clips for **Eric (IPA)**, **Matilda (IPA)**, and **Brian (IPA)** via `<phoneme alphabet="ipa" ph="...">` on `eleven_turbo_v2` (`400/400` valid clips, `4.30 MB` total, `0` orphans).

## Playtest 7-Item UX & Responsiveness Polish Log — 2026-12-06
- **NPC Dialogue Log Sync, `← Back`, `View Request / Situation`, and Minimize/Expand (`src/components/VNDialogue/VNDialogueBox.jsx`, `VNDialogueBox.css`, `DialogueLogDrawer.jsx`, `src/components/PillyDialogue/PillyDialogueBox.css`, `src/components/PharmacyMap/NpcEncounterModal.jsx`):**
  - Scoped `NpcEncounterModal` cleanly by `npcPin.id`, tracked high-water spoken line index so stepping backward never drops spoken lines, tagged entries with stage context (`Briefing`, `Decision`, `Debrief`) + active `Current` indicator, and kept `DialogueLogDrawer` auto-scrolled in real time.
  - Added `← Back` (disabled on line 0) beside `Next ▸`, `View Request / Situation` toggle pill across all encounter stages (`intro`, `decision`, `debrief`) without losing dialogue progress, and a `Minimize` / `Show Dialogue` header toggle that collapses the dialogue box and portraits so upper verification/debrief cards stay unobstructed on `390×844` and short viewports.
- **Case-Insensitive Free-Text & Tall Man Validations (`src/services/lessonEngine.js`, `src/components/QuestionCard/TallManQuestion.jsx`, `TallManQuestion.css`, `scripts/testPhase3.js`):**
  - Made Unit Mastery full-word typing case-insensitive (`inputTrimmed.toLowerCase() === targetTallMan.toLowerCase()`) alongside Guided Mode segment typing, removed CSS `text-transform: uppercase` from `.tm-segment-input` (`text-transform: none`, with Guided state normalized cleanly to uppercase), and updated Mastery hint/tests accordingly.
- **Viewport-Aware Map Interactable Tooltips, Restored Sequential Map Lines & Themed Stage Buttons (`src/components/PharmacyMap/PharmacyMap.jsx`, `PharmacyMap.css`, `NodePreviewPopover.jsx`):**
  - Upgraded `computePopoverPlacement` with `16px` edge clearance and directional `preferSide` flipping (`above`/`below`); anchored clicked hotspot callouts via `createPortal` + live `getBoundingClientRect()` measurement with directional caret so top/bottom/side hotspots flip and stay within viewport bounds on `390×844` and `1280×800`, and added edge-flipping classes for desktop hover labels.
  - Kept the original smooth sequential SVG floor path (`pathPoints` / `mobilePathPoints`) flowing cleanly through stages and NPC checkpoints in order, and replaced hardcoded stage glyph strokes (`#ffffff`, `#94a3b8`) and flat circle shadows with semantic theme tokens (`currentColor`, `--color-primary`, `--color-primary-hover`, `--color-primary-shadow`, `--color-secondary`, `--ui-on-primary`, `--ui-accent-ink`, `--ui-muted`) so all stage button states adapt cleanly across every unlockable theme.
- **Unrestricted Zone Browsing & Role-Neutral Guest Name Fallback (`src/pages/Learn/Learn.jsx`, `Learn.css`, `src/components/PharmacyMap/PharmacyMap.jsx`, `PharmacyMap.css`, `src/services/userService.js`, `src/components/Sidebar/Sidebar.jsx`, `src/pages/Profile/Profile.jsx`):**
  - Removed the `"You need 100% stars to go to the next level."` toast/gate banner and `attemptNextZone` lock guard so learners can freely browse Zones 1–4 via the zone selector dropdown and `←` / `→` arrows (and open Briefing, Zone Info, and Field Guide in any zone) while individual stages preserve their normal stage-by-stage progression lock.
  - Normalized legacy stored `"Pharmacy Student"` / `"Pharmacy Intern"` display-name fallbacks to `"Learner"` in `userService.js`, `Sidebar.jsx`, and `Profile.jsx`.
- **Verification:** Passed `npm run lint` (`0 errors, 0 warnings`), `auditThemeSurfaces.js` (`0 unreviewed literals`), `auditStageCognitiveLoad.js`, `validateLasaAudio.js`, all 15 baseline-passing regression scripts (`testPhase1/2/3/4/46/412/414/418/5B/5C/6A`, `testCelebrationEffects`, `testClassStageAudio`, `testClassZoneMap`, `testEncounterThemes`), `npm run build` (`1.55s`), and live headless Chrome checks across `1280×800` and `390×844` (`0` console/page errors). The pre-existing 13 legacy regression failures documented in `AGENT_HANDOFF.md` remain unchanged.

## Master UI Architecture, Tutorial Spotlight & Onboarding Overhaul — 2026-12-06
- **Mobile Safe Trial Collapsible Tip & `"Zone Guide"` Nameplate (`src/pages/Lesson/LessonSession.jsx`, `LessonSession.css`, `src/data/trialStageData.js`):**
  - Replaced `<PillyDialogueBox>` hints in Safe Trial questions with a compact, collapsible `<TrialTipDock>` pill docked cleanly above the `CHECK` footer (`startsCollapsed` on `<= 768px`, expanded on desktop) plus dynamic scroll clearance (`.has-trial-hint-collapsed` / `.has-trial-hint-expanded`), keeping all answer choices reachable without obstruction.
  - Updated Alex's portrait alt and nameplate role in Safe Trial from `"Pharmacy Mentor"` / `"Storage Lead"` to `"Zone Guide"`, leaving Pilly's `"Pharmacy Mentor"` role intact.
- **Precision Spotlights (`src/services/pillyService.js`, `src/components/ContextualGuide/ContextualGuide.jsx`, `ContextualGuide.css`, `src/components/Layout/AppLayout.css`, `LessonSession.jsx`):**
  - Tightened `getSpotlightGeometry` padding from `8px` to `6px`, scoped `lesson-progress-header` and `lesson-question-stage` anchors onto `.lesson-runner-progress-track` and `.lesson-question-column`, and switched `.mobile-header-stats` to `width: fit-content` so HUD spotlights hug exact controls.
- **Sidebar `MAP TOOLS` Relocation & Mobile Tools Bar (`src/components/Sidebar/Sidebar.jsx`, `Sidebar.css`, `src/pages/Learn/Learn.jsx`, `Learn.css`, `scripts/testPhase414.js`):**
  - Replaced the desktop `ZONE ROUTE` stage list inside `Sidebar.jsx` with a `MAP TOOLS` section (`Briefing`, `Zone Info`, `Field Guide`) below `PROFILE` / `ADMIN`, removed `.is-bottom-tools` from the desktop `/learn` map dock, and added a compact `.learn-mobile-tools-bar` directly under the mobile Zone Selector.
- **7-Step Onboarding Tour & Field Guide UX (`src/data/pillyScripts.js`, `src/components/OnboardingTour/OnboardingTour.jsx`, `src/components/GuidebookModal/GuidebookModal.jsx`, `GuidebookModal.css`):**
  - Expanded `ONBOARDING_STEPS` to 7 steps (adding `onb_zone_info` and `onb_field_guide`), wired manual `Replay Interactive Tutorial` CTA at the top of `Field Guide` above mode tabs beside `Safe Trial`, and upgraded pair entries into scannable Plain vs. Tall Man comparison cards.
- **Illustrated 4-Card Zone Picker (`src/components/PharmacyMap/ZonePickerModal.jsx`, `ZonePickerModal.css`, `src/pages/Learn/Learn.jsx`, `Learn.css`):**
  - Replaced the compact Zone Selector dropdown with a visual 4-card illustrated Zone Picker modal backed by `getZoneBackdropAssets`, zone star progress bars, Class Zones quick-switch pills, and a thumbnail zone-selector trigger pill.
- **First-Diamond Shop Guidance Nudge (`src/components/ShopNudge/FirstDiamondShopNudge.jsx`, `FirstDiamondShopNudge.css`, `src/components/Layout/AppLayout.jsx`, `src/components/SidebarNav/SidebarNav.jsx`, `src/components/MobileNav/MobileNav.jsx`):**
  - Added a one-time non-blocking Shop callout (`localStorage` key `lasa_seen_first_diamond_shop_guide`, plus `sessionStorage` zero-diamond transition persistence across `/lesson/:lessonId` remounts) highlighting desktop/mobile `SHOP` navigation with `Go to Shop` and `Got it`.
- **Legacy `"Theme Test Lab"` Removal & Complete Shop Theme Preview / Multimedia Overhaul (`src/App.jsx`, `src/pages/Shop/Shop.jsx`, `Shop.css`, `src/config/themeMediaConfig.js`, `src/services/bgmService.js`, `src/services/audioService.js`, `src/utils/uiSfx.js`, `src/utils/celebrationEffects.js`, `src/components/ThemeAmbientLayer/`, `src/components/StageLoadingScreen.jsx`, `src/components/DancingPillySprite/DancingPillySprite.jsx`, `src/components/PharmacyMap/PharmacyMap.jsx`, `src/components/LessonCompletion/LessonCompletion.jsx`, `src/pages/Learn/Learn.jsx`, `src/pages/Lesson/LessonSession.jsx`):**
  - Removed the legacy `/theme-preview` route, deleted `src/pages/ThemePreview/`, cleaned its 11 allowlist entries from `scripts/themeAuditAllowlist.json`, and removed the `"Theme Test Lab"` button from `/shop`.
  - Created `scripts/generateThemeSfx.js` and generated **36 ElevenLabs Sound Effects clips** (`tap.mp3`, `diamond.mp3`, `victory.mp3` under `public/assets/audio/themes/<themeId>/` + `src/data/themeSfxManifest.json`, all > 1 KB) across all 12 Rare, Epic, and Legendary themes, preloaded and wired into `audioService.js`, `uiSfx.js`, `celebrationEffects.js`, and a new `Test Theme Sound` button (`data-testid="shop-test-theme-sound"`) inside `.shop-theme-preview-bar`.
  - Added `src/services/bgmService.js` synthesizing a low-pass-filtered (`380 Hz`, `<= 420 Hz`) harmonic pad for Legendary themes (`cosmic_nebula`, `golden_scholar`) on calm surfaces (`/learn`, `/shop` preview) that auto-ducks to ~25% during drug pronunciation audio and stops cleanly inside active lessons.
  - Added 7 custom illustrated `960×540` loading-screen backdrops (`public/assets/themes/loading-<themeId>.png`) for all Epic/Legendary themes and 5 themed 4-frame `256×256` transparent RGBA Pilly animation packs (`public/assets/pilly/themes/{cosmic,cyber,royal,mystic,ember}/frame-{1..4}.png`; synthesized via Pillow choreography where image-gen hit its 5-hour quota) rendered exclusively in `StageLoadingScreen` and `LessonCompletion`, plus a semantic-token `ThemeAmbientLayer` on `/learn`, `/shop`, `StageLoadingScreen`, and `LessonCompletion` (strictly omitted during Micro-Preview and Question Retrieval).
  - Upgraded `/shop` theme cards with rarity perk pills (`Ambient FX`, `Custom Loading Scene`, `Special SFX`, `Pilly Special Anim`, `Harmonic Aura`) and live in-place color/ambient/audio preview with automatic equipped-theme restoration on exit or navigation.
  - **Verification:** Passed `npm run lint` (`0` errors/warnings), `auditThemeSurfaces.js` (`219` exact documented exceptions; `0` unreviewed literals), `auditStageCognitiveLoad.js`, `validateLasaAudio.js` (`400/400` clips), all 15 baseline-passing regression scripts (`testPhase1/2/3/4/46/412/414/418/5B/5C/6A`, `testCelebrationEffects`, `testClassStageAudio`, `testClassZoneMap`, `testEncounterThemes`), `npm run build` (`1.52s`), and headless Chrome verification across `1280×800` & `390×844` (`0` console/page errors) confirming `/shop` preview, `Test Theme Sound`, `/learn` ambient layer, `StageLoadingScreen` vignette + Pilly pack, calm Micro-Preview/Retrieval, and real `LessonCompletion`.
- **Themed Completion Confetti, `"Special SFX"` Copy, 48-Clip SFX Loudness Calibration & Cloud Nine / Cross-Theme Cohesion (`src/utils/celebrationEffects.js`, `src/components/ConfettiBurst/ConfettiBurst.jsx`, `src/pages/Shop/Shop.jsx`, `src/config/themeMediaConfig.js`, `scripts/auditSfxLoudness.js`, `src/data/sfxManifest.json`, `src/data/themeSfxManifest.json`, `src/styles/themes.css`, `src/components/PharmacyMap/PharmacyMap.css`, `ZonePickerModal.css`, `src/pages/Learn/Learn.css`):**
  - Added `resolveThemeConfettiPalette` in `celebrationEffects.js` and wired it into `launchCelebration`, `launchMiniConfetti`, `<ConfettiBurst />`, and Shop purchase bursts so celebration confetti dynamically inherits the active theme's CSS custom properties (`--color-primary`, `--color-primary-hover`, `--color-secondary`, `--color-accent`, `--ui-platinum`, `--ui-gold`).
  - Renamed the Shop theme perk pill from `"ElevenLabs SFX"` to `"Special SFX"` so learner-facing UI stays provider-agnostic.
  - Added `scripts/auditSfxLoudness.js` (headless Chrome `OfflineAudioContext` RMS/peak auditor + `--calibrate` mode) and calibrated `defaultGain` across all 48 studio + theme SFX clips (`sfxManifest.json` & `themeSfxManifest.json`) to enforce safe per-category RMS/peak ceilings (`tap`, `mid`, `victory`).
  - Re-centered `cloud_nine` around its sky-blue & cloud-white palette (`--ui-platinum: #0369a1`, `--map-completed-fill: var(--color-primary)`, white glyphs on sky-blue active buttons & primary pills, cloud-white locked nodes, soft sky-slate shadows) and replaced hardcoded green `--zone-accent`, `#8d7327`, and `#000` overrides across `PharmacyMap.css`, `ZonePickerModal.css`, and `Learn.css` with active-theme semantic tokens.
  - **Verification:** Passed `npm run lint` (`0` errors/warnings), `auditThemeSurfaces.js` (`216` exact documented exceptions; `0` unreviewed literals), `auditStageCognitiveLoad.js`, `auditSfxLoudness.js` (`48/48` within ceiling), all 15 baseline-passing regression scripts (including `testCelebrationEffects.js` and `testEncounterThemes.js`), `npm run build` (`1.87s`), and headless Chrome verification on `1280×800` & `390×844` (`0` console/page errors).
