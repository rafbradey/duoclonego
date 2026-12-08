# LASA-Quest External UAT Protocol and PSSUQ v3

Version 1.2 • Updated 7 December 2026 • Status: protocol and import files prepared; human UAT not yet conducted.

**Three-part delivery:** Part 1 is the eight-scenario functional checklist; Part 2 is the single formal usability survey, PSSUQ Version 3; Part 3 contains three qualitative prompts. Use Google Docs or the generated Google Form. Keep evaluation external to LASA-Quest.

## Manuscript alignment and administration

The full 101-page proposal, `docs/thesis-plan/CNS-PROPOSAL-THESIS-DOCUMENT (4).pdf` (searchable transcription: `proposal.md`), and the existing UAT protocol were reread before this revision. The proposal explicitly names PSSUQ in Chapter 1 (pp. 13–16) and specifies **PSSUQ Version 3, 16 items, 1–7 with N/A, lower scores better** in Chapter 3 (pp. 84–86). It places the external usability questionnaire after immediate Post-Test (pp. 87–88) and requires descriptive reporting (pp. 91–93). No Chapter 4 is supplied. This revision follows that usability instrument, scoring direction and administration sequence exclusively.

**Assessment schedule remains a separate manuscript discrepancy:** the proposal describes a 25-item Google Forms cognitive assessment and a one-week follow-up. The requested current runtime checklist below instead verifies one ungraded warm-up, 12 scored items, Stage-gated immediate Post-Test and optional Retention at least 48 hours after Post-Test completion. “Immediate” means after the required training is completed; it does not waive the Stage gate. Post-Test is not time-gated for 48 hours. Update the manuscript's cognitive instrument, delivery, schedule and denominators consistently before using that runtime revision as the formal study procedure. This documentation revision does not assert that those cognitive-method amendments are approved.

External functional UAT records whether workflows work on actual devices; PSSUQ records perceived usability and satisfaction. Cognitive TML discrimination scores answer a different question. Neither a successful checklist nor favorable PSSUQ scores demonstrates learning gains or clinical effectiveness. Recent literature supports PSSUQ use in educational technology [R1], without establishing LASA-Quest-specific validation.

**Participants:** use 5–10 peer pilot Learner Evaluators, preferably outside the final cognitive-study sample, across Mobile and Desktop; add 1–2 authorized Admin Evaluators, including an adviser where appropriate, for `/admin` and exports. This practical pilot does not replace the manuscript's formal PSSUQ planning target of 41 complete records and approximately 50 recruits (pp. 89–91). Keep pilot and final study records separate.

### Peer-reviewed evidence from 2020 onward

| Evidence | What it supports | Limit |
| --- | --- | --- |
| Vlachogianni & Tselios (2023), educational-technology systematic review [R1] | Contemporary use of PSSUQ, its three-factor framework and historical benchmark means. | Review evidence, not a new LASA-Quest validation. |
| Phang et al. (2023), digital-health usability study [R2] | Application of the 16-item instrument; Table 3 identifies item sets and reports reference means/99% CIs. | An application study reporting historical norms, not new psychometric norms. |
| Al-Tahat (2021), psychometric validation [R3] | A translated Arabic PSSUQ retained a three-factor, 16-item structure; reported overall internal consistency was 0.956. | Evidence for that language/context; it does not validate this English deployment or training outcomes. |

Only these verified, directly relevant peer-reviewed papers support the usability instrument and normative interpretation here. The standard wording remains attributed to Lewis / IBM without adding an older reference-list entry. Recent publications do not change the instrument's historical origin. The functional scenarios, metadata and three qualitative prompts are project-authored evaluation materials, not validated psychometric scales. Content/pilot review is still needed; do not label the whole UAT checklist a standardized questionnaire.

1. Record build/URL, environment, observer, device and timestamps. Use dedicated pilot accounts and an authorized Admin account. Do not put passwords, tokens or identifiable exports in the shared document.
2. Explain the voluntary activity and obtain applicable consent. Use pseudonymous Tester IDs and restricted research-team access; follow institutional storage, retention and deletion arrangements. Avoid automatic email collection unless the approved procedure requires it.
3. Allow approximately 30–45 minutes initially as a planning estimate and record actual duration. A genuine 48-hour Retention check requires a return visit. Label prepared disposable QA-account demonstrations separately from unaided task completion.
4. Learner Evaluators execute UAT-01–07 as applicable; Admin Evaluators execute UAT-08. Observe assistance and navigation. During scored questions, provide no answer hints, correctness feedback, external references or think-aloud prompts. Ask feedback questions afterwards.
5. Administer **PSSUQ once, after immediate Post-Test and the initial Learner workflow**, matching the manuscript's sequence. Do not postpone the main survey until delayed Retention. On return, update UAT-06 only. If a blocker prevents Post-Test, document the exception and keep any exploratory survey response separate from the planned post-session analysis.
6. Admin Evaluators may complete the same PSSUQ once after their Admin workflow as a separate role-specific pilot evaluation; do not pool those responses with the formal Learner study. Existing local-demo automation is technical evidence, not human UAT or proof of deployed persistence/access control.

## Part 1 — Functional UAT scenario checklist

### Tester profile and device metadata

| Field | Response |
| --- | --- |
| Tester ID | __________ |
| Role | Learner Evaluator / Admin Evaluator |
| Device Type | Mobile / Desktop |
| Device model and operating system/version | __________ |
| Browser and version; viewport if known | __________ |
| Date, local time and time zone | __________ |
| App URL/build identifier | __________ |
| Environment | Local demo / Authenticated deployment |
| Prior LASA-Quest exposure | None / Previous use: __________ |
| Observer ID; session start/end | __________ |
| Post-Test completion; Retention appointment | __________ |

### Eight functional scenarios

Copy this checklist into Google Docs, using landscape orientation if helpful. Complete one per tester. **Pass:** expected behavior observed. **Minor Issue:** completed with a nonblocking defect. **Fail:** expected behavior missing or task blocked. Leave Status blank for unexecuted/inapplicable cases and explain in Remarks; never count them as Pass. Record actual times, assistance, redacted evidence and defect IDs.

| ID / scenario / role | Steps | Expected Result | Actual Result | Status (Pass / Minor Issue / Fail) | Remarks |
| --- | --- | --- | --- | --- | --- |
| UAT-01 — Account setup and role-neutral onboarding — Learner | Create a dedicated pilot account; complete required onboarding; sign out and sign back in. Open the core map. Attempt `/admin` using the Learner account. | Account and intended profile persist in the tested environment; instructions use Learner and Zone/Stage terminology; Learner reaches the proper starting point and cannot access Admin functions. No self-assigned Admin privilege. | __________ | __________ | __________ |
| UAT-02 — One-item warm-up and 12-item baseline Pre-Test — Learner | Start a fresh baseline session; complete the one-item UI warm-up; answer the 12 scored questions. During a scored draft, leave/reopen once through a supported path and check recovery; then submit once. | Warm-up is ungraded and excluded from the 12-item denominator. Draft recovers without losing recorded answers or duplicating submission. No mid-test correctness, answer reveal or rewards. Completion records one assessment and an accurate score/summary. Assessment does not change hearts, XP or diamonds. | __________ | __________ | __________ |
| UAT-03 — Zone/Stage TML gameplay and pronunciation — Learner | Open an available core Stage in a Zone; inspect the pair preview when enabled; complete a visual TML question and an available matching activity; play and replay bundled pronunciation; finish and revisit the map. | Distinguishing letters are readable; enabled previews cover pairs before use and show at most two pairs per cycle. Training feedback works; the selected bundled voice plays the correct name. Completion/progress persists and core progression remains coherent. Core map has 24 Stages across four Zones and displays at most three Platinum stars per Stage. | __________ | __________ | __________ |
| UAT-04 — Smart Weakness Practice — Learner | Make a deliberate error in a training question using a dedicated pilot account; open Smart Weakness Practice; complete an available correction cycle; reopen the practice queue. | Eligible training weakness appears; correction and queue progress follow the displayed rules; practice does not deduct hearts. Empty-queue guidance is clear. Assessment answers are not exposed through this workflow. | __________ | __________ | __________ |
| UAT-05 — Stage-gated immediate Post-Test — Learner | Inspect Post-Test before prerequisites; then use a dedicated account with baseline and the default 12 unique core Stages completed. Open Post-Test; complete and submit its 12 scored items; revisit the assessment screen. Record any configured prerequisite difference. | Locked state explains missing prerequisites. Post-Test becomes available after the Stage requirement, without a 48-hour wait. It uses the opposite A/B form from baseline, gives no mid-test feedback and records one completion. Repeat submission does not create another completed attempt. | __________ | __________ | __________ |
| UAT-06 — 48-hour delayed Retention check — Learner | Record Post-Test completion timestamp and timezone. Check Retention before Post + 48 hours; return at/after that timestamp and complete the 12-item Retention assessment. Record actual elapsed hours and lateness. | Retention remains locked before the threshold and unlocks at/after it. Sequence is A→B→A or B→A→B. No mid-test feedback; one completion is retained. A fixture-based boundary demonstration is labeled simulated technical evidence, not a human two-day follow-up. | __________ | __________ | __________ |
| UAT-07 — Dark and Light themes — Learner | Using available/owned theme choices, switch to Dark and then Light. Inspect map, question, practice and assessment summary screens; navigate back and refresh. Check narrow Mobile and Desktop views. | Theme choice persists; text, TML case distinctions, buttons and focus indicators remain readable in both themes; controls remain reachable without clipped content. Record tested viewport and any horizontal scrolling. Observation is not a formal contrast/accessibility certification. | __________ | __________ | __________ |
| UAT-08 — Admin cohort analytics and CSV export — Admin | Sign in with an authorized Admin account; open `/admin`; select the assessment cohort/filter; inspect summaries and a Learner detail record. Download cohort-summary and response-detail CSVs and compare against displayed records. In local demo only, include/exclude the labeled sample cohort and purge that disposable sample. | Admin access works; counts, scores, wave pairings, filters and CSV fields agree with source records. Missing follow-ups remain missing; a baseline score of 100 produces no invalid normalized gain. Local sample badges/toggle distinguish synthetic records; current complete sample has 20 profiles, 20 Pre, 16 Post and 10 Retention attempts (46 attempts, 552 scored responses). Purge removes only local sample records. Live cloud access/persistence and role restrictions require authenticated evidence; access denial leaves remote state unverified. | __________ | __________ | __________ |

For timing checks, record actual Post-to-Retention elapsed hours and any late return. Use normal eligibility logic. Do not alter real study clocks or records to manufacture a Pass. A disposable fixture's simulated boundary check is technical evidence only. Never delete genuine records while testing sample purge. Local demonstrations do not establish deployed registration, cloud persistence or authorization behavior.

## Part 2 — Standard 16-item PSSUQ (Version 3) questionnaire

### Participant instructions and response scale

Think about all the LASA-Quest tasks you completed in this session. In the standard statements below, “this system” means LASA-Quest. Learner Evaluators answer about the Learner workflow; Admin Evaluators answer about the Admin workflow and are analyzed separately. Select one answer per item. Use **N/A (Not Applicable)** if a statement does not apply or you did not encounter the relevant feature; do not invent an experience or substitute the neutral point for N/A. In the generated form, select a numeric answer OR its paired N/A checkbox, never both.

**Polarity reminder: 1 = Strongly Agree [Best] → 7 = Strongly Disagree [Worst]. Lower scores indicate better perceived usability.** N/A is excluded from numerical scoring.

| Response | Meaning |
| --- | --- |
| 1 | Strongly Agree [Best] |
| 2 | Agree |
| 3 | Somewhat Agree |
| 4 | Neither Agree nor Disagree |
| 5 | Somewhat Disagree |
| 6 | Disagree |
| 7 | Strongly Disagree [Worst] |
| N/A | Not Applicable; excluded from score |

The original PSSUQ is attributed to James R. Lewis / IBM. Preserve the standard Version 3 statements, order and seven-point direction; contextual instructions identify LASA-Quest without rewriting the items. Recent research discusses the established instrument and its use without a license fee [R1]. PSSUQ predates these recent publications; they do not make it a newly developed scale or establish local validation. Items are grouped below for administration/scoring; **1 = Strongly Agree [Best], 7 = Strongly Disagree [Worst], plus N/A applies to every row.**

### Items 1–6 — System Usefulness (SYSUSE)

| Item | Standard PSSUQ v3 statement | Response (1–7 / N/A) |
| --- | --- | --- |
| 1 | Overall, I am satisfied with how easy it is to use this system. | _____ |
| 2 | It was simple to use this system. | _____ |
| 3 | I was able to complete the tasks and scenarios quickly using this system. | _____ |
| 4 | I felt comfortable using this system. | _____ |
| 5 | It was easy to learn to use this system. | _____ |
| 6 | I believe I could become productive quickly using this system. | _____ |

### Items 7–12 — Information Quality (INFOQUAL)

**Reminder: 1 = Strongly Agree [Best]; 7 = Strongly Disagree [Worst]; N/A = not applicable.**

| Item | Standard PSSUQ v3 statement | Response (1–7 / N/A) |
| --- | --- | --- |
| 7 | The system gave error messages that clearly told me how to fix problems. | _____ |
| 8 | Whenever I made a mistake using the system, I could recover easily and quickly. | _____ |
| 9 | The information (such as on-line help, on-screen messages, and other documentation) provided with this system was clear. | _____ |
| 10 | It was easy to find the information I needed. | _____ |
| 11 | The information was effective in helping me complete the tasks and scenarios. | _____ |
| 12 | The organization of information on the system screens was clear. | _____ |

### Items 13–15 — Interface Quality (INTERQUAL)

**Reminder: 1 = Strongly Agree [Best]; 7 = Strongly Disagree [Worst]; N/A = not applicable.**

| Item | Standard PSSUQ v3 statement | Response (1–7 / N/A) |
| --- | --- | --- |
| 13 | The interface of this system was pleasant. | _____ |
| 14 | I liked using the interface of this system. | _____ |
| 15 | This system has all the functions and capabilities I expect it to have. | _____ |

### Item 16 — Overall satisfaction

**Reminder: 1 = Strongly Agree [Best]; 7 = Strongly Disagree [Worst]; N/A = not applicable.**

| Item | Standard PSSUQ v3 statement | Response (1–7 / N/A) |
| --- | --- | --- |
| 16 | Overall, I am satisfied with this system. | _____ |

Item 16 contributes to the Overall PSSUQ Score, **not** to any of the three subscales. Item 16 alone is an overall-satisfaction item, not the 16-item Overall PSSUQ Score.

### Scoring instructions — researcher use

The item sets and mean-score interpretation follow the contemporary PSSUQ reporting in [R1, R2], with recent three-factor validation evidence in [R3]. **Overall Satisfaction / Overall PSSUQ Score** means the aggregate across Items 1–16; it is not a fourth independent subscale. The unaltered item wording is reproduced above and in both import files.

Let **xᵢ** be a respondent's numeric answer to item i. Let **V(S)** contain only items in set S answered with integers 1–7 after the paired N/A check. Exclude intentional N/A, missing answers and unresolved numeric-plus-N/A conflicts from both the sum and denominator; record these three states separately. A blank is not automatically an intentional N/A. Do not score excluded answers as 0, 4 or 8 and do not impute an answer. If no numeric answers remain in a scale, report **not calculable**, never zero.

| Score | Item set S | Formula with all items answered | Formula with N/A/missing excluded |
| --- | --- | --- | --- |
| Overall PSSUQ Score | 1–16 | (x₁ + … + x₁₆) / 16 | Σ xᵢ for i in V(1–16) / count[V(1–16)] |
| System Usefulness — SYSUSE | 1–6 | (x₁ + … + x₆) / 6 | Σ xᵢ for i in V(1–6) / count[V(1–6)] |
| Information Quality — INFOQUAL | 7–12 | (x₇ + … + x₁₂) / 6 | Σ xᵢ for i in V(7–12) / count[V(7–12)] |
| Interface Quality — INTERQUAL | 13–15 | (x₁₃ + x₁₄ + x₁₅) / 3 | Σ xᵢ for i in V(13–15) / count[V(13–15)] |
| Overall satisfaction item | 16 only | x₁₆ | Numeric x₁₆, otherwise not available |

**Every calculable mean remains on the 1–7 scale; lower is better.** No reverse scoring, multiplication or percentage conversion is required. Calculate Overall directly from its item set, rather than averaging the three subscale means: their lengths differ and they omit Item 16.

Examples: all 16 answers = 1 produces Overall/SYSUSE/INFOQUAL/INTERQUAL = 1; all = 7 produces 7. If SYSUSE answers are 1, 2, N/A, 3, 4, 5, SYSUSE = 15/5 = **3.00**, with five numeric answers and one N/A. If all INFOQUAL answers are N/A, INFOQUAL is not calculable; an Overall score may still be calculated from other numeric items, with its reduced denominator disclosed. Sparse coverage should be flagged and not presented as equivalent evidence to full coverage; no locally validated minimum-coverage threshold is claimed.

Compute each person's scale mean first. For each role and scale, report valid respondent N, mean of those individual means, sample SD (denominator N−1, only when N≥2), range, and numeric-item coverage/N/A/missingness. Report item means and valid N as well. Do not pool all item responses across people when coverage differs, or merge Admin and Learner scores. Preserve incomplete cases and document exclusions from any complete-case analysis. Summarize descriptively, consistent with the manuscript; this pilot does not establish reliability, causal effects or representative population estimates.

### Published PSSUQ normative benchmark ranges (recent reporting)

The following **historical normative means and 99% confidence intervals** are reproduced in Phang et al. (2023), Table 3 [R2]; Vlachogianni and Tselios (2023) also report the benchmark means [R1]. These are older reference norms reported in 2023, **not norms newly collected in 2023 or LASA-Quest validation data**.

| Scale | Historical normative mean | Published 99% CI for reference mean | Direction |
| --- | --- | --- | --- |
| Overall, Items 1–16 | 2.82 | 2.62–3.02 | Lower is more favorable |
| SYSUSE, Items 1–6 | 2.80 | 2.57–3.02 | Lower is more favorable |
| INFOQUAL, Items 7–12 | 3.02 | 2.79–3.24 | Lower is more favorable |
| INTERQUAL, Items 13–15 | 2.49 | 2.28–2.71 | Lower is more favorable |

For descriptive context, a LASA-Quest mean below the reference mean is numerically more favorable, while one above it is less favorable. Values below/within/above the listed interval may be described in those terms only. These intervals describe uncertainty around a historical reference mean; **they are not individual score bands, the expected range of all users, acceptance thresholds or a significance test**. Four is the neutral response point, not the normative average. A small pilot mean cannot establish superior usability. Reference systems and populations differ from this project.

Page 86 of the manuscript also contains researcher-defined descriptive bands. Those are not published psychometric cutoffs and are not used as validated benchmark ranges in this protocol. Retain numerical scores and the peer-reviewed reference context above.

## Part 3 — Three open-ended qualitative questions

1. **Most helpful feature:** Which feature helped you most during your tasks, and why?
2. **Any confusing screen or bug:** Which screen or behavior was confusing or failed? What did you expect, and what happened?
3. **Suggested improvement:** What one change would most improve your experience?

Response space for each: ____________________________________________________________

## Import into Google Forms — quick start

**Apps Script, zero add-ons (about 30 seconds to paste/run; first-time authorization may take longer):**

1. Open [script.google.com](https://script.google.com/), create a **New project**, and replace the contents of `Code.gs` with the entire [LASA_Quest_UAT_PSSUQ_Form.gs](./google-forms-import/LASA_Quest_UAT_PSSUQ_Form.gs) file. Save.
2. Select **createLasaQuestUatForm** in the function dropdown, click **Run**, and authorize the requested Google Forms access for your own account. No deployment is needed.
3. Open the edit URL printed in **Execution log**. The script creates a complete **unpublished draft** with four sections: metadata; eight functional tasks with remarks; 16 PSSUQ scales with N/A checks; three qualitative prompts. Preview it, check responder access/consent arrangements, then publish from the Forms editor when ready to distribute. Each run creates a new draft; do not rerun just to reopen the edit link.

**CSV / Google Sheets alternative:** open [LASA_Quest_UAT_PSSUQ_Import.csv](./google-forms-import/LASA_Quest_UAT_PSSUQ_Import.csv) through Google Sheets **File → Import → Upload**, using a comma separator and UTF-8 (the file includes a UTF-8 BOM). There are 59 question rows and the exact nine requested headers. Use an add-on's column mapping to map `Question_Text`, `Question_Type`, choices/bounds, labels and `Required`; group by `Section`. `Options_Or_Scale` uses ` | ` between choices and `1..7` for scales. The first line of `Question_Text` is the item title; subsequent lines are help/instructions. Add-on schemas differ, so this is a structured question bank, not a universal one-click CSV format. Google Forms itself has no raw CSV/JSON question-bank importer; the supplied Apps Script is the complete no-add-on route.

The generated form keeps the initial survey and later Retention checklist in one response: save the response edit link, then update **UAT_06 and UAT_06_REMARKS only** on return. Keep the original PSSUQ answers. A tester who has not executed a task leaves its status blank and explains why in Remarks. The form's **Pass with Minor Issue** maps to **Minor Issue** in the Google Docs table. Learner/Admin tasks are optional because role applicability and follow-up timing differ; neither blank nor inapplicable means Pass.

### Linear scale plus N/A: response-quality rule

Google Forms linear scales cannot contain an eighth N/A choice. Each `PSSUQ_01` through `PSSUQ_16` therefore has an optional 1–7 scale with endpoint labels and an adjacent optional `PSSUQ_XX_NA` checkbox. Both must be optional to permit N/A. Google Forms cannot enforce mutual exclusion across these two items; no automatic cross-item validation is claimed. Pilot these controls before collection and apply this rule to exports:

| Numeric response | N/A checkbox | Analysis result |
| --- | --- | --- |
| Integer 1–7 | Unchecked/blank | Valid numeric item score |
| Blank | Checked | Intentional N/A; excluded from sum and denominator |
| Blank | Unchecked/blank | Missing item; excluded and counted separately |
| Integer 1–7 | Checked | Conflicting response; flag, exclude pending clarification, retain raw values |
| Other numeric/text value in a scale column | Either | Invalid import/response; flag for review |

Do not encode N/A as 0, 4 or 8. Resolve conflicts with the evaluator where feasible without overwriting raw data. Report unresolved conflicts separately from missing and intentional N/A, including their effect on each scoring denominator.

### CSV codebook for SPSS / Jamovi

`Question_Number` is the stable variable code, also prefixed to generated Form titles. Rename response columns to these codes after exporting responses; retain the original timestamp and raw data. The supplied CSV is a **question bank/codebook**, not participant responses or an SPSS syntax file. `Required` is TRUE/FALSE; all PSSUQ scale and N/A rows are FALSE for the reason above. The `Subscale` field is a membership tag, not a computed score.

| Codes | Meaning / coding |
| --- | --- |
| TESTER_ID, ROLE, DEVICE_TYPE, BROWSER | Required metadata; role choices are Learner Evaluator / Admin Evaluator, device choices Mobile / Desktop. Keep ID as text. |
| SESSION_DATE, BUILD, ENVIRONMENT, PSSUQ_CONTEXT | Optional session/device-environment and survey-timing context. A blocked workflow is flagged separately in analysis. |
| UAT_01–UAT_08 | Nominal functional status. Suggested codes: Pass = 1; Pass with Minor Issue = 2; Fail = 3. Blank = unexecuted/inapplicable until Remarks clarifies; do not calculate a psychometric mean. |
| UAT_01_REMARKS–UAT_08_REMARKS | Optional text for actual result, evidence and unexecuted/inapplicable reasons. |
| PSSUQ_01–PSSUQ_16 | Ordered numeric item ratings, 1–7, lower better. Compute scale means only after N/A/conflict checks. |
| PSSUQ_01_NA–PSSUQ_16_NA | Checkbox checked = 1, unchecked = 0 for response-state checking only; these are not scored PSSUQ items. |
| SYSUSE / INFOQUAL / INTERQUAL / OVERALL | Derived mean-score names. CSV tags assign Items 1–6 / 7–12 / 13–15 / 1–16 respectively. Item 16 belongs only to OVERALL. |
| QUAL_01–QUAL_03 | Optional paragraph responses for Part 3. |

Preserve exact statement order and 1–7 polarity in any add-on import. Preview Mobile/Desktop rendering, all four sections, repeated numeric choices, both N/A states, all three statuses, response editing and exported column alignment before distribution. No form has been created in an authenticated Google account by this task; local construction checks cannot verify account permissions or native rendering. No app or database integration is required.

**Syntax verification:** Node 22 rejects a `.gs` filename with `ERR_UNKNOWN_FILE_EXTENSION` before parsing. The requested direct command was attempted. Check the exact file's JavaScript through stdin instead: `Get-Content -Raw docs/thesis-plan/google-forms-import/LASA_Quest_UAT_PSSUQ_Form.gs | node --check --input-type=commonjs` (PowerShell). A local FormApp mock also checks generated question types, sections, bounds, labels and the bank/CSV agreement; actual Google authorization/rendering remains to be previewed by the owner.

Implementation links, separate from the peer-reviewed research references: [Google Forms Apps Script service](https://developers.google.com/apps-script/reference/forms), [FormApp create and publish state](https://developers.google.com/apps-script/reference/forms/form-app), and [ScaleItem bounds and labels](https://developers.google.com/apps-script/reference/forms/scale-item). These describe software APIs, not psychometric validation.

## Reporting and functional acceptance decision

Report separately: functional scenario outcomes/defects; PSSUQ usability and satisfaction; qualitative feedback; and cognitive TML scores from the approved study protocol. Label synthetic data and fixture demonstrations. Do not count automated local screenshots or the sample cohort as human findings.

For each scenario record attempted N, Pass/Minor Issue/Fail counts and unexecuted/inapplicable counts by role/environment. State denominators and exclusions. Log defect ID, severity, steps, evidence, owner and retest outcome. Show device coverage and assistance. For PSSUQ use the formulas, coverage disclosure and descriptive summaries above. With only 1–2 Admin Evaluators, emphasize individual scores and observations.

**Proposed readiness rule:** execute all applicable critical checks with no unresolved Fail involving access control, assessment integrity, persistence/recovery, eligibility timing or export correctness. Unexecuted critical checks leave readiness unverified. Minor Issues need an owner and resolution/retest date. Review PSSUQ alongside task evidence; do not accept/reject solely on a benchmark or small-sample mean. A local pass supports local readiness only; deployed behavior requires authenticated evidence.

| Sign-off field | Entry |
| --- | --- |
| Build/environment and dates tested | __________ |
| Learner N / Admin N / device coverage | __________ |
| Open defects and unverified cases | __________ |
| Decision | Accept / Conditional acceptance / Reject |
| Conditions, owner and retest date | __________ |
| Admin Evaluator / adviser name or ID and date | __________ |

## References (2020 or later)

- **[R1]** Vlachogianni, P., & Tselios, N. (2023). *Perceived Usability Evaluation of Educational Technology Using the Post-Study System Usability Questionnaire (PSSUQ): A Systematic Review.* Sustainability, 15(17), 12954. [DOI: 10.3390/su151712954](https://www.mdpi.com/2071-1050/15/17/12954). Supports contemporary educational-technology use and discussion of the established PSSUQ, including benchmark means; does not validate LASA-Quest locally.
- **[R2]** Phang, Y. S., Heaukulani, C., Martanto, W., Morris, R., Tong, M. M., & Ho, R. (2023). *Perceptions of a Digital Mental Health Platform Among Participants With Depressive Disorder, Anxiety Disorder, and Other Clinically Diagnosed Mental Disorders in Singapore: Usability and Acceptability Study.* JMIR Human Factors, 10, e42167. [DOI: 10.2196/42167; Table 3](https://humanfactors.jmir.org/2023/1/e42167/). Recent secondary reporting of historical PSSUQ norms and 99% CIs, also cited by the manuscript for sample planning. Use its Table 3 mean-scale benchmarks; do not copy the prose's inconsistent sum-versus-mean ranges.
- **[R3]** Al-Tahat, K. S. (2021). *Arabic Translation, Cultural Adaptation and Psychometric Validation of the Post-Study System Usability Questionnaire (PSSUQ).* International Journal of Human–Computer Interaction, 37(19), 1815–1822. [DOI: 10.1080/10447318.2021.1913844](https://doi.org/10.1080/10447318.2021.1913844). Direct recent psychometric evidence for an Arabic adaptation's three-factor, 16-item structure; does not establish English LASA-Quest validation.

All research reference-list entries are peer-reviewed publications from 2021 or 2023, with verified DOI/year metadata. The original Lewis / IBM instrument and historical norms predate these publications; recent reporting does not change their origin. Supplied manuscript page locators are project evidence, not newly introduced older bibliographic entries. No recent paper is relabeled as the original instrument or as proof of LASA-Quest efficacy.
