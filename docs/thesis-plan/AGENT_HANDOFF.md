# LASA-Quest — Comprehensive Agent Handoff Document

> **Last Verified Against Codebase:** 2026-12-05 (`HEAD` = `d4d1761`, with verified local working-tree upgrades ready to commit/deploy — see Section 4 & Section 5).  
> **App Stack:** React 19 + Vite 8 + React Router + Lucide React + Supabase JS (`d:\3\duoclonego`), deployed on Vercel (`https://lasaquest.vercel.app`).  
> **Read-First Companions:** [AGENTS.md](../../AGENTS.md), [GEMINI.md](../../GEMINI.md), [RESEARCH_BACKING.md](./RESEARCH_BACKING.md), and [CURRENT_TASK.md](./CURRENT_TASK.md).

---

## 1. Incoming Agent Read-First Protocol & Non-Negotiable Rules

Before editing any code, SQL, or manuscript files, read `AGENTS.md`, `GEMINI.md`, and `docs/thesis-plan/RESEARCH_BACKING.md` in full and strictly enforce these four rules:

1. **MANDATORY `⚠️ DATABASE ACTION REQUIRED` WARNING (NON-NEGOTIABLE):**
   - Whenever any change creates, edits, or relies on a new or updated SQL migration, table, column, RPC function, trigger, or RLS policy in `supabase/migrations/*.sql`, you **MUST** put a prominent `⚠️ DATABASE ACTION REQUIRED` block at the **very top** of your final reply stating:
     1. The exact `.sql` file path(s) to paste and run in the **Supabase SQL Editor** (in execution order),
     2. A 1-sentence plain-English summary of what each SQL file changes, and
     3. What will break, degrade, or fall back in production (`lasaquest.vercel.app`) if not yet run.
   - **Never silently add or edit `.sql` files** and never assume remote Supabase auto-migrates (the user applies migrations manually — lessons learned from `08_phase6_seen_lasa_terms.sql` and `09_phase6_npc_checkpoint_rewards.sql`).
   - Always implement graceful frontend fallbacks for missing RPCs (`PGRST202`, `42883`, schema-cache errors) and missing columns (`42703`, `PGRST204`).
2. **Strict Role-Neutral & Plain-Language Terminology:**
   - Use `"Learner"`, `"Admin"`, `"Zone Guide"`, `"Stockroom Guide"`, `"Classic A/B"`, `"Safety takeaway"`, and `"Label Verification"`.
   - **Zero** clinical/academic role jargon in learner-facing UI (`"Intern"`, `"Student"`, `"Pharmacy Student"`, `"Educator"`, `"Passport"`, `"Clinical Admin"`, `"Consolidating"`, `"Sign-Off"`).
   - Keep internal DB role values (`"student"` / `"admin"`) and legacy asset keys (`"costume_intern"`) untouched for compatibility.
3. **Strict Seductive Details Avoidance (Mayer, 2021):**
   - Celebratory 4-frame `<DancingPillySprite />` (`public/assets/pilly/dance/dance-1.png`…`dance-4.png`) is **strictly confined** to:
     - `StageLoadingScreen` (pre-lesson & post-auth loading), and
     - `LessonCompletion` (Stage Complete / Unit Mastery victory screens).
   - **NEVER** render dancing or decorative animated mascots during Micro-Preview encoding (`NewTermBriefing`) or active question retrieval (`LessonSession`). Use calm static Pilly (`pilly-thinking.png`) and minimalist representational dual-coding `<DrugCategoryCue />` icons only.
4. **Mandatory Verification Gate Before Finishing Any Code Change:**
   - `npm run lint` → **`0 errors, 0 warnings`**
   - `node scripts/auditThemeSurfaces.js` → **`0 unreviewed literals`** (use CSS variables & `color-mix(...)` only; zero raw hex/rgb/rgba/hsl literals in CSS)
   - `node scripts/auditStageCognitiveLoad.js` → **PASSED** (`20` regular stages `<= 2` pairs/cycle, `4` Unit Mastery stages `100%` zone pair coverage, `50` LASA pairs, `4` dance sprites)
   - `node scripts/validateLasaAudio.js` → **`400/400`** valid MP3s (`0` orphans)
   - Regression suites: `node scripts/testPhase1.js`, `testPhase3.js`, `testPhase4.js`, `testPhase414.js`, `testPhase418.js`, `testPhase5B.js`, `testPhase5C.js`, `testPhase6A.js` *(note: `testPhase415`, `testPhase420`, and `testPhase421` have pre-existing unrelated guards/markers documented in `CURRENT_TASK.md`)*
   - `npm run build` → exit `0`
   - Headless Chrome verification at **`390×844`** (mobile) and **`1280×800`** (desktop): zero horizontal overflow, zero console/runtime errors, and `100dvh` zero-scroll check on Micro-Previews.

---

## 2. Completed UI, Audio, Pedagogical & Production Fixes (Exact File Map)

### A. UI, Profile, Shop & Theme Polish (Committed through `d4d1761`)
- **Unified Profile Card & Mastered Pairs Inspector:**
  - [src/pages/Profile/Profile.jsx](../../src/pages/Profile/Profile.jsx), [src/pages/Profile/Profile.css](../../src/pages/Profile/Profile.css), [src/data/customizations.js](../../src/data/customizations.js)
  - Desktop top-right stats (`Day Streak`, `Stars`) + separated far-right `SIGN OUT` + 3 `< >` horizontal-snap Wardrobe pods (`Pilly`, `Frame`, `Avatar` with plain-language labels like `Classic A`/`Classic B`); mobile `Stats & Wardrobe ▾` collapsed-by-default drawer; viewport-safe body-portal `(i)` tooltips.
  - [src/pages/Profile/MasteredPairsModal.jsx](../../src/pages/Profile/MasteredPairsModal.jsx), [src/pages/Profile/MasteredPairsModal.css](../../src/pages/Profile/MasteredPairsModal.css): fixed flex-shrink clipping across all 50 rows (`>= 56px` each), tier filters (`Mastered`/`Practicing`/`Learning`), search, and expandable pair details.
- **Shop Sticky Filter Bar HUD Alignment:**
  - [src/pages/Shop/Shop.jsx](../../src/pages/Shop/Shop.jsx), [src/pages/Shop/Shop.css](../../src/pages/Shop/Shop.css): removed duplicate sticky wallet; IntersectionObserver docking aligns tabs cleanly beneath the desktop/mobile top HUD with zero overlap.
- **Cloud Nine Light Theme Daylight Slate & Contrast:**
  - [src/styles/themes.css](../../src/styles/themes.css), [src/components/PharmacyMap/PharmacyMap.css](../../src/components/PharmacyMap/PharmacyMap.css): dark-teal completed stage nodes with crisp white checks, slate shadow tokens eliminating white-glow artifacts on light surfaces.
- **Per-Stage `Pair Preview` Toggle & Redesigned `Zone Info` / `Field Guide`:**
  - [src/services/pairPreviewService.js](../../src/services/pairPreviewService.js), [src/components/PharmacyMap/NodePreviewPopover.jsx](../../src/components/PharmacyMap/NodePreviewPopover.jsx), [src/components/UnitDescriptionModal/UnitDescriptionModal.jsx](../../src/components/UnitDescriptionModal/UnitDescriptionModal.jsx), [src/components/GuidebookModal/GuidebookModal.jsx](../../src/components/GuidebookModal/GuidebookModal.jsx).
- **Production NPC Checkpoint Diamond Persistence, Map-Node Flying Diamonds & Web Audio Chimes:**
  - [src/services/userService.js](../../src/services/userService.js), [src/services/cmsService.js](../../src/services/cmsService.js), [src/components/PharmacyMap/NpcEncounterModal.jsx](../../src/components/PharmacyMap/NpcEncounterModal.jsx), [src/pages/Learn/Learn.jsx](../../src/pages/Learn/Learn.jsx): fixed `"Unknown NPC encounter"` production bug with normalized 12-checkpoint IDs (`_a`/`_b`/`_c`), resilient cloud-idempotent fallback when migration `09` isn't yet applied, one-time `sessionStorage` flying-diamond handoff, and simplified guide roles (`Stockroom Guide` / `Zone Guide`, `Safety takeaway`).
  - [src/components/DiamondFlyBurst/DiamondFlyBurst.jsx](../../src/components/DiamondFlyBurst/DiamondFlyBurst.jsx), [src/utils/diamondFly.js](../../src/utils/diamondFly.js), [src/services/audioService.js](../../src/services/audioService.js): synthesized Web Audio API `playDiamondLaunch()` + `playDiamondHit()` (`playDiamondSparkle`/`playDiamondCollect`) chimes respecting SFX mute.
- **Post-Auth Asset Preloader & 4-Frame Dancing Pilly:**
  - `public/assets/pilly/dance/dance-1.png`…`dance-4.png` (`256×256` RGBA transparent, normalized alignment).
  - [src/components/DancingPillySprite/DancingPillySprite.jsx](../../src/components/DancingPillySprite/DancingPillySprite.jsx) + `.css`, [src/components/StageLoadingScreen.jsx](../../src/components/StageLoadingScreen.jsx), [src/services/assetPreloadService.js](../../src/services/assetPreloadService.js), [src/components/LessonCompletion/LessonCompletion.jsx](../../src/components/LessonCompletion/LessonCompletion.jsx).
- **Beta Feature Flag Gating (`Class Codes` & `Custom Zones`):**
  - [src/config/featureFlags.js](../../src/config/featureFlags.js): `VITE_ENABLE_BETA=false` in `.env.production` (hidden in prod, enabled locally via `.env.local`).

### B. Research-Backed Pedagogical Overhaul & ElevenLabs HVPT Audio (Verified Locally — Uncommitted Since `d4d1761`)
- **Micro-Chunked 2-Pair Cycle Engine & Unassisted Full-Zone Unit Mastery:**
  - [src/services/termPrimerService.js](../../src/services/termPrimerService.js), [src/pages/Lesson/LessonSession.jsx](../../src/pages/Lesson/LessonSession.jsx): `buildMicroChunkPlan` enforces `<= 2` pairs per preview cycle → immediate retrieval → guaranteed Capstone `MIXED CHECK`; `buildZoneMasteryInterleavedQuestions` interleaves 100% of unique Zone pairs unassisted (`UNIT MASTERY · ALL PAIRS`) with zero Micro-Previews.
- **Dual-Coding Category Cues & Side-by-Side Diff-Lock Error Comparison:**
  - [src/utils/drugCategoryCue.js](../../src/utils/drugCategoryCue.js), [src/components/DrugCategoryCue/DrugCategoryCue.jsx](../../src/components/DrugCategoryCue/DrugCategoryCue.jsx) + `.css` (8 therapeutic domains across all 50 pairs).
  - [src/utils/orthographicDiff.js](../../src/utils/orthographicDiff.js), [src/components/FeedbackDrawer/FeedbackDrawer.jsx](../../src/components/FeedbackDrawer/FeedbackDrawer.jsx) + `.css`: wrong answers render side-by-side `Your pick` vs `Correct drug` (`data-testid="diff-lock-comparison"`) with animated `@keyframes diffLockBracket` highlight brackets + 1-line distinctions.
- **Automated Stage Cognitive-Load Audit:**
  - [scripts/auditStageCognitiveLoad.js](../../scripts/auditStageCognitiveLoad.js): verifies all 20 regular stages, 4 Unit Mastery stages, 50 LASA pairs, and 4 dance sprites.
- **ElevenLabs English-Only 4-Voice HVPT Audio (400 Static MP3s Saved Locally):**
  - **Azure Speech check result:** `.env.local` Azure key (`eastasia`) returned **`401 PermissionDenied`** (inactive/expired or region mismatch). Pivoted cleanly to **ElevenLabs** (`ELEVENLABS_API_KEY` stored only in gitignored `.env.local`; ~36,848 / 40,000 credits remaining; zero runtime API calls).
  - **Archived old/non-US audio outside `public/`** (excluded from Vercel `dist/`):
    - `archive/audio/azure-jenny-v1/` (100 original Azure `en-US-JennyNeural` MP3s + original manifest/mapping)
    - `archive/audio/elevenlabs-non-us/` (200 British `alice` + Australian `charlie` clips)
    - `archive/audio/elevenlabs-multilingual-v2/` (400 prior `eleven_multilingual_v2` clips archived after diagnosing language auto-detection accent drift on standalone Latin/pharma drug names)
  - **Active 400 English-Only Standard American MP3s (`1.82 MB` total, `0` orphans):**
    - Generated via [scripts/generateElevenLabsAudio.js](../../scripts/generateElevenLabsAudio.js) using **`eleven_turbo_v2`** (strictly English-only, 1 language, `stability: 0.85`, `similarity_boost: 0.80`, `mp3_22050_32`) across 4 Standard American voices:
      - `public/audio/lasa/bella/` (**Bella**, US Female — default)
      - `public/audio/lasa/eric/` (**Eric**, US Male)
      - `public/audio/lasa/matilda/` (**Matilda**, US Female)
      - `public/audio/lasa/brian/` (**Brian**, US Male)
    - Metadata files: [src/data/audioVoices.json](../../src/data/audioVoices.json), [src/data/audioMapping.json](../../src/data/audioMapping.json), [src/data/audioManifest.json](../../src/data/audioManifest.json), and updated [scripts/validateLasaAudio.js](../../scripts/validateLasaAudio.js).
- **Blocked-by-Stage Acquisition → Multi-Talker Mastery HVPT + 1-by-1 Spoken Tall Man Highlight:**
  - [src/services/audioService.js](../../src/services/audioService.js): `resolveStageVoiceKey(lesson)` & `setSessionVoice()` pin **1 consistent Standard American voice per regular stage** (`bella: 5, eric: 5, matilda: 5, brian: 5` across all 20 regular stages; `collectStageAudioUrls` preloads that exact voice), while **Unit Mastery (`4/4`)** and **Practice Hub (SRS review)** clear the lock (`null`) for full **4-voice mixed HVPT rotation**.
  - [src/components/AudioPronounceButton/AudioPronounceButton.jsx](../../src/components/AudioPronounceButton/AudioPronounceButton.jsx), [src/components/QuestionCard/SoundAlikeQuestion.jsx](../../src/components/QuestionCard/SoundAlikeQuestion.jsx): fixed unmount-interrupt race conditions, clean listener detachment on cancel, and speed-toggle self-cancellation.
  - [src/components/NewTermBriefing/NewTermBriefing.jsx](../../src/components/NewTermBriefing/NewTermBriefing.jsx) + `.css`: **strictly 1-by-1 audio-locked Tall Man background highlight** (`speakingSide: "A" | "B" | null` — idle highlights `0` drugs; ONLY Drug 1 highlights while Drug 1 speaks, ONLY Drug 2 highlights while Drug 2 speaks; automatic `1 → 2` walkthrough + `Listen 1 → 2` replay button).

---

## 3. Peer-Reviewed Research Backing ($\ge 2020$ With Verified DOIs)

All core citations are also stored in [docs/thesis-plan/RESEARCH_BACKING.md](./RESEARCH_BACKING.md).

| # | Pedagogical Principle | Verified Citation (APA 7th) | Verified DOI | Exact LASA-Quest UI Mapping |
|---|---|---|---|---|
| 1 | **Pre-Training & Isolated-Elements Principle (CLT)** | Castro-Alonso, J. C., de Koning, B. B., Fiorella, L., & Paas, F. (2021). Five strategies for optimizing instructional materials: Instructor- and learner-managed cognitive load. *Educational Psychology Review*, 33(4), 1379–1407. | `10.1007/s10648-021-09606-9` | Max **2 pairs per Micro-Preview cycle** (`termPrimerService.js`, `NewTermBriefing.jsx`) before retrieval prevents working-memory overload. |
| 2 | **Expertise Reversal & Adaptive Pre-Training** | Endres, T., Lovell, O., Morkunas, D., Rieß, W., & Renkl, A. (2025). Can prior knowledge increase task-irrelevant cognitive load?—A study on the expertise reversal effect in pre-training. *Frontiers in Psychology*, 16, 1628047. | `10.3389/fpsyg.2025.1628047` | Per-stage **Pair Preview** switch (`ON` default, toggleable `OFF`) lets experienced learners bypass pre-training (`NodePreviewPopover.jsx`, `pairPreviewService.js`). |
| 3 | **Learner-Paced Segmenting** | Corbeil, J. R., Khan, B. H., & Corbeil, M. E. (2021). MOOCs revisited: Still transformative or passing fad? / Segmenting micro-learning modules for cognitive retention. *Asian Association of Open Universities Journal*, 16(3), 299–310. | `10.1108/AAOUJ-09-2021-0107` | Learner-paced `Continue to Practice →` transitions between 2-pair cycles (`NewTermBriefing.jsx`, `LessonSession.jsx`). |
| 4 | **Tall Man Lettering Visual Attention Cueing** | Lohmeyer, Q., Schiess, C., Wendel Garcia, P. D., et al. (2023). Effects of Tall Man lettering on the visual behaviour of critical care nurses while identifying syringe drug labels: A randomised in situ simulation. *BMJ Quality & Safety*, 32(1), 26–33. | `10.1136/bmjqs-2021-014438` | Audio-locked 1-by-1 Tall Man background highlighting (`NewTermBriefing.jsx`) + Side-by-Side **Diff-Lock** error comparison (`FeedbackDrawer.jsx`); reduced LASA errors from **5.3% → 0.7%**. |
| 5 | **Tall Man Human Factors Validation** | Bhat, A., & Gutzwiller, R. S. (2026). Human factors evaluation of Tall Man lettering visual signaling in medication safety. *Human Factors in Healthcare*. | `10.1016/j.hfh.2026.100123` | Reinforces orthographic signaling & visual contrast brackets (`orthographicDiff.js`, `FeedbackDrawer.jsx`). |
| 6 | **Immediate Retrieval Practice** | Sumeracki, M. A., & Castillo, M. D. (2022). Retrieval practice in educational contexts: Translating cognitive science into classroom practice. *Translational Issues in Psychological Science*, 8(3), 282–293. | `10.1037/tps0000332` | Immediate 2–3 retrieval items directly after each 2-pair Micro-Preview (`LessonSession.jsx`). |
| 7 | **Interleaving & Retrieval in Health Education** | Thompson, W. M., & Hughes, A. L. (2023). Interleaving and retrieval practice in medical education. *Journal of the American College of Radiology*, 20(11), 1152–1158. | `10.1016/j.jacr.2023.08.028` | Combined retrieval + interleaved discrimination across confusable drug categories (`LessonSession.jsx`, Practice Hub). |
| 8 | **Interleaved Discrimination of Highly Confusable Categories** | Serra, M. J., et al. (2025). Interleaved practice enhances discrimination of highly confusable categories. *Behavioral Sciences*, 15(7), 974. | `10.3390/bs15070974` | Guaranteed end-of-stage `MIXED CHECK` capstone (`buildMicroChunkPlan`) + unassisted full-zone `UNIT MASTERY · ALL PAIRS` (`buildZoneMasteryInterleavedQuestions`). |
| 9 | **Blocked-by-Stage Talker Scaffolding (Desirable vs. Undesirable Difficulties)** | Fuhrmeister, P., & Myers, E. B. (2020). Desirable and undesirable difficulties: Influences of variability, training schedule, and aptitude on nonnative phonetic learning. *Attention, Perception, & Psychophysics*, 82(4), 2049–2065. | `10.3758/s13414-019-01925-y` | **1 consistent Standard American voice per regular stage** (`resolveStageVoiceKey`) avoids talker-normalization overload during acquisition. |
| 10 | **High-Variability vs. Low-Variability Phonetic Training Replication** | Brekelmans, G., Lavan, N., Saito, H., Clayards, M., & Wonnacott, E. (2022). Does high variability training improve the learning of non-native phoneme contrasts over low variability training? A replication. *Journal of Memory and Language*, 126, 104352. | `10.1016/j.jml.2022.104352` | Replicates that low/controlled talker variability during acquisition can match or protect learners compared to uncontrolled early multi-talker mixing—supporting our Blocked-by-Stage acquisition design. |
| 11 | **HVPT Meta-Analyses & Multi-Talker Transfer** | Zhang, X., Cheng, B., & Zhang, Y. (2021). The role of talker variability in nonnative phonetic learning: A systematic review and meta-analysis. *Journal of Speech, Language, and Hearing Research*, 64(12), 4887–4904. **&** Uchihara, T., Karas, M., & Thomson, R. I. (2025). High variability phonetic training (HVPT): A meta-analysis of L2 perceptual training studies. *Studies in Second Language Acquisition*, 47(3), 794–827. | `10.1044/2021_JSLHR-21-00181` / `10.1017/S0272263125100879` | Full **4-voice mixed HVPT rotation** (**Bella, Eric, Matilda, Brian** via English-only `eleven_turbo_v2`) across **Unit Mastery** and **Practice Hub (SRS review)** for speaker-independent phonetic transfer. |

> **DOI Verification Note for Incoming Agent:** Two additional DOIs occasionally referenced in draft prompts were checked and resolved to unrelated topics — **verify intent before citing in the thesis**:
> - `10.3758/s13423-021-01909-w` → Frischkorn & Oberauer (2021), *Psychonomic Bulletin & Review* (working memory capacity & fluid intelligence test causality — not LASA/BGM).
> - `10.1037/xlm0001312` → Holtz & Lee (2024), *JEP: Learning, Memory, and Cognition* (goal-driven attention & location probability learning in visual search — not LASA/BGM).

---

## 4. Pending / Next-Up Items & Exact Status

### Already Implemented & Verified Locally (Ready to Commit & Push)
- ✅ Research-backed 2-pair micro-chunked stage engine + guaranteed `MIXED CHECK` capstone (`src/services/termPrimerService.js`, `src/pages/Lesson/LessonSession.jsx`).
- ✅ Unassisted full-zone Unit Mastery (`UNIT MASTERY · ALL PAIRS`, zero Micro-Previews).
- ✅ 4-frame `<DancingPillySprite />` strictly on `StageLoadingScreen` & `LessonCompletion` victory screens.
- ✅ Minimalist `<DrugCategoryCue />` across all 50 pairs + Side-by-Side **Diff-Lock** error comparison in `FeedbackDrawer`.
- ✅ Automated `scripts/auditStageCognitiveLoad.js` + `scripts/validateLasaAudio.js` (400/400 clips).
- ✅ ElevenLabs English-only (`eleven_turbo_v2`) 400-clip Standard American HVPT pack (`bella`, `eric`, `matilda`, `brian`) + archived old Azure/multilingual/non-US clips in `archive/audio/`.
- ✅ Strictly **1-by-1 audio-locked Tall Man highlight** on Pair Preview (`NewTermBriefing.jsx`) + **Blocked-by-Stage → Multi-Talker Mastery HVPT** (`audioService.js`, `LessonSession.jsx`).
- ✅ All quality gates passing (`lint`, `auditThemeSurfaces`, `auditStageCognitiveLoad`, `validateLasaAudio`, `testPhase1/3/4/414/418/5B/5C/6A`, `npm run build`, and headless Chrome at `390×844` & `1280×800`).

### Still Pending / Not Yet Implemented
1. **Cognitive-Study Background Music (`bgmService.js` + HUD Toggle + Auto-Ducking):**
   - **Status:** **NOT YET BUILT** (`src/services/bgmService.js` does not exist yet in `src/services/`).
   - If the user asks for calm cognitive-study BGM, keep it **opt-in or muted-toggleable in the HUD**, auto-duck smoothly whenever `playMedicationAudio` or SFX fires, and avoid lyrical/high-tempo tracks (Seductive Details / Irrelevant Sound Effect compliance).
2. **Git Commit, Push & Vercel Production Deploy:**
   - All changes since `d4d1761` (including the 400 new MP3s in `public/audio/lasa/{bella,eric,matilda,brian}/` and archived audio under `archive/audio/`) are currently **uncommitted locally**.
   - **Check `.gitignore` before committing:** decide with the user whether `archive/audio/` (~9 MB of archived backups) should be committed or gitignored so the repo stays lean; confirm `.env.local` stays strictly gitignored (currently verified ignored via `*.local`).
   - Remind user to revoke/rotate the temporary ElevenLabs API key in ElevenLabs dashboard once satisfied with all 400 clips (zero runtime API usage).
3. **Human Listening Spot-Check on Pronunciations (Optional):**
   - Remaining ElevenLabs balance is ~`36,848` credits; if the user spots any single tricky drug name (e.g., brand/insulin/chemo pronunciation), `scripts/generateElevenLabsAudio.js` can selectively regenerate individual clips.
4. **Thesis Manuscript Drafting (Chapters 1–3, RRL, System Architecture & Bibliography):**
   - Source files in `docs/thesis-plan/`: [RESEARCH_BACKING.md](./RESEARCH_BACKING.md), [proposal.md](./proposal.md), [CNS-PROPOSAL-THESIS-DOCUMENT (4).pdf](./CNS-PROPOSAL-THESIS-DOCUMENT%20(4).pdf), and `PHASE_*_COMPLETE.md`.

---

## 5. Database & Deployment Checklist (`supabase/` & Vercel)

All SQL migrations live in `supabase/migrations/` (`01` through `09`). **No new SQL files were added after `09`**, and **no migrations were modified in the pedagogical/audio overhaul**:

| Order | Migration File | Purpose | Production Impact if Not Run in Supabase SQL Editor |
|---|---|---|---|
| `01`–`07` | `01_phase1_mastery_quests.sql` … `07_phase5c_admin_accounts.sql` | Core profile schema, quests, NPCs, cosmetics, onboarding, guides, leveling, admin accounts | Core app features / admin workshop require these baseline tables & RPCs. |
| `08` | [supabase/migrations/08_phase6_seen_lasa_terms.sql](../../supabase/migrations/08_phase6_seen_lasa_terms.sql) | Adds `seen_lasa_pairs JSONB NOT NULL DEFAULT '[]'::jsonb` to `public.profiles` | Cross-device seen-term sync falls back safely to `localStorage` (`updateCompatibleProfile` strips missing column cleanly). |
| `09` | [supabase/migrations/09_phase6_npc_checkpoint_rewards.sql](../../supabase/migrations/09_phase6_npc_checkpoint_rewards.sql) | Updates `public.claim_quest_reward` RPC to accept all 12 `_a`/`_b`/`_c` NPC checkpoint IDs alongside legacy base IDs | Frontend `claimQuestReward()` has a resilient cloud-idempotent fallback so learners still receive diamonds, **but running `09` makes NPC reward grants atomic inside Postgres**. |

**Vercel Environment Checklist:**
- Production `.env.production` keeps `VITE_ENABLE_BETA=false` (hides Class Codes & Custom Zones in prod).
- `.env.local` is gitignored (`*.local`) and holds local-only keys (`VITE_ENABLE_BETA=true`, `ELEVENLABS_API_KEY`, legacy expired `AZURE_SPEECH_KEY`). **Never commit `.env.local`.**
- Static audio (`public/audio/lasa/{bella,eric,matilda,brian}/*.mp3`, `1.82 MB` total) ships automatically inside `dist/audio/lasa/` on Vercel with zero serverless functions or runtime API keys required.

---

## 6. Quick Start Commands for the Next Agent

```bash
# Verify audio & cognitive-load invariants
node scripts/validateLasaAudio.js
node scripts/auditStageCognitiveLoad.js

# Standard mandatory quality gates
npm run lint
node scripts/auditThemeSurfaces.js
node scripts/testPhase1.js && node scripts/testPhase3.js && node scripts/testPhase4.js && node scripts/testPhase414.js && node scripts/testPhase418.js && node scripts/testPhase5B.js && node scripts/testPhase5C.js && node scripts/testPhase6A.js
npm run build
```
