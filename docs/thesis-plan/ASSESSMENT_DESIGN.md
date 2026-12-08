# LASA-Quest Assessment Architecture & Telemetry Design (Updated 2026-12-09)

> **STATUS UPDATE (2026-12-09) — IN-APP ASSESSMENTS DEPRECATED & HIDDEN IN PRODUCTION:**
> The research team finalized external **Paper / Google Docs** assessment instruments validated with the Pharmacy Program Chair expert validator for **Pharmacy Students**:
> - **25-item Pre-Test** (external Paper / Google Docs)
> - **25-item Immediate Post-Test** (external Paper / Google Docs)
> - **25-item 1-Week Follow-Up Test** (external Paper / Google Docs)
> - **16-item PSSUQ (Version 3)** (external Paper / Google Docs)
>
> **Runtime Behavior in Deployed/Production Builds:**
> - All learner-facing in-app Pre-Test, Post-Test, and Retention banners, Profile wave cards, and Stage-1 gates are **hidden/removed** (`Learn.jsx`, `Profile.jsx`, `LessonSession.jsx`) so learners go directly into Zones, Stages, Practice Hub, and Field Guide without in-app test gating.
> - `/assessment/*` redirects cleanly to `/learn` in production (`import.meta.env.PROD`), unless explicitly overridden with `?legacyAssessment=1` or `VITE_ENABLE_LEGACY_ASSESSMENTS="true"` for historical/developer inspection.
> - Legacy assessment code (`src/pages/Assessment/Assessment.jsx`, `src/data/assessmentForms.js`, `src/services/assessmentService.js`) and database tables remain intact and marked `@deprecated` (not deleted).
> - **100% of in-app gameplay telemetry remains active** (`profiles` in Supabase + `localStorage` fallback: Stage completions, stars, `performance_stats`, per-pair `srs_records` confusion/mistake counts, Practice drill counts, XP, streaks, and optional `class_code`).
> - In `/admin`, active **Learner Activity KPIs**, **Zone 1–4 progress**, the **50-Pair Curriculum Confusion Matrix**, the **Individual Learner Activity Roster**, and **SPSS/Excel-ready exports** (`Learner Activity (.CSV)`, `Confusion Matrix (.CSV)`, and `Raw Dataset (.JSON)`) sit front-and-center for joining with external Paper / Google Docs scores by **Email / Full Name / Class Code**. The legacy in-app assessment analytics section is badged **`DEPRECATED — Assessments Moved to Paper / Google Docs`** and hidden by default with a `Show Legacy In-App Assessment Data` toggle.

---

## Archived Legacy Specification: In-App Rapid Assessment Engine (v3, 2026-12-07)

*The section below documents the `@deprecated` v3 in-app 12-item assessment engine retained in the codebase for historical reference.*

Updated 2026-12-07 (Asia/Shanghai). Existing routes, bank, services, analytics, local seeder and SQL are upgraded in place.

## Relationship to the manuscript

Read together: `CNS-PROPOSAL-THESIS-DOCUMENT (4).pdf` (full text in `proposal.md`), the root `LASA_QUEST_PROPOSED_THESIS_REVISIONS_latest.docx`, and `RESEARCH_BACKING.md`.

The proposal's Chapter 3, pp. 82–93, specifies descriptive quantitative evaluation, purposive recruitment, three knowledge-assessment waves, a **25-item test via Google Forms taking approximately 15–20 minutes**, and external PSSUQ v3. The root DOCX proposes changes to curriculum/process flow, rather than replacing that assessment methodology. This task's **12-item in-app rapid probe is an explicit requested protocol revision**, not the already approved instrument. Update the manuscript's instrument, procedure, scoring denominator and delivery description before administering the revision as the study instrument. The ~2.5–3.5 minute duration is a design target requiring pilot timing; the synthetic cohort and automated browser cannot establish it.

Retained methodology: baseline before use, stage-gated post-use check, and a revised fixed 48-hour (2-day) follow-up; raw correct counts, percentage accuracy, wave mean/sample SD and valid N; complete-case identification and missingness. The proposal's PSSUQ planning benchmark is 41 complete respondents, with about 50 recruited (15% noncompletion allowance). These are recruitment targets, not evidence of adequate power or guaranteed generalizability. PSSUQ remains an external 16-item, 1–7 instrument; this engine does not collect it.

Subscales, Hake gain and latency are descriptive engineering extensions. Mixed-wave reliability, paired t, Cohen dz and Wilcoxon displays were removed: they were unrequested and did not match the manuscript’s descriptive analysis plan. No p-values or causal efficacy claims are supplied. Structural matching does not establish psychometric equivalence: independent content review and pilot item/form analysis remain required. Four held-out items give coarse 25-point subscale increments.

## Recent literature and rationale for a fixed two-day follow-up

The fixed 48-hour (2-day) interval is a **standardized short-term follow-up choice**, allowing an interval beyond the immediate testing session while keeping peer scheduling feasible. It is not an empirically established optimum for LASA-Quest. Use the same elapsed-hour rule for everyone and report actual Post-to-follow-up time; do not use an interchangeable 48–72-hour window.

| Peer-reviewed source (2020+) | Supported rationale and limit |
| --- | --- |
| Radvansky et al. (2022), [A new look at memory retention and forgetting](https://doi.org/10.1037/xlm0001110) | Retention patterns vary across intervals. A two-day check samples delayed memory rather than the immediate response; their framework does not validate this instrument or prove that 48 hours is optimal. |
| Brodt et al. (2023), [Sleep—A brain-state serving systems memory consolidation](https://doi.org/10.1016/j.neuron.2023.03.005) | Reviews sleep-related consolidation, motivating a follow-up spanning intervening nights. Elapsed time does not establish that participants slept or that consolidation caused any score change. |
| Latimier, Peyre & Ramus (2021; online 2020), [A meta-analytic review of the benefit of spacing out retrieval practice episodes on retention](https://doi.org/10.1007/s10648-020-09572-8) | Supports distributed retrieval as a training rationale. It does not prescribe an exact two-day assessment interval or establish that repeating an assessment is uncontaminated measurement. |
| Yang et al. (2021), [Testing (quizzing) boosts classroom learning](https://doi.org/10.1037/bul0000309) | Supports retrieval-based learning while showing that testing itself can affect later performance. This motivates disjoint Pre/Post forms and withholding feedback, without proving absence of testing effects. |

The 12-item, four-choice format is an engineering compromise to limit response burden and preserve the specified 8/4 subscales. The recent retrieval literature supports active discrimination as a design rationale; **none of these papers validates twelve items or a 2.5–3.5-minute duration**. Pilot timing, answer-key review, item analysis and form-equivalence checks are still required. Only publications from 2020 onward are cited as empirical backing here; the supplied thesis is retained as the local protocol source.

## Bank and sequence

`src/data/assessmentForms.js` is the sole bank. `src/data/levels.js` does not exist; the actual curriculum registry is `src/data/levels/index.js`. Canonical curriculum IDs and assets remain intact.

| Constraint | A and B (each) | Optional 48-hour retention |
| --- | --- | --- |
| Scored items | 12, four choices each | 12, four choices each |
| Trained mastery | 8, four pairs per Zone 1–2 | Same baseline form |
| Held-out transfer | 4, disjoint between A/B | Same baseline form; prior assessment exposure |
| Visual spelling, including lowercase contrasts | 5 | 5 |
| Look-alike partner match | 4 | 4 |
| Sound-alike auditory spelling | 3, bundled recordings | 3, bundled recordings |
| Ordered difficulty tiers | 4 easy → 5 medium → 3 hard | Same |

A and B share neither scored items nor pair IDs. Difficulty tiers are an authored scaffold (early visual tasks, then partner tasks, then audio); they are not empirically estimated item difficulties. Only Form A and Form B remain. Retention repeats the learner’s baseline form; this is explicitly repeat-exposure short-term retention, not first-exposure novel transfer. The recombined Form C and its Admin switch were removed.

One ungraded `isWarmup: true` / `is_warmup: true` sample precedes a fresh test: match the displayed `SUMAtriptan` spelling. It teaches only the selection interface. Welcoming copy states “3-Minute Calibration Check · No prior drug knowledge needed — simply match what you see and hear.” No warm-up score, latency or response is included in scored logs. Valid draft recovery skips the sample.

All questions test orthographic/acoustic name discrimination and Tall Man capitalization; none tests pharmacology, class, indication or treatment decisions. `morphine` appears as an all-lowercase trained baseline; `penicillin` and `tretinoin` are held-out lowercase contrasts.

## Held-out source and exposure limits

Public landing preview (2026-12-09, revised): the Galaxy landing includes an unscored interactive predniSONE / prednisoLONE comparison that spotlights a selected suffix and supplies a visual comparison cue. It has no correct/incorrect grading, reward, Heart deduction, assessment submission or persistent practice/SRS update. Hero/FAQ illustrations additionally expose DOPamine / DOBUtamine and hydrOXYzine / hydrALAZINE. FAQ reading and interactive comparison can create prior familiarity or practice exposure; formal participants should complete the external baseline first, record prior preview/FAQ use, and qualify/exclude affected observations according to the approved study plan. Also retain records of earlier local interactive-preview use. No in-app assessment prompt or gate is introduced, and the external assessment schedule is unchanged.

Spellings and pair membership are pinned to the [FDA and ISMP Tall Man lists, January 2023](https://www.ismp.org/system/files/resources/2023-01/ISMP_Tallman_Letters_012523_MS5087%20(2).pdf), Tables 1–2. Table 2 comprises ISMP recommendations, not FDA-approved labeling for all entries. Do not infer that every name pair is on the FDA-approved table.

| Form | Held-out pair IDs and names |
| --- | --- |
| A | `transfer_001`: carBAMazepine / OXcarbazepine; `transfer_002`: quiNIDine / quiNINE; `transfer_003`: valACYclovir / valGANciclovir; `transfer_004`: penicillAMINE / penicillin |
| B | `transfer_005`: rifAMPin / rifAXIMin; `transfer_006`: miFEPRIStone / miSOPROStol; `transfer_007`: metyraPONE / metyroSINE; `transfer_008`: ISOtretinoin / tretinoin |

All sixteen names are absent from shipped gameplay/Field Guide data. Regression scans all other JS/JSON under `src/data`, not only pair IDs. Local CMS overrides, published Class decks and joined Class decks containing reserved names block assessment startup. Removing a deck cannot undo prior exposure; record that exposure and exclude/qualify affected observations. External prior familiarity is unknown. Held-out items currently assess visual spelling and listed-partner discrimination; the three auditory items use bundled trained-name recordings, so this design does not measure acoustic transfer to unrecorded held-out names. Held-out status, disjoint forms and absence of answer reveals reduce specific contamination routes; they do not prove unbiased transfer or clinical efficacy. Official-spelling and listed-partner tasks also depend on prior convention/name familiarity.

## Assignment, gates and persistence

Local assignments alternate A/B in a versioned device registry and persist by learner ID. Live sessions call `assign_assessment_form()` in the existing assessment migration: a singleton row lock atomically allocates alternating sequences and returns the same stored assignment on repeated/concurrent calls. This is cohort-wide only after the SQL is applied. Missing RPC/schema-cache errors display the exact migration instruction; authorization failures mean remote state is unverified, not that SQL is missing.

Sequence A: Pre A → Post B → Retention A. Sequence B: Pre B → Post A → Retention B. The first two Zones supply all eight trained items so the default 12-Stage intervention covers their curriculum names; reducing the Admin threshold requires reporting incomplete training exposure.

Canonical Study Settings: `post_test_stage_threshold` default **12**, `pre_test_gate_mode` **recommended | required**, and `retention_delay_days` fixed at **2** (48 hours). Legacy `soft_prompt`/`hard_gate` values normalize compatibly. Existing Admin threshold/gate choices are retained on migration rerun; every previous retention delay is normalized to two days and enforced by the SQL CHECK constraint. Recommended mode prompts; required mode gates Stage 1 in map and direct lesson startup. Post requires baseline submission and the configured number of unique core Stage completions, excluding Class progress. Retention requires Post and exactly 48 elapsed hours before it becomes eligible. The anchor is **Post `completed_at`**, not Pre or the last Stage. Eligibility begins at 48 hours; later submissions are retained with their actual timestamps rather than called exactly on-time. The design does not enforce an unsupported claim that all participants finish Pre, intervention, Post and follow-up within a single 48-hour period. Client submission rechecks gates, exact form and all twelve current item IDs, and recomputes correctness from the bank.

The focused `/assessment/:type` route excludes Sidebar/HUD, mascots (including authentication loading), global XP/Diamond particles, lesson feedback, heart/economy/SRS mutations and BGM. Selection is neutral. Only the submitted summary shows overall, trained/transfer percentages and mean/median milliseconds. It never displays per-item keys to the learner. Browser `beforeunload` protects tab closure; Save & Exit preserves a versioned draft. This does not claim browser-history/SPA navigation blocking. Stale drafts are removed on load to avoid mixed-form logs. The optional countdown and fabricated timeout-response path were removed.

Attempts are locally cached; cloud records use a unique `(user_id, wave, protocol_version)` index. New rows carry `protocol_version = 3`; existing rows are preserved as historical and excluded from this protocol’s completion gates, KPIs and exports. Historical attempts must not silently satisfy revised-form completion or be overwritten. New/missing resources fall back locally with a migration instruction when cloud persistence is attempted. Supabase RLS permits own-attempt reads/inserts, Admin cohort reads, authenticated settings reads and Admin-only settings writes. Browser-side scoring/gates are application controls, not tamper-proof exam proctoring. No live SQL, cloud write or production verification is performed by this task.

## Telemetry and descriptive statistics

Each scored response records `item_id`, `pair_id`, `item_category` (legacy alias), **`subscale`**, **`difficulty_tier`**, Zone/Stage IDs, modality, target/distractors, selected/correct answer, correctness, `response_time_ms`, `audio_replays_count`, `tab_blur_count`, `focus_lost_ms`, and orthographic similarity. Timing uses `performance.now()` from rendered item to Next/Submit. It includes reading, playback, deliberation and time away; it is not a pure reaction-time measure. Draft resume starts a new interval for the unfinished item. Replay count excludes the first successful playback; initial audio failure does not enable answering. Window blur and visibility changes deduplicate a single loss of focus.

Attempt fields include score/max, percentage, `trained_pct`, `transfer_pct`, `mean_rt_ms`, `median_rt_ms`, summed focus counts/duration, timestamps and `item_responses` JSONB. The rapid probe has no countdown. All twelve responses must have a valid choice and finite response time; the system never invents an unanswered response to finish a timed test.

- Accuracy: `100 × correct / denominator`, with denominators 12 overall, 8 trained, 4 transfer. Warm-up is excluded.
- Wave mean: `Σ score / n`; sample SD: `sqrt(Σ(x − mean)^2 / (n − 1))`. Each wave uses its own available N. Paired gains use the same Pre/Post completers.
- Raw and subscale gain: Post percentage minus Pre percentage, in **percentage points**. No unpaired comparison is substituted for this gain.
- Hake: `(Post − Pre) / (100 − Pre)`. A baseline of 100 is undefined and exported blank/null. Cohort g uses paired cohort means; mean individual g separately averages defined individual values.
- RT shift: Post mean milliseconds minus Pre mean milliseconds. Negative values describe faster responding, not necessarily improved skill or equivalent speed/accuracy tradeoffs.


Admin shows wave mean ± SD, completion/missingness counts, trained/transfer gain and g, RT shift, SVG modality/subscale charts, all 58 trained/held-out pair rows, searchable learners and a keyboard-accessible telemetry drawer. Pair errors describe observed responses; assessment and curriculum/SRS denominators remain separate.

## Local-only sample and exports

`src/utils/localSampleCohort.js` is the sole sample generator; it imports no Supabase service. Version 3 generates **20 learners**, balanced A/B across COHORT-A/B, **16 Pre+Post completers**, **10 fixed 48-hour Retention completers**, **4 in-progress learners**: 46 attempts / 552 scored responses. Seed/regenerate writes only localStorage; load purges stale v1/v2 sample data; the view toggle controls inclusion; purge removes the entire `lasa_local_sample_*` key family, including obsolete versions, while preserving real records and unrelated progress. Every synthetic learner and drawer item row is badged **LOCAL SAMPLE**; mixed views are explicitly badged. Sample data cannot establish reliability, efficacy or typical completion time.

Exports follow active global cohort filters and sample inclusion. The Paired Summary retains all learner rows with blank missing-wave fields, allowing both paired and attrition analysis; it does not silently drop incomplete learners. Item logs exclude warm-up. All rows include `data_source` (`real` or `local_sample`). JSON includes source flags, current-protocol attempts, settings and aggregate statistics. CSV uses UTF-8 BOM, RFC-style quoting and guards formula-leading user text. Demographic fields support joining the external questionnaire, but do not imply PSSUQ collection here.

Exports add `protocol_version` and the paired summary adds `retention_delay_hours = 48`; JSON declares both. Exact CSV headers are maintained by `buildPairedLearnerSummaryCsv` and `buildItemLevelResponseLogCsv` in `src/services/assessmentService.js`; regression verifies row counts the subscale/tier/protocol columns and exact 48-hour synthetic follow-up timestamps. Stable variable names `pre_pct`, `post_pct`, `retention_pct` mean percentage accuracy; gain fields ending `_pct` mean percentage-point differences. Item `audio_replays` exports the stored replay count.

## Manual database application and verification

In Supabase SQL Editor, after already applied migrations 01–09:

1. `supabase/migrations/10_phase7_profile_registration_fields.sql` — prerequisite profile registration/earned-diamonds fields (pre-existing task work).
2. `supabase/migrations/20261207_assessments_and_admin_analytics.sql` — idempotent assessment telemetry, canonical settings, legacy settings compatibility, profile form metadata, atomic assignment RPC and RLS.

Remote application is unverified. Until applied, live form allocation shows a migration instruction and cloud telemetry/settings cannot be fully persisted; local demo/synthetic data remains usable. Do not replay the legacy aggregate schema.

Local evidence: `node scripts/testAssessmentEngine.js`; `node scripts/verifyAssessmentBrowser.js` against `npm run dev` (override `ASSESSMENT_TEST_ORIGIN` if needed); lint/theme/cognitive/audio/build checks. Browser evidence covers 1280×800 and 390×844, both counterbalancing sequences, ungraded warm-up/draft recovery, correct/incorrect neutral selection, subscale summaries, millisecond/focus telemetry, unchanged economy, study settings and sample/export/purge flows. No authenticated cloud/RLS execution has been certified.
