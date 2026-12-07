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
