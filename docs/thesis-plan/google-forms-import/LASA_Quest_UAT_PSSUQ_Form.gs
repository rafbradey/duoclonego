/**
 * LASA-Quest external UAT and PSSUQ v3. Paste this entire file into Code.gs.
 * Select createLasaQuestUatForm and Run. Authorize Google Forms access.
 * Each run creates ONE NEW UNPUBLISHED draft; the edit URL is in Execution log.
 * Review/preview the draft, then publish it yourself when ready to distribute.
 * No add-on, deployment, spreadsheet, trigger, email or LASA-Quest access needed.
 *
 * PSSUQ: original Lewis / IBM instrument; retain all 16 statements and polarity.
 * Peer-reviewed evidence (2020+):
 * Vlachogianni & Tselios (2023), doi:10.3390/su151712954 (EdTech review).
 * Phang et al. (2023), doi:10.2196/42167 (digital-health use; Table 3 norms).
 * Al-Tahat (2021), doi:10.1080/10447318.2021.1913844 (Arabic validation).
 * These do not establish LASA-Quest-specific validation or newly collected norms.
 *
 * A ScaleItem has no N/A option. Each optional scale has a paired optional
 * checkbox. Choose a number OR N/A. Both = conflicting response, exclude from
 * scoring pending clarification; neither = missing. No cross-item validation is
 * claimed. Preserve raw answers; see UAT_PROTOCOL.md for scoring/codebook rules.
 */
function createLasaQuestUatForm() {
  var form = FormApp.create('LASA-Quest UAT & PSSUQ Evaluation Form', false);
  form.setDescription(
    'External functional UAT and the standard 16-item PSSUQ Version 3. ' +
    'Use a pseudonymous Tester ID. Participation is voluntary; you may stop. ' +
    'Complete only tasks you observed, then rate the system you used. ' +
    'Learner: answer PSSUQ after immediate Post-Test; delayed Retention is a later checklist update. ' +
    'Admin: rate your Admin workflow separately. ' +
    'PSSUQ: 1 = Strongly Agree (Best); 7 = Strongly Disagree (Worst). Lower is better. ' +
    'For each PSSUQ item, select a number OR check Not Applicable (N/A), never both. ' +
    'Do not include passwords, access tokens or identifiable exports.'
  );
  form.setIsQuiz(false);
  form.setCollectEmail(false);
  form.setShuffleQuestions(false);
  form.setProgressBar(true);
  form.setShowLinkToRespondAgain(false);
  form.setAllowResponseEdits(true);
  form.setConfirmationMessage(
    'Thank you. Keep your response edit link if you will update the delayed Retention checklist. ' +
    'On return, update UAT_06 and its remarks only; keep the original PSSUQ answers.'
  );

  var sections = lasaQuestUatSections_();
  var activeSection = '';
  lasaQuestUatQuestionBank_().forEach(function (row) {
    if (row.Section !== activeSection) {
      var heading = activeSection === '' ? form.addSectionHeaderItem() : form.addPageBreakItem();
      heading.setTitle(row.Section).setHelpText(sections[row.Section]);
      activeSection = row.Section;
    }
    var lines = row.Question_Text.split('\n');
    var title = row.Question_Number + '. ' + lines.shift();
    var help = lines.join('\n');
    var item;
    switch (row.Question_Type) {
      case 'TEXT':
        item = form.addTextItem();
        break;
      case 'PARAGRAPH':
        item = form.addParagraphTextItem();
        break;
      case 'MULTIPLE_CHOICE':
        item = form.addMultipleChoiceItem().setChoiceValues(row.Options_Or_Scale.split(' | '));
        break;
      case 'CHECKBOX':
        item = form.addCheckboxItem().setChoiceValues([row.Options_Or_Scale]);
        break;
      case 'LINEAR_SCALE':
        item = form.addScaleItem().setBounds(1, 7)
          .setLabels(row.Scale_Min_Label, row.Scale_Max_Label);
        help = '1 = Strongly Agree (Best); 7 = Strongly Disagree (Worst). ' +
          'Answer here OR check the next N/A box. Leave the number blank when N/A applies.';
        break;
      default:
        throw new Error('Unsupported question type: ' + row.Question_Type);
    }
    item.setTitle(title).setRequired(row.Required === 'TRUE');
    if (help) item.setHelpText(help);
  });

  var editUrl = form.getEditUrl();
  console.log('Created unpublished draft: ' + editUrl);
  console.log('Preview all four sections and N/A pairs, then publish from the Forms editor.');
  return editUrl;
}

function lasaQuestUatSections_() {
  return {
    'Section 1 — Participant & Device Metadata':
      'Use your assigned Tester ID. Do not enter your name or account credentials.',
    'Section 2 — Part 1: Functional UAT Task Checklist':
      'Record observed tasks only. Learner: UAT_01–07; Admin: UAT_08. ' +
      'Pass with Minor Issue means Minor Issue in the protocol. ' +
      'Leave untested/inapplicable status blank and explain in Remarks. ' +
      'Leave UAT_06 blank until the return visit at least 48 hours after Post-Test. ' +
      'Do not wait for Retention to submit the initial PSSUQ. Keep the response edit link ' +
      'and update only UAT_06 and its remarks on return. Put actual results/evidence in Remarks.',
    'Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)':
      'Think about all tasks in your initial session. This system means LASA-Quest. ' +
      '1 = Strongly Agree (Best); 7 = Strongly Disagree (Worst); lower is better. ' +
      'For each statement choose a number OR the following Not Applicable (N/A) box. ' +
      'Do not select both. If you did not encounter an applicable feature, choose N/A. ' +
      'Items 1–6: SYSUSE; 7–12: INFOQUAL; 13–15: INTERQUAL; all 1–16: OVERALL. ' +
      'Item 16 alone is overall satisfaction, not an additional subscale.',
    'Section 4 — Part 3: Qualitative Feedback':
      'Optional comments about your experience. Avoid identifying other people.'
  };
}

// The embedded bank has the same nine fields and row order as the companion CSV.
function lasaQuestUatQuestionBank_() {
  return [
  {
    "Section": "Section 1 — Participant & Device Metadata",
    "Question_Number": "TESTER_ID",
    "Question_Type": "TEXT",
    "Question_Text": "Tester ID\nEnter your assigned pseudonymous ID.",
    "Options_Or_Scale": "",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "TRUE"
  },
  {
    "Section": "Section 1 — Participant & Device Metadata",
    "Question_Number": "ROLE",
    "Question_Type": "MULTIPLE_CHOICE",
    "Question_Text": "Role",
    "Options_Or_Scale": "Learner Evaluator | Admin Evaluator",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "TRUE"
  },
  {
    "Section": "Section 1 — Participant & Device Metadata",
    "Question_Number": "DEVICE_TYPE",
    "Question_Type": "MULTIPLE_CHOICE",
    "Question_Text": "Device Type",
    "Options_Or_Scale": "Mobile | Desktop",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "TRUE"
  },
  {
    "Section": "Section 1 — Participant & Device Metadata",
    "Question_Number": "BROWSER",
    "Question_Type": "TEXT",
    "Question_Text": "Browser and version",
    "Options_Or_Scale": "",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "TRUE"
  },
  {
    "Section": "Section 1 — Participant & Device Metadata",
    "Question_Number": "SESSION_DATE",
    "Question_Type": "TEXT",
    "Question_Text": "Date, local time and time zone",
    "Options_Or_Scale": "",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 1 — Participant & Device Metadata",
    "Question_Number": "BUILD",
    "Question_Type": "TEXT",
    "Question_Text": "App URL or build identifier",
    "Options_Or_Scale": "",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 1 — Participant & Device Metadata",
    "Question_Number": "ENVIRONMENT",
    "Question_Type": "MULTIPLE_CHOICE",
    "Question_Text": "Environment",
    "Options_Or_Scale": "Local demo | Authenticated deployment",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 1 — Participant & Device Metadata",
    "Question_Number": "PSSUQ_CONTEXT",
    "Question_Type": "MULTIPLE_CHOICE",
    "Question_Text": "Workflow completed before PSSUQ",
    "Options_Or_Scale": "Learner initial workflow and immediate Post-Test | Admin workflow | Blocked or other (describe in task remarks)",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 2 — Part 1: Functional UAT Task Checklist",
    "Question_Number": "UAT_01",
    "Question_Type": "MULTIPLE_CHOICE",
    "Question_Text": "Account setup and role-neutral onboarding — Learner\nSteps: Create a dedicated pilot account; complete required onboarding; sign out and sign back in. Open the core map. Attempt `/admin` using the Learner account.\nExpected result: Account and intended profile persist in the tested environment; instructions use Learner and Zone/Stage terminology; Learner reaches the proper starting point and cannot access Admin functions. No self-assigned Admin privilege.\nLeave blank if untested or inapplicable; explain in Remarks.",
    "Options_Or_Scale": "Pass | Pass with Minor Issue | Fail",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 2 — Part 1: Functional UAT Task Checklist",
    "Question_Number": "UAT_01_REMARKS",
    "Question_Type": "PARAGRAPH",
    "Question_Text": "Remarks for UAT_01\nRecord actual result, assistance, elapsed time, redacted evidence/defect ID, or why this task was not run.",
    "Options_Or_Scale": "",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 2 — Part 1: Functional UAT Task Checklist",
    "Question_Number": "UAT_02",
    "Question_Type": "MULTIPLE_CHOICE",
    "Question_Text": "One-item warm-up and 12-item baseline Pre-Test — Learner\nSteps: Start a fresh baseline session; complete the one-item UI warm-up; answer the 12 scored questions. During a scored draft, leave/reopen once through a supported path and check recovery; then submit once.\nExpected result: Warm-up is ungraded and excluded from the 12-item denominator. Draft recovers without losing recorded answers or duplicating submission. No mid-test correctness, answer reveal or rewards. Completion records one assessment and an accurate score/summary. Assessment does not change hearts, XP or diamonds.\nLeave blank if untested or inapplicable; explain in Remarks.",
    "Options_Or_Scale": "Pass | Pass with Minor Issue | Fail",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 2 — Part 1: Functional UAT Task Checklist",
    "Question_Number": "UAT_02_REMARKS",
    "Question_Type": "PARAGRAPH",
    "Question_Text": "Remarks for UAT_02\nRecord actual result, assistance, elapsed time, redacted evidence/defect ID, or why this task was not run.",
    "Options_Or_Scale": "",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 2 — Part 1: Functional UAT Task Checklist",
    "Question_Number": "UAT_03",
    "Question_Type": "MULTIPLE_CHOICE",
    "Question_Text": "Zone/Stage TML gameplay and pronunciation — Learner\nSteps: Open an available core Stage in a Zone; inspect the pair preview when enabled; complete a visual TML question and an available matching activity; play and replay bundled pronunciation; finish and revisit the map.\nExpected result: Distinguishing letters are readable; enabled previews cover pairs before use and show at most two pairs per cycle. Training feedback works; the selected bundled voice plays the correct name. Completion/progress persists and core progression remains coherent. Core map has 24 Stages across four Zones and displays at most three Platinum stars per Stage.\nLeave blank if untested or inapplicable; explain in Remarks.",
    "Options_Or_Scale": "Pass | Pass with Minor Issue | Fail",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 2 — Part 1: Functional UAT Task Checklist",
    "Question_Number": "UAT_03_REMARKS",
    "Question_Type": "PARAGRAPH",
    "Question_Text": "Remarks for UAT_03\nRecord actual result, assistance, elapsed time, redacted evidence/defect ID, or why this task was not run.",
    "Options_Or_Scale": "",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 2 — Part 1: Functional UAT Task Checklist",
    "Question_Number": "UAT_04",
    "Question_Type": "MULTIPLE_CHOICE",
    "Question_Text": "Smart Weakness Practice — Learner\nSteps: Make a deliberate error in a training question using a dedicated pilot account; open Smart Weakness Practice; complete an available correction cycle; reopen the practice queue.\nExpected result: Eligible training weakness appears; correction and queue progress follow the displayed rules; practice does not deduct hearts. Empty-queue guidance is clear. Assessment answers are not exposed through this workflow.\nLeave blank if untested or inapplicable; explain in Remarks.",
    "Options_Or_Scale": "Pass | Pass with Minor Issue | Fail",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 2 — Part 1: Functional UAT Task Checklist",
    "Question_Number": "UAT_04_REMARKS",
    "Question_Type": "PARAGRAPH",
    "Question_Text": "Remarks for UAT_04\nRecord actual result, assistance, elapsed time, redacted evidence/defect ID, or why this task was not run.",
    "Options_Or_Scale": "",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 2 — Part 1: Functional UAT Task Checklist",
    "Question_Number": "UAT_05",
    "Question_Type": "MULTIPLE_CHOICE",
    "Question_Text": "Stage-gated immediate Post-Test — Learner\nSteps: Inspect Post-Test before prerequisites; then use a dedicated account with baseline and the default 12 unique core Stages completed. Open Post-Test; complete and submit its 12 scored items; revisit the assessment screen. Record any configured prerequisite difference.\nExpected result: Locked state explains missing prerequisites. Post-Test becomes available after the Stage requirement, without a 48-hour wait. It uses the opposite A/B form from baseline, gives no mid-test feedback and records one completion. Repeat submission does not create another completed attempt.\nLeave blank if untested or inapplicable; explain in Remarks.",
    "Options_Or_Scale": "Pass | Pass with Minor Issue | Fail",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 2 — Part 1: Functional UAT Task Checklist",
    "Question_Number": "UAT_05_REMARKS",
    "Question_Type": "PARAGRAPH",
    "Question_Text": "Remarks for UAT_05\nRecord actual result, assistance, elapsed time, redacted evidence/defect ID, or why this task was not run.",
    "Options_Or_Scale": "",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 2 — Part 1: Functional UAT Task Checklist",
    "Question_Number": "UAT_06",
    "Question_Type": "MULTIPLE_CHOICE",
    "Question_Text": "48-hour delayed Retention check — Learner\nSteps: Record Post-Test completion timestamp and timezone. Check Retention before Post + 48 hours; return at/after that timestamp and complete the 12-item Retention assessment. Record actual elapsed hours and lateness.\nExpected result: Retention remains locked before the threshold and unlocks at/after it. Sequence is A→B→A or B→A→B. No mid-test feedback; one completion is retained. A fixture-based boundary demonstration is labeled simulated technical evidence, not a human two-day follow-up.\nLeave blank if untested or inapplicable; explain in Remarks.",
    "Options_Or_Scale": "Pass | Pass with Minor Issue | Fail",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 2 — Part 1: Functional UAT Task Checklist",
    "Question_Number": "UAT_06_REMARKS",
    "Question_Type": "PARAGRAPH",
    "Question_Text": "Remarks for UAT_06\nRecord actual result, assistance, elapsed time, redacted evidence/defect ID, or why this task was not run.",
    "Options_Or_Scale": "",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 2 — Part 1: Functional UAT Task Checklist",
    "Question_Number": "UAT_07",
    "Question_Type": "MULTIPLE_CHOICE",
    "Question_Text": "Dark and Light themes — Learner\nSteps: Using available/owned theme choices, switch to Dark and then Light. Inspect map, question, practice and assessment summary screens; navigate back and refresh. Check narrow Mobile and Desktop views.\nExpected result: Theme choice persists; text, TML case distinctions, buttons and focus indicators remain readable in both themes; controls remain reachable without clipped content. Record tested viewport and any horizontal scrolling. Observation is not a formal contrast/accessibility certification.\nLeave blank if untested or inapplicable; explain in Remarks.",
    "Options_Or_Scale": "Pass | Pass with Minor Issue | Fail",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 2 — Part 1: Functional UAT Task Checklist",
    "Question_Number": "UAT_07_REMARKS",
    "Question_Type": "PARAGRAPH",
    "Question_Text": "Remarks for UAT_07\nRecord actual result, assistance, elapsed time, redacted evidence/defect ID, or why this task was not run.",
    "Options_Or_Scale": "",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 2 — Part 1: Functional UAT Task Checklist",
    "Question_Number": "UAT_08",
    "Question_Type": "MULTIPLE_CHOICE",
    "Question_Text": "Admin cohort analytics and CSV export — Admin\nSteps: Sign in with an authorized Admin account; open `/admin`; select the assessment cohort/filter; inspect summaries and a Learner detail record. Download cohort-summary and response-detail CSVs and compare against displayed records. In local demo only, include/exclude the labeled sample cohort and purge that disposable sample.\nExpected result: Admin access works; counts, scores, wave pairings, filters and CSV fields agree with source records. Missing follow-ups remain missing; a baseline score of 100 produces no invalid normalized gain. Local sample badges/toggle distinguish synthetic records; current complete sample has 20 profiles, 20 Pre, 16 Post and 10 Retention attempts (46 attempts, 552 scored responses). Purge removes only local sample records. Live cloud access/persistence and role restrictions require authenticated evidence; access denial leaves remote state unverified.\nLeave blank if untested or inapplicable; explain in Remarks.",
    "Options_Or_Scale": "Pass | Pass with Minor Issue | Fail",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 2 — Part 1: Functional UAT Task Checklist",
    "Question_Number": "UAT_08_REMARKS",
    "Question_Type": "PARAGRAPH",
    "Question_Text": "Remarks for UAT_08\nRecord actual result, assistance, elapsed time, redacted evidence/defect ID, or why this task was not run.",
    "Options_Or_Scale": "",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_01",
    "Question_Type": "LINEAR_SCALE",
    "Question_Text": "Overall, I am satisfied with how easy it is to use this system.",
    "Options_Or_Scale": "1..7",
    "Scale_Min_Label": "1 = Strongly Agree (Best)",
    "Scale_Max_Label": "7 = Strongly Disagree (Worst)",
    "Subscale": "SYSUSE | OVERALL",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_01_NA",
    "Question_Type": "CHECKBOX",
    "Question_Text": "Not Applicable (N/A) for PSSUQ_01\nCheck only if this statement does not apply. Leave its numeric scale blank.",
    "Options_Or_Scale": "Not Applicable (N/A)",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "MISSINGNESS",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_02",
    "Question_Type": "LINEAR_SCALE",
    "Question_Text": "It was simple to use this system.",
    "Options_Or_Scale": "1..7",
    "Scale_Min_Label": "1 = Strongly Agree (Best)",
    "Scale_Max_Label": "7 = Strongly Disagree (Worst)",
    "Subscale": "SYSUSE | OVERALL",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_02_NA",
    "Question_Type": "CHECKBOX",
    "Question_Text": "Not Applicable (N/A) for PSSUQ_02\nCheck only if this statement does not apply. Leave its numeric scale blank.",
    "Options_Or_Scale": "Not Applicable (N/A)",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "MISSINGNESS",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_03",
    "Question_Type": "LINEAR_SCALE",
    "Question_Text": "I was able to complete the tasks and scenarios quickly using this system.",
    "Options_Or_Scale": "1..7",
    "Scale_Min_Label": "1 = Strongly Agree (Best)",
    "Scale_Max_Label": "7 = Strongly Disagree (Worst)",
    "Subscale": "SYSUSE | OVERALL",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_03_NA",
    "Question_Type": "CHECKBOX",
    "Question_Text": "Not Applicable (N/A) for PSSUQ_03\nCheck only if this statement does not apply. Leave its numeric scale blank.",
    "Options_Or_Scale": "Not Applicable (N/A)",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "MISSINGNESS",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_04",
    "Question_Type": "LINEAR_SCALE",
    "Question_Text": "I felt comfortable using this system.",
    "Options_Or_Scale": "1..7",
    "Scale_Min_Label": "1 = Strongly Agree (Best)",
    "Scale_Max_Label": "7 = Strongly Disagree (Worst)",
    "Subscale": "SYSUSE | OVERALL",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_04_NA",
    "Question_Type": "CHECKBOX",
    "Question_Text": "Not Applicable (N/A) for PSSUQ_04\nCheck only if this statement does not apply. Leave its numeric scale blank.",
    "Options_Or_Scale": "Not Applicable (N/A)",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "MISSINGNESS",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_05",
    "Question_Type": "LINEAR_SCALE",
    "Question_Text": "It was easy to learn to use this system.",
    "Options_Or_Scale": "1..7",
    "Scale_Min_Label": "1 = Strongly Agree (Best)",
    "Scale_Max_Label": "7 = Strongly Disagree (Worst)",
    "Subscale": "SYSUSE | OVERALL",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_05_NA",
    "Question_Type": "CHECKBOX",
    "Question_Text": "Not Applicable (N/A) for PSSUQ_05\nCheck only if this statement does not apply. Leave its numeric scale blank.",
    "Options_Or_Scale": "Not Applicable (N/A)",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "MISSINGNESS",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_06",
    "Question_Type": "LINEAR_SCALE",
    "Question_Text": "I believe I could become productive quickly using this system.",
    "Options_Or_Scale": "1..7",
    "Scale_Min_Label": "1 = Strongly Agree (Best)",
    "Scale_Max_Label": "7 = Strongly Disagree (Worst)",
    "Subscale": "SYSUSE | OVERALL",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_06_NA",
    "Question_Type": "CHECKBOX",
    "Question_Text": "Not Applicable (N/A) for PSSUQ_06\nCheck only if this statement does not apply. Leave its numeric scale blank.",
    "Options_Or_Scale": "Not Applicable (N/A)",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "MISSINGNESS",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_07",
    "Question_Type": "LINEAR_SCALE",
    "Question_Text": "The system gave error messages that clearly told me how to fix problems.",
    "Options_Or_Scale": "1..7",
    "Scale_Min_Label": "1 = Strongly Agree (Best)",
    "Scale_Max_Label": "7 = Strongly Disagree (Worst)",
    "Subscale": "INFOQUAL | OVERALL",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_07_NA",
    "Question_Type": "CHECKBOX",
    "Question_Text": "Not Applicable (N/A) for PSSUQ_07\nCheck only if this statement does not apply. Leave its numeric scale blank.",
    "Options_Or_Scale": "Not Applicable (N/A)",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "MISSINGNESS",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_08",
    "Question_Type": "LINEAR_SCALE",
    "Question_Text": "Whenever I made a mistake using the system, I could recover easily and quickly.",
    "Options_Or_Scale": "1..7",
    "Scale_Min_Label": "1 = Strongly Agree (Best)",
    "Scale_Max_Label": "7 = Strongly Disagree (Worst)",
    "Subscale": "INFOQUAL | OVERALL",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_08_NA",
    "Question_Type": "CHECKBOX",
    "Question_Text": "Not Applicable (N/A) for PSSUQ_08\nCheck only if this statement does not apply. Leave its numeric scale blank.",
    "Options_Or_Scale": "Not Applicable (N/A)",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "MISSINGNESS",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_09",
    "Question_Type": "LINEAR_SCALE",
    "Question_Text": "The information (such as on-line help, on-screen messages, and other documentation) provided with this system was clear.",
    "Options_Or_Scale": "1..7",
    "Scale_Min_Label": "1 = Strongly Agree (Best)",
    "Scale_Max_Label": "7 = Strongly Disagree (Worst)",
    "Subscale": "INFOQUAL | OVERALL",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_09_NA",
    "Question_Type": "CHECKBOX",
    "Question_Text": "Not Applicable (N/A) for PSSUQ_09\nCheck only if this statement does not apply. Leave its numeric scale blank.",
    "Options_Or_Scale": "Not Applicable (N/A)",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "MISSINGNESS",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_10",
    "Question_Type": "LINEAR_SCALE",
    "Question_Text": "It was easy to find the information I needed.",
    "Options_Or_Scale": "1..7",
    "Scale_Min_Label": "1 = Strongly Agree (Best)",
    "Scale_Max_Label": "7 = Strongly Disagree (Worst)",
    "Subscale": "INFOQUAL | OVERALL",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_10_NA",
    "Question_Type": "CHECKBOX",
    "Question_Text": "Not Applicable (N/A) for PSSUQ_10\nCheck only if this statement does not apply. Leave its numeric scale blank.",
    "Options_Or_Scale": "Not Applicable (N/A)",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "MISSINGNESS",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_11",
    "Question_Type": "LINEAR_SCALE",
    "Question_Text": "The information was effective in helping me complete the tasks and scenarios.",
    "Options_Or_Scale": "1..7",
    "Scale_Min_Label": "1 = Strongly Agree (Best)",
    "Scale_Max_Label": "7 = Strongly Disagree (Worst)",
    "Subscale": "INFOQUAL | OVERALL",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_11_NA",
    "Question_Type": "CHECKBOX",
    "Question_Text": "Not Applicable (N/A) for PSSUQ_11\nCheck only if this statement does not apply. Leave its numeric scale blank.",
    "Options_Or_Scale": "Not Applicable (N/A)",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "MISSINGNESS",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_12",
    "Question_Type": "LINEAR_SCALE",
    "Question_Text": "The organization of information on the system screens was clear.",
    "Options_Or_Scale": "1..7",
    "Scale_Min_Label": "1 = Strongly Agree (Best)",
    "Scale_Max_Label": "7 = Strongly Disagree (Worst)",
    "Subscale": "INFOQUAL | OVERALL",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_12_NA",
    "Question_Type": "CHECKBOX",
    "Question_Text": "Not Applicable (N/A) for PSSUQ_12\nCheck only if this statement does not apply. Leave its numeric scale blank.",
    "Options_Or_Scale": "Not Applicable (N/A)",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "MISSINGNESS",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_13",
    "Question_Type": "LINEAR_SCALE",
    "Question_Text": "The interface of this system was pleasant.",
    "Options_Or_Scale": "1..7",
    "Scale_Min_Label": "1 = Strongly Agree (Best)",
    "Scale_Max_Label": "7 = Strongly Disagree (Worst)",
    "Subscale": "INTERQUAL | OVERALL",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_13_NA",
    "Question_Type": "CHECKBOX",
    "Question_Text": "Not Applicable (N/A) for PSSUQ_13\nCheck only if this statement does not apply. Leave its numeric scale blank.",
    "Options_Or_Scale": "Not Applicable (N/A)",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "MISSINGNESS",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_14",
    "Question_Type": "LINEAR_SCALE",
    "Question_Text": "I liked using the interface of this system.",
    "Options_Or_Scale": "1..7",
    "Scale_Min_Label": "1 = Strongly Agree (Best)",
    "Scale_Max_Label": "7 = Strongly Disagree (Worst)",
    "Subscale": "INTERQUAL | OVERALL",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_14_NA",
    "Question_Type": "CHECKBOX",
    "Question_Text": "Not Applicable (N/A) for PSSUQ_14\nCheck only if this statement does not apply. Leave its numeric scale blank.",
    "Options_Or_Scale": "Not Applicable (N/A)",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "MISSINGNESS",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_15",
    "Question_Type": "LINEAR_SCALE",
    "Question_Text": "This system has all the functions and capabilities I expect it to have.",
    "Options_Or_Scale": "1..7",
    "Scale_Min_Label": "1 = Strongly Agree (Best)",
    "Scale_Max_Label": "7 = Strongly Disagree (Worst)",
    "Subscale": "INTERQUAL | OVERALL",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_15_NA",
    "Question_Type": "CHECKBOX",
    "Question_Text": "Not Applicable (N/A) for PSSUQ_15\nCheck only if this statement does not apply. Leave its numeric scale blank.",
    "Options_Or_Scale": "Not Applicable (N/A)",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "MISSINGNESS",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_16",
    "Question_Type": "LINEAR_SCALE",
    "Question_Text": "Overall, I am satisfied with this system.",
    "Options_Or_Scale": "1..7",
    "Scale_Min_Label": "1 = Strongly Agree (Best)",
    "Scale_Max_Label": "7 = Strongly Disagree (Worst)",
    "Subscale": "OVERALL",
    "Required": "FALSE"
  },
  {
    "Section": "Section 3 — Part 2: Standardized 16-Item PSSUQ (Version 3)",
    "Question_Number": "PSSUQ_16_NA",
    "Question_Type": "CHECKBOX",
    "Question_Text": "Not Applicable (N/A) for PSSUQ_16\nCheck only if this statement does not apply. Leave its numeric scale blank.",
    "Options_Or_Scale": "Not Applicable (N/A)",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "MISSINGNESS",
    "Required": "FALSE"
  },
  {
    "Section": "Section 4 — Part 3: Qualitative Feedback",
    "Question_Number": "QUAL_01",
    "Question_Type": "PARAGRAPH",
    "Question_Text": "Most helpful feature: Which feature helped you most during your tasks, and why?",
    "Options_Or_Scale": "",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 4 — Part 3: Qualitative Feedback",
    "Question_Number": "QUAL_02",
    "Question_Type": "PARAGRAPH",
    "Question_Text": "Any confusing screen or bug: Which screen or behavior was confusing or failed? What did you expect, and what happened?",
    "Options_Or_Scale": "",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  },
  {
    "Section": "Section 4 — Part 3: Qualitative Feedback",
    "Question_Number": "QUAL_03",
    "Question_Type": "PARAGRAPH",
    "Question_Text": "Suggested improvement: What one change would most improve your experience?",
    "Options_Or_Scale": "",
    "Scale_Min_Label": "",
    "Scale_Max_Label": "",
    "Subscale": "",
    "Required": "FALSE"
  }
];
}
