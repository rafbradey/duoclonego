# LASA-Quest Psychometric Assessment Blueprint (`Form A`, `Form B`, `Form C`)

> **Research Alignment Scope:** Strictly aligned with the approved thesis manuscript ([`CNS-PROPOSAL-THESIS-DOCUMENT (4).pdf`](./CNS-PROPOSAL-THESIS-DOCUMENT%20(4).pdf) / extracted text in [`proposal.md`](./proposal.md), Chapters 1 & 3, pages 12–16 and 82–93) and repository literature boundaries ([`RESEARCH_BACKING.md`](./RESEARCH_BACKING.md)).

---

## 1. Thesis Methodology Mapping

| Thesis Component | Manuscript Specification (`proposal.md`) | LASA-Quest Engineering Implementation |
| --- | --- | --- |
| **Research Design** | Descriptive Quantitative (`Chapter 3, Sec. A`, pp. 82–83) | Characterizes learner Knowledge Assessment scores across 3 waves (`Mean`, `SD`, `Median`, `Min–Max`, `% accuracy`, descriptive differences $\Delta$), plus extended psychometric diagnostics (`Hake's g`, `RT shift`, `KR-20`). |
| **Locale & Context** | Mapúa University Makati — supervised sessions + personal/provided devices (`Sec. B`, p. 83) | Built-in distraction-free assessment runner (`/assessment/:type`) + dual cloud (`Supabase`) & offline/local fallback persistence, with one-click CSV/JSON export for SPSS/R/Jamovi/Excel. |
| **Target Respondents & Sample Target** | Undergraduate learners; purposive sampling (`Sec. C & F`, pp. 84, 88–91): precision target **$n = 41$** complete records, **$N \approx 49–50$** recruited ($15\%$ attrition allowance). | Role-neutral terminology (`Learner`, `Admin`, `Zone Guide`); Admin Cohort KPI panel tracks total learners, 3-wave funnel completion, attrition rate, and live progress toward $n = 41 / N = 50$. |
| **Instrument** | **25-item multiple-choice Knowledge Assessment Test** (`Sec. D`, pp. 84–85, 92): isomorphic parallel forms covering visual discrimination, sound-alike recognition, and FDA/ISMP Tall Man lettering (`0–25` score and `% accuracy`). | Three psychometrically matched 25-item forms (`Form A`, `Form B`, `Form C`) built exclusively from the 50 audited FDA/ISMP LASA pairs — **100% orthographic & acoustic TML discrimination** (zero clinical/pharmacology items). |
| **Three-Wave Schedule** | Wave 1: **Pre-Test** (before use) → Wave 2: **Immediate Post-Test** (after use) → Wave 3: **1-Week Delayed Follow-Up** (`7 days` post-use) (`Sec. D & E`, pp. 84–88). | Longitudinal wave controller: `pre` (unlocked before Stage 1), `post` (unlocked upon completing Admin-configured curriculum milestone, default `24` Stages), and `retention` (unlocked `N` days after Post-Test, default `7` days). |
| **Perceived Usability (External Companion)** | Post-Study System Usability Questionnaire (`PSSUQ` v3, 16 items, `1–7` Likert) (`Sec. D`, pp. 85–86). | Exported learner IDs, timestamps, and cohort codes align cleanly for joining with external PSSUQ Google Form responses via `user_id` / `email` / `class_code`. |

---

## 2. Parallel-Form Equivalence (`Form A` vs. `Form B` Counterbalanced + `Form C`)

Using identical items on Pre-Test and Post-Test introduces **testing-effect / item-familiarity bias**, where accuracy gains can reflect memorizing specific prompt strings rather than transferable Tall Man Lettering (TML) discrimination.

To eliminate item carryover across the baseline and immediate post-test while preserving equivalent difficulty:

1. **Disjoint 50-Pair Partition (`Form A` $\cup$ `Form B` = all 50 pairs; `Form A` $\cap$ `Form B` = $\emptyset$):**
   - The 50 audited FDA/ISMP pairs in `src/data/lasaPairs.json` are grouped by Pharmacy Zone (Zone 1: `13`, Zone 2: `12`, Zone 3: `13`, Zone 4: `12`) and ranked within each Zone by normalized Levenshtein orthographic similarity:
     $$\text{Similarity}(A, B) = 1 - \frac{\text{Levenshtein}(a, b)}{\max(|a|, |b|)}$$
   - Pairs are snake-assigned within each Zone across **Form A (25 pairs)** and **Form B (25 pairs)** so each form matches in orthographic difficulty distribution (spanning high-similarity mid-word stems like `predniSONE`/`prednisoLONE` at $83.3\%$ and `cycloSERINE`/`cycloSPORINE` at $83.3\%$ alongside prefix/brand pairs like `HYDROmorphone`/`morphine` and `PriLOSEC`/`PROzac`).
2. **Form C (25-Item Isomorphic Delayed Retention Form):**
   - Draws `13` pairs from `Form A` and `12` pairs from `Form B` stratified across Zones (`7, 6, 6, 6`), systematically flipping the tested partner drug (`drugB` vs. `drugA`) and modality so learners do not repeat the exact same item from either Pre-Test or Post-Test (Admins may optionally switch Wave 3 to repeat the learner's `baseline` Pre-Test form in Settings if required by a strict repeated-measure protocol).
3. **Stratification Matrix (All Three 25-Item Forms):**

| Dimension | Form A (`25` items) | Form B (`25` items) | Form C (`25` items) |
| --- | --- | --- | --- |
| **Zone 1 (Storage)** | `7` (`28%`) | `6` (`24%`) | `7` (`28%`) |
| **Zone 2 (Shelving)** | `6` (`24%`) | `6` (`24%`) | `6` (`24%`) |
| **Zone 3 (Prescription Counter)** | `6` (`24%`) | `7` (`28%`) | `6` (`24%`) |
| **Zone 4 (Counseling Booth)** | `6` (`24%`) | `6` (`24%`) | `6` (`24%`) |
| **`visual_tml` (Official TML Spelling)** | `9` (`36%`) | `9` (`36%`) | `9` (`36%`) |
| **`partner_match` (Look-Alike Partner Selection)** | `7` (`28%`) | `7` (`28%`) | `7` (`28%`) |
| **`audio_hvpt` (Sound-Alike Auditory Discrimination)** | `5` (`20%`) | `5` (`20%`) | `5` (`20%`) |
| **`lowercase_baseline` (Baseline vs. Tall Man Contrast)** | `4` (`16%`) | `4` (`16%`) | `4` (`16%`) |
| **Mean Orthographic Similarity** | `~59.2%` (Lev `4.36`) | `~57.7%` (Lev `4.52`) | `~58.4%` (Lev `4.44`) |

4. **Automatic Counterbalancing Rule:**
   - Every learner receives a persistent alternating cohort assignment (`assigned_form = 'A' | 'B'`) deterministically hashed/alternated across the cohort registry (`Cohort A` vs. `Cohort B`):
     - **Sequence A (`assigned_form = 'A'`):** Pre-Test = `Form A` → Post-Test = `Form B` → Retention = `Form C` (or `Form A` in baseline-repeat mode).
     - **Sequence B (`assigned_form = 'B'`):** Pre-Test = `Form B` → Post-Test = `Form A` → Retention = `Form C` (or `Form B` in baseline-repeat mode).
   - Database columns `profiles.assigned_form`, `profiles.pre_form`, `profiles.post_form`, and `assessment_attempts.form_id` record exact form exposure for equivalence checks.

---

## 3. Strict Testing-Condition Integrity (Zero Measurement Contamination)

1. **Zero Mid-Test Answer Feedback:** No green/red banners, no `FeedbackDrawer`, no correct/incorrect chime SFX, and no answer-key reveal before submission.
2. **Zero Heart / SRS / Currency Mutations:** Assessment waves never deduct or restore Hearts, never mutate `srs_records` or `mistakes_queue`, and never show Pair Preview hints prior to or during the test.
3. **Anti-Seductive-Detail Runner:** No dancing Pilly sprites, no XP/Diamond particle fly-to-HUD animations, and no Sidebar or Mobile Bottom Navigation clutter inside `/assessment/:type`. All background music is stopped on mount.
4. **High-Precision Per-Item Telemetry (`item_responses` JSONB):**
   - `item_id` (e.g., `formA_q01_lasa_003`)
   - `pair_id` (canonical `lasa_001`–`lasa_050`)
   - `zone_id` (`1`–`4`) and `stage_id` (`level_001`–`level_024`)
   - `modality` (`visual_tml`, `partner_match`, `audio_hvpt`, `lowercase_baseline`)
   - `target_drug`, `distractor_drugs`, `selected_answer`, `correct_answer`, `is_correct`
   - `response_time_ms` (`performance.now()` delta from item visibility/render to Next/Submit commit)
   - `audio_replays_count` (sound-alike replay counter across `bella`, `eric`, `matilda`, `brian`)
   - `tab_blur_count` and `focus_lost_ms` (measured via `visibilitychange` + `window.blur`/`focus` to flag distraction or external lookups)
   - `orthographic_similarity_pct` & `levenshtein_distance`
5. **Single-Submission Lock & Draft Protection:** `beforeunload` warning + explicit `Save & Exit` draft recovery (`localStorage`), plus `UNIQUE (user_id, wave)` constraint in Supabase and local storage so each wave submits cleanly once. Completion summaries withhold per-item answer keys while subsequent waves remain pending.

---

## 4. Quantitative Metrics & Admin Export Specification

- **Wave Summary Metrics:** Valid $N$, missing/attrition counts, raw score mean (`0–25`) $\pm$ SD, accuracy percentage mean $\pm$ SD, median, min–max, and response latency (`mean_rt_ms`, `median_rt_ms`).
- **Paired Gain & Fluency Metrics (`Pre + Post` Completers):**
  - Raw Gain: $\Delta_i = \text{Post}\%_i - \text{Pre}\%_i$
  - Hake's Normalized Learning Gain:
    $$g_i = \begin{cases} \dfrac{\text{Post}\%_i - \text{Pre}\%_i}{100 - \text{Pre}\%_i}, & \text{if } \text{Pre}\%_i < 100 \\ 0, & \text{if } \text{Pre}\%_i = 100 \end{cases}$$
    plus cohort mean gain $\langle g \rangle = \frac{\overline{\text{Post}\%} - \overline{\text{Pre}\%}}{100 - \overline{\text{Pre}\%}}$ (reporting Low $<0.30$, Medium $0.30–0.69$, High $\ge 0.70$).
  - Response Latency Shift: $\Delta \text{RT}_i = \text{Post RT}_i - \text{Pre RT}_i$ (negative shift reflects faster cognitive recognition).
  - Supplementary Reliability & Paired Diagnostics: Form Kuder-Richardson 20 ($\text{KR-20}$), paired-samples $t$-statistic & Cohen's $d_z$, and non-parametric Wilcoxon signed-rank $W^+$ summary for exploratory thesis reporting.
- **CSV / JSON Exports:**
  1. `lasa-quest-paired-learner-summary-*.csv`: `user_id`, `display_name`, `first_name`, `last_name`, `email`, `birthday`, `age`, `class_code`, `assigned_form`, `pre_form`, `post_form`, `pre_score`, `pre_max_score`, `pre_pct`, `pre_mean_rt_ms`, `pre_median_rt_ms`, `pre_focus_loss_count`, `pre_completed_at`, `post_score`, `post_max_score`, `post_pct`, `post_mean_rt_ms`, `post_median_rt_ms`, `post_focus_loss_count`, `post_completed_at`, `retention_form`, `retention_score`, `retention_max_score`, `retention_pct`, `retention_mean_rt_ms`, `retention_completed_at`, `raw_gain_pct`, `hake_normalized_gain`, `rt_shift_ms`, `stages_completed`, `practice_sessions`, `srs_reviews`, `total_xp`, `daily_streak`, `last_active_date`.
  2. `lasa-quest-item-response-log-*.csv`: `user_id`, `display_name`, `class_code`, `assessment_wave`, `form_id`, `item_order`, `item_id`, `pair_id`, `zone_id`, `stage_id`, `modality`, `target_drug`, `selected_answer`, `correct_answer`, `is_correct`, `response_time_ms`, `audio_replays`, `tab_blur_count`, `focus_lost_ms`, `orthographic_similarity_pct`, `completed_at`.
  3. `lasa-quest-research-dataset-*.json`: Full structured cohort KPIs, settings, pair confusion matrix, learner summaries, and itemized responses.
