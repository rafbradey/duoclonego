# LASA-Quest Thesis 1 → Thesis 2 & 3 Final Defense Diagnostic Audit & Respondent-Ready Blueprint

> **Audit Mode:** Strictly **Read-Only Diagnostic Audit** (completed **2026-12-09**). Zero edits were made to `.agents/research/fullpaper/CNS-PROPOSAL-THESIS-DOCUMENT.docx`, `.agents/research/samplepaper/HLM-Final Thesis Document.pdf`, or `src/`.
>
> **Exact Audited Source Paths:**
> - **Our Thesis 1 Proposal (Read-Only):** `.agents/research/fullpaper/CNS-PROPOSAL-THESIS-DOCUMENT.docx` (`ITS200-1`, Mapúa University – Makati, September 2026; 520 paragraphs, 5 tables, 54 references; also mirrored in `docs/thesis-plan/CNS-PROPOSAL-THESIS-DOCUMENT (4).pdf` / `docs/thesis-plan/proposal.md`).
> - **Reference Completed VR Thesis (Read-Only):** `.agents/research/samplepaper/HLM-Final Thesis Document.pdf` (*e-Simul8: A Virtual Reality Simulation for Operating Procedures in Nursing Laboratory Education*, `ITS200-3`, Mapúa University – Makati, July 2025; 150 pages, 45 references, Appendices A–J).
> - **Supporting System & Psychometric Specifications:** `docs/thesis-plan/ASSESSMENT_DESIGN.md` (v3 fixed 48-hour protocol), `docs/thesis-plan/UAT_PROTOCOL.md` (v1.2), `docs/thesis-plan/RESEARCH_BACKING.md`, `docs/thesis-plan/CURRENT_TASK.md`, `docs/thesis-plan/google-forms-import/LASA_Quest_UAT_PSSUQ_Form.gs`, and `src/services/assessmentService.js`.
>
> **Manuscript Taxonomy & Literature Policy Enforced Throughout This Audit:**
> - Curriculum uses strictly **Zone** and **Stage** (never curriculum "levels").
> - Roles use strictly role-neutral terms: **Learner**, **Admin**, and **Zone Guide**. Legacy manuscript strings (`"pharmacy students"`, `"levels"`, `"educators"`) are quoted solely inside `[FLAGGED IN CURRENT DOCX]` audit rows for planned replacement.
> - Every recommended empirical reference is strictly published in **2020 or later (`>= 2020`)** with verified metadata/DOIs from `RESEARCH_BACKING.md` and `UAT_PROTOCOL.md`.

---

## Executive Diagnostic Summary

| Audit Dimension | Current Thesis 1 State (`CNS-PROPOSAL-THESIS-DOCUMENT.docx`) | Required Thesis 2 & 3 Final State (`ITS200-3`) | Severity |
| --- | --- | --- | --- |
| **Front Matter** | Has Title Page (`ITS200-1`), Recommendation Sheet, and TOC only. Missing **Abstract**, **Approval Sheet**, **Acknowledgment**, **List of Tables**, and **List of Figures**. | Complete Mapúa `ITS200-3` front matter with quantitative Abstract (populated post-data-collection), Approval Sheet, Acknowledgment, TOC, List of Tables, and List of Figures. | **CRITICAL** |
| **Chapter 1–3 Tense & Implementation Fidelity** | **166** future-tense `"will"` verbs in Chapter 3 alone; describes **25-item Google Forms** test (`15–20 min`), **one-week** follow-up, legacy arcade modes (`Look-Alike Spotter`, `Sound-Alike Detector`, `Tall Man Rescue`, `Dispensing Defense`, `LASA Survival Mode`), and `4-star` visible UI cap. | Past-tense completed-system narrative matching shipped v3 LASA-Quest: **1 ungraded UI Warm-Up + 12-item in-app counterbalanced probe** (`Form A`/`Form B`: `8` Trained Mastery + `4` Held-Out Novel Transfer), Stage-gated Post-Test (default `12` core Stages across Zones 1–2), **fixed 48-hour (2-day) delayed Retention** (`A→B→A` / `B→A→B`), external Google Forms **8-scenario UAT + 16-item PSSUQ v3**, `3` visible Platinum stars (`4` internal flawless score), and 50 audited FDA/ISMP pairs / 400 bundled HVPT audio clips. | **CRITICAL** |
| **Role-Neutral & Zone/Stage Taxonomy** | Contains **15** `"pharmacy student(s)"`, **4** `"educator(s)"`, and **63** `"level(s)"` occurrences (plus `1` `"fTable 1.4"` typo at `P83` and `5` run-on merged paragraphs in Ch. 2). | Clean role-neutral copy (**Learner**, **Admin**, **Zone Guide**) and strict **Zone / Stage** curriculum taxonomy (while preserving institutional cohort eligibility descriptions where mandated by adviser/panel). | **HIGH** |
| **Numeric Citations (`[1]–[54]`)** | **6 pre-2020 references** (`[2]` 2019, `[3]` 2015, `[33]` 2017, `[41]` 2018, `[44]` 2002, `[45]` 2017); **39 of 54** references appear out of strict sequential first-appearance order; **1 critical misattribution** (`P272` cites `[44]` Lewis PSSUQ for Iterative-Incremental SDLC instead of Pressman & Maxim); **3 inline year mismatches** (`P122`, `P124`, `P154`); **1 author misspelling** (`Justina` at `P120`); **32 non-standard inline bracket strings** (`[14: T. Justina, et al., 2021]`). | **59 strictly 2020+ references** numbered `1..59` in exact sequential first-appearance order using clean IEEE brackets (`[n]`), zero pre-2020 empirical entries, zero misattributions, and full verified DOIs (including `RESEARCH_BACKING.md` and `UAT_PROTOCOL.md` 2020+ literature). | **CRITICAL** |
| **Chapter 4 (Results & Discussion)** | **Absent** (Thesis 1 ends after Chapter 3 Section G + References). | Complete **Chapter 4** structured after `e-Simul8`'s Mapúa `ITS200-3` flow (Functionality Testing, UAT Results, Demographics, 12-Item Pre/Post/48-Hr Retention Accuracy & RT, Trained vs. Held-Out Transfer Subscale Gains & Hake's $g$, 16-Item PSSUQ v3 Subscales, Key Findings, Post-Evaluation Limitations, and Interpretation). | **CRITICAL (Missing)** |
| **Chapter 5 & Appendices** | **Absent**. | **Chapter 5** (Summary of Findings, Conclusions mapped 1-to-1 to Specific Objectives 1–4, Recommendations) + **Appendices A–H** (Informed Consent, External Google Forms UAT + PSSUQ v3 Instrument, Form A & Form B 12-Item Blueprints, System Architecture & Screenshots, Scoring Formulas, Defect/Retest Log, and Raw Statistical Output Placeholders). | **CRITICAL (Missing)** |

---

## Section 1: Thesis 1 → Thesis 2 & 3 Gap Analysis (Section-by-Section Audit)

Comparing our Thesis 1 manuscript (`CNS-PROPOSAL-THESIS-DOCUMENT.docx`) directly against the completed Mapúa `ITS200-3` reference thesis (`HLM-Final Thesis Document.pdf`, *e-Simul8*) exposes every structural gap required for Final Defense readiness.

### 1.1 Front Matter Audit

| Section | In Our Thesis 1? | In Sample VR Final (`e-Simul8`)? | Action Required for Thesis 2 & 3 |
| --- | --- | --- | --- |
| **Title Page** | Yes (`P0–P12`, course `ITS200-1`, `September 2026`) | Yes (`p. 1`, course `ITS200-3`, `July 2025`) | Update course code `ITS200-1` → `ITS200-3`, update defense date, and align title terminology with adviser-approved role-neutral phrasing. |
| **Recommendation Sheet** | Yes (`P14–P16`, Adviser Antonette D. Gabriel) | Omitted in final PDF (replaced in final bound copy) | Retain/update wording from `"thesis proposal"` to `"thesis manuscript"` for Oral Examination Committee submission. |
| **Approval Sheet** | **MISSING** | Omitted in PDF draft | **ADD** official Mapúa School of IT Approval Sheet with signature blocks for Thesis Adviser, Panel Chair, Panel Members, and Dean. |
| **Abstract** | **MISSING** | Yes (`p. 2`, past tense, concise 1-paragraph quantitative summary of build, `N`, PSSUQ subscale means, and primary evaluation outcomes) | **ADD** 200–300 word past-tense Abstract summarizing LASA-Quest architecture (React/Vite/Supabase/Vercel), 48-hour counterbalanced protocol (`N = __`), Pre/Post/Retention accuracy + Trained vs. Held-Out Transfer + Hake's $g$, Functional UAT pass rate, and 16-item PSSUQ v3 means (`SYSUSE`, `INFOQUAL`, `INTERQUAL`, `OVERALL`). |
| **Acknowledgment** | **MISSING** | Yes (`p. 3`, thanking adviser, faculty/institution, respondents, panelists, and cited authors) | **ADD** Acknowledgment naming Thesis Adviser (Antonette D. Gabriel), Mapúa University – Makati School of Information Technology, study respondents, faculty reviewers, and defense panelists (zero VR hardware donor language). |
| **Table of Contents** | Yes (`P28–P57`, ends at Ch. 3 + References) | Yes (`pp. 4–5`, includes Abstract, Acknowledgment, Ch. 1–5, References, Appendices A–J) | Regenerate Word TOC field covering Front Matter, Chapters 1–5, References, and Appendices A–H. |
| **List of Tables** | **MISSING** | **MISSING** (caused `e-Simul8` p. 86 to mislabel Table 5 as "Table 2") | **ADD** automated Word List of Tables; fix typo `"fTable 1.4"` at `P83` and audit sequential table numbering (`Table 1.1` through `Table 4.x`). |
| **List of Figures** | **MISSING** | **MISSING** (caused `e-Simul8` to duplicate Figure 39 on pp. 79 & 104) | **ADD** automated Word List of Figures covering Ch. 2 Existing Systems (`Figures 2.1–2.5`), Ch. 3 Architecture/SDLC/Use Cases/UI Screenshots (`Figures 3.1–3.x`), and Ch. 4 Data Charts (`Figures 4.1–4.x`). |

### 1.2 Chapter 1 & Chapter 2 Structural & Editorial Defects to Resolve

1. **Chapter 1 Scope, Objectives, & Research Questions (`P86–P115`) — Protocol & Taxonomy Reconciliation:**
   - **Research Sub-Question 3 (`P91`), Specific Objective 3 (`P100`), & Scope (`P108`):** Currently specify `"one week following application use"` and `"pharmacy students"`. Update (pending adviser sign-off on the revised runtime protocol) to document the **12-item in-app counterbalanced rapid probe** (`8` Trained Mastery + `4` Held-Out Novel Transfer items preceded by `1` ungraded UI Warm-Up), Stage-gated Immediate Post-Test (default `12` unique core Stages covering Zones 1–2), and **fixed 48-hour (2-day) delayed Retention follow-up**, alongside **8-scenario external Functional UAT** and **16-item PSSUQ v3**.
   - **Challenge Modes & Progression (`P73`, `P99`, `P103–P106`):** Remove legacy unshipped arcade names (`Look-Alike Spotter`, `Sound-Alike Detector`, `Tall Man Rescue`, `Dispensing Defense`, `LASA Survival Mode`) and describe the actual shipped curriculum: **4 Zones** (`Storage`, `Shelving`, `Prescription Counter`, `Counseling Booth`), **24 Stages** (`20` regular + `4` Unit Mastery), **50 audited FDA/ISMP LASA pairs**, **400 bundled static MP3 clips** across **4 HVPT voices** (`Jenny`, `Eric`, `Matilda`, `Brian`), **sample-aware Pair Previews** (`<= 2` pairs per cycle), **visual cap of 3 Platinum stars** on primary map/completion displays (`4` internal flawless rating / `96` total), **calm teaching/assessment screens** (Dancing Pilly restricted to Stage Loading & Victory), and **separate Class Zone progress isolation**.
   - **Table 1.4 Heading Typo (`P83`):** Fix `"fTable 1.4: Gap Analysis of Existing Systems"` → `"Table 1.4: Gap Analysis of Existing Systems"`.
   - **Shift Chapter 1 Scope & Objectives from Future Tense to Past Tense** for Thesis 2 & 3 (avoiding `e-Simul8`'s slip on pp. 12–14 where Scope remained in future tense!).
2. **Chapter 2 Formatting, Run-On Paragraphs, & Missing 2020+ Literature (`P116–P266`):**
   - **Fix 5 Broken/Merged Paragraph Boundaries:** Split merged study summaries at `P180` (`...nursing care [18] Facilitating nursing students'...`), `P220` (`...reduce errors [38], improving assessment...`), `P222` (`...inpatient setting: A systematic review [39]`), `P225` (`...medication errors [39] Human factors...`), and `P158` (`...A Fuzzy ANP Study Mahdavi et al. (2023)...`).
   - **Clean 32 Non-Standard Section-Heading Brackets:** Replace author-and-year bracket strings like `[14: T. Justina, et al., 2021]` with clean IEEE numeric brackets `[16]` (fixing misspelled `"Justina"` → `"Justinia"` and 3 wrong inline years: `P122` Lizano-Díez `2021`→`2020`, `P124` Bryan `2020`→`2021`, `P154` Heck `2010`→`2020`).
   - **Insert Brief 2020+ Subsections Grounding Shipped v3 Mechanics** (using exclusively verified 2020+ citations from `RESEARCH_BACKING.md` and `UAT_PROTOCOL.md` without overclaiming efficacy):
     - *Tall Man Lettering Empirical Evidence & Mixed Findings:* Lohmeyer et al. (2023) & Bhat & Gutzwiller (2026).
     - *Cognitive Load, Pair Pre-Training & High-Variability Phonetic Training (HVPT):* Castro-Alonso et al. (2021), Gorbunova et al. (2025), & Uchihara, Karas, & Thomson (2025).
     - *Contemporary PSSUQ Educational Technology Evaluation:* Vlachogianni & Tselios (2023) & Al-Tahat (2021).

### 1.3 Chapter 3 Tense Shift & Methodology Alignment Audit (`P267–P464`)

Our automated scan detected **166 occurrences of future-tense `"will"`** across Chapter 3 (including the explicit proposal disclaimer at `P301`: *"As this describes a proposed methodology, all development activities are framed in the future tense to reflect planned execution."*). For **Thesis 2 & 3**, Chapter 3 must be converted cleanly to **past tense** (matching `e-Simul8` pp. 34–93) and updated in five specific places:

| Chapter 3 Section | Current Proposal Content (`CNS-PROPOSAL-THESIS-DOCUMENT.docx`) | Required Thesis 2 & 3 Revision (Past Tense + v3 Fidelity) |
| --- | --- | --- |
| **Methodological Framework & SDLC (`P269–P301`)** | Future tense (`"will be guided"`, `"will structure"`). **Critical bug at `P272`:** cites `[44]` (Lewis 2002 PSSUQ) for Iterative-Incremental SDLC. | Shift to past tense; fix `P272` citation to Pressman & Maxim (`2020`, `New [52]`); add a **Development Version Control / Increment Log** table and **Unit / Integration / System Testing** subsection modeled on `e-Simul8` (`pp. 79–86`, documenting our `scripts/testAssessmentEngine.js`, `scripts/verifyAssessmentBrowser.js`, `auditStageCognitiveLoad.js`, `validateLasaAudio.js`, and `auditThemeSurfaces.js`). |
| **System Process Flow, Map, HUD, & Use Cases (`P302–P380`)** | Future tense; describes 4-star visible ratings, legacy arcade names, and omits the in-app `/assessment/:type` runner and `/admin` Research Analytics console. | Shift to past tense; add **System Screens & Descriptions** (modeled on `e-Simul8` pp. 63–79) documenting Learn Map, Pair Preview (`NewTermBriefing`), Practice Hub, Distraction-Free `/assessment/:type` Runner, and `/admin` Research Analytics Console; update Table 3.1 & Table 3.2 to reflect 3 visible Platinum stars (internal flawless rating `4`), `Zone`/`Stage` naming, and Admin cohort export use cases. |
| **Sec. A–C: Design, Locale, Respondents (`P381–P390`)** | Future tense; specifies `"pharmacy students"` at Mapúa University Makati and mentions Google Forms for all tests. | Shift to past tense; clarify actual data-gathering dates, supervised on-site/browser execution, and actual recruited vs. complete-case respondent counts (`N = __` recruited, `n = __` complete); apply role-neutral **Learner** / **Admin** / **Zone Guide** terminology where permitted by institutional scope. |
| **Sec. D–E: Research Instruments & Data Gathering (`P391–P419`)** | Describes **25-item Google Forms** cognitive test (`15–20 min`) and **one-week** follow-up; omits Functional UAT checklist and includes researcher-defined PSSUQ cutoff bands (`P401–P407`). | Reconcile explicitly with shipped v3 protocol (with adviser/panel approval note): **(1) In-App 12-Item Counterbalanced Rapid Probe** (`1` ungraded UI Warm-Up `SUMAtriptan` + `8` Trained Mastery from Zones 1–2 + `4` Held-Out Novel Transfer disjoint pairs; `Form A` vs. `Form B`, sequences `A→B→A` / `B→A→B`; `performance.now()` latency & tab-blur telemetry; zero mid-test feedback/economy mutations; Stage-gated Immediate Post-Test after default `12` unique core Stages; **fixed 48-hour [2-day] delayed Retention** anchored to Post `completed_at`, supported by 2020+ sources Yang et al. 2021, Radvansky et al. 2022, Brodt et al. 2023); **(2) External Google Forms Evaluation** containing **Part 1: 8-Scenario Functional UAT (`UAT-01`–`UAT-08`)**, **Part 2: Standard 16-Item PSSUQ v3** (`1 = Strongly Agree [Best]` to `7 = Strongly Disagree [Worst]`, paired N/A exclusion, administered once after Immediate Post-Test), and **Part 3: 3 Open-Ended Qualitative Prompts (`QUAL_01`–`QUAL_03`)**. Keep numerical PSSUQ scores alongside published 2023 benchmark reporting (`Phang et al., 2023` Table 3; `Vlachogianni & Tselios, 2023`) rather than treating researcher-defined ranges as validated psychometric cutoffs. |
| **Sec. F–G: Sampling & Statistical Treatment (`P420–P464`)** | Precision formula (`n = 41`, `N ≈ 49–50` recruited with 15% attrition using Phang et al. 2023 SD = 1.46); descriptive scoring for `0–25` raw items. | Update denominator to **`0–12` overall (`0–8` Trained, `0–4` Held-Out Transfer)**; add explicit formulas for **Overall / Trained / Transfer Percentage Accuracy**, **Raw Gain ($\Delta$ percentage points)**, **Hake's Normalized Gain ($g = (\text{Post} - \text{Pre}) / (100 - \text{Pre})$, undefined/null when $\text{Pre} = 100$)**, **Response Latency Shift ($\Delta \text{RT}_{\text{ms}}$)**, **Functional UAT Pass/Minor Issue/Fail Rates**, and exact **PSSUQ v3 Subscale Means** (`SYSUSE` = Items 1–6 / 6, `INFOQUAL` = Items 7–12 / 6, `INTERQUAL` = Items 13–15 / 3, `OVERALL` = Items 1–16 / 16, excluding intentional N/A and unresolved conflicts). Explicitly note that primary reporting remains **descriptive quantitative** (mean $\pm$ SD, median, range, valid $N$, attrition); mark paired-samples $t$-test / Wilcoxon signed-rank as *optional exploratory extensions* subject to panel preference. |

### 1.4 Missing Post-Proposal Chapters & Appendices Required for Thesis 2 & 3

1. **Chapter 4: Results and Discussion (Currently 100% Missing)** — Adopt `e-Simul8`'s clear Mapúa `ITS200-3` chapter architecture upgraded for LASA-Quest's cognitive + usability design:
   - **4.1 System Functionality & Automated Verification Testing** (Module test matrix mirroring `e-Simul8` Table 6: Authentication, Zone/Stage Map, Pair Preview, HVPT Audio, Smart Weakness Practice, 12-Item Runner, 48-Hour Gate, Dark/Light Themes, `/admin` CSV Export).
   - **4.2 External User Acceptance Testing (UAT) Results** (Learner Evaluators `UAT-01`–`UAT-07` & Admin Evaluators `UAT-08` Pass / Minor Issue / Fail tables + Defect Resolution & Retest Log mirroring `e-Simul8` Tables 7–9).
   - **4.3 Respondent Demographic Profile & 48-Hour Retention Funnel** (Recruited $N$, Baseline $n$, Post-Test $n$, 48-Hour Retention $n$, Attrition %, Age/Sex/Device/Cohort breakdown, and actual observed Post-to-Retention elapsed hours).
   - **4.4 Cognitive Assessment Outcomes: Pre-Test, Immediate Post-Test, and 48-Hour Retention** (Overall Accuracy %, Raw Score `/12`, Mean/Median Response Latency `ms`, Form A vs. Form B counterbalance check, and Trained Mastery vs. Held-Out Novel Transfer Subscale Gains + Hake's Normalized Gain $g$).
   - **4.5 Perceived Usability Evaluation (16-Item PSSUQ Version 3)** (Subscale `SYSUSE`, `INFOQUAL`, `INTERQUAL`, `OVERALL` Mean $\pm$ SD, N/A coverage disclosure, Item-Level table, and descriptive comparison against Phang et al. 2023 Table 3 / Vlachogianni & Tselios 2023 reference means — with Learner and Admin pilot responses reported separately).
   - **4.6 Qualitative Feedback Synthesis (`QUAL_01`–`QUAL_03`)** (Thematic summary of most helpful features, friction points, and improvement suggestions).
   - **4.7 Key Findings, Limitations After Evaluation, and Interpretation of the Study** (Mirroring `e-Simul8` Sections 4.2–4.4, explicitly keeping literature findings, software audits, and human evaluation outcomes distinct without claiming clinical efficacy or causal proof).
2. **Chapter 5: Summary, Conclusions, and Recommendations (Currently 100% Missing)** —
   - **5.1 Summary of Findings** (concise quantitative digest across Cognitive 48-hour waves, Functional UAT, and PSSUQ v3).
   - **5.2 Conclusions** (mapped 1-to-1 to Specific Objectives 1, 2, 3, and 4 and the overarching Research Question).
   - **5.3 Recommendations** (curricular integration, independent psychometric item/form validation with larger multi-institution cohorts, longer retention windows beyond 48 hours, comparative control-group trials, and live authenticated clinical-educator CMS authoring).
3. **Appendices A–H (Currently 100% Missing)** —
   - **Appendix A:** Institutional Permission Letter & Informed Consent Form (mirroring `e-Simul8` Appendix E + Ch. 3 ethical disclosure).
   - **Appendix B:** External Google Forms Functional UAT (`UAT-01`–`UAT-08`) + Standard 16-Item PSSUQ v3 + Qualitative Prompts Instrument (`docs/thesis-plan/UAT_PROTOCOL.md` & `LASA_Quest_UAT_PSSUQ_Import.csv`).
   - **Appendix C:** Counterbalanced 12-Item Parallel Form Blueprints (`Form A` & `Form B`: 8 Trained Mastery + 4 Held-Out Novel Transfer pairs + 1 Ungraded Warm-Up `SUMAtriptan` — exact item bank specification from `src/data/assessmentForms.js`).
   - **Appendix D:** Scoring Formulas & Psychometric Calculation Reference (mirroring `e-Simul8` Appendix I: Accuracy, Trained/Transfer Subscales, Hake's $g$, Latency Shift, PSSUQ v3 N/A-excluded means).
   - **Appendix E:** System Architecture, Database Schema (`supabase/migrations/20261207_assessments_and_admin_analytics.sql`), & UI Walkthrough Screenshots (Learn Map, Pair Preview, Practice Hub, Distraction-Free Assessment Runner, Admin Analytics Console).
   - **Appendix F:** Automated Verification & Software Quality Audit Logs (`lint`, `auditThemeSurfaces`, `auditStageCognitiveLoad`, `validateLasaAudio`, `testAssessmentEngine`, `verifyAssessmentBrowser`).
   - **Appendix G:** Raw Statistical Output Placeholders (SPSS / Jamovi / R export tables for Paired Learner Summary CSV, Item-Level Log CSV, and PSSUQ v3 CSV).
   - **Appendix H:** Documentation of Supervised Data Gathering Sessions (anonymized session photos/logs, mirroring `e-Simul8` Appendix J).

---

## Section 2: Cascading Numeric Citation Audit & Complete `Old [n] → New [n]` Remapping Map

### 2.1 Diagnostic Findings in `CNS-PROPOSAL-THESIS-DOCUMENT.docx` (`[1]–[54]`)

Every bracketed citation in the manuscript body, tables, and References list was parsed programmatically (`54` entries total: `0` missing-from-References, `0` orphaned-in-References). Four critical defect classes were identified:

1. **Six (6) Pre-2020 References Violating the 2020+ Rule:**
   - **Old `[2]`** — S. Koivisto & J. Hamari (**2019**) *(2×: P63, P74)* → **REMOVE**; replace with existing 2020 meta-analysis `Sailer & Homner (2020)` (promoted to **New `[2]`**).
   - **Old `[3]`** — D. Dicheva et al. (**2015**) *(2×: P63, P74)* → **REMOVE**; replace with existing 2020 meta-analysis `Bai, Hew, & Huang (2020)` (promoted to **New `[3]`**).
   - **Old `[33]`** — R. N. Landers, K. N. Bauer, & R. C. Callan (**2017**) *(2×: P207, P208)* → **REMOVE**; consolidate goal-setting/competence claims into existing `Ryan & Deci (2020)` (**New `[40]`**) and `Zainuddin et al. (2020)` (**New `[41]`**).
   - **Old `[41]`** — I. Bindoff, G. Hancock, & T. Garland (**2018**, *Pharmacy Simulator*) *(5×: T2R2, P235, P236, P237, P263)* → **UPDATE/REPLACE**: software product URL citation — update access/release citation year to current `2026` platform access (consistent with `UpDraft Rx` 2026 and `LASARx` 2026) or replace with a 2020+ peer-reviewed pharmacy simulation paper.
   - **Old `[44]`** — J. R. Lewis (**2002**, *PSSUQ*) *(11×: P264, **P272 [MISATTRIBUTED]**, P286, P384, P392, P399 ×3, P408, P459, P463)* → **REMOVE** pre-2020 entry from References list (retain `"developed by Lewis / IBM"` historical attribution in prose per `UAT_PROTOCOL.md`) and cite verified 2020+ PSSUQ papers: **New `[49]`** `Vlachogianni & Tselios (2023)`, **New `[50]`** `Al-Tahat (2021)`, and **New `[58]`** `Phang et al. (2023)`.
   - **Old `[45]`** — S. Loeb et al. (**2017**, *Descriptive Analysis in Education*) *(3×: P264, P383, P453)* → **REMOVE**; consolidate into existing 2023 methodology text `Creswell & Creswell (2023)` (**New `[51]`**).
2. **Severe Out-of-Sequence Numeric Ordering (`39` of `54` Citations Out of Strict First-Appearance Order):**
   - Chapter 1 Table 1.4 (`T2R1–T2R5`) jumps from `[15]` directly to `[40, 41, 42, 43]`, then drops back to `[16]` at `P114`.
   - Chapter 2 (`P193–P195`) jumps from `[31]` to `[52, 53, 54]`, then drops back to `[32, 34, 33, 35, 36, 37, 38, 39]` (and cites `[34]` before `[33]`).
   - Chapter 3 (`P385`) cites `[49]` before `[48]` (`P421`).
3. **Critical Misattribution & Factual Citation Errors:**
   - **`P272` (Chapter 3 Methodological Framework):** Cites `[44]` (Lewis 2002 PSSUQ!) as the authority for the **Iterative-Incremental SDLC Model** — must be re-pointed to `Pressman & Maxim (2020)` (**New `[52]`**).
   - **`P120`:** Misspells `"T. Justina"` → should be `"T. Justinia"` (`[14]` → **New `[16]`**).
   - **`P122`:** Inline heading states `2021` for `Lizano-Díez et al.`, whereas References entry is `2020` (`[15]` → **New `[17]`**).
   - **`P124`:** Inline heading states `2020` for `Bryan et al.`, whereas References entry is `2021` (`[10]` → **New `[12]`**).
   - **`P154`:** Inline heading states **`2010`** for `Heck et al.` (a decade off!), whereas References entry is **`2020`** (`[26]` → **New `[32]`**).
   - **`P193`:** Malformed bracket `[29: Sailer, et al., 2020, Khaldi, et al., 52]` reverses number placement (`52` after `et al.`).
4. **32 Non-Standard Inline Heading Brackets:** Chapter 2 headings embed full author/year strings inside numeric brackets (e.g., `[18: C. Huang, H.-Y. Pan, and S.-H. Cao, 2024]`). Standardize all 32 to clean IEEE numeric brackets (`[24]`) during the Thesis 2 & 3 editing pass.

### 2.2 Complete Cascading `Old [n] → New [n]` Remapping Table (`54 Old → 59 Strictly 2020+ Sequential References`)

> **Cascading Rule Applied:** Removing 5 pre-2020 references (`Old [2], [3], [33], [44], [45]`), reordering out-of-sequence citations (`Old [40–43], [52–54], [34], [49]`) into strict first-appearance order, and inserting **10 verified 2020+ references** from `RESEARCH_BACKING.md` and `UAT_PROTOCOL.md` yields **59 strictly sequential 2020+ references (`New [1]`–`New [59]`)**. Every subsequent citation shifts deterministically as shown below.

| New `[n]` | Old `[n]` | Cascade Shift ($\Delta$) | Action | Year | First Appearance | Author / Short Title & Exact Edit Instruction |
| :---: | :---: | :---: | --- | :---: | --- | --- |
| **`[1]`** | `[1]` | `0` | KEEP | 2023 | Ch.1 `P63` | Zohari et al. (2023) — Gamification/GBL scientometrics. Fix heading bracket at `P184`. |
| **`[2]`** | `[29]` | `-27` | PROMOTE (Replaces Old `[2]`) | 2020 | Ch.1 `P63` | Sailer & Homner (2020) — Gamification meta-analysis. Replaces pre-2020 Koivisto & Hamari (`Old [2]`) at `P63`, `P74` and shifts all Old `[29]` sites (`8×`). |
| **`[3]`** | `[28]` | `-25` | PROMOTE (Replaces Old `[3]`) | 2020 | Ch.1 `P63` | Bai, Hew, & Huang (2020) — Gamification learning outcomes meta-analysis. Replaces pre-2020 Dicheva et al. (`Old [3]`) at `P63`, `P74` and shifts Old `[28]` at `P191`. |
| **`[4]`** | `[4]` | `0` | KEEP | 2024 | Ch.1 `P64` | WHO (2024) — Patient safety fact sheet (`3×`). |
| **`[5]`** | `[5]` | `0` | KEEP | 2024 | Ch.1 `P64` | WHO (2024) — Medication without harm policy brief (`5×`). |
| **`[6]`** | `[6]` | `0` | KEEP | 2024 | Ch.1 `P64` | Ramamurthy, Chitra, & Kavitha (2024) — Simulation vs. traditional teaching (`7×`). |
| **`[7]`** | `[7]` | `0` | KEEP | 2023 | Ch.1 `P65` | WHO (2023) — Medication safety for LASA medicines (`10×`). |
| **`[8]`** | `[8]` | `0` | KEEP | 2024 | Ch.1 `P65` | Supapaan et al. (2024) — LASA medication errors (`6×`). |
| **`[9]`** | `[9]` | `0` | KEEP | 2023 | Ch.1 `P69` | ISMP (2023) — List of Look-Alike Drug Names with Tall Man Letters (`8×`). |
| **`[10]`** | *NEW* | `NEW (+1)` | **INSERT NEW (2020+)** | 2023 | Ch.1 `P71` | **Lohmeyer et al. (2023)** — Randomized in situ TML syringe-label simulation (*BMJ Qual. Saf.*, `10.1136/bmjqs-2021-014438`). Triggers `+1` cascade from here onward. |
| **`[11]`** | *NEW* | `NEW (+2)` | **INSERT NEW (2020+)** | 2026 | Ch.1 `P71` | **Bhat & Gutzwiller (2026)** — TML systematic literature review (*Human Factors in Healthcare*, `10.1016/j.hfh.2026.100123`). Triggers `+2` cascade; balances claims by noting mixed TML findings. |
| **`[12]`** | `[10]` | `+2` | CASCADE SHIFT | 2021 | Ch.1 `P71` | Bryan et al. (2021) — LASA name confusion drivers (`8×`). Fix inline heading year `2020` → `2021` at `P124`. |
| **`[13]`** | `[11]` | `+2` | CASCADE SHIFT | 2020 | Ch.1 `P71` | QUM Learning (2020) — Medication safety v3 (`2×`). |
| **`[14]`** | `[12]` | `+2` | CASCADE SHIFT | 2023 | Ch.1 `P72` | Xu et al. (2023) — Game-based learning in medical education (`14×`). |
| **`[15]`** | `[13]` | `+2` | CASCADE SHIFT | 2023 | Ch.1 `P72` | Shortt et al. (2023) — Duolingo/MALL gamification systematic review (`15×`). |
| **`[16]`** | `[14]` | `+2` | CASCADE SHIFT | 2021 | Ch.1 `P76` | Justinia et al. (2021) — CDSS alert overrides (`7×`). Fix author spelling `Justina` → `Justinia` at `P120`. |
| **`[17]`** | `[15]` | `+2` | CASCADE SHIFT | 2020 | Ch.1 `P76` | Lizano-Díez et al. (2020) — LASA prevention strategies (`6×`). Fix inline heading year `2021` → `2020` at `P122`. |
| **`[18]`** | `[40]` | `-22` | REORDER (Ch.1) | 2023 | Ch.1 `T2R1` | Khera et al. (2023) — MyDispense scoping review (`10×`). Moved from out-of-order `[40]` into Table 1.4 sequence. |
| **`[19]`** | `[41]` | `-22` | REORDER + UPDATE | 2026* | Ch.1 `T2R2` | Bindoff, Hancock, & Garland (*Pharmacy Simulator*, `5×`). **FLAG:** Currently dated `2018`; update to `2026` platform access/version or swap with a 2020+ peer-reviewed pharmacy simulator study. |
| **`[20]`** | `[42]` | `-22` | REORDER (Ch.1) | 2026 | Ch.1 `T2R4` | Scott (2026) — UpDraft Rx (`5×`). Moved from out-of-order `[42]`. |
| **`[21]`** | `[43]` | `-22` | REORDER (Ch.1) | 2026 | Ch.1 `T2R5` | PharmaNUS (2026) — LASARx (`5×`). Moved from out-of-order `[43]`. |
| **`[22]`** | `[16]` | `+6` | CASCADE SHIFT | 2024 | Ch.1 `P114` | UN Statistics Division (2024) — SDG Report 2024 (`1×`). |
| **`[23]`** | `[17]` | `+6` | CASCADE SHIFT | 2020 | Ch.2 `P126` | Emmerton et al. (2020) — LASA similarity detection software (`6×`). |
| **`[24]`** | `[18]` | `+6` | CASCADE SHIFT | 2024 | Ch.2 `P133` | Huang, Pan, & Cao (2024) — HCI in nursing information (`8×`). |
| **`[25]`** | `[19]` | `+6` | CASCADE SHIFT | 2023 | Ch.2 `P135` | Mahdavi Ardestani et al. (2023) — E-learning effectiveness in healthcare (`7×`). |
| **`[26]`** | `[20]` | `+6` | CASCADE SHIFT | 2025 | Ch.2 `P137` | Tchijevitch et al. (2025) — Medication error report analysis scoping review (`5×`). |
| **`[27]`** | `[21]` | `+6` | CASCADE SHIFT | 2026 | Ch.2 `P138` | Guntschnig et al. (2026) — Systems approach to medication errors (`4×`). |
| **`[28]`** | `[22]` | `+6` | CASCADE SHIFT | 2023 | Ch.2 `P139` | Almalki, Alsehli, & Khayyat (2023) — Technology to reduce medication errors (`4×`). |
| **`[29]`** | `[23]` | `+6` | CASCADE SHIFT | 2023 | Ch.2 `P139` | Awad et al. (2023) — Human factors in electronic medication systems (`9×`). |
| **`[30]`** | `[24]` | `+6` | CASCADE SHIFT | 2022 | Ch.2 `P141` | Chang, Chung, & Yang (2022) — Distance gamified simulations (`5×`). |
| **`[31]`** | `[25]` | `+6` | CASCADE SHIFT | 2024 | Ch.2 `P141` | Dube et al. (2024) — Assessment and learning environments (`4×`). |
| **`[32]`** | `[26]` | `+6` | CASCADE SHIFT | 2020 | Ch.2 `P154` | Heck et al. (2020) — Three cases of LASA confusion (`3×`). **Fix inline heading typo `2010` → `2020` at `P154`!** |
| **`[33]`** | `[27]` | `+6` | CASCADE SHIFT | 2022 | Ch.2 `P156` | Aronson (2022) — AI in pharmacovigilance (`2×`). |
| **`[34]`** | `[30]` | `+4` | CASCADE SHIFT | 2020 | Ch.2 `P192` | Wise (2020) — Test-taking disengagement / rapid guessing (`1×`). |
| **`[35]`** | `[31]` | `+4` | CASCADE SHIFT | 2021 | Ch.2 `P192` | Sinha & Kapur (2021) — Productive failure meta-analysis (`2×`). |
| **`[36]`** | `[52]` | `-16` | REORDER (Ch.2) | 2023 | Ch.2 `P193` | Khaldi, Bouzidi, & Nader (2023) — Gamification in higher education (`5×`). Fix malformed bracket `Khaldi, et al., 52` at `P193`. |
| **`[37]`** | `[53]` | `-16` | REORDER (Ch.2) | 2023 | Ch.2 `P195` | Grabner-Hagen & Kingsley (2023) — Scaffolded quest gamification (`4×`). |
| **`[38]`** | `[54]` | `-16` | REORDER (Ch.2) | 2021 | Ch.2 `P195` | Scholz, Komornicka, & Moore (2021) — Quest-based course design (`4×`). |
| **`[39]`** | `[32]` | `+7` | CASCADE SHIFT | 2020 | Ch.2 `P197` | Guskey (2020) — Mastery learning & grading discretization (`7×`). |
| **`[40]`** | `[34]` | `+6` | REORDER + SHIFT | 2020 | Ch.2 `P197` | Ryan & Deci (2020) — Self-Determination Theory (`4×`). Absorbs competence/goal-setting claim after removing pre-2020 `Old [33]`. |
| **`[41]`** | `[35]` | `+6` | CASCADE SHIFT | 2020 | Ch.2 `P213` | Zainuddin et al. (2020) — Gamification learning & instruction review (`2×`). Co-absorbs `Old [33]` goal-setting indicator claim. |
| **`[42]`** | `[36]` | `+6` | CASCADE SHIFT | 2021 | Ch.2 `P213` | Latimier, Peyre, & Ramus (2021) — Spaced retrieval practice meta-analysis (`2×` + Ch.3 reuse). |
| **`[43]`** | *NEW* | `NEW (+7)` | **INSERT NEW (2020+)** | 2021 | Ch.2 `P213+` | **Castro-Alonso et al. (2021)** — Five strategies for cognitive load optimization (*Educ. Psychol. Rev.*, `10.1007/s10648-021-09606-9`). Supports calm, chunked instructional UI. |
| **`[44]`** | *NEW* | `NEW (+8)` | **INSERT NEW (2020+)** | 2025 | Ch.2 `P213+` | **Gorbunova et al. (2025)** — Pre-training cognitive load (*Front. Psychol.*, `10.3389/fpsyg.2025.1628047`). Supports optional Pair Preview (`NewTermBriefing`). |
| **`[45]`** | *NEW* | `NEW (+9)` | **INSERT NEW (2020+)** | 2025 | Ch.2 `P213+` | **Uchihara, Karas, & Thomson (2025)** — HVPT meta-analysis (*Stud. Second Lang. Acquis.*, `10.1017/S0272263125100879`). Supports 4-voice acoustic pronunciation design. |
| **`[46]`** | `[37]` | `+9` | CASCADE SHIFT | 2021 | Ch.2 `P218` | Ratanto et al. (2021) — Workload and medication errors (`5×`). |
| **`[47]`** | `[38]` | `+9` | CASCADE SHIFT | 2020 | Ch.2 `P222` | Vasel (2020) — Cognitive load & errors in simulated care (`5×`). |
| **`[48]`** | `[39]` | `+9` | CASCADE SHIFT | 2020 | Ch.2 `P226` | Knols et al. (2020) — Usability of medication CDSS (`5×`). |
| **`[49]`** | *NEW* | `NEW` | **INSERT NEW (Replaces Old `[44]`)** | 2023 | Ch.2 `P264` | **Vlachogianni & Tselios (2023)** — PSSUQ in educational technology systematic review (*Sustainability*, `10.3390/su151712954`). Replaces pre-2020 Lewis (`Old [44]`) across all PSSUQ sites (`10×`). |
| **`[50]`** | *NEW* | `NEW` | **INSERT NEW (Co-replaces Old `[44]`)** | 2021 | Ch.2 `P264` | **Al-Tahat (2021)** — 16-item, 3-factor PSSUQ psychometric validation (*Int. J. Hum.-Comput. Interact.*, `10.1080/10447318.2021.1913844`). Co-replaces `Old [44]`. |
| **`[51]`** | `[47]` | `+4` | SHIFT + CONSOLIDATE | 2023 | Ch.2 `P264` | Creswell & Creswell (2023) — Research Design 6th ed. Replaces pre-2020 Loeb et al. (`Old [45]`) at `P264`, `P383`, `P453` + existing Ch.3 sites (`3×`). |
| **`[52]`** | `[46]` | `+6` | CASCADE SHIFT + FIX | 2020 | Ch.3 `P272` | Pressman & Maxim (2020) — Software Engineering 9th ed. (`3×` + **fixes misattributed `Old [44]` at `P272`**). |
| **`[53]`** | `[49]` | `+4` | REORDER + SHIFT | 2024 | Ch.3 `P385` | Ahmed (2024) — Sampling technique & sample size guide (`5×`). Moved before Polit & Beck to match first appearance (`P385` vs. `P421`). |
| **`[54]`** | *NEW* | `NEW` | **INSERT NEW (2020+)** | 2021 | Ch.3 `P394` | **Yang et al. (2021)** — Testing boosts learning meta-analysis (*Psychol. Bull.*, `10.1037/bul0000309`). Motivates disjoint Form A/B & withheld mid-test feedback. |
| **`[55]`** | *NEW* | `NEW` | **INSERT NEW (2020+)** | 2022 | Ch.3 `P394` | **Radvansky et al. (2022)** — Memory retention and forgetting across intervals (*J. Exp. Psychol. Learn. Mem. Cogn.*, `10.1037/xlm0001110`). Motivates explicit delayed measurement schedule. |
| **`[56]`** | *NEW* | `NEW` | **INSERT NEW (2020+)** | 2023 | Ch.3 `P394` | **Brodt et al. (2023)** — Sleep-related systems memory consolidation (*Neuron*, `10.1016/j.neuron.2023.03.005`). Motivates intervening nights in fixed 48-hour follow-up. |
| **`[57]`** | `[48]` | `+9` | CASCADE SHIFT | 2021 | Ch.3 `P421` | Polit & Beck (2021) — Generating and Assessing Evidence 11th ed. (`1×`). |
| **`[58]`** | `[50]` | `+8` | CASCADE SHIFT | 2023 | Ch.3 `P433` | Phang et al. (2023) — Digital health PSSUQ study (*JMIR Hum. Factors*, `10.2196/42167`). Supports sample planning (SD = 1.46) AND Table 3 PSSUQ historical benchmark means/99% CIs. |
| **`[59]`** | `[51]` | `+8` | CASCADE SHIFT | 2025 | Ch.3 `P450` | Aloum et al. (2025) — Web-based pharmacology gamification cohort benchmark (`1×`). |

#### Retired Pre-2020 References Summary (Zero Pre-2020 Entries Remaining in Final List)

| Retired Old `[n]` | Author & Year | Reason for Removal | Replacement in Final `New [1]–[59]` List |
| :---: | --- | --- | --- |
| `Old [2]` | Koivisto & Hamari (2019) | Pre-2020 | **New `[2]`** Sailer & Homner (2020) |
| `Old [3]` | Dicheva et al. (2015) | Pre-2020 | **New `[3]`** Bai, Hew, & Huang (2020) |
| `Old [33]` | Landers, Bauer, & Callan (2017) | Pre-2020 | **New `[40]`** Ryan & Deci (2020) & **New `[41]`** Zainuddin et al. (2020) |
| `Old [44]` | Lewis (2002) | Pre-2020 (+ misattributed at `P272`) | Name Lewis/IBM in prose; cite **New `[49]`** Vlachogianni & Tselios (2023), **New `[50]`** Al-Tahat (2021), **New `[58]`** Phang et al. (2023); fix `P272` → **New `[52]`** Pressman & Maxim (2020) |
| `Old [45]` | Loeb et al. (2017) | Pre-2020 | **New `[51]`** Creswell & Creswell (2023) |

> **Execution Guardrail for Next Phase (When Editing `.docx`):** Always apply bracket replacements via a **single-pass dictionary substitution** (`Old → Temp Token → New`) rather than sequential Find-and-Replace, so `[10] → [12]` never collides with an existing `[12] → [14]`. Also remember **never** to cite the deprecated/misattributed DOIs explicitly blacklisted in `RESEARCH_BACKING.md` (line 41).

---

## Section 3: VR-to-LASA-Quest Transfer Matrix (`e-Simul8` → `LASA-Quest`)

Comparing `.agents/research/samplepaper/HLM-Final Thesis Document.pdf` (*e-Simul8*, `ITS200-3`, July 2025) against our web application thesis distinguishes **Mapúa `ITS200-3` structural conventions worth adopting** from **VR-specific artifacts and defects that must be excluded**.

### 3.1 Applicable Structural Patterns to Adopt for LASA-Quest

| `e-Simul8` Pattern (Page Ref.) | Why It Strengthens LASA-Quest | Exact Adaptation for LASA-Quest |
| --- | --- | --- |
| **Quantitative Past-Tense Abstract** (`p. 2`) | Mapúa `ITS200-3` panelists expect immediate metrics on Page 2 (tech stack, respondent $N$, PSSUQ subscales, primary outcomes). | Summarize React/Vite/Supabase/Vercel architecture, 48-hour counterbalanced protocol ($N$, Pre/Post/Retention %, Trained vs. Transfer %, Hake's $g$), Functional UAT pass rate, and 16-item PSSUQ v3 means. |
| **Ch. 3 System Screens & Walkthrough** (`pp. 63–79`) | Visually proves every implemented feature exists and matches Scope & Use Cases before presenting results. | Add past-tense annotated screenshots of **Learn Map (4 Zones / 24 Stages)**, **Pair Preview (`NewTermBriefing`)**, **Practice Hub**, **Calm `/assessment/:type` Runner**, and **`/admin` Research Analytics Console**. |
| **Ch. 3 Unit, Integration, System Testing + Version Log** (`pp. 79–86`) | Demonstrates disciplined engineering verification separate from human evaluation. | Document automated verification gates (`npm run lint`, `auditThemeSurfaces.js`, `auditStageCognitiveLoad.js`, `validateLasaAudio.js` 400/400 clips, `testAssessmentEngine.js`, `verifyAssessmentBrowser.js` at `1280×800` & `390×844`) plus a concise Phase 1–8 Version Control table. |
| **Ch. 3 Ethical & Data Privacy Enumeration** (`pp. 87–88`) | Cleanly documents Informed Consent, anonymization, and restricted research access prior to human data gathering. | Document pseudonymous Tester/Learner IDs, voluntary opt-out, Supabase RLS enforcement, and external Google Forms consent gate. |
| **Ch. 4 Functionality Testing + UAT Pass/Fail + Minor Issue Retest Tables** (`pp. 94–103`, Tables 6–9) | Separates developer QA (`FT-001`–`FT-010`) from end-user UAT (`UAT-01`–`UAT-08`) and logs exact defect resolutions and retest dates. | Directly adopt this 3-table cadence using our **8-scenario UAT protocol** (`UAT-01`–`UAT-07` Learner Evaluators, `UAT-08` Admin Evaluators) + Minor Issue Retest Log. |
| **Ch. 4 Four-Part Discussion Flow** (`4.1 Data Presentation`, `4.2 Key Findings`, `4.3 Limitations After Evaluation`, `4.4 Interpretation`, `pp. 104–120`) | Gives defense panelists a clean, scannable transition from raw tables to scholarly reflection and transparent study limits. | Adopt exact `4.1–4.7` cadence, adding dedicated cognitive sections (48-hour accuracy/RT + Trained vs. Held-Out Transfer) that `e-Simul8` lacked. |
| **Ch. 5 Objective-Mapped Conclusions & Concrete Future Work** (`pp. 121–123`) | Systematically proves every Specific Objective was satisfied without overclaiming beyond study delimitations. | Map Chapter 5 conclusions 1-to-1 against Specific Objectives 1–4; ground recommendations in actual post-evaluation limitations (e.g., 48-hour short-term window, single-institution purposive sample, independent psychometric validation). |

### 3.2 Non-Applicable VR Elements & Reference-Paper Defects to EXCLUDE

| `e-Simul8` Element / Defect (Page Ref.) | Category | Why It Must Be Excluded or Fixed in LASA-Quest |
| --- | --- | --- |
| **VR Hardware, Unity, Meta Quest 2/3, OpenXR, Hand-Tracking, Ray/Poke Colliders, 3D Assets, DOST-SEI Headset Procurement Letter** (`pp. 1–15, 48–85, 145`) | VR Hardware / Platform Mismatch | LASA-Quest is a zero-install responsive **React + Vite + Supabase + Vercel** 2D web application running on standard desktop and mobile browsers. Zero VR/HMD/hand-tracking terminology may appear. |
| **Surgical Procedures & Subject Matter Expert Instrument Handling (`SMEE` 5-pt surgical tool fidelity)** (`pp. 109–113, 147`) | Clinical Procedure Mismatch | LASA-Quest trains **orthographic & acoustic Tall Man Lettering (TML) drug-name discrimination** strictly — never surgical workflows, pharmacology mechanisms, dosing, or clinical prescribing. |
| **Modified Waterfall SDLC** (`p. 114, 121`) | SDLC Mismatch | LASA-Quest strictly uses the **Iterative-Incremental SDLC Model** (Pressman & Maxim, 2020 — `New [52]`). |
| **PSSUQ `INTERQUAL` Formula Error (`Items 13–16 / 4`)** (`p. 93`) | **CRITICAL STATISTICAL DEFECT IN SAMPLE** | `e-Simul8` mistakenly included Item 16 in `INTERQUAL`. Per standard PSSUQ v3 (`UAT_PROTOCOL.md`, `Vlachogianni & Tselios 2023`, `Phang et al. 2023`), **`INTERQUAL` = Items 13–15 divided by 3**; **Item 16 contributes ONLY to `OVERALL` (Items 1–16)**. |
| **Conflating SUS Bands (Bangor et al. 2008) with PSSUQ + Score Label Contradiction** (`pp. 105–107, 115`) | **CRITICAL PSYCHOMETRIC DEFECT IN SAMPLE** | `e-Simul8` cited pre-2020 Bangor et al. (2008, a SUS scale paper!) for PSSUQ ranges and called `2.31` "Good" in Table 10 vs. "excellent" on p. 115. LASA-Quest must report exact 1–7 numeric means alongside **Phang et al. (2023) Table 3** historical reference means/99% CIs (`Overall 2.82`, `SYSUSE 2.80`, `INFOQUAL 3.02`, `INTERQUAL 2.49`) with explicit disclaimer that these are reference context, not acceptance cutoffs. |
| **Pre-2020 Citations in Sample** (`pp. 124–131`: 12 entries from 1992–2019 including Lewis 1992/1995, Bangor 2008, Parong & Mayer 2018, Zendejas 2013, Lateef 2019) | **2020+ RULE VIOLATION** | **DO NOT COPY.** Every empirical source in LASA-Quest Thesis 2 & 3 must be `>= 2020` (`New [1]–[59]`). |
| **Leftover Future Tense in Scope + Broken Table/Figure Numbering + Missing List of Tables/Figures** (`pp. 12–14, 79, 86, 104`) | **EDITORIAL DEFECT IN SAMPLE** | Convert all Chapter 1 & Chapter 3 prose to past tense, include automated List of Tables and List of Figures, and verify unique sequential caption numbers. |

---

## Section 4: Respondent-Ready Chapter 4 Table Shells (1-to-1 Mapped to LASA-Quest CSV & Google Forms Exports)

All placeholders below map **1-to-1** to the exact column headers exported by:
- **LASA-Quest `/admin` Paired Learner Summary CSV** (`buildPairedLearnerSummaryCsv` in `src/services/assessmentService.js`): `protocol_version`, `retention_delay_hours`, `counterbalanced_form`, `pre_pct`, `post_pct`, `retention_pct`, `pre_trained_pct`, `post_trained_pct`, `retention_trained_pct`, `pre_transfer_pct`, `post_transfer_pct`, `retention_transfer_pct`, `raw_gain_pct`, `trained_gain_pct`, `transfer_gain_pct`, `hake_normalized_gain`, `pre_mean_rt_ms`, `post_mean_rt_ms`, `retention_mean_rt_ms`, `rt_shift_ms`, `stages_completed`, `data_source` *(filter strictly to `data_source = real` before analysis!)*.
- **LASA-Quest `/admin` Item-Level Response Log CSV** (`buildItemLevelResponseLogCsv`): `assessment_wave`, `form_id`, `pair_id`, `subscale`, `difficulty_tier`, `modality`, `is_correct`, `response_time_ms`, `audio_replays`, `tab_blur_count`, `focus_lost_ms`, `data_source`.
- **External Google Forms UAT + PSSUQ v3 Export** (`LASA_Quest_UAT_PSSUQ_Import.csv`): `TESTER_ID`, `ROLE`, `DEVICE_TYPE`, `UAT_01`–`UAT_08`, `PSSUQ_01`–`PSSUQ_16`, `PSSUQ_01_NA`–`PSSUQ_16_NA`, derived `SYSUSE`, `INFOQUAL`, `INTERQUAL`, `OVERALL`, and `QUAL_01`–`QUAL_03`.

> **Statistical Scope Guardrail:** Primary columns reflect the approved **Descriptive Quantitative** design (Ch. 3 Sec. G). Columns marked `†` (`[t(__) = __, p = __]` / Wilcoxon `W`) are optional exploratory extensions — include them only if approved by your Thesis Adviser / Oral Examination Committee, and never interpret single-group pre-post scores as causal proof.

### Table 4.1: Respondent Demographic Profile and 48-Hour Longitudinal Study Funnel (`data_source = real`)

| Characteristic / Study Wave | Category / Metric | Frequency ($n$) | Percentage ($\%$) | Export Source Column(s) |
| --- | --- | :---: | :---: | --- |
| **Total Recruited** | Consented Respondents | `[N = __]` | `100.0%` | `user_id` (`data_source = real`) |
| **Age Group** | 18–20 years / 21–23 years / 24+ years | `[__ / __ / __]` | `[__% / __% / __%]` | `age` (derived from `birthday`) |
| **Primary Testing Device** | Mobile / Desktop / Both | `[__ / __ / __]` | `[__% / __% / __%]` | Google Form `DEVICE_TYPE` |
| **Counterbalanced Sequence** | Sequence A (`A→B→A`) / Sequence B (`B→A→B`) | `[__ / __]` | `[__% / __%]` | `counterbalanced_form` |
| **Wave 1: Baseline Pre-Test** | Completed (`12` scored items) | `[n = __]` | `[__%]` | `pre_completed_at` (non-blank) |
| **Wave 2: Immediate Post-Test** | Completed after `>= 12` core Stages | `[n = __]` | `[__%]` | `post_completed_at`, `stages_completed` |
| **Wave 3: 48-Hr Delayed Retention** | Completed at `>= 48` hrs post-Post-Test | `[n = __]` | `[__%]` | `retention_completed_at` (`retention_delay_hours = 48`) |
| **Complete-Case Attrition** | Missing Post or Retention (`N − n_complete`) | `[n = __]` | `[__%]` | Missing wave flags; observed Post→Ret hours: `[M = __ hrs, SD = __]` |

### Table 4.2: Overall Cognitive Accuracy and Response Latency Across the 48-Hour Protocol (`12`-Item Rapid Probe)

| Assessment Wave | Valid $n$ | Raw Score (`/12`) $M \pm SD$ | Accuracy ($\%$) $M \pm SD$ | Median ($\%$) | Min–Max ($\%$) | Mean Latency (`ms`) $M \pm SD$ | CSV Source Columns |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | --- |
| **Wave 1: Pre-Test** | `[n = __]` | `[M = __, SD = __]` | `[M = __%, SD = __%]` | `[__%]` | `[__%–__%]` | `[M = __ ms, SD = __]` | `pre_score`, `pre_pct`, `pre_mean_rt_ms` |
| **Wave 2: Immediate Post-Test** | `[n = __]` | `[M = __, SD = __]` | `[M = __%, SD = __%]` | `[__%]` | `[__%–__%]` | `[M = __ ms, SD = __]` | `post_score`, `post_pct`, `post_mean_rt_ms` |
| **Wave 3: 48-Hr Retention** | `[n = __]` | `[M = __, SD = __]` | `[M = __%, SD = __%]` | `[__%]` | `[__%–__%]` | `[M = __ ms, SD = __]` | `retention_score`, `retention_pct`, `retention_mean_rt_ms` |
| **Paired Change (Post − Pre)** | `[n_paired = __]` | `[Δ = +__]` | `[Δ = +__ pp, SD = __]` | `[__ pp]` | `[__ to __]` | `[ΔRT = __ ms]` | `raw_gain_pct`, `rt_shift_ms` |
| **Cohort Hake's Normalized Gain** | `[n_paired = __]` | — | `[⟨g⟩ = __]` *(Indiv. `M = __, SD = __`)* | `[__]` | `[__–__]` | — | `hake_normalized_gain` *(excludes `pre_pct = 100`)* |
| *Exploratory Paired Diagnostic `†`* | `[n_paired = __]` | — | `[t(__) = __, p = __]` / `[W = __, p = __]` | — | — | `[t(__) = __, p = __]` | *Optional — include only if panel-approved* |

*Note.* Latency is measured via `performance.now()` from rendered item display to answer submission and includes reading, audio playback, and deliberation; negative `rt_shift_ms` indicates faster post-training responding. Warm-up responses (`SUMAtriptan`) are excluded from all denominators.

### Table 4.3: Trained Curriculum Mastery (`8` Items) vs. Held-Out Novel Transfer (`4` Items) Subscale Gains

| Cognitive Subscale | Pre-Test ($\%$) $M \pm SD$ | Post-Test ($\%$) $M \pm SD$ | 48-Hr Retention ($\%$) $M \pm SD$ | Paired Gain ($\Delta$ pp) $M \pm SD$ | Hake's Gain (`g`) | Exploratory Test `†` | CSV Source Columns |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | --- |
| **Trained Mastery (`8` items, Zones 1–2)** | `[M = __%, SD = __%]` | `[M = __%, SD = __%]` | `[M = __%, SD = __%]` | `[+__ pp, SD = __]` | `[g = __]` | `[t(__) = __, p = __]` | `pre_trained_pct`, `post_trained_pct`, `retention_trained_pct`, `trained_gain_pct` |
| **Held-Out Novel Transfer (`4` items, unseen ISMP pairs)** | `[M = __%, SD = __%]` | `[M = __%, SD = __%]` | `[M = __%, SD = __%]` | `[+__ pp, SD = __]` | `[g = __]` | `[t(__) = __, p = __]` | `pre_transfer_pct`, `post_transfer_pct`, `retention_transfer_pct`, `transfer_gain_pct` |

*Note.* Retention repeats the Learner's baseline form (`A→B→A` or `B→A→B`); therefore Wave 3 Transfer represents repeat-exposure short-term retention rather than first-exposure transfer. Held-out items increment in `25`-percentage-point steps (`4`-item denominator).

### Table 4.4: Accuracy by Discrimination Modality (`Item-Level Response Log CSV`)

| Discrimination Modality | Items / Form | Pre-Test Accuracy ($\%$) | Post-Test Accuracy ($\%$) | 48-Hr Retention ($\%$) | Mean Audio Replays | CSV Filter (`modality`) |
| --- | :---: | :---: | :---: | :---: | :---: | --- |
| **Visual TML Spelling (incl. lowercase baseline)** | `5` | `[__%]` | `[__%]` | `[__%]` | N/A | `visual_tml` / `lowercase_baseline` |
| **Look-Alike Partner Match** | `4` | `[__%]` | `[__%]` | `[__%]` | N/A | `partner_match` |
| **Sound-Alike Auditory Spelling (HVPT)** | `3` | `[__%]` | `[__%]` | `[__%]` | `[M = __]` | `audio_hvpt` (`audio_replays`) |

### Table 4.5: External Functional User Acceptance Testing (UAT) Summary (`UAT-01`–`UAT-08`)

| Scenario ID | Workflow Tested | Role Scope | Attempted ($n$) | Pass ($n / \%$) | Pass w/ Minor Issue ($n / \%$) | Fail ($n / \%$) | Unexecuted / Remarks |
| :---: | --- | --- | :---: | :---: | :---: | :---: | --- |
| **UAT-01** | Account setup, persistence & role-neutral onboarding (`/admin` blocked for Learner) | Learner | `[__]` | `[__ (__%)]` | `[__ (__%)]` | `[__ (__%)]` | `[Remarks / Defect ID]` |
| **UAT-02** | 1-item UI Warm-Up, 12-item Pre-Test & draft recovery (no mid-test feedback/economy mutation) | Learner | `[__]` | `[__ (__%)]` | `[__ (__%)]` | `[__ (__%)]` | `[Remarks / Defect ID]` |
| **UAT-03** | Zone/Stage TML gameplay, Pair Preview (`<= 2` pairs), bundled HVPT audio & 3-star cap | Learner | `[__]` | `[__ (__%)]` | `[__ (__%)]` | `[__ (__%)]` | `[Remarks / Defect ID]` |
| **UAT-04** | Smart Weakness Practice queue & zero-heart-loss remediation | Learner | `[__]` | `[__ (__%)]` | `[__ (__%)]` | `[__ (__%)]` | `[Remarks / Defect ID]` |
| **UAT-05** | Stage-gated Immediate Post-Test (opposite `A`/`B` form, single-submission lock) | Learner | `[__]` | `[__ (__%)]` | `[__ (__%)]` | `[__ (__%)]` | `[Remarks / Defect ID]` |
| **UAT-06** | Fixed 48-hour delayed Retention check (`A→B→A` / `B→A→B`, elapsed hours logged) | Learner | `[__]` | `[__ (__%)]` | `[__ (__%)]` | `[__ (__%)]` | `[Remarks / Observed hrs]` |
| **UAT-07** | Dark & Light theme switching across Mobile & Desktop viewports | Learner | `[__]` | `[__ (__%)]` | `[__ (__%)]` | `[__ (__%)]` | `[Remarks / Viewport]` |
| **UAT-08** | Admin cohort analytics, filters, telemetry drawer & CSV export parity *(reported separately)* | Admin | `[__]` | `[__ (__%)]` | `[__ (__%)]` | `[__ (__%)]` | `[Remarks / Defect ID]` |
| **Total (Learner Scenarios `UAT-01`–`UAT-07`)** | Aggregate Functional Acceptance Rate | Learner | `[__]` | `[__ (__%)]` | `[__ (__%)]` | `[__ (__%)]` | *Admin `UAT-08` excluded from Learner total* |

### Table 4.6: Perceived Usability Results — Standard 16-Item PSSUQ (Version 3, Learner Respondents)

*(Scale: `1 = Strongly Agree [Best]` to `7 = Strongly Disagree [Worst]`; lower scores indicate higher perceived usability. Admin Evaluator pilot PSSUQ responses are reported separately and never pooled with Learner respondents.)*

| PSSUQ v3 Scale | Item Set | Valid $n$ | Mean ($M$) | Sample $SD$ | Min–Max | Intentional N/A / Missing / Conflict | Reference Mean & 99% CI *(Phang et al., 2023 [58], Table 3)* |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **System Usefulness (`SYSUSE`)** | Items 1–6 | `[n = __]` | `[M = __]` | `[SD = __]` | `[__–__]` | `[__ / __ / __]` | `2.80 (2.57–3.02)` |
| **Information Quality (`INFOQUAL`)** | Items 7–12 | `[n = __]` | `[M = __]` | `[SD = __]` | `[__–__]` | `[__ / __ / __]` | `3.02 (2.79–3.24)` |
| **Interface Quality (`INTERQUAL`)** | Items 13–15 *(3 items)* | `[n = __]` | `[M = __]` | `[SD = __]` | `[__–__]` | `[__ / __ / __]` | `2.49 (2.28–2.71)` |
| **Overall Satisfaction Item** | Item 16 only | `[n = __]` | `[M = __]` | `[SD = __]` | `[__–__]` | `[__ / __ / __]` | *(Contributes to Overall only)* |
| **Overall PSSUQ Score (`OVERALL`)** | **Items 1–16** | **`[n = __]`** | **`[M = __]`** | **`[SD = __]`** | **`[__–__]`** | **`[__ / __ / __]`** | **`2.82 (2.62–3.02)`** |

*Note.* Per `UAT_PROTOCOL.md`, each respondent's scale mean is computed over valid integer responses (`1–7`) only; intentional N/A (`PSSUQ_XX_NA`), blanks, and numeric-plus-N/A conflicts are excluded from numerators and denominators and documented separately. Published reference norms represent historical cross-system benchmarks reported by Phang et al. (2023) [58] and Vlachogianni & Tselios (2023) [49], not pass/fail cutoffs or local psychometric validation.

---

## Section 5: Pre-Defense Readiness Checklist (Before & Immediately After Data Collection)

### Phase A — Pre-Collection Preparation (Complete Before Launching Live Respondents)
- [ ] **1. Apply Production Supabase Migrations in Order:** Run `supabase/migrations/10_phase7_profile_registration_fields.sql` followed by `supabase/migrations/20261207_assessments_and_admin_analytics.sql` in Supabase SQL Editor and smoke-test `assign_assessment_form()`, `app_study_settings`, and RLS on the live Vercel deployment with 1 disposable Learner + 1 Admin account.
- [ ] **2. Publish & Preview External Google Form:** Run `createLasaQuestUatForm()` from `docs/thesis-plan/google-forms-import/LASA_Quest_UAT_PSSUQ_Form.gs`, attach institutional Informed Consent text, preview all 4 sections (`Metadata`, `UAT-01`–`UAT-08`, `PSSUQ_01`–`PSSUQ_16` + N/A checks, `QUAL_01`–`QUAL_03`) on both Mobile and Desktop, and confirm response-edit links work for the 48-hour `UAT_06` return update.
- [ ] **3. Adviser Sign-Off on v3 Cognitive Protocol Amendment & Role-Neutral Copy:** Confirm with Thesis Adviser (Antonette D. Gabriel) the formal amendment from 25-item Google Forms / 1-week follow-up to the 12-item in-app counterbalanced probe (`8` Trained / `4` Held-Out Transfer) / fixed 48-hour Retention schedule, plus whether exploratory paired $t$/Wilcoxon diagnostics (`†`) should be included alongside descriptive statistics.
- [ ] **4. Conduct Independent Item Review & 5–10 Peer Pilot UAT:** Have a domain reviewer verify all 24 Form A/B items + Warm-Up answer keys, and run 5–10 peer pilot Learner Evaluators (outside the final cognitive sample) + 1–2 Admin Evaluators to record actual completion timing (testing the ~2.5–3.5 min probe target) and resolve any Minor Issues prior to formal recruitment.
- [ ] **5. Ensure Zero Local Sample Contamination:** Verify `Include Local Sample in View` is OFF (and local sample purged) before exporting real respondent CSVs from `/admin`, and filter strictly on `data_source = real` and `protocol_version = 3`.

### Phase B — Immediately After 48-Hour Respondent Data Collection
- [ ] **6. Export & Archive Raw Research Datasets:** Download all three `/admin` exports (`lasa-quest-paired-learner-summary-*.csv`, `lasa-quest-item-response-log-*.csv`, `lasa-quest-research-dataset-*.json`) and the Google Forms UAT + PSSUQ CSV; store read-only raw originals with restricted research-team access.
- [ ] **7. Clean PSSUQ N/A & Conflict Matrix:** Apply the `UAT_PROTOCOL.md` 5-state N/A check (`1–7` valid vs. intentional N/A vs. blank missing vs. numeric+N/A conflict), compute individual respondent scale means first, and keep Admin Evaluator pilot responses strictly separate from formal Learner respondents.
- [ ] **8. Populate Chapter 4 Table Shells (Tables 4.1–4.6) & Generate Final Figures:** Drop real descriptive outputs into Tables 4.1–4.6, compute actual elapsed Post-to-Retention hours (flagging late submissions honestly), and export clean APA-styled high-DPI charts (Age/Device Demographics, Pre/Post/48-Hr Trajectory, Trained vs. Held-Out Transfer Gain, and PSSUQ Subscale Profile).
- [ ] **9. Execute Single-Pass `.docx` Manuscript Upgrade (Next Phase):** Update `.agents/research/fullpaper/CNS-PROPOSAL-THESIS-DOCUMENT.docx` (saving as a versioned Thesis 2 & 3 copy) applying:
  - Front matter additions (`Abstract`, `Approval Sheet`, `Acknowledgment`, `List of Tables`, `List of Figures`, updated `ITS200-3` Title Page & TOC),
  - Past-tense conversion across Chapters 1 & 3 (all 166 `"will"` verbs in Ch. 3 + Scope),
  - Fix of `"fTable 1.4"`, 5 merged Ch. 2 paragraphs, 32 inline heading brackets, author/year typos (`Justinia`, `Lizano-Díez 2020`, `Bryan 2021`, `Heck 2020`), and `P272` SDLC misattribution,
  - Exact single-pass `Old [1..54] → New [1..59]` cascading citation remap (100% `>= 2020`),
  - Full Chapter 4, Chapter 5, and Appendices A–H.
- [ ] **10. Final Defense Pre-Flight Verification:** Audit every Table/Figure caption against the List of Tables/Figures (preventing `e-Simul8`'s duplicate Figure 39 / Table 5→2 mismatch), verify zero VR artifacts or unverified claims, and confirm every in-text `[n]` resolves 1-to-1 to References `[1]–[59]`.
