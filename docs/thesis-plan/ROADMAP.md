# LASA-Quest — Thesis Audit & Implementation Roadmap

**Sources of Truth:**
- Thesis Proposal: `docs/thesis-plan/proposal.md` (extracted from `CNS-PROPOSAL-THESIS-DOCUMENT (4).pdf`, 101 pages)
- Actual Codebase: `src/`, `public/`, `scripts/`, `package.json`

**Scope Note:** Deployment (Vercel/production hosting) is intentionally deferred and not prioritized in this roadmap.

---

## 1. Proposal Extraction & Codebase Gap Analysis

Every required user role, subsystem, feature, and workflow from Chapters 1 and 3 (specifically Scope & Delimitation pp. 14–16, Process Flow pp. 61–69, Performance/Economy Matrix Table 3.1 p. 70, Use Case Architecture Figures 3.3–3.4 & Table 3.2 pp. 71–81, and Software Specifications pp. 81–82) has been audited against the actual codebase.

### Legend
- **Working:** Implemented and matches the proposal's core behavior.
- **Partially Implemented:** Exists in code, but diverges from proposal rules, misses required sub-features, or relies on temporary/local-only workarounds.
- **Missing:** Not implemented in the current codebase.

---

### 1.1 User Roles & Authentication

| Requirement (Proposal Ref) | Status | Codebase Evidence & Gap Notes |
|---|---|---|
| **Student Role:** Register Accounts, Log In, Log Out (pp. 61–62, 72, 77) | **Partially Implemented** | `Login.jsx`, `AuthContext.jsx`, `authService.js` exist, but `supabaseClient.js` defaults to `IS_DEMO_MODE = true`, `ProtectedRoute.jsx` is a 5-line pass-through (`return <Outlet />`), and `authService.js` silently falls back to a fake demo session instead of enforcing authentication. |
| **Administrator Role:** RBAC, Manage Accounts (create, edit, deactivate, reset credentials, assign roles) (Fig. 3.4, pp. 75–77) | **Missing** | No `role` column in `profiles`, no `AdminRoute`, no `/admin` views, and no account management service/UI. |
| **Session Persistence & Cloud Sync via Supabase PostgreSQL** (pp. 81–82) | **Partially Implemented** | `supabase_schema.sql` only defines `profiles` and `level_attempts`. Frontend state fields (`level_stars`, `level_bounties_claimed`, `claimed_quests`, `completed_storyboards`, `owned_themes`, `equipped_theme`) are missing from SQL and silently fall back to `localStorage`. |

---

### 1.2 Curriculum Structure, Learning Map & Progression

| Requirement (Proposal Ref) | Status | Codebase Evidence & Gap Notes |
|---|---|---|
| **4 Curriculum Units / 24 Sequential Levels** (pp. 14–15, 63–64) | **Working** | `src/data/levels/` has 4 units (`unit_001`–`unit_004`), each with 5 normal levels + 1 `unit_mastery` level = 24 total levels backed by 50 verified ISMP/WHO LASA pairs (`lasaData.json`) and 100 MP3 audio files (`public/audio/lasa/`). |
| **2D Interactive Pharmacy-Themed Progression Map** — 4 zones: **Storage**, **Shelving**, **Prescription Counter**, **Counseling Booth** with pharmacy backgrounds, level nodes, quest markers, and NPC pins (pp. 14–15, 63–65, 72, 78) | **Missing** | `Learn.jsx` renders a vertical Duolingo-style list of unit banners (`SECTION 1 • UNIT 1`, etc.) and circular buttons. No 2D pharmacy zone map, no zone theming/backgrounds, no quest markers, and no map-placed NPC pins. |
| **Sequential Level Unlocking** (each level requires preceding level cleared; completed levels replayable) (pp. 15, 64, 73, 78) | **Working** | Implemented in `lessonService.js` (`isLevelUnlocked`) and `Learn.jsx`. Note: `Learn.jsx` line 422 still has stale hardcoded copy `"Complete Levels 1, 2, and 3 to unlock Unit Mastery"` despite 5 normal levels per unit. |
| **Mastery-Gated Unit Unlocking** — succeeding unit locked until learner earns **4-star Platinum (0 errors) in all 6 levels (24/24 stars)** of the preceding unit (pp. 15, 62, 64–65, 73, 78) | **Missing** | `lessonService.js` (lines 71–76) and `Learn.jsx` (lines 136–142) only check whether `prevMastery.id` is in `completed_lessons` (even 0-star completion unlocks the next unit). Star counts are NOT checked for unit unlocking. |
| **Criterion-Referenced Error-Count Star & Economy Matrix** (Table 3.1 p. 70: 0 err = 4★ Plat / 65💎, 1 err = 3★ / 50💎, 2 err = 2★ / 30💎, 3 err = 1★ / 15💎, 4+ err = 0★ / 0💎, delta bounties) | **Working** | `userService.js` (`calculateLevelStarsAndBounty`, `STAR_BOUNTIES`) and `LessonCompletion.jsx` implement the exact Table 3.1 thresholds and delta-bounty logic. Minor UI alignment: Platinum currently renders 3 cyan stars + `"100%"` badge rather than explicitly showing 4 stars / `X/24` unit star progress. |
| **Heart / Stamina Deduction & Zero-Heart Gate** (5 starting hearts; incorrect answer deducts 1 heart; `hearts <= 0` blocks curriculum stages and routes to Practice Hub) (pp. 62–63, 72) | **Working** | Implemented in `LessonSession.jsx`, `userService.js` (`deductHeart`, `restoreHeart`), `OutOfHeartsModal.jsx`, and `Practice.jsx`. |

---

### 1.3 Challenge Modes & Feedback Loop

| Requirement (Proposal Ref) | Status | Codebase Evidence & Gap Notes |
|---|---|---|
| **Look-Alike Visual Matching / Look-Alike Spotter** (pp. 14, 58, 73, 79) | **Working** | Implemented via `MultipleChoiceQuestion.jsx` across all 4 unit JSONs. |
| **Sound-Alike Acoustic Discrimination / Sound-Alike Detector** (pp. 14, 58–59, 73, 79) | **Working** | Implemented via `SoundAlikeQuestion.jsx` + `AudioPronounceButton.jsx` + 100 MP3s (`public/audio/lasa/`) + Web Speech API fallback. |
| **Tall Man Lettering Selection & Rescue** (MCQ + constructed-response text input) (pp. 14, 59, 73, 79) | **Working** | Implemented via `TallManQuestion.jsx` (guided fill-in + unassisted mastery) and `MultipleChoiceQuestion.jsx` (`tall_man_mcq`), with case-sensitive grading in `lessonEngine.js`. |
| **Paired Association Retrieval** (pp. 14) | **Working** | Implemented via `MatchingQuestion.jsx` (tap-to-match pairs). |
| **Dispensing Defense Drill** (simulated clinical prescription order verification against look-alike substitutions) (pp. 7, 59, 68, 73, 79, 81) | **Missing** | No dedicated `DispensingDefenseQuestion` component or question type in `QuestionRenderer.jsx` / `lessonEngine.js`. Only loosely resembled by static `/storyboard` checkpoints. |
| **LASA Survival Mode** (timed endurance drill) (pp. 7, 59 — *contradicted by pp. 14, 72–81*) | **Missing** | Not implemented. Flagged in Section 2 (Document Anomaly #1) for resolution before building. |
| **Immediate Corrective Feedback + Tall Man Highlighting + Mistake Queue Recording** (pp. 7, 62–63) | **Working** | Implemented via `FeedbackDrawer.jsx`, `TallManText.jsx`, `LessonSession.jsx` (re-queues missed items), and `practiceService.js` (`recordQuestionOutcome`). |

---

### 1.4 Persistent HUD & Quest Management System

| Requirement (Proposal Ref) | Status | Codebase Evidence & Gap Notes |
|---|---|---|
| **Persistent Heads-Up Display (HUD)** — displays profile, remaining hearts, accumulated diamonds, and **active quests** (desktop persistent panel; compact/collapsible on mobile) (pp. 15, 65, 72, 78) | **Partially Implemented** | `RightInfoBar.jsx` is only rendered inside `Learn.jsx` (not persistent across hubs), omits active quests completely (shows a "Clinical Storyboards" promo card instead), and mobile header in `AppLayout.jsx` omits diamonds and active quests. |
| **Progression Quests** (tied to map stages/units/NPCs, checkmarks, diamond rewards) (pp. 15, 66, 78) | **Missing** | `Quests.jsx` has no progression quests. |
| **Optional Daily & Milestone Quests** (recurring daily challenges + milestone tasks) (pp. 15, 66, 78) | **Partially Implemented** | `Quests.jsx` has 3 daily quests, **but they have a logic bug**: they read lifetime totals (`completed_lessons.length > 0`, `xp >= 30`, `practice_sessions_completed > 0`) instead of today's activity, so after day 1 they auto-complete every day without playing. |
| **Global One-Time Quests / Achievements** (e.g., assist 3 NPCs, earn 20 stars, 4-star Platinum in 5 levels; claimable diamond rewards with one-time claim ledger) (pp. 15, 66, 78, 82) | **Partially Implemented** | `badgeService.js` computes 10 read-only badges with 0 diamond rewards and no claim mechanism. No global one-time diamond quests (stars, Platinum count, NPC assists) and no DB reward transaction ledger. |

---

### 1.5 Contextual Non-Player Character (NPC) Interactions

| Requirement (Proposal Ref) | Status | Codebase Evidence & Gap Notes |
|---|---|---|
| **Map-Placed NPC Encounters** across 4 categories: **Patient** (Sound-Alike), **Fellow Pharmacist** (Dispensing Defense), **Pharmacy Assistant** (Look-Alike), **Nurse** (Tall Man Rescue) (pp. 15, 67–69, 73, 79) | **Missing** | Codebase has a standalone `/storyboard` route (`Storyboard.jsx`, `StoryboardPlayer.jsx`, `storyboards.json`) with 5 static linear stories, not map-placed NPCs tied to the 4 zones/categories. |
| **5-Part NPC Flow + Randomized Case-Question Bank + Shuffled Choices + One-Time Diamond Reward + Quest Integration** (pp. 67–69, 82) | **Missing** | `StoryboardPlayer.jsx` has fixed panels/options, no randomized question bank per NPC, no choice shuffling, and no quest/map integration. |

---

### 1.6 Practice Hub, Item Shop, & Profile Analytics

| Requirement (Proposal Ref) | Status | Codebase Evidence & Gap Notes |
|---|---|---|
| **Practice Hub:** Track Review Statistics, Start Remediation (+1 heart), Daily Spaced Review (24h SRS), Targeted Mistakes Review, Quick Practice, Sound-Alike Audio Practice (pp. 63, 73–74, 79–80) | **Working** | All 4 practice modes, remediation banner, +1 heart recovery, SRS scheduling (`userService.js`), and review stats are working in `Practice.jsx` and `practiceService.js`. |
| **Confusable Medication Pairs Reference (Searchable)** (pp. 74, 80) | **Partially Implemented** | `Practice.jsx` renders all 50 pairs with Level 1/2/3 tabs (note: `lasaData.json` has 5 levels, so Levels 4–5 are inaccessible via tabs!) and **has no search box**, even though `drugService.searchLasaEntries()` already exists. |
| **Item Shop:** Power-Ups & Boosts (Heart Refill, Streak Freeze) (pp. 74, 80) | **Working** | Implemented in `Shop.jsx` and `shopService.js` with Supabase RPC + local fallback. |
| **Item Shop:** Customizations (interface themes, cosmetic profile avatars, badges) (pp. 74, 80) | **Partially Implemented** | Site themes are fully implemented (`themes.js`, `Shop.jsx`). Cosmetic **avatars** and **shop badges** are missing (`default_avatar_male.png` is hardcoded in `RightInfoBar.jsx` and `Profile.jsx`). |
| **Profile & Longitudinal Analytics:** accuracy %, error vulnerability patterns, stage star ratings, unit mastery badges (pp. 74, 81) | **Partially Implemented** | `Profile.jsx` shows streak, gems, level, XP, SRS distribution, unit completion bars, and badges, but **does not display** longitudinal accuracy %, error vulnerability breakdown by error driver, or per-stage star ratings. |

---

### 1.7 Administrator Content Authoring (Figure 3.4 & Table 3.2)

| Requirement (Proposal Ref) | Status | Codebase Evidence & Gap Notes |
|---|---|---|
| **Manage Accounts** (create, edit, deactivate, role management, credential reset) (pp. 76–77) | **Missing** | Not implemented. |
| **Edit Questions** (CRUD / retire LASA questions across all 24 stages & 4 challenge modes) (pp. 76, 81) | **Missing** | Questions are static JSON files in `src/data/levels/`. |
| **Edit NPC Interaction** (author/revise dialogues, case scenarios, rationales) (pp. 76, 81) | **Missing** | NPC system itself is missing; `storyboards.json` is static. |
| **Edit Confusable Medication Pairs Reference** (curate drug pairs & Tall Man conventions) (pp. 76–77, 81) | **Missing** | `lasaData.json` is static. |

---

## 2. Document & Feasibility Audit (Anomalies, Contradictions & Workarounds)

### Anomaly 1: Conflicting Challenge Mode Lists Across Chapters
- **Contradiction:**
  - **Page 7 & Page 59 (Increment 3)** list **5 modes**: Sound-Alike Detector, Look-Alike Spotter, Tall Man Rescue, Dispensing Defense, and **LASA Survival Mode** (timed endurance drill).
  - **Page 14 (Scope & Delimitation)** lists **4 modes**: Look-Alike Visual Matching, Sound-Alike Acoustic Discrimination, Tall Man Lettering Selection, and **Paired Association Retrieval** (omitting Dispensing Defense and LASA Survival Mode).
  - **Pages 73, 79, 81 (Use Cases & Software Specs)** list **4 modes**: Look-Alike Visual Matching, Sound-Alike Discrimination, Tall Man Lettering Selection, and **Dispensing Defense Drill** (omitting Paired Association Retrieval and LASA Survival Mode).
- **Engineering Recommendation:** Keep existing `MatchingQuestion` (Paired Association Retrieval) working, build **Dispensing Defense Drill** in Phase 3 (since it is explicitly required by Use Case Table 3.2, Software Specs p. 81, and the Fellow Pharmacist NPC p. 68), and **do NOT build LASA Survival Mode** unless the thesis panel asks for it — it is absent from Scope, Use Cases, and Software Specs. Flag this in the thesis manuscript for final editing.

### Anomaly 2: 4-Star Platinum Visuals vs. 24-Star Unit Mastery Math
- **Contradiction:** Pages 15, 62, 64–65, 70, and 78 specify a **4-star Platinum rating** (24/24 stars across 6 levels per unit). However, the current UI (`Learn.jsx`, `LessonCompletion.jsx`) renders **3 star icons** (colored cyan with a `100%` tag) while storing numeric `4` in `level_stars`.
- **Engineering Recommendation:** Keep `level_stars[levelId]` on the `0–4` scale (where `4` = Platinum) and display explicit `X / 24 ★` unit mastery counters plus a 4th Platinum star (or clearly labeled `4/4 ★ Platinum` badge) so the UI visually matches the 24-star thesis math.

### Anomaly 3: Strict 24/24 Platinum Unit Gate vs. 30–40 Minute Usability Test Session
- **Feasibility Risk:** Requiring 0 errors across all 6 levels (24/24 stars) to unlock Unit 2 is pedagogically defensible, but during the 30–40 minute on-site evaluation (p. 87), most students will only experience Zone 1 (Storage). Page 87 acknowledges this (*"researchers will provide a consistent demonstration of features that cannot reasonably be unlocked"*).
- **Engineering Recommendation:** Enforce the strict 24/24 Platinum gate by default for all Student accounts, and allow **Admin** accounts (or a clearly labeled `Preview All Zones` admin toggle) to inspect all 4 zones cleanly during demonstrations without altering student rules or scores.

### Anomaly 4: Missing Database Entities & Security Risks in Current Schema
- **Missing Entities in `supabase_schema.sql`:**
  - `profiles` lacks: `role`, `level_stars`, `level_bounties_claimed`, `claimed_quests`, `completed_npcs`, `daily_activity`, `owned_themes`, `equipped_theme`, `equipped_avatar`.
  - Missing tables required by Page 82 & Figure 3.4: `reward_transactions` (duplicate-claim prevention), `cms_questions`, `cms_npc_cases`, `cms_lasa_pairs`.
- **Security Note:** `supabase_schema.sql` lines 138–141 grant `ALL` on `profiles` and `level_attempts` to `anon` (relying solely on RLS), and `profiles` `SELECT` policy is `USING (true)` (exposing student `email` to `anon`). Restrict `profiles` reads/writes appropriately when enabling live Supabase auth in Phase 5.

### Anomaly 5: Admin Account Provisioning & Password Reset in Client-Only SPA
- **Feasibility Constraint:** The proposal specifies a client-only React/Vite SPA + Supabase (no custom Node/Express backend). In Supabase, creating/deactivating other `auth.users` or resetting another user's password requires the `service_role` key, which **must NEVER be exposed in client-side Vite code**.
- **Practical Engineering Workaround:** Implement Admin account management via:
  1. `public.profiles` fields (`role`, `is_active`, `display_name`, `username`) editable by Admins via RLS-protected Supabase queries/RPCs.
  2. Password resets triggered via Supabase's standard `supabase.auth.resetPasswordForEmail(email)` (safe from client).
  3. Account deactivation enforced in `AuthContext` / `ProtectedRoute` by checking `profile.is_active === false`.
  4. Optional Supabase Edge Function later if direct admin user creation without email invite is needed.

### Anomaly 6: Static JSON Curriculum vs. Admin CRUD Authoring
- **Feasibility Constraint:** Currently all 24 levels, 50 LASA pairs, and storyboards are static `.json` imports bundled at build time, so Admin edits cannot persist.
- **Practical Engineering Workaround:** Use a **Seed + Overlay** pattern: keep static JSON files as the immutable fallback/seed baseline, and merge live edits from Supabase (`cms_questions`, `cms_npc_cases`, `cms_lasa_pairs`) or `localStorage` (in Demo Mode) inside `unitService.js`, `drugService.js`, and `npcService.js`. This keeps the app 100% functional offline/in Demo Mode while making Admin CRUD immediately live.

### Anomaly 7: Minor Data Mismatches Found in Codebase
- `lasaData.json` has **5 levels** (`level: 1..5`), but `Practice.jsx` line 286 only renders filter tabs `["all", "1", "2", "3"]`, hiding Levels 4 and 5 when filtering.
- `user.json` and `profiles` initialize new users with `1200` diamonds (high for a fresh student); verify whether starting diamonds should remain `1200` for demo/testing or start lower (e.g., `100` or `0`) in production.
- `Quests.jsx` checks lifetime totals for Daily Quests instead of daily counters.

---

## 3. Phased Build Plan

### Phase 1: Core Progression Rules, Data Model Alignment, Quest Engine & Persistent HUD *(Completed — see `PHASE_1_COMPLETE.md`)*
**Goal:** Lock down the mathematical rules, persistence layer, 3-tier quest system, and persistent HUD so every subsequent phase plugs into a clean, thesis-accurate core.
- [x] Enforce sequential level unlocking + **24/24 (4-star Platinum across all 6 levels)** unit mastery gating in `lessonService.js`, `LessonSession.jsx` (direct-URL guard), `Learn.jsx`, and `LessonCompletion.jsx`.
- [x] Extend `supabase_schema.sql`, `supabase/migrations/01_phase1_mastery_quests.sql`, `user.json`, and `userService.js` with `role`, `level_stars`, `level_bounties_claimed`, `claimed_quests`, `completed_npcs`, `daily_activity`, `owned_themes`, `equipped_theme`, `equipped_avatar`, `reward_transactions`, and the atomic `claim_quest_reward` PostgreSQL RPC.
- [x] Build `src/services/questService.js` supporting **Progression Quests**, calendar-resetting **Daily Quests** (`useLocalToday`), and **Global One-Time Achievements** with atomic duplicate-claim prevention.
- [x] Upgrade `RightInfoBar.jsx` and `AppLayout.jsx` into the **Persistent HUD** across desktop and mobile (`<= 768px`).
- [x] Upgrade `Quests.jsx` to render all 3 quest tiers cleanly and add `scripts/testPhase1.js` regression suite.

### Phase 2: 2D Interactive Pharmacy-Themed Learning Map *(Completed — see `PHASE_2_COMPLETE.md`)*
**Goal:** Replace the vertical Duolingo list in `Learn.jsx` with the 4-zone 2D node-based pharmacy map.
- [x] Created `src/data/pharmacyZones.js` mapping Unit 1 → **Storage**, Unit 2 → **Shelving**, Unit 3 → **Prescription Counter**, Unit 4 → **Counseling Booth** with node coordinates, quest mappings, and NPC pin anchors.
- [x] Created `PharmacyZoneBackdrop.jsx`, `PharmacyMap.jsx`, `PharmacyMap.css`, and `NpcPreviewModal.jsx` showing unit lock state (`X / 24 ★ Platinum Required`), interactive level nodes (locked/active/completed + 4-star Platinum display), quest indicators, and clickable NPC pins.
- [x] Refactored `Learn.jsx`, `Learn.css`, and `Sidebar.jsx` with 4-zone navigation, cross-zone hash/event sync, and `scripts/testPhase2.js` render assertions.

### Phase 3: Contextual NPC Interaction System, Dispensing Defense Drill & Storyboard Removal *(Completed — see `PHASE_3_COMPLETE.md`)*
**Goal:** Deliver the 4 NPC encounter categories on the map, add the missing Dispensing Defense challenge mode, and retire the demo-only `/storyboard` section now superseded by map-integrated NPCs.
- [x] Built `DispensingDefenseQuestion.jsx` & `.css` and registered `dispensing_defense` in `QuestionRenderer.jsx` and `lessonEngine.js`.
- [x] Built `src/data/npcCases.js` (16 curated cases across all 4 NPCs) and `src/services/npcService.js` with randomized selection, choice shuffling, and retry exclusion.
- [x] Built `NpcEncounterModal.jsx` & `.css` (5-part encounter flow), atomic `completeNpcEncounter` + `supabase/migrations/02_phase3_npc_completion.sql`, and `scripts/testPhase3.js`.
- [x] Retired demo-only Storyboard routes, navigation entries, HUD promo card, and unused Storyboard source/data files.

### Phase 4: Practice Hub Search, Shop Customizations & Profile Longitudinal Analytics *(Completed — see `PHASE_4_COMPLETE.md`)*
**Goal:** Close all remaining Student-side gaps in Practice, Shop, and Profile.
- [x] Added live search input, result counter, and dynamic Level `1–5` filter tabs in `Practice.jsx` + `drugService.js`.
- [x] Added cosmetic **Avatars** (7 total) and **Profile Emblems** (5 total) to `Shop.jsx`, `shopService.js`, `customizations.js`, and unified `<UserAvatar />` across `RightInfoBar.jsx` and `Profile.jsx`, backed by atomic `purchase_cosmetic_item` RPC (`03_phase4_customizations_analytics.sql`).
- [x] Upgraded `Profile.jsx` with `LearningAnalytics.jsx` (longitudinal accuracy %, 10-session bar chart, 5-driver error vulnerability patterns + Practice CTA, and 24-stage Pharmacy Zone star matrix) and `scripts/testPhase4.js`.

### Phase 4.5 (Adviser Revision): Pilly Visual Novel Dialogue, Forceful Onboarding Spotlight & Lightweight Narrative Arc *(Completed — see `PHASE_45_COMPLETE.md` & `ASSET_MANIFEST.md`)*
**Goal:** Integrate thesis adviser's required revision before Phase 5 — elevating guided onboarding and thematic continuity without slowing down core recognition drills.
- [x] Built reusable `<PillyDialogueBox />` with portrait/expression mapping (`src/config/pillyAssets.js`), `"Pilly"` nameplate, typewriter reveal, keyboard & `prefers-reduced-motion` support.
- [x] Built forceful 5-step `<OnboardingTour />` using a stacking-context-safe 4-panel cutout scrim, throbbing highlight ring, animated arrow, and `04_adviser_onboarding_narrative.sql` (`has_completed_onboarding`, `seen_narrative_beats`).
- [x] Integrated lightweight 4-zone Pharmacy Intern narrative beats + on-demand `"BRIEFING"` replay in `Learn.jsx` / `PharmacyMap.jsx`, plus generated and wired final Pilly PNGs, 4 illustrated Pharmacy Zone WebP backdrops, and Alex NPC portrait (`ASSET_MANIFEST.md`).

### Phase 4.6 (UX Polish & Contextual Guidance Milestone): Smooth Animations, Multi-Page Pilly Guides & First-Time Challenge Briefings *(Completed — see `PHASE_46_COMPLETE.md`)*
**Goal:** Elevate perceived usability (PSSUQ Interface Quality) with cohesive lightweight CSS transitions/micro-interactions and extend Pilly's forceful spotlight guide system across secondary hubs (Shop, Practice Hub, Quests, Profile) and first-time level/challenge-mode encounters.
- [x] Refactored `has_completed_onboarding` into backward-compatible `seen_guides` JSONB map (`supabase/migrations/05_contextual_guides_ux.sql`, `markGuideSeen`, `localStorage` fallback).
- [x] Generalized `OnboardingTour` into reusable `<ContextualGuide />` + `useGuideModalOpen` modal collision guard.
- [x] Wired first-visit forceful Pilly guides for **Shop**, **Practice Hub**, **Quests**, and **Profile**, plus all 6 first-encounter challenge-mode briefings inside `LessonSession.jsx` (`scripts/testPhase46.js`).
- [x] Added zero-dependency GPU-composited CSS animations (`src/styles/animations.css`) with full `prefers-reduced-motion` compliance.

### Phase 4.7 (Mobile Responsive Map Polish): Portrait (`9:16`) Zone Backdrops & Responsive Art-Direction Switching *(Completed — see `PHASE_47_COMPLETE.md`)*
**Goal:** Eliminate landscape-backdrop cropping/misalignment on mobile (`<= 768px`) by pairing all 4 pharmacy zones with dedicated `9:16` (`900×1600`) portrait backdrops (`src/assets/zones/zone-*-mobile.webp`) via `<picture>` art-direction switching and full-height mobile map framing.
- [x] Extended `src/config/zoneAssets.js` with `ZONE_MOBILE_BACKDROPS` and `getZoneBackdropAssets(zoneKey)` alongside legacy compatibility.
- [x] Upgraded `PharmacyZoneBackdrop.jsx` to native `<picture>` with `<source media="(max-width: 768px)" srcSet={mobile} />` and preserved inline SVG fallback.
- [x] Refined `PharmacyMap.css` mobile layout (full-height portrait framing, `175px` top furniture clearance, safe-area bottom spacing, 96px NPC placement, high-contrast label pills, bounded connectors) and expanded `scripts/testPhase2.js`.

### Phase 4.8 (Completion Screen Responsive Overhaul & Celebrations): Viewport-Fit Architecture, Pilly Polish, Triggered Quests & Synthesized Cues *(Completed — see `PHASE_48_COMPLETE.md`)*
**Goal:** Overhaul `LessonCompletion` (and polish `NpcEncounterModal` summary parity) so post-session summaries fit cleanly on both desktop and mobile viewports with zero unwanted scrolling or clipping, showcasing the 4-Star Platinum rating, Pilly's performance-matched expression, animated count-up metrics, triggered quest progress, and zero-dependency tier celebrations.
- [x] Built `src/hooks/useCountUp.js`, `src/services/completionSummaryService.js`, and `src/utils/celebrationEffects.js` (Web Audio cues + canvas bursts + persisted mute preference).
- [x] Overhauled `LessonCompletion.jsx` & `.css` with centered single-column viewport-fit layout, safe-area mobile footer, collapsible 220px Session Breakdown drawer, staggered 4-star reveals, and `NpcEncounterModal.css` mobile parity (`scripts/testPhase48.js`, `scripts/testCelebrationEffects.js`).

### Phase 4.9 (Progression-Gated Visual Novel NPC Encounters): Inline Map Checkpoints & Multi-Speaker VN Dialogue Engine *(Completed — see `PHASE_49_COMPLETE.md`)*
**Goal:** Replace the floating static NPC card + generic modal with progression-gated mid-chapter NPC checkpoints embedded directly along the pharmacy progression path (unlocking after Stage 3) that play out as multi-speaker Visual Novel (VN) encounters matching Pilly's dialogue style while preserving all 4 clinical challenge modes, rewards, and Supabase/`localStorage` persistence.
- [x] Created shared `<VNDialogueBox />` (`src/components/VNDialogue/`) and refactored `<PillyDialogueBox />` as a backward-compatible wrapper.
- [x] Refactored `NpcEncounterModal.jsx` into a 3-act VN scene player (Briefing → Decision → Debrief) with multi-speaker portrait swapping, styled VN choices, and clinical artifacts (Rx Order, Audio Read-Back, Tall Man Rescue).
- [x] Embedded progression-gated NPC checkpoints inline along the desktop and mobile paths (`PharmacyMap.jsx` & `.css`, `pharmacyZones.js`, `npcService.js`, `Learn.jsx`) and added `scripts/testPhase49.js`.

### Phase 4.10 (3-Checkpoint Chapter NPC Arc & Cohesive Narrative): 9-Stop Chapter Progression & Pre-Mastery Sign-Off *(Completed — see `PHASE_410_COMPLETE.md`)*
**Goal:** Expand each of the 4 pharmacy chapters from 1 NPC checkpoint to **3 progression-gated VN NPC checkpoints** (**Checkpoint A after Stage 2**, **Checkpoint B after Stage 4**, and **Checkpoint C after Stage 5 — Pre-Mastery Sign-Off before Unit Mastery Stage 6**), creating a 9-stop chapter map (`Stage 1 → 2 → NPC-A → 3 → 4 → NPC-B → 5 → NPC-C → Unit Mastery`) powered by a cohesive intern-clearance narrative connecting Pilly, the 4 zone NPCs, and the player across 24 curated FDA/ISMP cases.
- [x] Expanded `pharmacyZones.js`, `npcAssets.js`, `npcCases.js`, `npcService.js`, `lessonService.js`, `PharmacyMap.jsx`, `NpcEncounterModal.jsx`, `LessonCompletion.jsx`, and `Learn.jsx` to 12 progression-gated checkpoints / 24 verified cases with Checkpoint C Pre-Mastery Sign-Off gating and `scripts/testPhase410.js`.

### Phase 4.11 (Layout & Visual Clutter Overhaul): Reclaimed Desktop Map Width, Slim Single-Row Header & Medallion NPC Nodes *(Completed — see `PHASE_411_COMPLETE.md`)*
**Goal:** Eliminate desktop/mobile map cramping and visual clutter by replacing the wide right sidebar on `/learn` with a compact top-right HUD cluster + slide-over Quests drawer, removing the redundant `Pharmacy Student` card from `RightInfoBar`, collapsing duplicate zone mastery/quest rows into one slim single-row Zone Header, and redesigning boxy NPC cards into compact avatar medallions proportional to the circular stage nodes.
- [x] Suppressed `.app-hud-column` on `/learn`, added compact desktop HUD bar (`data-onboarding-target="hud-stats-bar"`) + slide-over Quests drawer in `AppLayout.jsx` & `.css`, and removed duplicate profile card from `RightInfoBar.jsx`.
- [x] Consolidated `PharmacyMap.jsx` & `.css` + `Learn.jsx` & `.css` into a single-row zone header, 1280px desktop map layout, viewport-aware 9-stop canvas, and borderless NPC avatar medallions (`scripts/testPhase411.js`).

### Phase 4.12 (VN Dialogue Polish, Script Tightening & Dialogue Log): Styled Debrief Banner, Punchy Beats & Transcript History *(Completed — see `PHASE_412_COMPLETE.md`)*
**Goal:** Polish the Visual Novel encounter presentation by replacing the plain text step/reward dump with a styled **Clinical Debrief & Reward Banner** (status pill, highlighted Tall Man verification pill, `FDA / ISMP` source chip, tactile `+💎` / `+XP` reward pills), tightening Pilly and NPC dialogue beats across tutorials and NPC scenes to crisp 1–2 sentence lines (`<= 120` chars, zero raw stat narration), and adding a reusable **`Log` button + `DialogueLogDrawer`** transcript viewer to `<VNDialogueBox />`.
- [x] Created `DialogueLogDrawer.jsx`, exported `buildDialogueTranscript` in `VNDialogueBox.jsx`, replaced the plain-text step/reward dump in `NpcEncounterModal.jsx` with the styled Clinical Debrief card, tightened 442 spoken beats to `<= 120` chars with zero raw stat narration, and added `scripts/testPhase412.js`.

### Phase 4.13 (Full `/learn` UI & Adventure Map Overhaul): 4 Bespoke Zone Routes, Diegetic Stations, Room Hotspots & Full-Bleed Floating HUD *(Completed — see `PHASE_413_COMPLETE.md`)*
**Goal:** Transform `/learn` from a dashboard-wrapped sine wave into an immersive, full-bleed `100dvh` 2D pharmacy adventure canvas with 4 unique room-tailored spatial routes (desktop + mobile), an animated architectural Bezier floor-guide path, diegetic grounded station nodes, interactive room inspection hotspots (1-line Pilly observation bubbles), floating glassmorphic top-left Zone Selector + top-right Stats/Quests HUD pills, and a bottom-center "Current Objective" quick-launch bar.
- [x] Added 4 bespoke furniture-aligned desktop + mobile routes and 12 room inspection hotspots in `pharmacyZones.js`, created `mapObjectiveService.js` (objective priorities + Catmull-Rom cubic Bezier paths), upgraded `AppLayout`, `Learn`, and `PharmacyMap` to the full-bleed adventure canvas, and added `scripts/testPhase413.js`.

### Phase 4.14 (Curriculum Tree Sync & App-Wide Aesthetic Unification): 9-Stop Sidebar Tree, Unified Floating HUD & Cohesive Hub Heroes *(Completed — see `PHASE_414_COMPLETE.md`)*
**Goal:** Keep `/learn`'s bespoke 4-zone adventure map untouched while syncing the left Sidebar `CURRICULUM TREE` to the full 9-stop chapter sequence (6 stages + 3 NPC checkpoints per zone with star badges and click-to-jump/launch), retiring the legacy docked `RightInfoBar` app-wide in favor of the compact floating top-right HUD pill + Quests drawer across all routes, and unifying `/practice`, `/quests`, `/shop`, and `/profile` with cohesive ambient pharmacy backdrop hero headers, glassmorphic surfaces, and Pilly poses.
- [x] Synced `Sidebar.jsx` & `.css` to 36 interleaved stops (`4 zones × 9 stops`) with live star/checkpoint badges and NPC jump/launch handling in `Learn.jsx` (zero edits to `/learn` map coordinates/path/hotspots).
- [x] Retired docked `RightInfoBar` across all routes in `AppLayout.jsx`, created `<HubHero />`, unified `/practice`, `/quests`, `/shop`, and `/profile` with ambient pharmacy backdrop heroes, and added `scripts/testPhase414.js`.

### Phase 4.15 (Player Leveling, Economy Rebalance, Pilly Costumes & Animated Profile Borders): XP Curve, Dual Unlock Gates & Cosmetics *(Completed — see `PHASE_415_COMPLETE.md`)*
**Goal:** Introduce a deterministic quadratic **Player Leveling System** (`Lv. 1–20+`) with HUD/Profile XP progress bars and Level-Up Celebration toasts, anti-farm replay/practice economy guardrails, **4 full-outfit Pilly Costumes** (`src/assets/pilly/costumes/`), and **Animated CSS Profile Borders** backed by dual unlock gates (Level-Gated Shop purchases + free Level-Up Milestone Exclusives) while keeping Phase 5 reserved for the Administrator Role & Authoring Console.
- [x] Built `levelingService.js`, anti-farm `calculateBalancedLessonRewards`, dual-gate Pilly Costumes & Animated Profile Borders (`customizations.js`, `pillyAssets.js`, `useEquippedPillyCostume.js`, `shopService.js`, `userService.js`, `06_phase415_leveling_cosmetics.sql`), `LevelUpToast`, HUD XP progress pill, Shop/Profile wardrobe UI, and `scripts/testPhase415.js`.

### Phase 4.16 (Mobile Hotspot Backdrop Alignment): Landmark-Consistent `9:16` Mobile Backdrops & Responsive Hotspot Coordinates *(Completed — see `PHASE_416_COMPLETE.md`)*
**Goal:** Regenerate all 4 portrait (`9:16`) mobile zone backdrops (`src/assets/zones/zone-*-mobile.webp`) with every zone's 3 interactive pharmacy props framed cleanly along the side pockets (leaving an unobstructed central 9-stop corridor), wire separate `desktopCoords` and `mobileCoords` (`<= 768px`) for all 12 room inspection hotspots, fix mobile canvas aspect-ratio cropping, and polish the mobile Pilly micro-tip popover cleanly above the objective bar and `MobileNav` on `360px–430px` screens.
- [x] Saved 4 regenerated landmark-consistent `900×1600` WebP mobile backdrops, wired `desktopCoords`/`mobileCoords` for all 12 hotspots in `pharmacyZones.js` and `PharmacyMap.jsx`/`.css`, fixed mobile `9:16` framing and micro-tip popover spacing, and added `scripts/testPhase416.js`.

### Phase 4.17 (Dual-Speaker VN Stage, Inline Tall Man Builder, NPC Progression Gate & Stage Intros): Seamless VN Banter & Post-Level Routing *(Completed — see `PHASE_417_COMPLETE.md`)*
**Goal:** Fix the stacked Tall Man word builder and dated NPC decision card with a cohesive emerald/teal inline word constructor, route `LessonCompletion` into pending post-stage NPC checkpoints (Stage 2 → A, Stage 4 → B, Stage 5 → Sign-Off) so players never skip NPCs via `CONTINUE TO NEXT LEVEL`, upgrade `<VNDialogueBox />` into a dual-character left/right portrait stage (equipped Pilly left + Zone NPC right with active-speaker focus & bespoke illustrated NPC bust fallbacks), and add a fast, skippable 2–3 beat Pilly + NPC VN intro before every curriculum stage.
- [x] Fixed inline Tall Man word construction (`TallManQuestion.jsx`/`.css`), added `getPendingPostLevelNpcPin` post-level routing in `LessonCompletion.jsx`, created `NpcPortraitArt.jsx` and dual-speaker `stageCast` in `VNDialogueBox.jsx`, added all 24 curriculum stage VN intros (`stageIntros.js` + `LessonSession.jsx`), and verified with `scripts/testPhase417.js`.

### Phase 4.18 (Diegetic Clinical Props & App-Wide Visual Immersion): Illustrated Rx Pad, Clipboard, Shelf Tag, Counseling Sheet & Hub Props *(Completed — see `PHASE_418_COMPLETE.md`)*
**Goal:** Replace plain dark text boxes in NPC encounters, Dispensing Defense challenges, Practice Review cards, and Shop costume displays with custom illustrated diegetic stationery, hub props (`src/assets/props/`), and active-theme-integrated VN encounters responsive across desktop (`100dvh`) and mobile (`<= 768px`).
- [x] Built `src/config/propAssets.js` and resolution-independent `<ClinicalPropCard />` vector stationery (`rx_pad`, `inventory_clipboard`, `shelf_bin_label`, `counseling_sheet`) with dark-ink `>7:1` contrast, wired Practice vial/tray & Shop pedestal props, unified VN & encounter active-theme tokens across all 16 themes, and verified with `scripts/testPhase418.js` and `scripts/testEncounterThemes.js`.

### Phase 4.19 (Tactile Sound Design, Celebratory Juice & Node Preview Popovers): App-Wide Web Audio SFX, Micro-Animations & Duolingo-Style Map Callouts *(Prior workspace milestone — live browser/audio QA subject to verification)*
**Goal:** Eliminate silent interactions across the app with a subtle, cohesive, mute-safe Web Audio SFX palette + localized celebratory micro-animations (quest claims, shop purchases, wardrobe equips, level-ups, VN blips, hotspot chimes), add a persistent HUD SFX mute toggle, and replace instant node launches on `/learn` with a theme-synced, viewport-clamped **Duolingo-style Floating Node Preview Popover** for stages, NPC checkpoints, and interactive locked-node shake/tooltip feedback—fully harmonious with forceful onboarding.

### Phase 4.20 (Full App Theme Synchronization, Gameplay SFX/Match Juice & Active-Zone Route Sidebar) *(Completed — see `PHASE_420_COMPLETE.md`)*
**Goal:** Synchronize every theme-owned gameplay/modal/hub surface with the equipped Shop theme, finish tactile lesson feedback, and focus navigation on the active pharmacy zone.
- [x] Audited all `src/` surfaces, badges, inputs and progress bars across all 16 themes (`scripts/auditThemeSurfaces.js`, 0 unreviewed literals); preserved readable paper/ink, semantic warnings, artwork and cosmetic swatches.
- [x] Added matching selection/match/mismatch SFX, escalating chimes, safe reset timers and ring/pop/checkmark/shake feedback; covered citation/modal/Continue/actual-heart-loss sounds and synchronized existing completion star ticks without duplicate cues.
- [x] Renamed **CURRICULUM TREE** to **ZONE ROUTE** (`zoneRouteService.js`, `useActiveZoneRoute.js`) showing only the active zone's nine stops while retaining stars, original unlock indices, NPC deep links and desktop/mobile synchronization.

### Phase 4.21 (Bespoke Pharmacy Iconography `<AppIcon />`, Matching Completion Flourish & Quest Drawer Clipping Fix) *(Completed — see `PHASE_421_COMPLETE.md`)*
**Goal:** Replace generic stock Lucide icons and raw Unicode emojis (`💎`, `🔥`, `❤️`, `🏆`, `💡`, `🎨`, etc.) across Navigation, HUD, `/learn`, NPC Encounters, Lessons, `/practice`, `/quests`, `/shop`, and `/profile` with our bespoke resolution-independent `<AppIcon />` pharmacy SVG system (`src/components/icons/`), add the distinct 4/4 Matching Pairs completion flourish + `animate-shake` / active ring polish while preserving Phase 4.20's single-owner SFX & `ZONE ROUTE` sidebar, and fix quest-claim reward pop-in / pill clipping inside the `/learn` Quests slide-over drawer and mobile Quests popover.
- [x] Integrated all 25 full-color illustrated `<AppIcon />` vectors, matching completion flourish, non-clipping in-flow quest rewards, and Visual Polish Addendum (flat white rounded map stage star/checkmark + Compass badge, silver-platinum `#F8FAFC → #BAE6FD → #38BDF8` 4★ Platinum star gradient, symmetric `NodePreviewPopover` CTA fit).

### Phase 4.22 (World Map Lock/Star Pill Restoration, 3-Star Platinum UI, Subtitle Cleanup & All-Chapter NPC Portraits) *(Completed — see `PHASE_422_COMPLETE.md`)*
**Goal:** Restore the clean rounded slate-blue outline padlock inside locked `/learn` map nodes and the classic bordered dark star-rating pill, cap visual stars at **3 stars** turning silver-platinum (`#F8FAFC → #BAE6FD → #38BDF8`) on flawless Platinum runs (keeping `24/24` mastery math intact), remove redundant `.pharmacy-node-title` map subtitles, and provide matching `512×512` illustrated portraits for all 4 NPCs (`Alex`, `Sam`, `Jordan`, `Taylor`) framed edge-to-edge inside circular map medallions.
- [x] Restored slate-blue outline locks (`strokeWidth={2}`), compact bordered dark 3-star Platinum pills (`★★★ 3★`), stripped redundant `.pharmacy-node-title` labels on `/learn`, generated & bundled all 4 matching `512×512` NPC PNG portraits (`src/assets/npcs/`), and applied `scale(1.18)` edge-to-edge circular framing.

### Phase 4.23 (Zero-Stretch Native `9:16` Portrait Mobile Map, Staggered Routes & Hotspot Polish) *(Completed — see `PHASE_423_COMPLETE.md`)*
**Goal:** Eliminate both vertical backdrop warping (`object-fit: fill` at `1400px`) and mobile node crowding on `<= 768px` by rendering our 4 native `900×1600` (`9:16`) portrait zone backdrops with zero-stretch `aspect-ratio: 9 / 16; object-fit: cover;`, updating `mobileNodePositions` & `mobileCheckpointPositions` to verified non-overlapping staggered routes, recalibrating all 12 mobile room hotspots, and refining translucent 28×28px mobile hotspot faces with 40×40px touch areas.
- [x] Restored zero-stretch `9:16` portrait framing (`object-fit: cover`), applied non-overlapping staggered mobile routes across all 4 zones, recalibrated all 12 mobile hotspots with objective-bar callout clearance, and scaled translucent pulsing mobile hotspot pins.

### Phase 4.24 (App-Wide UX Copy Humanization & Digestible Microcopy) *(Completed — see `PHASE_424_COMPLETE.md`)*
**Goal:** Replace robotic academic LMS phrasing, redundant `UNIT 1` + `SECTION 1, UNIT 1` headers, parenthetical drug-dump card subtitles, walls of text (> 2 lines), and all 50 fragmented clinical `riskSummary` blurbs across `src/data/` and `src/` with warm, concise, plain-language pharmacy-rotation microcopy while preserving all existing regression string contracts.
- [x] Humanized unit titles/subtitles, Profile/Safety Insights cards, Zone Overview modal, Practice/Quests/Shop/Guidebook/OutOfHearts/LessonCompletion microcopy, and all 50 `riskSummary` entries in `src/data/lasaData.json` (`PHASE_424_COMPLETE.md`).
- [x] **Phase 4.24b (LASA Clinical Pearl Full Sync):** Propagated all 50 rewritten, Tall-Man-consistent `"Did you know?"` / `"Why does this matter?"` patient-safety takeaways into `src/data/lasaPairs.json` (100 fields) and all 4 curriculum unit JSONs (`src/data/levels/section-1/unit-{1,2,3}.json`, `src/data/levels/section-2/unit-1.json` — 2,420 embedded `feature`, `riskSummary`, and `feedbackFact` fields) with 0 stale fragments remaining.

### Phase 4.25a (Minimalist Tall Man Typing Card Polish & Dev Controls Cleanup) *(Completed — see `PHASE_425_COMPLETE.md`)*
**Goal:** Unify the Tall Man typing prompt and input into one crisp, minimalist focal card with a clean `GENERIC / BRAND NAME` micro-label, live uppercase Tall Man highlight + `SHIFT / CAPS` indicator (removing the cramped inline placeholder icon), sharpen the footer `CHECK` button's frosted-disabled vs. active-theme-ready contrast, and remove the `COMPLETION CONCEPTS` link from `DEVELOPER CONTROLS`.
- [x] Unified `.tm-focal-card`, removed overlapping placeholder icon, added live uppercase highlight + `SHIFT / CAPS` pill, guarded whitespace-only `CHECK`, and removed `COMPLETION CONCEPTS` from `DEVELOPER CONTROLS` (`PHASE_425_COMPLETE.md`).
- [x] **Phase 4.24c (Generic vs. Brand Tall Man Construction Fix & Footer `CHECK` Contrast):** Fixed all 10 brand pairs (62 baked-in unit questions + dynamic generator), hyphen-safe `decomposeTallMan` (`DEPO-Medrol`, `SOLU-Medrol`, `Toprol-XL`, `Humulin R`), defensive runtime prompt alignment, and crisp WCAG AA disabled footer `CHECK` contrast (`PHASE_424_COMPLETE.md`).

### Phase 4.25b (Remove Redundant Question Card Mode Pills & Purge All Remaining Legacy Stock Icons App-Wide) *(Completed — see `PHASE_425_COMPLETE.md`)*
**Goal:** Strip redundant mode/category/retry pills rendered above question prompts (`TallManQuestion`, `SoundAlikeQuestion`, `QuestionRenderer`) so prompts lead cleanly below the slim top bar, and replace every remaining legacy `assets/items/*.png` bitmap (`LessonSession`, `Shop`, `shopService`, `CompletionPreview`, `ThemePreview`), semantic stock Lucide icon (`Quests`, `DispensingDefenseQuestion`, `MatchingQuestion`), and visible raw decorative emoji (`NodePreviewPopover`, `themes.js`) with our bespoke full-color `<AppIcon />` registry while honoring all protected map-node & regression contracts.
- [x] Removed redundant question card mode/origin/retry pills and purged all remaining `assets/items/*.png` bitmaps, semantic stock Lucide icons, and visible raw decorative emojis across `src/` (`PHASE_425_COMPLETE.md`).

### Phase 4.25c (Pilly Mascot Browser Favicon & Remove Redundant `/learn` Quest Pill) *(Completed — see `PHASE_425_COMPLETE.md`)*
**Goal:** Replace the legacy rectangular favicon (`public/lasa_quest_icon.png`) in `index.html` with a crisp square Pilly mascot favicon (`public/pilly-favicon.png?v=2` + `apple-touch-icon`) and remove the duplicate `Quests` pill button from the `/learn` top-left map toolbar (`PharmacyMap.jsx` / `PharmacyMap.css`).
- [x] Published `public/pilly-favicon.png?v=2` (`icon` + `apple-touch-icon`) and removed the duplicate `.pharmacy-header-quest-chip` toolbar link (`PHASE_425_COMPLETE.md`).

### Phase 4.26 (Shop UI Bug Fixes & Modern Game Storefront Overhaul) *(Completed — see `PHASE_426_COMPLETE.md`)*
**Goal:** Fix theme card footer right-edge overflow (`BUY 💎 1500` spilling outside the card) and `PALETTE PREVIEW` swatch bar clipping, eliminate redundant price duplication, and upgrade `/shop` into a sleek modern game storefront with sticky category filter tabs + live Gem/Heart wallet bar, rarity top-accent bars & subtle glows, miniature live theme UI mockups, consolidated 1–2 line clamped descriptions, and unmistakable `EQUIP` / `EQUIPPED` quick-equip states.
- [x] Fixed footer overflow, palette swatch strip alignment, duplicate badges/prices, sticky 5-category storefront bar + live wallet, inline `--rarity-accent` cards, and live theme mini-previews (`PHASE_426_COMPLETE.md`).

### Phase 4.27 (Modern NPC Field Guide & Zone Briefing Modals + New-User NPC Guide & Sandboxed Trial Stage) *(Completed — see `PHASE_427_COMPLETE.md`)*
**Goal:** Overhaul the legacy textbook `LASA Guidebook` and `Zone Overview` modals into cohesive game-styled **NPC Field Guide** & **Zone Briefing** drawers with zone NPC mentor headers, visual side-by-side Tall Man comparison cards with audio + 1-sentence safety takeaways, and clearly labeled `/learn` map toolbar buttons; add an auto-triggered first-time **NPC Guide** welcome sequence (with `Skip` + `Replay Guide & Trial` inside the Field Guide) leading into a **sandboxed 3-question Trial Stage** (`/lesson/trial`) featuring a guided first answer and zero real-stage side effects.
- [x] Modernized `GuidebookModal` & `UnitDescriptionModal`, labeled `/learn` toolbar pills (`ZONE INFO` / `FIELD GUIDE`), and implemented auto-triggered NPC welcome VN + sandboxed `/lesson/trial` (`PHASE_427_COMPLETE.md`).

### Phase 4.27b (Persona-Style Floating VN Spotlight & Interactive Pointer Tutorial for Safe Trial) *(Completed — see `PHASE_427_COMPLETE.md`)*
**Goal:** Remove the inline top `STEP 1/3 · OBSERVE` box from Safe Trial so the quiz layout stays clean and identical to a real lesson, and reuse our existing Persona-style `<ContextualGuide />` floating VN dialogue + 4-panel spotlight cutout + bouncing arrow system for an action-driven **Observe Prompt (`Next`) → Click Real `1 predniSONE` → Click Real `CHECK`** walkthrough on Q1, plus lightweight non-blocking floating bottom VN hints on Q2–Q3 with zero real-stage side effects.
- [x] Replaced inline trial coaching card with `<ContextualGuide />` Persona spotlight cutout + action-driven Q1 walkthrough and non-blocking Q2–Q3 floating bottom VN hints.

### Phase 4.28 (Ace Attorney-Style VN Evidence Inspection Loop & Integrated Dialogue Choice Box) *(Completed — see `PHASE_428_COMPLETE.md`)*
**Goal:** Transform NPC Checkpoint encounters (`NpcEncounterModal` & `VNDialogueBox`) into a true two-step Detective/Ace Attorney VN loop (**Step 1: `inspect`** clinical evidence sheet solo with `Done Reading — Answer Question →`; **Step 2: `decide`** hides evidence, scales up Pilly & the NPC prominently, embeds 2×2 VN choice pills + `CONFIRM` directly inside the bottom dialogue box, and provides a header **`Inspect Item`** toggle button beside `Log` to re-check evidence anytime).
- [x] Implemented `inspect` / `decide` substeps, embedded dialogue choices/Tall Man/audio + `CONFIRM`, `Inspect Item` header toggle, and prominent `decide`-mode dual portraits (`PHASE_428_COMPLETE.md`).

### Phase 4.29 (Authentic Pharmacy Documents & Structured Evidence Cards for All NPC Encounters) *(Completed — see `PHASE_429_COMPLETE.md`)*
**Goal:** Replace third-person narrator blurbs inside NPC evidence clipboards across all 24 checkpoint cases (Zones 1–4) with authentic structured pharmacy artifacts (`Stockroom Intake Manifest`, `Shelf Restock Pick-Ticket`, `Simulated Prescription Order`, `Outpatient Read-Back Slip`) featuring document IDs, status stamps, structured clinical key-value fields, and natural first-person NPC setup dialogue (`<= 120` chars).
- [x] Added all 24 structured `evidenceDoc` pharmacy documents + first-person NPC setup dialogue and upgraded `NpcEncounterModal` evidence rendering (`PHASE_429_COMPLETE.md`).

### Phase 4.30 (Comprehensive Mobile UI Overhaul, Map Toolbar Stacking & Tutorial Spotlight Fix) *(Completed — see `PHASE_430_COMPLETE.md`)*
**Goal:** Eliminate mobile (`360px`–`768px`) UI overlaps and tutorial soft-locks across the entire app: stack `/learn`'s Zone Selector and 3-button Action Toolbar cleanly in flex column flow with zero overlap or stray icons; move the locked-zone banner into normal flow above the map canvas and update its copy to **3-Star Platinum**; auto-close the Zone Selector dropdown before Step 5 (`STAGE 1`) of onboarding with scroll-and-remeasure spotlight tracking + a visible `Skip` escape hatch; and polish mobile responsiveness, safe-area clearances, and `360px` zero-overflow layouts across Map, Lessons, VN Checkpoints, Shop, Practice, Quests, and Profile.
- [x] Fixed mobile map toolbar stacking, locked-zone banner flow, step-aware onboarding spotlight (`Skip`/`Escape` + scroll remeasure), and `360px`–`768px` responsive clearances across all hubs (`PHASE_430_COMPLETE.md`).

---

## Narrative Summary (Pilly & NPCs)

### Overall Story Arc: *Earning Full Dispensing Clearance*
In **LASA-Quest**, the player steps into the role of a **Pharmacy Intern** completing a four-station safety rotation designed to prevent Look-Alike, Sound-Alike (LASA) medication errors. Rather than an abstract quiz ladder, each curriculum unit represents a real pharmacy workstation progressing from back-of-house inventory to face-to-face patient care: **Storage → Shelving → Prescription Counter → Counseling Booth**. To advance from one station to the next, the intern must earn **4-Star Platinum clearance (24/24 stars, zero errors)** across every stage and pass the station lead's **Pre-Mastery Sign-Off** before challenging the Unit Mastery capstone. Completing all four stations earns **Full LASA Safety Clearance (96/96 Platinum Stars)**.

### Mentor Character — **Pilly** (*Pharmacy Safety Mentor*)
- **Role & Voice:** Pilly is the pharmacy's upbeat, vigilant mascot-mentor who accompanies the intern across every station, onboarding tour, contextual hub guide, and Visual Novel (VN) checkpoint.
- **Pedagogical Function:** Pilly models calm clinical double-checking ("safety starts before a medicine reaches the shelf"), translates FDA/ISMP Tall Man lettering and WHO read-back habits into quick, memorable cues, celebrates zero-error Platinum precision, and offers zero-shame corrective coaching whenever a look-alike or sound-alike trap catches the intern.

### Four-Zone Character & 3-Checkpoint Progression Matrix

Each zone pairs Pilly and the intern with one recurring clinical colleague (or patient) across **three escalating VN checkpoints** anchored inside the 9-stop chapter path (`Stage 1 → 2 → [A] → 3 → 4 → [B] → 5 → [C] → Unit Mastery`):

| Zone & Station | Recurring NPC & Personality | LASA Specialty | Checkpoint A (After Stage 2 · *Early Check-In*) | Checkpoint B (After Stage 4 · *Escalation*) | Checkpoint C (After Stage 5 · *Pre-Mastery Sign-Off*) |
|---|---|---|---|---|---|
| **Zone 1: Storage** *(Inventory & Stockroom)* | **Alex (Pharmacy Assistant)** — Energetic, organized, fast-paced stockroom lead who values a reliable second pair of eyes during busy deliveries. Friendly banter with Pilly about keeping cartons straight. | **Look-Alike Spotter** *(Visual label comparison)* | **Morning Stockroom Intake:** Alex pauses unpacking visually similar cartons (`hydrALAZINE` / `predniSONE`) and asks the intern for their first live label check. | **Rush Shipment Audit:** A mid-shift delivery mixes look-alike packs (`buPROPion` / `clonazePAM`) in the sorting tray; Alex and Pilly test whether the intern stays calm under rush pressure. | **Stockroom Clearance Sign-Off:** Before recommending the intern for Storage Unit Mastery, Alex runs a high-risk stockroom audit (`traMADol` / `clonazePAM` vs `cloZAPine`) and signs off on stockroom readiness. |
| **Zone 2: Shelving** *(Organized Shelves & Dividers)* | **Sam (Nurse)** — Warm, detail-driven ward liaison who bridges pharmacy shelves and bedside prep; respects Pilly's insistence on crystal-clear Tall Man shelf labels. | **Tall Man Rescue** *(Constructed-response Tall Man capitalization)* | **Shift Handoff Labels:** Sam brings an urgent IV handoff (`DOPamine` / `epiNEPHrine`) to the shelving aisle and asks the intern to apply distinguishing Tall Man letters cleanly. | **Oncology Bay Dividers:** High-alert oncology protocols arrive (`CARBOplatin` / `DOCEtaxel`); Sam escalates the check to ensure neighboring cytotoxic bins cannot be misread. | **High-Alert Shelf Sign-Off:** Sam conducts a final pre-mastery Tall Man verification (`vinBLAStine` / `DAUNOrubicin`) with Pilly before clearing the intern to attempt Shelving Unit Mastery. |
| **Zone 3: Prescription Counter** *(Order Verification & Dispensing)* | **Jordan (Fellow Pharmacist)** — Composed, methodical preceptor-peer who treats independent double-checks as standard professional culture—not criticism—and echoes Pilly's discipline. | **Dispensing Defense** *(Signed Rx order vs. shelf pick)* | **Morning Queue Check:** Jordan invites the intern to the verification terminal to catch a routine oral-tablet shelf substitution (`glipiZIDE` / `metFORMIN`) against a signed order. | **Peak-Hour Tray Intercept:** During afternoon rush, a look-alike antibiotic or antipsychotic pick (`ceFAZolin` / `chlorproMAZINE`) reaches the counter; Jordan and Pilly stress full-order verification beyond indication alone. | **Dispensing Counter Sign-Off:** Jordan holds a tricky final look-alike order (`cefoTEtan` / `clomiPHENE`) as a pre-mastery readiness test before authorizing Prescription Counter Unit Mastery. |
| **Zone 4: Counseling Booth** *(Patient Consultation & Read-Back)* | **Taylor (Patient)** — Thoughtful, slightly anxious outpatient managing multiple clinic medications who genuinely appreciates patience, plain language, and respectful spoken read-back. | **Sound-Alike Detector** *(Acoustic discrimination & read-back)* | **First Phone Read-Back:** Taylor calls in unsure about a similar-sounding brand name (`ZyPREXA` / `TopAMAX`); Pilly coaches the intern to listen closely and confirm calmly. | **Clinic Refill Double-Check:** Taylor arrives with handwritten clinic notes mixing sound-alike names (`LaMICtal` / `priLOSEC`); the intern practices calm acoustic verification before counseling. | **Final Consultation Sign-Off:** Taylor brings a final high-stakes sound-alike query (`SeroQUEL` / `dexAMETHasone`); Pilly acknowledges the intern's full growth from stockroom to bedside, unlocking the final Counseling Booth Unit Mastery capstone. |

---

## Phase 5: Educator Workshop & Administrator Authoring Console

### Phase 5A (Role Architecture, Access Control & Seed + Overlay CMS Foundation) *(Completed — see `PHASE_5A_COMPLETE.md`)*
**Goal:** Establish persistent `student` ↔ `admin` role switching, guard `/admin` & `/admin/pairs` via `AdminRoute.jsx`, and build the Seed + Overlay CMS engine (`cmsService.js`) with live Tall Man integrity validation wired into `drugService.js` & `questionGenerator.js`.
- [x] `setUserRole()` persistence, `AdminRoute.jsx`, conditional `Sidebar` / `MobileNav` Admin entry, and 1-click switcher in `Profile.jsx` (`PHASE_5A_COMPLETE.md`).
- [x] `src/services/cmsService.js` (Seed + Overlay CRUD, Tall Man validator, JSON Export/Import/Reset) wired live into `drugService.js` & `questionGenerator.js` (`PHASE_5A_COMPLETE.md`).

### Phase 5A-R (Kahoot-Style Educator Workshop, HUD Fix & Class Code Custom Zones) *(Completed — see `PHASE_5AR_COMPLETE.md`)*
**Goal:** Redesign `/admin` from a heavy LMS telemetry dashboard into a clean, non-technical **Educator Workshop** aligned with PSSUQ usability and Thesis p. 15–16 scope guardrails: hide the overlapping student XP/Hearts/Quests HUD on `/admin*`; remove `Overview & Telemetry`, raw `lasa_xxx` IDs, and `Level 1–5` developer jargon; deliver a **3-Step Kahoot-Style Custom Zone Wizard** that publishes frozen snapshots with **6-character Class Codes**, **offline Base64URL Share Links**, and JSON fallback; and let students unlock & play isolated Class Zones from `/learn` (`+ Enter Class Code` in both the Zone Selector dropdown and map action bar → `/class/:code/stage/:stageId`) without touching core 4-zone / 96-star progression.
- [x] Clean `.admin-shell` chrome (`AppLayout.jsx` / `AppLayout.css`), streamlined `Educator Workshop` header + `Backup & Reset ▾` menu, and jargon-free `Drug Pairs` tab with Live Tall Man Validator & Preview (`PHASE_5AR_COMPLETE.md`).
- [x] Isolated `src/services/classZoneService.js` (published frozen revisions, 6-char Class Codes, Base64URL offline `?classPayload=` codec, isolated student class progress & explicit drill-mode generator) (`PHASE_5AR_COMPLETE.md`).
- [x] 3-step `CustomZoneWizardModal.jsx`, `/learn` `+ Enter Class Code` unlock flow (`CLASS ZONES` dropdown section + map toolbar CTA + query-param auto-join), and `/class/:code/stage/:stageId` playback in `LessonSession.jsx` (`PHASE_5AR_COMPLETE.md`).

### Phase 5A-R2 (Bottom Zone Switcher Dock, Zero-Overlap Map Toolbar & Bespoke Game Emblems) *(Completed)*
**Goal:** Eliminate the Zone Selector dropdown overlap on mobile & desktop by moving the Zone Switcher into a unified bottom **Zone & Objective Dock** with an upward-opening `drop-up` menu (`z-index: 80`), declutter the mobile top header (removing the redundant `ADMIN MODE` badge since `Admin` is already in `MobileNav`) and the map top action strip (`Briefing`, `Zone Info`, `Field Guide`, `Class Code`), and wire two newly generated transparent circular game emblems (`src/assets/ui/emblem-class-portal.png` & `src/assets/ui/emblem-workshop-crest.png`) across the Class Code portal, map toolbar, and Educator Workshop.
- [x] Unified bottom `.learn-bottom-dock` (Zone Switcher + upward `drop-up` `#learn-zone-menu` at `z-index: 80` right above `Current Objective`), removed redundant mobile `ADMIN MODE` badge, and wired `emblem-class-portal.png` & `emblem-workshop-crest.png`.

### Phase 5A-R3 (Desktop vs. Mobile Map Controls Split, Mobile Hamburger Drawer Overhaul & Responsive Gameplay Polish) *(Completed)*
**Goal:** Optimize `/learn` controls specifically for each viewport class and close mobile/desktop usability friction ahead of Phase 5B: on **Desktop (`> 768px`)**, pair the **Zone Selector** + **`CLASS CODE`** cleanly at the upper-left and dock **`BRIEFING`**, **`ZONE INFO`**, and **`FIELD GUIDE`** at the bottom-left above `CURRENT OBJECTIVE`; on **Mobile (`<= 768px`)**, declutter the top bar (removing the standalone Pilly icon and `"LASA-Quest"` text so the HUD scales cleanly), overhaul the hamburger drawer with a Pilly intern header + **Map & Study Tools** + conditional **Educator Workshop**, move the Zone Selector to a non-sticky scrollable bottom-of-map bar, and harden blank-profile null safety, Safe Trial single-click spotlight selection, Orientation Complete confetti, mobile vertical NPC dialogue stacking, and zero-shift Active Quests claiming.
- [x] Desktop upper-left (`Zone Selector` + `CLASS CODE`) & bottom-left (`BRIEFING`, `ZONE INFO`, `FIELD GUIDE` docked above `CURRENT OBJECTIVE`).
- [x] Mobile top-bar cleanup, overhauled hamburger drawer (`MAP & STUDY TOOLS` + conditional `Educator Workshop`), hidden mobile map top toolbar, and non-sticky bottom-of-map Zone Selector.
- [x] Updated `CURRENT OBJECTIVE` copy to **`3★ Platinum`** (`Math.min(3, stars)/3 ★`) and completed blank-profile null-safety, Safe Trial single-click + `CHECK` clearance, Orientation Complete `<ConfettiBurst />`, mobile vertical NPC dialogue stacking, and zero-shift Active Quests claiming.

### Phase 5B (Plain-English Game Stages & NPC Scenarios Quick-Fix + Workshop UX Overhaul & Class Map Polish) *(Completed — see `PHASE_5B_COMPLETE.md`)*
**Goal:** Add a friendly **`Stages & NPCs`** tab (`/admin/content`) inside **Educator Workshop** where pharmacy faculty pick any of the **4 Core Zones** (**Storage**, **Shelving**, **Prescription Counter**, **Counseling Booth**) → click any **Stage (`1–6`)** or **NPC Checkpoint** (`Alex`, `Sam`, `Jordan`, `Taylor`) → create, edit, archive/restore, or revert stage questions, NPC dialogues, authentic pharmacy slips (`evidenceDoc`), and clinical safety pearls directly in plain English on the `cmsService.js` Seed + Overlay layer; polish the full Educator Workshop with Educator Pilly branding, visible landscape zone thumbnails, contextual `(i)` info tips, custom selection controls, optional Tall Man / Clinical Safety Tips (unblocking `lasa_009` `HYDROmorphone ↔ morphine`), and integrate Class Zones onto the shared isometric `PharmacyMap` canvas with clean audio/TTS fallback.
- [x] Extended `src/services/cmsService.js` Seed + Overlay engine for `customQuestions` (all 24 core stages) and `customNpcCases` (all 12 NPC checkpoints / 24 cases) with Tall Man integrity auto-sync, minimum-playable-count guardrails, optional Tall Man/safety tips, and JSON backup round-trip compatibility (`PHASE_5B_COMPLETE.md`).
- [x] Wired live overlay resolution cleanly into `src/services/lessonService.js` (`getLevelById`), `src/services/unitService.js` (`getMasteryLevelByUnitId`), and `src/services/npcService.js` (`getNpcCaseById`) with zero circular imports and zero mutation of immutable seed registries (`PHASE_5B_COMPLETE.md`).
- [x] Built the non-technical **`Stages & NPCs`** tab (`/admin/content`) inside `AdminConsole.jsx` (`WorkshopContentTab.jsx`, `StageQuestionEditorModal.jsx`, `NpcCaseEditorModal.jsx`, `WorkshopInfoTip.jsx`), completed **Phase 5B-Polish** + **Class Zone Isometric Map Integration** + **Class Stage Layout & Audio Notice Fix**, and verified with `scripts/testPhase5B.js`, `scripts/testClassZoneMap.js`, and `scripts/testClassStageAudio.js`.

### Phase 5C (Lightweight Account Management, Auth Enforcement, Educator Zone Preview & Final Defense QA) *(Completed — see `PHASE_5C_COMPLETE.md`)*
**Goal:** Close the final Thesis `Figure 3.4` / `Table 3.2` requirement (**`Manage Accounts`**) with a clean **`Accounts`** tab (`/admin/accounts`) inside Educator Workshop supporting both Demo Mode and Live Supabase Mode (view/search accounts, create accounts, edit details & Student/Educator role, activate/deactivate accounts with self-lockout/last-educator guards, trigger password resets), enforce real session and `is_active === false` deactivation gates in `ProtectedRoute.jsx` / `authService.js` / `Login.jsx` (preserving seamless Demo Mode by default), add an Admin-only **`Preview All Zones`** demonstration toggle (per Proposal p. 87 / Anomaly 3 without altering student mastery rules), sync the 2 stale legacy test files (`testPhase417.js`, `testPhase418.js`), and execute final end-to-end thesis-defense QA.
- [x] Built `src/services/accountService.js`, `supabase/migrations/07_phase5c_admin_accounts.sql`, tightened RLS + `admin_update_account` RPC, `/auth/confirm` email verification page, and modernized `100dvh` zero-scroll Landing & Login screens (`PHASE_5C_COMPLETE.md`).
- [x] Enforced live session & `is_active === false` deactivation gates in `ProtectedRoute.jsx`, `authService.js`, and `Login.jsx`.
- [x] Built the **`Accounts`** tab (`/admin/accounts` via `WorkshopAccountsTab.jsx` & `AccountEditorModal.jsx`) + Admin-only **`Preview All Zones`** toggle (`adminPreviewService.js`).
- [x] Created `scripts/testPhase5C.js`, synced stale assertions in `testPhase417.js`, `testPhase418.js`, and `testPhase2.js`, and verified desktop + mobile QA.

---

## Phase 6: New Term Briefing & Guided Tall Man Primer *(Pedagogical Pre-Flight Scaffolding)*

**Architectural Decision:** **Option A — In-Stage Pre-Flight Primer inside `LessonSession.jsx`** (slotted cleanly between `stageIntroActive` and `modeGuideActive`, before graded Question 1). Preserves our exact 4-zone map coordinates, 9-stop `ZONE ROUTE` sidebar, 24-stage thesis scope (Proposal p. 15), and strict `24/24` (`96`-star) Platinum math with zero penalty/heart/score impact, while using **sample-aware unseen-term detection** against `prepared.questions` with **no silent term cap** (briefing every unseen pair sampled in that run, including multi-pair Matching questions) and an **immutable per-run snapshot**.

### Phase 6A (Seen-Term Tracker, Sample-Aware New-Term Detector & Pre-Lesson Briefing Card Deck) *(Next — see `CURRENT_TASK.md`)*
**Goal:** Introduce persistent `seen_lasa_pairs` tracking (compatible with `localStorage`, Supabase `profiles`, and existing `srs_records`), detect genuinely unseen LASA pairs sampled for the upcoming core stage run, and display a crisp, skimmable **New Terms Briefing Deck** (Tall Man contrast spotlight, pronunciation audio via `<AudioPronounceButton />`, drug-class/confusion anchor, and Pilly cue) before Question 1—auto-skipping on replays or when all sampled pairs are already known.
- [ ] Add `seen_lasa_pairs` normalization, `localStorage` caching (`duoclongo_seen_terms_<userId>`), graceful Supabase cloud sync + idempotent `supabase/migrations/08_phase6_seen_lasa_terms.sql`, and `markLasaPairsSeen(pairIds)` in `userService.js`.
- [ ] Build pure `src/services/termPrimerService.js` (`getKnownLasaPairIds`, `extractLessonPairIds`, `getNewTermsForLesson`, `buildTermBriefingCards`) wired to `getEffectiveLasaPairRecords()` (respecting Educator Workshop overrides!).
- [ ] Build `<NewTermBriefing />` (`src/components/NewTermBriefing/`) and integrate it inside `LessonSession.jsx` strictly between `stageIntroActive` and `modeGuideActive` (zero impact on hearts, stars, `session.answers`, or Trial/Practice modes), verified by `scripts/testPhase6A.js`.

### Phase 6B (Interactive Zero-Penalty Tall Man Micro-Warmup) *(Planned)*
**Goal:** Append a fast, zero-penalty **1–2 step interactive Tall Man warm-up** inside the pre-flight primer right after the briefing cards (before graded Question 1), letting learners tap/highlight the distinguishing uppercase Tall Man syllable (powered by `decomposeTallManSegments()`) or complete a quick assisted 2-pair visual match on the exact new terms just introduced—with instant visual/audio reinforcement and zero heart loss or error count impact.

### Phase 6C (Custom Class Zone Primer Support, On-Demand `"Review Stage Terms"` Trigger & Responsive Polish) *(Planned)*
**Goal:** Extend `termPrimerService.js` to resolve educator-authored frozen pairs inside **Custom Class Zones** (`/class/:code/stage/:stageId` via isolated `class:<code>:<pairId>` seen tracking without touching core `seen_lasa_pairs`), add a subtle non-intrusive **`Review Terms`** button in the lesson top header (and stage preview popover) so returning learners can re-open the stage's pair deck anytime on demand, and complete full `1280×800` / `390×844` / `360×740` responsive & accessibility polish.
