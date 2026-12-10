# Settings / Profile hub handoff - 2026-12-11 (Asia/Shanghai)

- Settings/Profile routes are nested in HubWorkspaceLayout and included in AppLayout's compact-HUD route list. Settings rail = Streak Calendar, LASA Mastery (50 pairs) and equipped Appearance. Practice/Quests behavior and pre-existing streak/audio edits are preserved.
- Profile hero uses theme-derived settings_profile/settings_admin harmonies, equipped borderless Pilly, 64px avatar, identity, level/XP and Wardrobe. Three-slot badge showcase is now its own card below the hero on all viewports. Flat Lucide summaries use shared milestone classes; Profile & Progress has grouped expansion. Account forms and service calls are unchanged. All requested test IDs, guide, hash/state deep links and role/Beta/demo gates remain.
- Lint PASS (0 errors/warnings); theme audit PASS (190 existing exact exceptions, 0 unreviewed literals); testProfileSettings PASS; production build PASS (existing large-chunk/static-dynamic import warnings). testPhase415 FAILS at its unchanged legacy title assertion, scripts/testPhase415.js:21, before profile SSR checks. Browser confirms the actual profile XP track and values; do not present that historical regression as passing. Full 28-script inventory not rerun.
- Chrome checks: desktop 1280x800, tablet 768px, mobile 390x844. Settings, all four supported hashes and /profile open the intended disclosure. Native Enter, rounded keyboard-only focus, Expand/Collapse all, badge pin/unpin/limit/reload, long identity/empty showcase, validation/discard, both security tabs/eye toggles/reset cooldown, panel audio mute, 50-pair library, admin links, explicit Beta-on and Beta-off servers, reduced motion and three themes checked. No horizontal overflow. At 1280px Practice/Quests/Settings all have main x=280,width=617 and rail x=925,width=316. Scrolled HUD right=1241,width=316 matches the rail exactly. Initial/full-route and final comparison runs reported no runtime exceptions or Supabase writes. Authenticated live services/sign-out remain unverified.
- Screenshots inspected in local temp directories:
  - `C:/Users/Raf Bradey/AppData/Local/Temp/lasa-settings-hub-Do82AQ/`: 1280/768/390 hero, compact HUD, Midnight/Cloud Nine/Sunset.
  - `C:/Users/Raf Bradey/AppData/Local/Temp/lasa-settings-hub-dUSX7h/`: visible desktop/mobile personal/security/audio panels, pair library, three pinned badges and long/empty identity.
  - `C:/Users/Raf Bradey/AppData/Local/Temp/lasa-settings-hub-aXDQam/`: matching sibling hubs, desktop/mobile open admin and Beta-off state.
- Disposable browser fixtures only; no live account writes. No SQL/backend, instructional flow, research-outcome claim, provider/corpus, dependency, commit or deployment change. Working tree already contained unrelated streak/audio/lab/service edits and an untracked streak SQL file; those were preserved and are outside this task. Existing migration status below remains historical/unverified where stated.

---

# Grounded landing copy / footer handoff — 2026-12-09 (Asia/Shanghai)

- Current Home adds the supplied LASA/TML/audio/spaced-review hero paragraph (max 460px); removes master/best claims from intro and final CTA and softens anytime/anywhere availability language. Existing Galaxy artwork, five FAQs and unscored comparison are retained. Home.jsx/Home.css are the current landing files; both read in full.
- Footer is exactly Explore / Learning Zones / Web App, with 10 links: seven real section anchors and existing /learn, /practice, /login routes. Zone anchors select the corresponding canonical card. Shared helper preserves modified clicks, smoothly scrolls and focuses targets, and uses instant scrolling under reduced motion. Bottom disclaimer is the requested educational-tool/clinical-judgment wording beside © current year. Three columns on desktop/mobile; LASA-Quest is kept together in the CTA.
- Lint (0 errors/warnings), theme audit (0 unreviewed literals), build PASS (existing bundle/import warnings). npm run dev on localhost:5174 (5173 occupied). Chrome at 1280×800 and 390×844 passes hero ordering/text/max-width, whole-page/hidden-FAQ claim scan, all 10 footer destinations, seven smooth anchors, four Zone activations, native keyboard and three app routes, reduced-motion anchors, no horizontal overflow, loaded art and no runtime exceptions. Home anchor/Zone interactions leave localStorage unchanged. Hero/footer screenshots inspected; final artifacts: `C:/Users/Raf Bradey/AppData/Local/Temp/lasa-grounded-copy-OnsoEl/` (`1280-hero.png`, `390-hero.png`, `1280-footer.png`, `390-footer.png`).
- No gameplay/curriculum, assessment, preview state, audio, service, SQL, new dependency, theme literal/exception, commit or deployment change. Existing research/exposure limits remain; practice copy is not evidence of measured gains. Preserve unrelated changes. Older notes below are historical where superseded.

---

# Galaxy FAQ / comparison handoff — 2026-12-09 (Asia/Shanghai)

- Current Home removes the Pharmacy Schools/classroom block and fabricated Learner 1–3 roster; five LASA/TML FAQ entries now precede the bottom CTA. Main content follows Midnight Galaxy: dark cosmic/twilight bands, glass feature panels, aura/idle Pilly, tactile demo link, dark tablet/kit. Existing hero and illustrated Zone selector retained. No separate Landing files exist.
- Center gamification panel is now an unscored interactive predniSONE/prednisoLONE comparison with name selection, SONE/LONE cue, decorative Heart/Streak pulse and Reset. Local React state only; no answer grading, XP/Heart changes, persistence/SRS or assessment submission. Source definitions checked against FDA/ISMP; links are in FAQ item 2. No clinical efficacy/confirmation-bias guarantee. Formal external-baseline exposure caveat updated in RESEARCH_BACKING/ASSESSMENT_DESIGN.
- FAQ uses button triggers, aria-expanded/controls, hidden named regions and one open answer at a time. Compositor-only FLIP position shifts and answer fade replace height animation. Reduced-motion cancels both CSS and active Web Animations; observers/animation/scroll work clean up. Ambient loops for hero/guide/badges pause offscreen. All tactile controls use -2px hover/+2px press.
- Lint/theme/build PASS (existing build warnings). Chrome at 1280×800 and 390×844 verifies full-page dark theme/no white bands, school/roster removal, five expand/collapse states and native keyboard/ARIA, comparison select/reset/native Enter, state isolation, demo focus/scroll, no overflow, loaded images/reveals, offscreen pause, reduced motion/observer fallback and bottom CTA route; no observed runtime exceptions. Desktop/mobile screenshots reviewed; artifacts: `C:/Users/Raf Bradey/AppData/Local/Temp/lasa-faq-galaxy-YX489d/` (1280/390 full-page, comparison and FAQ captures). Native press checks also confirm -2px hover/+2px press on demo, bottom CTA and Reset controls.
- Only Home UI and documentation changes; no dependency, raw colors, theme exceptions, curriculum/lesson/audio/assessment engine/SQL, commit or deployment changes. Footer links now target FAQ instead of removed community content. Preserve unrelated working-tree edits. Older notes are historical where superseded.

---

# Midnight Galaxy landing handoff — 2026-12-09 (Asia/Shanghai)

- Current Home scopes the actual Midnight Galaxy theme to hero, illustrated Zone strip and footer. Default public white/off-white bands remain intact. Hero reuses happy Pilly, floating TML holograms, nebula/aurora gradients, two irregular starfield depths, cosmic dust and orbital lines; old shield/check emblem and dotted tile are gone. No separate Landing files exist.
- Four real room WebPs come from zoneAssets.js; explicit layering is artwork z0 → Galaxy scrim z1 → text/check z2 → sheen z3. Canonical Zone names/IDs retained. Selected mint glow/check, native swipe/snap, wrapping arrows, Arrow/Home/End keys and debounced scroll selection. All action/Zone/carousel buttons reuse `.duo-button` plus local specular/sheen styling and -3px hover/+2px press.
- Motion is transform/opacity-based; header ambient loops pause offscreen. Reduced motion disables loops/entrances/tilt. Pointer rAF, observers, media listener and scroll debounce clean up. No dependency, raw color literals, audit exceptions, dancing asset or sound change. Local selection does not write account/economy/progression state.
- Lint (0 errors/warnings), theme audit (0 unreviewed literals), build PASS with existing warnings. `npm run dev` used localhost:5174 (5173 occupied). Chrome at 1280×800 and 390×844 passes loaded art/theme scope, absent shield, two readable holograms, CTA/Login/Zone/arrows physical hover/press, keyboard/wrap, native mobile swipe/snap, no overflow/vertical jump/storage writes, offscreen pause, reduced motion, observer fallback and CTA/login routes; zero observed runtime exceptions. Desktop full/mobile hero screenshots reviewed in `C:/Users/Raf Bradey/AppData/Local/Temp/lasa-midnight-VXgt7f/`.
- Public feature/cohort copy no longer promotes deprecated in-app assessments. Research/assessment notes record unscored visual exposure to DOPamine/DOBUtamine and predniSONE/prednisoLONE; no questions, rewards or assessment prompt/gate introduced. No curriculum, data service, SQL, audio corpus, commit or deployment change. Preserve unrelated working-tree changes. Older landing notes below are historical and superseded where this changes behavior.

---

# Hero Pilly / Zone cards handoff — 2026-12-09 (Asia/Shanghai)

- Current Home adds the canonical neutral Pilly at the shield emblem's lower-right rim, a five-second -6px float, four gentle golden sparkles and static ambient glow. Only Home.jsx/Home.css UI edits; existing lower bands remain intact. Shared Mascot/assets/curriculum/theme definitions are unchanged.
- Zone strip now has CHOOSE YOUR ZONE, four numbered glass-slate cards with flat badges, rounded corners, active mint border/checkmark and subtle hover lift. Names/IDs derive from PHARMACY_ZONES. CSS snap/native swipe; wrapping controls, click/native keyboard (arrows/Home/End), local selected-state live announcement, and debounced nearest-card selection after scroll. Horizontal scrolling stays inside the rail. Debounce/listeners clean up; no account/progression writes.
- Inspected full current Home, Mascot component/styles, Pilly registry and Zone definitions; requested Landing/levels.js paths are absent. Uses default semantic theme tokens, no raw color literals or dependency. Reduced-motion disables float/twinkle and transitions, with static visible art/cards. No lesson/assessment/audio/SQL/research-claim change, commit or deployment.
- Lint (0 warnings/errors), theme audit (0 unreviewed literals), build PASS with existing warnings. `npm run dev` used port 5174 (5173 occupied). Chrome at 1280×800 and 390×844 passes composition visibility/overlap, four cards/sparkles, all images, no horizontal overflow, hover/click/arrows/keyboard, no vertical jump or localStorage writes, native touch swipe/snap/active tracking and live/reloaded reduced motion; zero runtime exceptions. Screenshots visually inspected: local temp `lasa-pilly-zones-Tt3Sho/1280-hero.png` and `390-hero.png`. Preserve unrelated working-tree edits. Older notes below are historical and superseded where this targeted change differs.

---

# Flat reference landing handoff — 2026-12-09 (Asia/Shanghai)

- Current Home replaces the remaining crest/room-screen illustrations with the attached brief's flat capsule/shield hero, 36px readable Zone symbols, minimalist TML laptop, pharmacy kit/tablet and Admin browser/sparkline illustration. Keeps the exact requested band sequence, centered hero copy, restrained spacing, two-column rows, three equal gamification columns, five-column footer and language row. Existing Pilly assets are reused; all four Zone names come from PHARMACY_ZONES.
- `Home.jsx`, `Home.css`, plus scoped semantic public-neutral tokens in `themes.css`. Canonical game navy/mint/ocean/gold retained; exact white/off-white bands and gray typography. Darker mint-derived flat CTA supports white text without heavy borders/shadows. No new dependency, curriculum/assessment/database/audio change.
- Only hover lift, once-only fades and scroll-triggered progress fill. Zone controls select/announce one Zone and scroll the rail without moving the page vertically. No room screenshots, bento, drawers, parallax or interactive answer/XP preview. Training mockups are static; prior-exposure caveat updated in RESEARCH_BACKING and ASSESSMENT_DESIGN.
- Lint/theme/build pass (existing build warnings). Chrome at 1440/1024/768/390/360px verifies carousel arrows/native keyboard, no vertical jump, no overflow, image loading, desktop laptop columns, exact neutral surfaces, default-theme scope, flat controls, progress/reveals, no localStorage writes, reduced-motion/observer fallback and CTA/login routes; no runtime exceptions. Desktop/mobile screenshots inspected; final local artifacts: `C:/Users/Raf Bradey/AppData/Local/Temp/lasa-native-portal-LhKNMV/` (`1440-full.png`, `1024-full.png`, `768-full.png`, `390-full.png`, `360-full.png`). No remote production/authenticated persistence verification, commit or deployment.
- School/cohort copy accurately mentions authorized Admin assessment results and CSV export; browser badges do not advertise native apps. Progress illustration is clearly sample data. Footer avoids invented policy/social destinations. Preserve unrelated working-tree work. Older landing notes below are historical and superseded.

---

# Clean landing bands handoff — 2026-12-09 (Asia/Shanghai)

- Current `/` follows the requested simple horizontal bands: emblem hero, four-Zone carousel, two-column Pilly section, centered laptop flanked by four features, device/community rows, CTA and sitemap footer. Home.jsx/Home.css replace the portal/bento implementation. Canonical default game tokens drive navy/mint brand areas and token-derived pale/white surfaces; existing equipped themes are preserved outside Home.
- Existing assets are reused. Zone controls select the laptop map, with wrapping carousel arrows. No playable training preview, reward state, complex drawer, parallax, particles, SFX preference writes or new dependency. Only restrained hover/press and once-only fade reveals; reduced-motion and observer fallback supported.
- Lint/theme/build pass (existing build warnings). Local Chrome at 1440/1024/390/360px verifies responsive layout, desktop three-column laptop, image loading, carousel wrap/selection, no overflow, theme scope, fade visibility, reduced motion/observer fallback and existing CTA/login routing; no observed runtime exceptions. Desktop/mobile screenshots reviewed and device aspect ratios corrected. Community progress remains explicitly illustrative; mobile access is browser-based.
- CURRENT_TASK holds full details. Research/assessment notes mark prior public mini-quest exposure as historical; this version contains no interactive medication-name question. No SQL, assessment/curriculum/audio, commit or deployment change. Preserve unrelated working-tree edits. Earlier landing notes below are historical and superseded.

---

# Game-native portal handoff — 2026-12-09 (Asia/Shanghai)

- Current `/` replaces the prior edtech-style page with a default-theme world portal: native floating HUD bar, layered real Storage mini-map, all four real Zone images and preview drawer, asymmetric bento with playable TML mini-quest, Pilly/collectibles, browser-device strip, explicitly illustrative community board and quest banner/footer. CURRENT_TASK contains the extracted palette/asset inventory and detailed verification. No independent landing palette or starry-blue/globe/light-band design remains.
- Uses canonical default tokens under `data-theme="default"` locally; the equipped in-app theme is preserved. Reuses `PHARMACY_ZONES`, `zoneAssets.js`, existing portraits, emblems, avatars, memory-vial art and native AppIcon vectors. Class Zones copy is Beta-aware; there is no new ranking service or native mobile app claim.
- The mini-quest uses shipped training pairs and awards React-only preview XP, guarded against repeated same-frame claims; Next/Reset are available. It does not write real progress, economy, SRS or assessment records. The sound toggle intentionally reuses the existing SFX preference. Direct cognitive-study participants to baseline before public preview play; record prior exposure as documented in ASSESSMENT_DESIGN/RESEARCH_BACKING.
- Lint/theme/build pass (existing build warnings). Local browser checks at 1440/1024/390/360px pass for Zone hover/click/focus, mini-quest correctness/retry/Next/Reset/native keyboard, duplicate reward guard, unchanged storage during mini-quest play, all artwork, responsive layout, default-theme scope, parallax, reduced motion, observer fallback, sound control, tactile press and existing CTA/login routing. Fixed a selected-Zone reveal-class reset and guide/text overlap found during checks. Zero observed runtime exceptions; screenshots inspected (`lasa-native-portal-fjTtDM` in local temp). Remote production/authenticated persistence was not exercised.
- No SQL, curriculum, assessment engine, audio regeneration, dependency, commit or deployment changes. Preserve unrelated uncommitted work. The following older landing notes are historical and superseded.

---

# Historical landing page handoff — 2026-12-09 (Asia/Shanghai)

- Motion follow-up: user approved keeping the current palette. `Home.jsx`/`Home.css` now add native IntersectionObserver/CSS entrances, six-second floating world, particle/mascot idle motion, viewport progress fill/flame pulse, CTA/login sheen/press and a shared sliding Zone indicator. Preview cards are real keyboard/mouse buttons with an unscored highlight announcement. No animation package was installed. Reduced-motion and unavailable-observer paths show content immediately; offscreen idle motion pauses; observers/listeners are cleaned up. No teaching runner or dancing asset use changed.
- Added browser evidence at 1440/390/360px (including Cloud Nine): once-only reveals, animated pill bounds, progress fill, keyboard/card selection, responsive routing, live reduced-motion preference changes and observer fallback all pass. Separate native pointer checks verify 3px press/1px border, sheen, 1.12× icon hover and paused offscreen hero animations. Lint/theme/build pass with existing build warnings. Screenshot artifacts: local temp `lasa-landing-motion-FB7rBz`; no authenticated production check or deployment.
- Public `/` is now a scrolling gamified-edtech landing page with blue hero/footer, green CTAs, alternating light sections, existing Pilly costume showcase, inline vector world/device illustrations, selectable four-Zone strip, progress preview and footer/FAQ. The culinary examples in the reference brief were adapted to the existing LASA/TML domain under the stated working assumption. No instructional flow or curriculum scope changed.
- Changed `src/pages/Home/Home.jsx`, `Home.css`, and added named public-page palette tokens in `src/index.css`. Existing `/learn` and `/login` links, pair-library loading/fallback and reduced-motion-aware rotation remain. Other routes use their existing Navbar and equipped themes.
- Local verification: lint 0 errors/warnings; theme audit 0 unreviewed literals; build pass with existing warnings. Headless Chrome at 1440×1000, 390×844 and 360×800 (including Cloud Nine) verified image loading, no horizontal overflow, Zone selection, FAQ, login/Get started navigation, reduced motion and zero runtime exceptions; screenshots visually inspected (`lasa-landing-r55CDv` in local temp). Authenticated production behavior was not exercised.
- No SQL, audio regeneration, commit or deployment. Preserve all unrelated uncommitted thesis/assessment work below. CURRENT_TASK records the full landing result; prior regression and database status are unchanged historical context.

---

# Assessment fixed 48-hour protocol v3 handoff — 2026-12-07 (Asia/Shanghai)

This update supersedes older assessment/database/inventory claims below; the prior audit is retained as historical context. Read CURRENT_TASK and ASSESSMENT_DESIGN for the current feature protocol.

**Implemented in place:** 12-item A/B forms (8 trained from Zones 1–2 / 4 held-out; visual+lowercase 5, partner 4, audio 3; ordered tiers 4/5/3); ungraded warm-up; baseline-form repeat at 48-hour retention; atomic live assignment; configurable recommended/required baseline mode, 12-Stage Post threshold and fixed 48-hour Post-to-retention eligibility; calm runner, per-item telemetry and subscale summary; Admin SVG charts, 58-pair confusion matrix, searchable drawer, settings and exports; version-3 local-only cohort (20 learners / 16 paired / 10 retention / 4 in-progress). Existing v1 files and uncommitted changes were preserved. Canonical IDs and corpus were not regenerated.

**Database action still required, remote state unverified:** manually run `supabase/migrations/10_phase7_profile_registration_fields.sql`, then `supabase/migrations/20261207_assessments_and_admin_analytics.sql` in Supabase SQL Editor (after already applied 01–09). There are eleven migration files plus the legacy aggregate. Assessment migration adds `assign_assessment_form()` with a singleton row lock for cohort-wide alternation and extends versioned telemetry/settings/RLS idempotently, enforcing retention_delay_days = 2 and one attempt per learner/wave/protocol. Missing assignment RPC gives a migration instruction rather than a non-atomic approximation. Missing cloud attempt/settings resources use local fallback with an explicit sync warning. No remote migration or production write was attempted.

**Source/thesis limits:** the manuscript's approved description remains 25 items / Google Forms / 15–20 minutes with a different follow-up schedule; this task requests a 12-item in-app protocol revision. ASSESSMENT_DESIGN records that discrepancy and the required manuscript alignment. Four held-out items cannot prove unbiased generalization. Retention repeats the baseline A/B form and is repeat-exposure short-term measurement. Form C and countdown paths were removed. Source-audited held-out spellings use the January 2023 FDA/ISMP publication; no pharmacology questions. Runtime custom-deck overlap blocks startup, but prior exposure cannot be undone. Exact duration and form equivalence require human/pilot review. PSSUQ remains external; exploratory metrics do not establish causal effects.

**Current checks:** lint 0 errors/warnings; theme 216 documented exceptions / 0 unreviewed literals; cognitive audit; audio 400 clips / 0 orphans (Jenny/Eric/Matilda/Brian); build PASS (existing chunk/import warnings). New `testAssessmentEngine.js` PASS. Browser `verifyAssessmentBrowser.js` PASS at 1280×800 and 390×844, including both Pre/Post/Retention form sequences and the locked 48-hour setting, warm-up/draft recovery, wrong-neutral response, empty/100%-baseline edge cases, correct scoring/subscales, milliseconds/focus, beforeunload, unchanged economy, Admin settings, sample toggling/purge, actual CSV/JSON downloads, no Supabase writes and no runtime exceptions. Screenshots were visually inspected. The script creates a disposable Chrome profile under the system temp directory and preserves screenshots/downloads there; it does not modify personal Chrome data.

**Full rerun: 16 PASS / 13 FAIL**, across 29 `scripts/test*.js` including the assessment regression. Existing passing scripts remain the 15 listed in the historical audit. Existing failing scripts were not modified. Current first failures (later assertions remain unverified):

| Script | First failure on this rerun |
| --- | --- |
| testNpcViewportFit | line 34: dual-stage/scene-footer markup expected at entry |
| testPhase410 | line 73: “Sign-off complete!” copy |
| testPhase411 | line 32: “Hearts Remaining” markup/copy |
| testPhase413 | line 50: PRE-MASTERY SIGN-OFF vs FINAL CHECK |
| testPhase415 | line 21: old role-specific progression titles |
| testPhase416 | line 35: nonexistent desktopCoords/mobileCoords |
| testPhase417 | line 51: ALAZ text expectation |
| testPhase419 | line 74: Alex Sign-Off vs Final Check |
| testPhase420 | line 88: old matching timer expectation, 0 vs 1 |
| testPhase421 | line 110: rendered count 26 vs 25 |
| testPhase45 | line 14: stage/question count 7 vs 5 |
| testPhase48 | line 75: fourth visible star slot |
| testPhase49 | line 102: entry radios 0 vs 4 |

Cleanup: legacy sample keys/unused CSS/helpers, Form C, timer and unreliable mixed-wave/inferential cards were removed. Real histories migrate to versioned keys and remain preserved; the dormant old settings table is imported/revoked rather than deleted.

No commit, push, deployment, audio regeneration or SQL execution. Preserve all pre-existing archives and edits. Remaining release work: owner SQL application, authenticated live RPC/RLS/concurrency verification, expert answer-key review/pilot calibration, and separately repairing the 13 legacy regressions without weakening behavior/security coverage.

---

# Historical repository audit

# LASA-Quest — Agent Handoff

Verified **2026-12-05 (Asia/Shanghai)** in `D:/3/duoclonego`, branch `master`, HEAD `43a14ae`, plus the uncommitted audit fixes below. This is a repository/local-browser audit, not a production deployment or authenticated database certification.

Read [AGENTS.md](../../AGENTS.md), [CURRENT_TASK.md](./CURRENT_TASK.md), and [RESEARCH_BACKING.md](./RESEARCH_BACKING.md) first. Historical phase prompts and old execution logs are not current acceptance evidence.

## Handoff status

**[DONE] Documentation and local audit; [PENDING] release certification.** Lint, theme, cognitive-load, audio inventory and build checks pass. The complete existing regression inventory has **15 passing / 13 failing scripts**, detailed below. Do not describe the entire test suite as green. Migrations `01–09` are **owner-confirmed applied in Supabase (2026-12-05)**; automated local verification against live authenticated Supabase/Vercel remains pending.

### Git and environment

- Initial working tree: only untracked `archive/audio/`; no tracked edits. All **802 tracked files** exist.
- Current audit modifies the five context documents plus `termPrimerService.js`, `auditStageCognitiveLoad.js`, `npcCases.js`, and audio comments in `audioService.js` / `AudioPronounceButton.jsx`. No SQL or dependency changes.
- `archive/audio/` is still untracked: **702 files, 6,126,521 bytes**. Preserve it; it is not included in a fresh clone. Do not stage, delete or relocate it without a deliberate archive decision.
- Recent commits (newest first):

| Commit | Subject |
| --- | --- |
| 43a14ae | research-backed lesson overhaul, four-voice US audio, spoken Tall Man highlight |
| d4d1761 | deployed reward problem fix |
| eafd705 | shop docking, pair previews, zone guides |
| 14ef16d | Profile v3 and dancing loading screens |
| 298d1db | Profile and dancing loading |
| f5d7d8b | Profile update |
| f01481d | BETA |
| 13ccaa9 | Google OAuth |
| 00f0a34 | Google OAuth |
| 055e062 | Google Search Console verification |

- Node **22.13.0**; installed Vite reports **8.0.16**. Package ranges include React 19, Vite 8, React Router 8 and Supabase JS 2. `package.json` has no `test` script; invoke `scripts/test*.js` explicitly.
- `.env`, `.env.example`, `.env.production` are tracked; `.env.local` is ignored. Tracked Supabase URL/anon key are public client configuration, not service-role credentials. Never print or commit provider secrets.
- Local development/production files contain Supabase URL/anon key, but **no active `VITE_ENABLE_LIVE_SUPABASE=true`** was found in these files or the audit process. Local browser tests therefore used demo storage. Vercel can override build variables independently; its current settings were not inspected or changed.
- Local `.env.local` sets Beta true; `.env.production` sets it false. Beta gates Class Zones. Production defaults false. Never infer deployed flags from local files alone.

## Verified feature inventory

All paths below are real; illustrative flat paths such as `src/pages/Profile.jsx`, `src/pages/Lesson.jsx`, `src/pages/PharmacyMap.css`, and `progressService.js` are absent.

| Area | Actual files | Verified state |
| --- | --- | --- |
| Profile | `src/pages/Profile/Profile.jsx`, `.css` | [DONE] One card, desktop Day Streak/Stars, XP bar, separate actions, Pilly/Frame/Avatar pods with horizontal tracks and steppers. Mobile Stats & Wardrobe is collapsed by default and repeatedly toggles both ways. Tooltips use a portal; avatar equips notify app state. Sign Out is conditional on live cloud mode; absent in local demo. |
| Pair library | `src/pages/Profile/MasteredPairsModal.jsx`, `.css` | [DONE] VIEW ALL PAIRS opens 50 entries, filters/search and expandable details. Browser sampled row heights were 56px. |
| Shop | `src/pages/Shop/Shop.jsx`, `.css` | [DONE] IntersectionObserver drives `.is-stuck`. Desktop top is .75rem with measured right HUD clearance; mobile top is HUD height + .35rem. No duplicate filter-wallet pill. Tabs scroll horizontally. |
| Cloud Nine | `src/styles/themes.css`, `src/components/PharmacyMap/PharmacyMap.css`, `src/index.css` | [DONE] Theme key is `cloud_nine`. Daylight slate surfaces and slate shadow tokens; completed node fill uses `--map-completed-fill` / dark `--ui-platinum`, with a white check. Browser Profile/Shop/map/primer/feedback inspected under this theme. This is not an exhaustive WCAG contrast certification. |
| Stage launch | `src/components/PharmacyMap/NodePreviewPopover.jsx`, `src/services/pairPreviewService.js`, `src/pages/Learn/Learn.jsx` | [DONE] Per-route Pair Preview switch, default ON, persisted with storage protection and carried via `pairPreview=0/1`. Map circles open stage preview; objective launches use the same lesson routes. |
| Zone help | `src/components/UnitDescriptionModal/`, `src/components/GuidebookModal/` | [DONE] Zone Overview/Drug Pairs/Safety Habits tabs, and Field Guide Tall Man Tips/Drug Pairs/Safety Habits, mentor, audio, capitals toggle and replay guide/trial. Actual unit pools are 13/12/13/12. |
| Map chrome | `src/pages/Learn/Learn.jsx`, `.css`, `src/components/PharmacyMap/` | [DONE] Desktop upper-left selector/Class Code, bottom-left tools, objective dock; mobile bottom selector/drop-up and hamburger study tools. Core four zones retain nine stops each (six stage/mastery nodes + three checkpoints). |
| Class Zones | `src/services/classZoneService.js`, `src/pages/Learn/ClassZoneView.jsx`, `src/pages/Admin/` | [DONE, Beta] Frozen revisions, six-character codes, Base64URL payload/JSON sharing, isometric stage map and isolated code/revision progress. A bare code is device-local lookup, not a cloud directory. Sharing across devices requires payload or JSON. Class storage is browser-wide, not account-scoped or cloud-synced. |
| Lesson engine | `src/pages/Lesson/LessonSession.jsx`, `.css`, `src/services/lessonEngine.js`, `termPrimerService.js` | [DONE] Sample-aware micro-cycles and mixed check; mastery is an unassisted full-zone queue. See exact semantics below. |
| Primer | `src/components/NewTermBriefing/NewTermBriefing.jsx`, `.css` | [DONE] At most two pairs per cycle, one pair/card, sequential spoken A/B highlighting, category vectors, warmup, skip/exit. No `PairPreviewPrimer.jsx`. |
| Error comparison | `src/components/FeedbackDrawer/FeedbackDrawer.jsx`, `.css`, `src/utils/orthographicDiff.js` | [DONE] Wrong/correct comparison uses `data-testid="diff-lock-comparison"`, compact source link and enabled Continue. Base-dataset metadata lookup is a limitation for custom edits. |
| NPC documents | `src/data/npcCases.js`, `src/services/npcService.js`, `src/components/PharmacyMap/NpcEncounterModal.jsx` | [DONE] 24 structured cases, 12 checkpoints, inspect → decide with hidden choices until Done Reading, Inspect Item toggle. Regression 4.12 passes after one 122-character scenario was shortened. |
| Dance | `src/components/DancingPillySprite/`, `src/components/StageLoadingScreen.jsx`, `src/components/LessonCompletion/LessonCompletion.jsx` | [DONE] Four 256×256 RGBA PNG frames in `public/assets/pilly/dance/`. Only loading/victory callers import the dancing component. Calm static Pilly appears in teaching. |
| Category cues | `src/components/DrugCategoryCue/`, `src/utils/drugCategoryCue.js` | [DONE] Inline vector category cues resolve for all 50 pairs. `public/assets/cues/` does not exist and is not needed by current imports. |
| Diamond rewards | `src/components/DiamondFlyBurst/`, `src/utils/diamondFly.js`, `audioService.js` | [DONE] Global component in App, HUD targeting, queued map rewards, launch/hit synthesized SFX, reduced-motion behavior. Hooked from completion/NPC return/Quests/HUD claims; celebration regression passes. |
| Background music | Expected `src/services/bgmService.js` | [PENDING / absent] No service, music asset integration, HUD BGM toggle or auto-ducking. Existing SFX mute is not a music toggle. Do not create this simply because old handoff listed it as next. |

### Stage semantics to preserve

- Core: 50 pairs, four zones, 24 stages including four mastery stages. Unit pools are not sampled runs.
- `prepareSessionLesson()` samples per activity. Matching can expand the run's unique pair count beyond ordinary single-question sampling.
- The runtime currently requests preview records with `includeKnown: true`; seen pairs/replays can still show previews when ON. `getNewTermsForLesson()` still supports filtering, but do not claim the runner always suppresses seen terms.
- The planner retains sampled items and may add unused same-stage items to the mixed check when it has fewer than two. Multi-pair matching terms without standalone questions get consecutive two-card preview batches before the board.
- **Audit fix:** the previous capstone `slice(0, chunkSize)` silently omitted further cards. All batches now run at the same question index. Strengthened audit checks preview coverage before first use and actual runtime mastery coverage, plus a deterministic five-pair matching-only fixture. A supplemental 400 sampled-run check found **0** missing previews after the fix (80 before).
- First-cycle warmup is zero penalty. Seen state is saved only on completion/skip, not mount or Exit.
- Unit Mastery has 13/12/13/12 questions, one per pair, no previews. Regular stages pin one voice; mastery and practice clear that pin.
- Internal flawless rating remains 4 and totals remain 24 stars/zone, 96 overall. Map/completion show three Platinum stars. **Remaining copy inconsistency:** sidebar stage rows still expose internal `4★`.
- Matching uses neutral editable links before CHECK, grades once and permits Continue even on error. It does not retry-lock a failed board. Other incorrect core questions may requeue. Safe Trial avoids heart/SRS/progress/analytics mutations. Class progress avoids core stars/completions; class Heart rules remain shared.
- Class previews use frozen names, but do not implement `class:<code>:<pairId>` seen-term persistence. Do not label that planned Phase 6C detail complete.

## Audio and asset status

**[DONE] Static inventory:** `public/audio/lasa/{bella,eric,matilda,brian}/` contains exactly **400 MP3s, 1,909,080 bytes (1.82 MiB), zero orphans**. Metadata: `src/data/audioVoices.json`, `audioMapping.json`, `audioManifest.json`. Provider/model metadata: ElevenLabs / `eleven_turbo_v2`, `mp3_22050_32`, Bella default.

- Twenty regular stages distribute five stages per voice by global regular-stage index; not a Bella reset per zone.
- `AudioPronounceButton` uses static recordings only (`fallback: false`) and hides without a mapping. General `playMedicationAudio()` can use Web Speech when a caller permits it. Custom audio-mode availability has its own static/TTS check.
- `collectStageAudioUrls()` and timeout/cancellation-aware preload are wired to StageLoadingScreen. Mixed-voice preload is not a guarantee that every voice variant is cached; the cache is bounded (64).
- Primer signals at most one drug at a time from audio start/end callbacks. A local Bella clip returned HTTP 200/audio-mpeg and decoded successfully (1.068s); the inventory validator does not clinically certify pronunciation. Full 400-clip listening/decoding was not completed.
- **[PENDING] Human pronunciation review:** the manifest's `verified: YES` is dataset/generated metadata, not proof of expert listening. No current provider quota/credit balance was verified.
- **Azure:** key present only in ignored local config, region `eastasia`; authenticated voices-list request returned **HTTP 401** on this audit. Synthesis was not attempted after rejection. Current bundled audio does not depend on Azure availability.
- ElevenLabs key is present in ignored local config; no paid generation or account modification was performed. Provider secrets were not printed.
- `scripts/generateLasaAudio.js` is the legacy Azure generator. **Do not run it casually:** it can overwrite active mappings/corpus with the legacy layout. `generateElevenLabsAudio.js` is the newer generator; review options and back up before regeneration.
- Untracked archives: Azure folder has 100 MP3s + two JSON files; multilingual-v2 has 400 MP3s; non-US has 200 MP3s. None is required at runtime.
- Pilly costume directory is `src/assets/pilly/costumes/`: four costume PNGs; default pose comes from `src/assets/pilly/`. Assets are resolved by registries in `src/config/`. All four desktop room WebPs are 1800×1040; their four mobile counterparts are 900×1600 (9:16).

## Database dependency audit

### Remote Supabase Migration Status (`01–09` Applied; `10` Pending Manual Owner Execution)

- **Owner-confirmed applied (2026-12-05):** The project owner confirmed migrations `supabase/migrations/01`–`09` (including `08_phase6_seen_lasa_terms.sql` and `09_phase6_npc_checkpoint_rewards.sql`) have been executed in the Supabase SQL Editor.
- **Pending manual migration (`10`):** `supabase/migrations/10_phase7_profile_registration_fields.sql` was added in Phase 2 (`2026-12-07`) and is **NOT yet applied remotely** — owner must paste and run it in Supabase SQL Editor.
- **Automated probe limitation (recorded for accuracy):** Read-only local anon probes returned HTTP 200 on Auth settings (Google provider enabled) and HTTP 401 (`42501`) on PostgREST schema/profile inspection because no authenticated DB session was available locally. Never replay legacy `src/data/supabase_schema.sql` or run `02` after `09` on an established database.

| Order / exact path | Repository definition and consumers | Effect if missing; status |
| --- | --- | --- |
| Fresh database only: `src/data/supabase_schema.sql` | Profiles, level_attempts, reward_transactions; provisioning/update triggers; power-up RPCs; historical extensions through 06. | Core cloud storage/purchases fail if absent. **Do not replay on an established database**: this legacy aggregate contains permissive grants and older function bodies. |
| `supabase/migrations/01_phase1_mastery_quests.sql` | role/is_active; stars, bounties, claims, NPC/storyboard completion, daily activity, theme/avatar state; reward ledger/RLS; claim_quest_reward. Used by user/account/auth/shop services. | Core profile/reward functions depend on it; **owner-confirmed applied**. |
| `supabase/migrations/02_phase3_npc_completion.sql` | Earlier claim_quest_reward with base NPC IDs and assistance counters. | Superseded by 09; do not run 02 after 09. **Owner-confirmed applied (superseded by 09)**. |
| `supabase/migrations/03_phase4_customizations_analytics.sql` | owned_avatars, owned_emblems, equipped_emblem, performance_stats; purchase_cosmetic_item. | Cosmetics/analytics require fields; RPC body superseded by 06. **Owner-confirmed applied**. |
| `supabase/migrations/04_adviser_onboarding_narrative.sql` | has_completed_onboarding, seen_narrative_beats. | Cross-device guide/narrative state degrades to compatibility/local cache. **Owner-confirmed applied**. |
| `supabase/migrations/05_contextual_guides_ux.sql` | seen_guides. | Guide state falls back locally. **Owner-confirmed applied**. |
| `supabase/migrations/06_phase415_leveling_cosmetics.sql` | Costume/frame ownership/equip columns; latest purchase_cosmetic_item catalog and XP gates. | Costume/frame purchases/equips cannot fully persist without it. **Owner-confirmed applied**. |
| `supabase/migrations/07_phase5c_admin_accounts.sql` | is_admin, profile_access_unchanged, admin_update_account; restrictive profile RLS and grants. | Essential live role/status protections and Accounts operations; frontend reports missing RPC. **Owner-confirmed applied**. |
| `supabase/migrations/08_phase6_seen_lasa_terms.sql` | profiles.seen_lasa_pairs JSONB. | Seen-term cloud sync drops this missing field and retains local state. **Owner-confirmed applied**. |
| `supabase/migrations/09_phase6_npc_checkpoint_rewards.sql` | Latest claim_quest_reward accepting base NPCs plus all _a/_b/_c checkpoints. | Legacy/missing NPC RPC falls back to non-atomic client writes; **owner-confirmed applied**. |
| `supabase/migrations/10_phase7_profile_registration_fields.sql` | Adds nullable `first_name`, `last_name`, `birthday` (`DATE`), `earned_diamonds` (`INTEGER`), backfills `earned_diamonds`, and updates `handle_new_user()`. | Signup falls back to `user_metadata`; `updateCompatibleProfile` strips missing `42703`/`PGRST204` columns to `localStorage`; **PENDING manual execution in Supabase SQL Editor**. |

There are **ten migration files plus the legacy aggregate**.

Service cross-check: direct cloud tables are `profiles`, `level_attempts`, `reward_transactions`. Direct RPCs are `claim_quest_reward`, `purchase_cosmetic_item`, `admin_update_account`, and dynamically selected `buy_heart_refill` / `buy_streak_freeze`. All have repository SQL definitions. NPC operations delegate to userService; no `progressService.js` exists. CMS overrides, class manifests/results and Pair Preview preferences are local storage, not missing Supabase tables.

**Security work still pending:** baseline power-up SECURITY DEFINER functions accept client `cost` without a canonical-price/negative-value check. Profiles permit owner currency/progress writes; reward RPC accepts client reward amounts within bounds rather than validating every reward against a server catalog. The NPC fallback is non-atomic and its ledger write is best effort. These are repository findings, not proof of live exploitation or live function versions. Review in a separate migration-backed hardening task; no security SQL was changed during this audit.

## Automated checks — exact status

All commands run on this workspace. No `npm test` target exists.

| Check | Result |
| --- | --- |
| `npm run lint` | PASS, exit 0; 0 errors/warnings |
| `node scripts/auditThemeSurfaces.js` | PASS, 232 documented exact exceptions, 0 unreviewed literals |
| `node scripts/auditStageCognitiveLoad.js` | PASS, 20 regular stages, four runtime mastery queues, 50 pairs, four sprites; includes matching-only preview coverage guard |
| `node scripts/validateLasaAudio.js` | PASS, 400/400 assets, 0 orphans |
| `npm run build` | PASS, 2093 modules; existing >500k chunk and mixed static/dynamic import warnings remain |
| Existing 28 regression scripts | **15 PASS / 13 FAIL**. Initial run was 14/14; shortening one NPC line makes testPhase412 pass. |

Passing scripts (all under `scripts/`, invoked with `node`): `testCelebrationEffects.js`, `testClassStageAudio.js`, `testClassZoneMap.js`, `testEncounterThemes.js`, `testPhase1.js`, `testPhase2.js`, `testPhase3.js`, `testPhase4.js`, `testPhase412.js`, `testPhase414.js`, `testPhase418.js`, `testPhase46.js`, `testPhase5B.js`, `testPhase5C.js`, `testPhase6A.js`.

The following are **actual failing executions**, not waived passes. Reasons below describe only the first failing assertion; later assertions remain unverified. Most target superseded UI/copy; modernize fixtures and assert current behavior without weakening gameplay/security tests.

| Failing script | First observed failure |
| --- | --- |
| testNpcViewportFit.js | Old decision fixture expects dual stage/scene footer immediately; current decision defaults to evidence inspection. |
| testPhase410.js | Expects “Sign-off complete!” rather than current Final Check wording. |
| testPhase411.js | Expects removed pharmacy-mastery-pill markup; also contains removed quest-chip expectations. |
| testPhase413.js | Expects PRE-MASTERY SIGN-OFF rather than FINAL CHECK (and old star denominator later). |
| testPhase415.js | Expects old Pharmacy Intern/Junior Dispenser/etc. level titles rather than role-neutral titles. |
| testPhase416.js | Reads nonexistent hotspot.desktopCoords/mobileCoords; current data uses position/mobilePosition. |
| testPhase417.js | Expects old completion checkpoint/sign-off heading text. |
| testPhase419.js | Expects “Complete Alex’s Sign-Off first” rather than Final Check. |
| testPhase420.js | Expects mismatch reset timer; current matching deliberately keeps neutral editable selections until CHECK. |
| testPhase421.js | Expects removed drawer-claim-pop marker. |
| testPhase45.js | Expects BRIEFING in PharmacyMap; toolbar now belongs to Learn/mobile drawer. |
| testPhase48.js | Expects four visible star slots and “4 / 4 Stars”; current completion caps display at three. |
| testPhase49.js | Expects four radios at decision entry; evidence-first inspection intentionally hides them. |

## Local browser evidence

Used headless Chrome with a separate local demo fixture; no live account changes. Temporary server/browser were stopped and the disposable browser profile was removed.

- **1280×800:** Profile identity + two stats + pods render without page overflow; sampled library rows are 56px. Shop stuck filter starts at y=12 beside the HUD, with ~448px reserved right clearance in the fixture.
- **390×844:** Profile starts collapsed (drawer height 0), pair-library button y≈427; repeated toggle sequence true → false → true works. Avatar selection updates Equipped/notice. Stars tooltip fits x=35..355. Shop filter y≈61.6 below 56px header, no duplicate wallet or horizontal page overflow.
- Desktop Zone Info and Field Guide render expected tabs; Stage 1 popover shows Pair Preview ON and starts the real lesson.
- Primer fits **1280×800**, **390×844**, **360×740**; 390px footer bottom≈703, 360px footer bottom≈645. One spoken drug signaled at a time; no dancing mascot in preview.
- Wrong-answer drawer shows both drug spellings and an enabled Continue with no horizontal overflow at 390px.
- No runtime exceptions in those completed viewport flows. A complete mastery playthrough, every theme, every NPC viewport, all 400 pronunciation clips, authenticated cloud writes, account sign-in/out and deployed production were **not** fully exercised.

## Prioritized next actions

1. **Smoke-test deployed production (`lasaquest.vercel.app`):** migrations `01–09` are owner-confirmed applied; smoke-test authenticated sign-in, NPC checkpoint atomic rewards, seen-term cloud sync, and Vercel env/Beta flags on live production when convenient.
2. **Restore the full regression baseline:** update the 13 obsolete fixtures/assertions above to current inspect/decide, three-star, toolbar and neutral-matching behavior; investigate any subsequent failures. Keep coverage for isolation, rewards, access control and Continue after errors.
3. **Harden server authority:** canonical power-up costs/reward validation, profile currency-write boundaries, and atomic NPC reward path; use a reviewed migration and migration warning protocol.
4. **Audio handoff:** have a knowledgeable reviewer spot-check medication pronunciations; fix Azure credentials only if legacy generation is needed; decide how to preserve the 702 untracked archive files. Rotate temporary provider credentials through their dashboards when appropriate, without embedding them in code.
5. **Finish known consistency gaps:** sidebar four-star display, base-only Diff-Lock metadata, browser-wide class account isolation and class seen-term tracking. Validate intended behavior before changing namespaces.
6. **Thesis sync:** use corrected bibliography and qualified claims from RESEARCH_BACKING. No claim of measured cognitive-load reduction or clinical efficacy is established by source audits.
7. **Commit/deploy only when requested.** HEAD 43a14ae already contains the previous audio/engine work; only this audit's changes and the pre-existing archive are outstanding. BGM remains optional unimplemented work, not an automatic next phase.
