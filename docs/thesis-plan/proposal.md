# Thesis Proposal Extracted Text

Source: CNS-PROPOSAL-THESIS-DOCUMENT (4).pdf (101 pages)


---

## Page 1

1 
LASA-Quest: A Gamified Application for 
Practicing Look-alike and Sound-alike 
(LASA) Medication Name Recognition for 
Pharmacy Students 
A Research Paper Presented to 
School of Information Technology 
Mapúa University - Makati 
In Partial Fulfillment to the Requirement for the Course 
ITS200-1 
Submitted by: 
Convento, Ron David D. 
Narvaez, Crystal Jaisey 
Sable, Kyla Fhe C. 
Antonette D. Gabriel 
Thesis Adviser 
September 2026


---

## Page 2

2 
RECOMMENDATION SHEET 
 
This is to certify that I have supervised the preparation of and read the thesis proposal prepared by 
Ron David D . Convento, Crystal Jaisey Narvaez, and Kyla Fhe C. Sable  entitled LASA-
Quest: A Gamified Application for Practicing Look -alike and Sound -alike (LASA) 
Medication Name Recognition for Pharmacy Students and that the said paper has been 
submitted for final examination by the Oral Examination Committee. 
 
 
 
 
 
 
 
 
 
 
 
TABLE OF CONTENTS 
Antonette D. Gabriel 
Thesis Adviser


---

## Page 3

3 
RECOMMENDATION SHEET ......................................................................................................................................... 2 
CHAPTER 1 ................................................................................................................................................................................. 4 
Background of the Study ....................................................................................................................................................... 4 
Gap Analysis ............................................................................................................................................................................. 7 
Research Question ................................................................................................................................................................ 12 
Objectives of the Study ....................................................................................................................................................... 13 
General Objective ............................................................................................................................................................ 13 
Specific Objectives .......................................................................................................................................................... 13 
Scope and Delimitation....................................................................................................................................................... 14 
Significance of the Study ................................................................................................................................................... 16 
CHAPTER 2 .............................................................................................................................................................................. 18 
Related Terms: ....................................................................................................................................................................... 18 
Published Works: .................................................................................................................................................................. 23 
Review of Related and Existing Systems:.................................................................................................................... 44 
Review Synthesis: ................................................................................................................................................................ 52 
CHAPTER 3 .............................................................................................................................................................................. 55 
Methodological Framework .............................................................................................................................................. 55 
Software Development Life Cycle: Iterative-Incremental Model ........................................................................ 56 
Proposed System Process Flow ....................................................................................................................................... 60 
System Use Case Architecture ......................................................................................................................................... 70 
Software Specifications ...................................................................................................................................................... 81 
A. Research Design .............................................................................................................................................................. 82 
B. Research Locale............................................................................................................................................................... 83 
C. Research Respondents ................................................................................................................................................... 84 
D. Research Instrument ...................................................................................................................................................... 84 
E. Data Gathering ................................................................................................................................................................. 87 
F. Samples and Sampling Techniques ........................................................................................................................... 88 
G. Statistical Treatment ...................................................................................................................................................... 91 
REFERENCES ......................................................................................................................................................................... 94


---

## Page 4

4 
CHAPTER 1 
INTRODUCTION 
Background of the Study 
Gamification is the application of game design elements  such as points, levels, badges, 
interactive challenges, and immediate feedback  to non -game contexts to increase engagement, 
motivation, and learning outcomes. In digital applications, gamification transforms conventional 
instruction into interactive experiences that encourage repeated practice and sustained cognitive 
effort. Literature demonstrates that gamified approaches enhance user motivation and knowledge 
retention across various domains, including education, healthcare, and professional training. A 
scientometric analysis of gamification in medical education shows continued research growth and 
establishes its positive impact on learning effectiveness [1]. Meta -analytic evidence further 
indicates that game-informed instructional mechanics particularly points, immediate feedback, and 
goal-directed challenges  significantly improve cognitive learning achievement and sustained 
engagement across diverse instructional environments [2]. Gamified applications are increasingly 
integrated into medical and professional education, creating strong interest in game -informed 
learning designs for high-stakes fields like the healthcare sector [3]. 
Despite advances in healthcare systems, medication errors remain a major threat to patient 
safety globally. These errors can cause preventable harm, increase healthcare costs, and undermine 
confidence and quality in health services [4, 5]. Medication errors occur across every stage of the 
medication process prescribing, dispensing, administration, and patient self -use. While technical 
safeguards exist, including labeling standards, workflow protocols, and system -level checks, 
healthcare professionals require continuous training and skill reinforcement to maintain high-level


---

## Page 5

5 
error-detection competencies. Studies show that skills -focused, interactive training strategies are 
significantly more effective at preventing medication errors than passive lectures or traditional 
instructional methods alone [6]. 
In medication dispensing and administration, healthcare professionals  including 
pharmacists, nurses, and clinicians  must process high volumes of drug orders quickly and 
accurately. One common source of medication error is confusion caused by medication names that 
look alike or sound alike, collectively referred to as look -alike/sound-alike (LASA) medications 
[7, 8]. The World Health Organization (WHO) identifies LASA medication mix -ups as a leading 
cause of preventable patient harm worldwide [7]. 
Table 1.1: Types of Look-Alike/Sound-Alike Medication Errors and Real-World Examples 
[8] 
 
Among medication errors, look-alike/sound-alike (LASA) medicines represent a persistent 
and pervasive threat across pharmacy and nursing practice [7, 8]. When medication names share 
orthographic or phonetic characteristics, healthcare practitioners are vul nerable to selection and


---

## Page 6

6 
dispensing errors, especially under conditions of heavy workload, fatigue, distraction, or visual 
similarity in packaging [8]. 
Table 1.2: Sample Tall Man Lettering for LASA Medication Names [9] 
 
Healthcare organizations implement multiple layers of defense against LASA errors, 
including the Institute for Safe Medication Practices (ISMP) Tall Man Lettering recommendations 
[9], computerized physician order entry, automated dispensing cabinets, and standardized storage 
protocols [7, 10, 11]. Despite these interventions, LASA errors continue to occur, underscoring 
that systemic safeguards must be complemented by individual cognitive readiness and perceptual 
discrimination skills. The World Health Organ ization has established specific guidance through 
its 'Medication Safety for look -alike, sound -alike medicines' technical brief, highlighting the 
necessity of targeted educational strategies [7]. Traditional educational approaches often rely on 
didactic lectures, policy manuals , or static reference sheets, which rarely provide the repetitive, 
application-oriented practice necessary to build durable cognitive recognition habits [11]. 
To address this gap, the study proposes LASA -Quest: A Gamified Application for 
Practicing Look -alike and Sound -alike (LASA) Medication Name Recognition. Rather than


---

## Page 7

7 
presenting static memorization lists or passive lecture materials, LASA -Quest structures learning 
into an active, game-based experience driven by interactive challenges, immediate reinforcement, 
and systematic progression mechanics [1, 12]. Conceptually co mparable to modern gamified 
learning applications such as Duolingo's interaction paradigm of bite -sized interactive exercises, 
mechanics, and progressive difficulty LASA-Quest provides structured, short-duration recognition 
tasks, immediate corrective feedback, and incremental progress tracking to promote repeated 
practice and sustained retention without the monolithic overhead of traditional lecture or course -
management systems [13].  
Empirical reviews demonstrate that bite -sized gamified exercises points, and immediate 
feedback loops drive sustained learner engagement, motivation, and vocabulary or recognition 
acquisition through habitual practice [13]. In LASA -Quest, educational pract ice is delivered 
through dedicated challenge modes tailored to LASA error checkpoints  including phonetic 
discrimination tasks (Sound-Alike Detector), visual and orthographic identification drills (Look -
Alike Spotter), selective capitalization exercises (Tall Man Rescue), simulated clinical dispensing 
scenarios (Dispensing Defense), and timed endurance drills (LASA Survival Mode).  
Player actions are governed by an immediate feedback loop and a finite resource system: 
answering correctly awards points (points) and score rewards, updates lesson progress, and 
increments consecutive accuracy reinforcing correct identification habits. Co nversely, incorrect 
answers trigger corrective feedback, display the correct drug name, and deduct a life point, 
challenging learners to evaluate their choices before retrying [1, 2, 3, 6, 12, 13]. 
Gap Analysis 
The gap analysis evaluates existing studies and systems to establish the academic and 
practical necessity of the proposed LASA-Quest application. The development of LASA-Quest is


---

## Page 8

8 
grounded in established empirical studies and existing educational systems that validate the 
efficacy of simulation and gamification in healthcare training. Table 1.3 examines the published 
research studies in clinical decision support, error prevention, a nd medical education, identifying 
key limitations that inform the design of LASA -Quest. The first mentioned study evaluates 
physicians' responses to Clinical Decision Support Systems (CDSS) alert overrides [14], noting 
high alert override rates due to aler t fatigue. This highlights the need for educational simulation 
tools that build practitioner recognition rather than relying solely on automated interruptive alerts. 
Lizano-Díez et al. (2020) [15] focus on hospital-level interventions such as labeling and Tall Man 
lettering, but lacks active clinician -learning simulations. Bryan et al. (2021) [10] analyze drivers 
of LASA errors and calls for improved educational interventions. Ramamurthy et al. (2024) [6] 
and Xu et al. (2023) [12] demonstrate the superior e fficacy of simulation-based and game-based 
training over traditional passive lectures, providing direct empirical justification for the gamified 
learning architecture of LASA-Quest. 
Table 1.3: Gap Analysis of Existing Studies 
Study Existing Approaches Gaps Identified Proposed Solution 
(LASA-Quest) 
Evaluation of Physicians' 
Responses to CDSS Alert 
Overrides [14] 
Analyzes alert override 
behavior in hospital 
electronic health record 
systems. 
Focuses only on system 
alerts; high override rates 
due to alert fatigue; lacks 
proactive learning. 
Provides interactive 
simulation scenarios to 
train dispensers to 
recognize high-risk drug 
pairs independently. 
Prevention strategies to 
identify LASA errors [15] 
Emphasizes hospital-level 
administrative safeguards, 
Lacks individual training 
components and 
evaluation of long-term 
Integrates Tall Man 
lettering and brand-
generic discrimination


---

## Page 9

9 
labeling standards, and 
Tall Man lettering. 
clinician recognition 
retention. 
into progressive gamified 
exercises. 
The problem of LASA 
name errors: drivers and 
solutions [10] 
Explores causes of LASA 
errors, including 
packaging similarities and 
orthographic overlap. 
Provides conceptual and 
policy analysis without 
developing accessible 
software practice tools. 
Translates error drivers 
into specific gameplay 
mechanics, including 
Look-Alike Spotter and 
Sound-Alike Detector. 
Traditional vs. 
simulation-based teaching 
in medication error 
prevention [6] 
Compares passive lecture 
instruction against 
interactive simulation 
among nursing students. 
Demonstrates simulation 
superiority but does not 
address LASA confusion 
or provide continuous 
mobile practice. 
Delivers a gamified 
learning application 
supporting repeated self-
paced practice with 
instant corrective 
feedback. 
Game-based learning in 
medical education [12] 
Reviews gamified 
learning applications 
across medical training 
disciplines. 
Highlights gamification 
benefits generally but 
does not develop a 
focused LASA 
medication safety tool. 
Applies proven 
gamification mechanics 
(points lives, levels) 
specifically to LASA 
drug name recognition. 
 
Table 1.4 details the existing software applications that provide the functional, interactive, and 
gamified foundations for LASA-Quest.


---

## Page 10

10 
fTable 1.4: Gap Analysis of Existing Systems 
System Features / Capabilities Methodological Basis for LASA-
Quest 
MyDispense Virtual 
Pharmacy Simulation [40] 
An online simulation platform 
that provides realistic, controlled 
environment where students can 
practice prescription verification, 
medication selection, patient 
communication, and dispensing 
related decisions without 
exposing real patients to 
medication errors. 
Demonstrates how a simulated web-
based platform can effectively 
contextualize educational activities 
by providing a risk-free 
environment for practical 
knowledge application and 
pharmacy skills development. It 
serves as a proven method for 
building dispenser confidence and 
accuracy, validating the use of 
digital scenarios to train students in 
safe prescription verification and 
medication selection without 
exposing real patients to medication 
errors. 
 
Pharmacy Simulator [41] A 3D simulated learning 
environment for pharmacy 
students and professionals that 
features realistic patient 
encounters and virtual dispensing 
computers. It provides various 
Serves as the functional validation 
that software-based visual 
recognition training and immediate 
feedback effectively replicate the 
cognitive load of physical 
dispensing, demonstrating how the 
critical tasks of accurate drug name


---

## Page 11

11 
scenarios, immediate feedback, 
and student progress tracking.  
recognition and safe medication 
dispensing can be successfully 
adapted into engaging and targeted 
exercises.  
Duolingo [13] A mobile-assisted learning 
application utilizing bite-sized 
exercises, immediate feedback 
loops, incentive score points, and 
stamina or heart mechanics. 
Establishes the core gamification 
architecture of LASA-Quest. It 
proves that incentive structures like 
score points foster persistent 
learning habits. By utilizing 
immediate feedback and finite 
resources, it builds sustainable 
retention without imposing rigid 
penalty lockouts. 
UpDraft Rx [42] A mobile medical learning 
application that utilizes active 
recall mechanics and gamified 
practice drills specifically focused 
on mastering medication names 
and high-risk drug pairs. 
 
Demonstrates that targeted, rapid-
fire cognitive drills improve 
memory retrieval and visual 
recognition, validating LASA-
Quest's approach to isolating 
specific Look-Alike Sound-Alike 
(LASA) medication pairs for 
focused discrimination practice. 
 
LASARx [43] A medication-safety learning 
game created by PharmaNUS that 
focuses on LASA and high-alert 
medicines using specific local 
guidance and international 
Validates the necessity for game-
based applications dedicated 
entirely to the specific hazard of 
LASA drugs. It proves that isolating 
these high-risk drug pairs for


---

## Page 12

12 
references. It trains safe selection 
habits while tracking progress, 
achievements, and streaks locally 
on the user's device. 
 
targeted discrimination exercises 
and tracking learner achievements is 
an effective method for instilling 
safe selection habits. 
 
 
The analysis in Table 1.3 and Table 1.4 highlights a critical gap in medication safety 
education. Rather than viewing existing systems as deficient competitors, LASA -Quest 
synthesizes their proven methodologies. For instance, while comprehensive simulators establish 
the necessity of visual dispensing practice and mobile gamification apps demonstrate the retention 
power of bite-sized, repetitive drills, existing regulatory screening tools and online modules remain 
predominantly didactic and information -centric. There is a clear deficiency in applications that 
offer the active, habit -forming, interactive simulation and immediate corrective reinforcement 
necessary for high -stakes clinical error prevention. LASA -Quest directly addresses this gap by 
combining validated gamification mechanics with targeted LASA discrimination exercises. 
Research Question 
This study addresses the overarching research question: How can a gamified learning 
application be designed, developed, and empirically evaluated to support Look-Alike/Sound-Alike 
(LASA) medication name recognition and medication safety practice among pharmacy students? 
To address this question comprehensively, the study examines the following specific sub -
questions: 
1. What are the key functional, instructional, and game mechanics requirements for 
developing an engaging LASA medication recognition tool?


---

## Page 13

13 
2. How can an interactive gamified application (LASA -Quest) be engineered using an 
Iterative-Incremental software development life cycle to deliver progressive functional modules? 
3. What are the respondents' knowledge assessment scores across multiple assessment 
points specifically prior to using the application, immediately after using the application, and one 
week following application use? 
4. What is the perceived usability and user satisfaction profile of the LASA -Quest 
application measured by standardized evaluation instruments, specifically the Post -Study System 
Usability Questionnaire (PSSUQ)? 
Objectives of the Study 
General Objective 
The general objective of this study is to design, develop, and empirically evaluate LASA -
Quest, a gamified learning application intended to support Look -Alike/Sound-Alike (LASA) 
medication name recognition and medication-safety practice among pharmacy students. 
Specific Objectives 
To achieve the general objective, the study will pursue the following specific objectives: 
1. To identify and formalize the functional, educational, and usability requirements for 
LASA medication recognition training, incorporating established guidelines from the World 
Health Organization (WHO) and Institute for Safe Medication Practices (ISMP). 
2. To design and implement LASA -Quest using the Iterative -Incremental Software 
Development Life Cycle Model, integrating four pharmacy -themed learning zones containing 
twenty-four progressive levels, map -based navigation, mastery -gated progression, quest 
management, and contextual Non -Player Character (NPC) interactions. These features will


---

## Page 14

14 
complement the existing LASA medication recognition challenge modes, immediate corrective 
feedback, and performance-based reward mechanisms. 
3. To evaluate respondents' knowledge assessment scores across three assessment points  
prior to application use, immediately after application use, and one week post-use to descriptively 
characterize knowledge scores over time. 
4. To assess and descriptively analyze the perceived usability, interface satisfaction, and 
user experience of LASA -Quest using the Post -Study System Usability Questionnaire (PSSUQ)  
to identify system strengths and areas for enhancement. 
Scope and Delimitation 
The planned functional scope of the software will encompass a structured, sequential 
Curriculum Learning Path organized across four thematic curriculum units and twenty -four 
progressive levels, supported by an integrated, zero-penalty Practice Hub. Within this curriculum 
path, interactive medication recognition tasks will be operationalized through four core challenge 
drill formats: Look-Alike Visual Matching (evaluating orthographic discrimination), Sound-Alike 
Acoustic Discrimination (evaluating phonetic discrimination using audio synthesis), Tall Man 
Lettering Selection (training selective capitalization based on official FDA/ISMP standards [9]), 
and Paired Association Retrieval (reinforcing brand -to-generic and therapeutic class linkages). 
System mechanics will include secure user authentication, profile -level diagnostic performance 
tracking, immediate formative feedback loops, points accumulation, and stamina -based life point 
deductions. The software will be engineered as a responsive web application and  will not require 
specialized local hardware installation. 
To strengthen the application's game-based learning environment, the existing curriculum 
will be represented through an interactive, pharmacy -themed progression map composed of four


---

## Page 15

15 
zones: Storage, Shelving, Prescription Counter, and Counseling Booth. Each zone will contain six 
sequential learning levels, maintaining the proposed total of twenty -four levels. Individual levels 
will become accessible only after successful completion of the preceding level. Furthermore, 
access to the succeeding curriculum unit will require full mastery of the preceding unit, defined as 
obtaining the maximum four-star Platinum rating in all six constituent levels. 
The application will incorporate a persistent Heads -Up Display (HUD) showing the 
learner's profile, remaining life points, accumulated diamonds, and active quests. Quest activities 
will be organized into progression quests, optional daily and milestone quests, and one-time global 
achievements. These will provide explicit objectives, progress indicators, completion checkmarks, 
and diamond-based rewards. 
Additionally, selected map locations will feature interactive non -Player Characters 
(NPCs), representing simulated patients and pharmacy-related personnel. Each NPC will introduce 
a brief medication-safety scenario followed by one randomly selected questio n adapted from an 
existing LASA -Quest challenge mode. NPC encounters will provide immediate corrective 
feedback and may award diamonds and quest progression upon successful completion. These 
interactions will remain limited to predefined, educational case scenarios and will not simulate real 
clinical treatment or independent medication prescribing. 
The map and character interactions will be implemented through a two-dimensional, node-
based interface rather than an unrestricted three -dimensional environment. The additional 
gameplay elements will reinforce the existing educational objectives without in creasing the 
number of core curriculum levels or replacing their established assessment mechanisms. 
The empirical evaluation is delimited to a descriptive quantitative study conducted among 
pharmacy students at Mapúa  University Makati. The evaluation will measure respondents'


---

## Page 16

16 
knowledge assessment scores across three distinct assessment points: prior to application exposure 
(baseline), immediately after using the application, and one week after application use to assess 
knowledge score patterns over time. Perceived usability and  user satisfaction will be measured 
using the Post-Study System Usability Questionnaire (PSSUQ). 
The study does not include real -world hospital clinical trials, patient health outcome 
tracking, automated integration with institutional Electronic Health Records (EHR) or Clinical 
Decision Support Systems (CDSS), or physical product packaging manufacturi ng. Furthermore, 
the descriptive quantitative methodology is designed to characterize respondents' assessment 
scores and usability ratings descriptively and does not evaluate comparative intervention effects 
between separate participant groups. 
Significance of the Study 
Medication errors continue to pose a major challenge to patient safety worldwide, 
contributing to preventable adverse drug events, extended hospital stays, and increased healthcare 
costs [4, 5, 7, 8]. By developing and evaluating an interactive, game-based learning tool targeting 
LASA medication name recognition, this study offers practical and academic contributions to 
several stakeholders: 
Pharmacy Students and Healthcare Trainees: Provides an accessible, engaging gamified 
learning tool that facilitates repetitive, habit -forming recognition practice. By practicing with 
simulated LASA drug pairs, students can build perceptual discrimination a nd confidence prior to 
entering high-stakes clinical environments. 
Academic Institutions and Healthcare Educators: Offers educators a supplementary 
instructional tool that enhances traditional didactic lectures with active, experiential learning 
exercises aligned with WHO and ISMP medication safety guidelines.


---

## Page 17

17 
Healthcare Organizations and Patient Safety Advocates: Contributes to systemic 
medication safety initiatives by fostering cognitive readiness and perceptual accuracy in 
dispensers, supporting broader efforts to reduce LASA -related errors and align with Uni ted 
Nations Sustainable Development Goal 3 (Good Health and Well-Being) [16]. 
Educational Software Developers and Researchers: Expands the empirical literature on 
gamified learning applications in healthcare education, demonstrating how game design 
mechanics can be combined with standardized usability instruments (PSSUQ) and an Iter ative-
Incremental Software Development Life Cycle (SDLC) to create effective educational tools.


---

## Page 18

18 
CHAPTER 2 
REVIEW OF RELATED LITERATURES AND STUDIES 
This chapter presents a comprehensive review of related literature, studies, and existing 
systems that provide the conceptual and empirical foundation for the study. The review covers 
core terminologies, published empirical and scoping studies in healthcar e gamification and 
medication safety, comparative analysis of existing technological systems, and a thematic 
synthesis connecting the literature to the design of LASA-Quest. 
Related Terms: 
Medication Errors and CDSS Alert Overrides [14: T. Justina, et al., 2021] 
Medication errors that cause harm to the patient are commonly classified as adverse drug 
events. These errors affect patient safety and the healthcare system through raising mortality and 
morbidity rates alongside a slight association with economic burden. Clinical Decision Support 
Systems (CDSS) ha ve been implemented as a technological safeguard alerting physicians and 
pharmacists of medication  errors. The findings however uncovered inappropriate cases of 
pharmacist overrides where alerts  were neglected, as a product of alert fatigue and workplace 
pressure. [14] 
Look-Alike / Sound-Alike Errors [15: I. Lizano-Diez, et al., 2021] 
Medication prescriptions worldwide are susceptible to look -alike/sound-alike (LASA) 
errors. Most mitigation strategies for drug names typically focus on  prescribing and dispensing. 
Despite recurring safety concerns, there is no common policy worldwide to counteract these errors. 
Most prevention strategies to identify LASA errors are developed at a  hospital level, with the


---

## Page 19

19 
inclusion of technology assisted analysis, packaging and labelling intervention, and verification 
and alerts [15]. 
 Phonetic-Orthographic Drug Error Solutions [10: Rachel Bryan, et al., 2020] 
LASA medication names and errors are compounded by potential similarities in packaging, 
tablet appearance, tablet strength, administration methods, or therapeutic indication. Solutions to 
these errors include minimizing medication administration interruptions and distractions and 
typographic tweaks. These include selective capitalization or Tall Man letters, boldfacing, 
italicizing, or color contrasting. Other solutions include barcoding and computerized alerts for 
potential LASA medication pairs [10]. 
Drug Name Similarity Software [17: L. Emmerton, et al., 2020] 
The study focused on creating and testing software designed to proactively identify 
confusing drug name pairs using computational similarity scoring. With an adapted algorithm, the 
software analyzed  all medicine names registered in Australia and calculated similarity scores. 
Though the computed  risk categories showed a conservative correlation with pre-established 
manual risk rankings, the software showed promise as a screening tool for proposed drug names 
and to supplement incident reporting systems for managing LASA error risk [17]. 
Clinical Medication Errors [5: World Health Organization, 2024, 17: L. Emmerton, et al., 
2020] 
Multiple cases include LASA drug name confusion as perpetrators to actual medication 
errors. Examples include the confusion of clopidogrel and clozopine, a typo converting edoxaban 
to endoxaban, and a transcription error mixing meropenem with the antipsychotic melperone. 
These highlight how errors can arise from legibility issues, transcription mistakes, and workflow


---

## Page 20

20 
in busy clinical settings. The authors underscore the importance of clear prescriptions, electronic 
systems, and the use of Tall Man lettering to reduce risk [5, 17]. 
Game Based Learning [12: Maosen Xu, et al., 2023] 
Game-based learning integrates instructional content into structured game activities that 
encourage active participation, experiential practice, and repeated engagement. In medical 
education, this approach can provide learners with interactive opportunitie s to apply theoretical 
knowledge in simulated or controlled situations rather than relying solely on passive instruction. 
Studies have shown that game -based learning can strengthen learner motivation, knowledge 
retention, clinical reasoning, and practical decision-making by allowing students to practice skills 
in an engaging and relatively low-risk environment [12].  
Repeated participation in game -based activities may also help reinforce theoretical 
concepts and practical skills while allowing learners to build confidence before encountering 
similar situations in actual clinical settings. Although traditional teaching methods remain 
important, game-based learning can serve as a complementary instructional strategy by providing 
additional opportunities for active learning, immediate application of knowledge, and repeated 
practice. In healthcare education, these character istics make game -based learning particularly 
relevant to areas such as medication safety, where accurate recognition and decision -making 
require both knowledge and repeated application [12]. 
Human-Computer Interaction [18: C. Huang, H.-Y. Pan, and S.-H. Cao, 2024] 
Human-computer interaction in nursing information includes the design and use of digital 
systems that help nurses access, interpret, and use clinical data. In healthcare settings, good 
interaction between nurses and computer systems improves the usability of information


---

## Page 21

21 
technologies. This leads  to more accurate clinical decisions and smoother workflows. Research 
shows that when  human-computer interaction is improved, it can lessen cognitive strain on 
practitioners and enhance the safety and quality of patient care, especially by reducing errors tied 
to information retrieval and system navigation [18]. 
E‑Learning Effectiveness in Healthcare [19: S.F. Mahdavi Ardestani, et al., 2023] 
E-learning effectiveness in healthcare education depends on digital programs achieving 
key learning  objectives. Elements such as learner satisfaction, engagement, accessibility, and 
perceived usefulness contribute to this outcome. A study applying the Fuzzy Analytic Network 
Process (Fuzzy ANP) model highlights how these factors shape e -learning results for healthcare 
professionals and students [19]. 
Technology-Based Interventions [20: O. Tchijevitch et al., 2025] 
Technology-based interventions are about the implementation of digital tools and 
information systems that focus on healthcare processes, improve clinical decision -making, and 
prevent human errors. This type of intervention is beneficial in medication safety because there 
are computerized  prescribing systems, automated dispensing applications, improved decision 
making, and digital learning platforms. There are studies that show digital and technology-driven 
solutions enhance the  healthcare sector by minimizing manual errors, standardize workflows, 
improve efficiency of  services, and provide support in clinical decision -making including 
medication management [20, 21]. 
Health Information Technology [22: M. Almalki, et al., 2023, 23: S. Awad et al., 2023] 
Health Information Technology (HIT) focuses on the application of information systems 
and digital technologies. This type of technology provides various benefits, such as managing


---

## Page 22

22 
healthcare data, providing clinical decision support, enhancing patient safety and management, 
safer medication practices, and improving communication among healthcare professionals. The 
systems included in  Health Information Technology are digitalized health records, electronic 
physician order entry, barcode medication administration, and clinical decision support systems. 
Studies have shown that the implementation of HIT significantly provides standardized medication 
information, error  prevention by notifications or alerts, and automated checks that decrease 
reliance on memory and  manual processes [22, 23]. With the integration of health information 
principles and technology, it  provides safe medication use and enhances the overall medication 
safety framework [23]. 
E-Learning Systems [19: S.F. Mahdavi Ardestani, et al., 2023, 24: C.-Y. Chang et al., 2022, 
25: A.R. Dube et al., 2024] 
E-learning systems refer to digital platforms that provide educational content through 
online, interactive, and multimedia -based methods. Also, these systems can be in mobile 
applications, computer applications, or web -based applications. E -learning systems are widely 
used in healthcare education for teaching and training students and professionals because of their 
flexibility, scalability, and self-paced learning. Furthermore, this improves knowledge retention 
and learning outcomes and provides continuous education and accessibility to medical resources 
without limitations. Studies proved that well-designed e-learning systems are crucial and effective 
in enhancing clinical knowledge and skills, specifically if combined with interactive and evaluative 
features [19, 24, 25]. 
Published Works:


---

## Page 23

23 
Medication-Related Alert overrides in clinical decision support systems [14: T. Justinia, 
2021] 
Justinia et al. (2021) contributed to medical safety research by examining how physicians 
respond to medication -related alerts in Clinical Decision Support Systems (CDSS).  The study 
highlights how alert overrides as an ability play a significant factor in influencing medication 
errors and patient safety outcomes [14].  A major strength of the study is the focus on real -world 
clinical behavior.  It underscores how alert fatigue and perceived irrelevance reduce the 
effectiveness of safety alerts. 
The study, however, evaluates alert override behavior and does not explore alternative 
intervention strategies beyond system alerts.  Because of this, the study does not address 
educational or training-based solutions that could improve clinician engagement with alerts.  The 
gap lies in exploring interactive or learning oriented interventions that reinforce safe medication 
practices and reduce alert fatigue. 
Prevention strategies to identify LASA errors: building and sustaining a culture of patient 
safety [15] The study provides an overview of strategies used to prevent look -alike/sound-alike 
(LASA) medication errors and emphasizes the role of institutional sa fety culture in mitigating 
risks. The strength of this work lies in its comprehensive discussion of hospital -level prevention 
strategies such as labelling, verification processes, and technology-assisted alerts. 
The study however, lacks evaluation of long -term effectiveness and does not focus on 
clinician learning or behavior change [15].  A standardized educational approach is needed to 
support the study.  Current systems, through institutional policies and training, align with the 
importance of improving clinicians’ ability to recognize and manage LASA risks consistently.


---

## Page 24

24 
The problem of look‐alike, sound‐alike name errors: Drivers and solutions [10: Bryan, et 
al., 2021] 
This paper contributes by identifying key drivers of LASA errors, extending beyond drug 
name similarity and analyzing packaging, dosage, administrative methods, and therapeutic 
indication. Within the study, Bryan et al. (202 1) also outline and highlight the importance of 
commonly used mitigation strategies. [10] Factoring these key drivers, the study succeeded in 
analyzing multiple contributing factors and practical solutions such as Tall Man lettering and 
barcoding. 
These expand to other textual modifications and compare the recorded perception in detail. 
The findings, however, are largely descriptive and do not empirically assess the effectiveness of 
these interventions in mitigating error rates. The study highlights the need for training approaches 
that address cognitive load and decision-making under pressure, rather than a reliance on visual or 
system-based safeguards. 
Development and exploratory analysis of software to detect look -alike, sound -alike 
medicine names [17] A proactive software-based approach was created within this study to identify 
potentially confusing drug name pairs using computational similarity scoring. A baseline had been 
established to contribute towards the early detection of LASA risks.  Within the study, Emmerton 
et al. (2020) appropriately highlighted the importance of scalability through analyzing an entire 
national medicine registry and analyzing data relationships within the repository. 
The software however, shows only moderate agreement with expert judgement and does 
not consider clinical context or user interaction [17] . Further research is needed to integrate 
detection tools with more complex systems for various institutes.  Implementation within


---

## Page 25

25 
educational systems may also be focused on helping pharmacists understand and respond to 
identified LASA risks effectively. 
Look‐alikes, sound‐alikes: Three cases of insidious medication errors [26: J. Heck, et al., 
2010] 
This study contributes clinical evidence through case reports, demonstrating how LASA 
errors occur in real healthcare settings due to name confusion, transcription errors, and workflow 
pressures. A key strength is the use of real cases that clearly illustrate the consequences and origins 
of LASA errors.  Due to its limitation as a case report study, findings are narrowed down to 
generalizability and do not evaluate preventative interventions systematically [26] The study 
points to the need for simulation-based or experiential training methods that allow pharmacists to 
proactively identify and prevent LASA errors in realistic scenarios. 
Artificial intelligence in Pharmacovigilance: An Introduction to terms, concepts, 
applications, and limitations [27] Artificial intelligence (AI) tools and concepts have grown a 
substantial amount within the past years, in data and pattern recognition.  The study by Aronson 
related these tools with pharmacovigilance, defined as the systematic monitoring of drug safety 
after market approval. The study highlights AI terminology, machine learning techniques, Natural 
Language Processing (NLP), and expert systems in the context of pharmacovigilance workflows 
showing how advanced computational methods can improve detection of adverse drug reactions 
and aid in large scale drug safety surveillance [27] Factors such as the integratio n of AI and drug 
safety were underscored in this research, depicting how tools like machine learning and NLP can 
accelerate signal detection from larger, diverse data sources. 
The study also outlines and defines essential AI concepts, acting as a baseline for 
computational topics for drug safety researchers. Findings are heavily limited being a conceptual


---

## Page 26

26 
research. Though covering a wide range of AI topics and tools, specific experience is missing to 
properly integrate AI tools and concepts with clinical protocol and regulation.  The lack of case -
based evaluation shows a gap between connecting actual AI models to pharmacovigilance data 
and traditional methods. 
Additionally, deeper analysis is required on how healthcare professionals and safety 
scientists interpret, trust, and act on AI-assisted signals. A Fuzzy ANP Study Mahdavi et al. (2023) 
identified and prioritized key factors that influence the effectiveness of e -learning in healthcare 
education using a structured expert evaluation method, the Fuzzy Analytic Network Process. 
The research contributes to the educational literature through quantifying products of e -
learning such as success outcomes, learner satisfaction, content readability, accessibility, and 
engagement. These components were noted as most influential for effective implementation in 
health professional training [19] The study was successful in identifying the Fuzzy Analytic 
Network Process as a systematic method for evaluating factors that affect e-learning success. 
Findings uncovered factors outside user satisfaction surveys to identify successful design 
and delivery elements.  Most importantly, e -learning challenges were addressed in healthcare 
contexts, accounting for geographical, resource, and infrastructure constraints and how they affect 
access and adoption [19] These findings, however, accompanied a concern for expert opin ion 
dependency, which may not fully represent learner experiences or outcomes in varied educational 
contexts. 
Though the study identifies these educational factors, they do not directly measure 
improved clinical performance or patient safety.  Hence, the study uncovered the importance of 
further studies to link e-learning's effective metrics to actual behavior change and improved safety 
performance. Suggestions also include e-learning effectiveness over time and comparatively with


---

## Page 27

27 
competing e-learning designs and media, and their impact on knowledge retention and practical 
skills. 
Methodological Approaches for Analyzing medication error reports in patient safety 
Reporting Systems: A Scoping Review [20: Tchijevitch, et al., 2025] 
This scoping review contributes to the field by systematically mapping the current methods 
used to analyze medication error reports in patient safety reporting systems, identifying a variety 
of analytical approaches from traditional quantitative and qualit ative techniques to emerging 
methods like disproportionality analysis, text mining, natural language processing, and AI-assisted 
analyses [20]. 
A major strength of this work is its comprehensive overview of the methodological 
landscape across a large corpus of error -reporting literature, which highlights how different 
analytic strategies are being applied and where innovation is occurring.  The review also 
underscores the increasing adoption of advanced computational tools that can handle complex or 
free-text safety data. However, its weakness lies in the lack of evaluation of the effectiveness or 
practical impact of these varied analytic methods. 
Tchijevitch et al. (202 5) describe what exists but do not assess which methods truly 
improve understanding or prevention of errors [20].  As such, there is a gap in demonstrating 
whether new analytic methods actually enhance error detection quality or lead to actionable safety 
improvements, particularly in real clinical settings. Future research should focus on validating and 
comparing these advanced methods to determine which are most useful for real-world medication 
safety insights and decision support.


---

## Page 28

28 
Tackling medication errors: how a systems approach improves patient safety [21: S. 
Guntschnig et al. 2026] 
This paper advances medication safety research by emphasizing the systems perspective, 
arguing that medication errors cannot be sufficiently prevented through isolated interventions.  
These errors instead require integrated safety governance, technological support, robust processes, 
and organizational culture improvements [21]. Its strength lies in its holistic analysis, drawing on 
critical incident data and systematic reviews to identify both latent systemic failures, such as 
governance and technical resources, and active individual errors, along with root causes across the 
medication use process. 
It also reinforces the shift from a blame culture to a just culture and systems-level thinking 
in preventing harm [21]. While it proposes a broad set of measures, it does not test or quantify the 
effectiveness of specific interventions like educational programs, digital learning tools, or human-
centered tech solutions.  A gap exists in translating these system -level recommendations into 
evidence on which specific strategies or technologies most effectively reduce errors, particularly 
when mediated by clinician behavior or training. 
Use of technology to reduce medication errors and improve patient safety [22: M. Almalki, 
et al., 2023] 
This study contributes by exploring how healthcare technology, such as electronic health 
records, HIT, Computerized Physician Order Entry ( CPOE), and other digital tools, is perceived 
to reduce medication errors and improve patient safety [22].  The study succeeds, applying 
technology as an intervention, emphasizing that digital systems can play a role in minimizing error 
rates and improving confidence in care delivery.  It aligns with broader safety literature that 
supports technological integration in medication management workflows.


---

## Page 29

29 
However, the study shows weakness in its reliance on qualitative perceptions and survey -
based data, which may not accurately reflect actual clinical effectiveness or objective outcomes. It 
does not differentiate how specific technologies perform or which features of digital systems are 
most influential in reducing LASA errors or alert fatigue.  Findings prove a need for rigorous 
empirical evaluation linking specific digital interventions to measurable reductions in medication 
errors, error types including LASA errors, and patient outcomes, ideally in controlled or 
longitudinal studies rather than solely perception-driven research. 
Game-based learning in medical education [12: Xu, et al., 2023] 
This study explores the use of game-based learning in medical education and its impact on 
student engagement, knowledge retention, and clinical skills.  Xu et al. (2023) focused on how 
interactive and immersive learning experiences can support practical decision -making and 
experiential learning, which are essential in healthcare training [12].  The study found that game-
based learning improves motivation, reinforces knowledge, and strengthens clinical reasoning by 
simulating real-world medical scenarios. 
Learners can practice decision-making in a safe, controlled environment, reducing anxiety 
and building confidence before working in actual clinical settings.  The research also highlights 
that repeated engagement in game -based activities helps consolidate both theoretical knowledge 
and practical skills [12].  The authors note that while traditional teaching methods remain 
important, game-based learning provides additional opportunities for active learning and error-free 
practice. 
The study suggests that incorporating game -based strategies into healthcare curricula can 
better prepare medical and pharmacy students, promote safer clinical practice, and reduce the 
likelihood of errors [12].


---

## Page 30

30 
Utilizing human–computer interaction in nursing information: Application and trends [18: 
Huang, et al., 2024] 
Huang et al. (2024), in their study “Utilizing Human –Computer Interaction in Nursing 
Information: Application and Trends,” explored how human –computer interaction (HCI) 
principles are applied in nursing information systems and the emerging trends in this f ield. The 
research focuses on the importance of designing digital systems that align with nurses’ cognitive 
processes and workflow requirements to enhance usability and efficiency in healthcare settings 
[18]. 
The study highlights that effective human –computer interaction can improve information 
accessibility, reduce cognitive load, and support accurate clinical decision-making among nurses. 
By optimizing interface design and system functionality, nursing information systems can 
minimize user errors associated with poor navigation or information overload. This is particularly 
significant in high-risk clinical environments where timely and accurate information processing is 
critical [18]. 
The findings emphasize the growing need for user -centered design in healthcare 
technologies. The authors suggest that integrating HCI principles into nursing information systems 
can enhance patient safety, improve workflow efficiency, and reduce the likelihood of clinical 
errors. This study supports the development of digital healthcare solutions that prioritize usability 
and human factors, reinforcing the role of technology in improving the overall quality of nursing 
care [18] Facilitating nursing students' skill training in dista nce education via online game-based 
learning with the watch-summarize-question approach during the COVID-19 pandemic: A quasi-
experimental study [24]. The purpose of this study is to examine how online game-based learning


---

## Page 31

31 
combined with the Watch -Summarize-Question (WSQ) approach can improve nursing students’ 
practical skills, engagement, and confidence during remote education in the COVID-19 pandemic. 
The study addresses the research question of whether an interactive, structured, and 
gamified learning strategy can enhance skill acquisition compared with traditional video -based 
instruction. The study used a quasi-experimental design with two groups of nursing students: one 
received the game-based WSQ approach, and the other received traditional video -based learning. 
Outcomes measured included skill competence, self -efficacy, learning engagement, and student 
satisfaction. 
The scope focused on essential clinical skills for nursing practice in a distance learning 
environment. Findings showed that the game-based WSQ group achieved higher skill competence, 
engagement, self -efficacy, and satisfaction than the control group.  This study contributes to 
nursing education by demonstrating that interactive and structured online learning can effectively 
improve skill performance in remote settings. 
Strengths include the combination of gamification and structured pedagogy, while 
limitations involve the single -institution setting, small sample size, and lack of long -term skill 
retention data. The study highlights the potential of gamified learning to enhance remote nursing 
training but suggests that further research is needed to evaluate long -term outcomes and broader 
implementation [24]. Comparison of Gamification, Game-Based Learning, and Serious Games in 
Medical 
Education: A Scientometrics Analysis [1: Zohari, et al., 2023] 
Zohari et al. (2023) investigated research trends and scholarly output on gamification, 
game-based learning, and serious games in medical education. Using scientometric methods, they 
analyzed publication patterns, key themes, and influential studies to understand how each approach


---

## Page 32

32 
contributes to learning in healthcare education.  The analysis revealed that while all three 
modalities gamification, game -based learning, and serious games  aim to enhance learner 
engagement and educational outcomes, they differ in their theoretical foundations and practical 
applications. 
Gamification typically incorporates game elements into non -game contexts to motivate 
learners, game-based learning embeds learning content directly within game activities, and serious 
games are complete game systems designed primarily for educational purpo ses. The study 
highlighted that research on gamification has grown rapidly, especially in relation to learner 
motivation and behavior change, whereas studies on serious games have focused more on 
simulation and skill mastery [1]. 
The authors also identified key gaps in the literature, noting that comparative studies 
exploring the differential effects of these approaches on specific educational outcomes are still 
limited. This suggests opportunities for future research to investigate how each strategy uniquely 
influences aspects such as knowledge retention, clinical skills performance, and long -term 
behavior change in healthcare education. 
Overall, this scientometric analysis provides a structured understanding of how game -
related educational approaches have evolved and where research attention is needed most [1]. 
Pedagogical Mechanics in Mobile-Assisted Learning Tools: Lives, Failure Feedback, and 
Mastery vs. Lockout Systems [13: Shortt, et al., 2023] 
In modern computer -assisted learning and serious educational games, the architectural 
selection of gamification mechanics exerts a profound influence on cognitive processing, learner 
motivation, and empirical retention. Among these mechanics, the inclusion  of "lives" or "hearts" 
(health-point penalty systems) has emerged as a critical subject of empirical inquiry. Originally


---

## Page 33

33 
popularized by mobile -assisted language learning (MALL) applications such as Duolingo, the 
hearts mechanic deducts a finite resource upon an incorrect submission, traditionally terminating 
or restricting the study session when the resource is exhausted. In  their systematic review of 
gamified mobile learning platforms, Shortt et al. (2023) demonstrated that while incentive 
structures such as score points foster persistent learning habits, rigid penalty -based lockout 
mechanisms consistently generate an "avoidance mindset" among learners [13]. Specifically, when 
students operate under the immediate threat of session termination, they display risk -averse 
behaviors, intentionally bypassing complex or unfamiliar learning items to preserve their life pool. 
Furthermore, Shortt et al. identified punitive heart loss as the predominant catalyst for user 
frustration and platform abandonment, concluding that hard lockout constraints operate primarily 
as commercial engagement throttles rather than pedagogically valid drive rs of long-term mastery 
[13]. 
These qualitative observations are supported by quantitative meta -analytic evidence. In a 
meta-analysis examining gamification effects across thirty quantitative interventions (N = 3,202), 
Bai, Hew, and Huang (2020) demonstrated a statistically significant  overall medium effect size 
favoring gamified learning over traditional instructional formats (Hedges' g = 0.504) [28]. 
Qualitative synthesis within the same review revealed that learners derived substantial motivation 
from continuous performance feedback,  clear visual progress indicators, and goal setting, but 
experienced acute dissatisfaction and anxiety when encountering rigid, punitive constraints [28]. 
Sailer and Homner (2020) corroborated these dynamics in a meta -analysis examining fourteen 
gamification elements across cognitive (g = 0.49), motivational (g = 0.36), and behavioral (g = 
0.25) dimensions [29]. They emphasized that constructive learning achievement re quires failure 
states to be paired with immediate instructional support and restorative agency, warning that


---

## Page 34

34 
penalizing mistakes without providing an immediate corrective pathway diminishes learner self -
efficacy and task persistence [29]. 
Nevertheless, the complete absence of performance stakes can introduce alternative 
instructional vulnerabilities in computerized learning. Synthesizing empirical evidence on test -
taking engagement, Wise (2020) demonstrated that when computerized multiple-choice tasks lack 
accountability or consequences, learners frequently exhibit "rapid guessing"  rapidly clicking 
through options without engaging in the cognitive retrieval necessary for schema formation [30]. 
In the high-stakes context of look-alike, sound-alike (LASA) medication safety, rapid guessing is 
exceptionally hazardous, as cultivating clinical vigilance requires dispensers to exercise deliberate 
perceptual discrimination over subtle orthographic and phonetic cues (e.g., distinguishing 
vinBLAStine from vinCRIStine). To reconcile this tension without resorting to punitive lockouts, 
educational researchers emphasize "productive failure"  a design paradigm wherein initial errors 
are treated as necessary cognitive stimuli for schema activation and knowledge consolidation [31]. 
In a comprehensive meta-analysis of 53 empirical studies (N > 12,000), Sinha and Kapur (2021) 
demonstrated that problem-solving designs facilitating productive failure followed by structured 
instruction significantly outperform direct -instruction models in fostering conceptual 
understanding and knowledge transfer (Hedges' g = 0.36 to 0.58) [31]. 
Map-Based Progression and Quest-Oriented Learning in Gamified Educational Systems [29: 
Sailer, et al., 2020, Khaldi, et al., 52] 
Gamified learning environments incorporate elements such as progressive levels, visual 
progress indicators, achievements, challenges, and rewards to provide learners with identifiable 
goals and feedback on their accomplishments. In their meta -analysis, Sailer and Homner (2020) 
reported positive effects of gamification on cognitive, motivational, and behavioral learning


---

## Page 35

35 
outcomes, although the magnitude of these effects varied across contexts [29]. Similarly, Khaldi, 
Bouzidi, and Nader (2023) reviewed the application of gamification in higher education and 
identified the importance of integrating game design elements into structured digital learning 
environments [52]. 
Beyond conventional point and badge systems, educational gamification may also employ 
thematic environments and quests that connect individual learning activities to broader objectives. 
Grabner-Hagen and Kingsley (2023) examined a gamified educational environment incorporating 
narrative framing, progressive challenges, mastery learning, and quest -based activities. Their 
findings emphasize the value of combining motivational and instructional scaffolds within a 
coherent learning experience [5 3]. In higher education, Scholz, Komornicka, and Moore (2021) 
likewise developed a game -based course framework that incorporated narrative assignments, 
learner discovery, and choice through quests to encourage student engagement and investment in 
learning activities [54]. 
These findings provide a theoretical and practical basis for the proposed map -based 
progression and quest management systems of LASA -Quest. The application will organize its 
existing twenty-four learning levels into four visually distinct pharmacy -themed zones, allowing 
students to recognize their current position, identify available stages, and monitor progression 
toward curriculum mastery. Quest indicators will complement the learning map by presenting 
explicit objectives, completion requirements, and achievement rewards. 
Rather than functioning as decorative additions, the interactive map and quest system are 
intended to provide a structured representation of learning progress and clear performance goals. 
The design will draw from established approaches to meaningful gamif ication and mastery -
oriented learning [29, 32, 34, 52, 53, 54]. However, the specific pharmacy-themed map proposed


---

## Page 36

36 
for LASA-Quest remains a system design decision to be implemented and evaluated, rather than a 
mechanism whose independent educational effectiveness has already been demonstrated.  
Contextual Non-Player Characters and Case -Based Pharmacy Learning [40: Khera, et al., 
2023] 
Case-based educational simulations allow healthcare students to practice decision-making 
in controlled environments that approximate professional situations. Rather than presenting 
isolated theoretical questions, simulated cases establish a context in which learners must interpret 
information and select an appropriate response. This instructional approach is particularly relevant 
to pharmacy education, where medication -name recognition, prescription verification, and 
communication are interconnected aspects of safe medication practice. 
Khera et al. (2023) conducted a scoping review examining the use of MyDispense, a virtual 
pharmacy simulation platform developed by Monash University. The review included forty-three 
publications and identified applications involving dispensing skills, com munication, decision -
making, feedback, and the application of theoretical knowledge. MyDispense  provides simulated 
pharmacy situations involving patient interactions, medication selection, prescription validation, 
and related professional activities, offering students opportunities to practice in a controlled 
educational environment [40]. 
These findings support the contextualization of medication recognition exercises within 
simplified pharmacy scenarios. For LASA -Quest, Non-Player Characters (NPCs) will represent 
simulated patients, pharmacy assistants, fellow pharmacists, and nurses who r equest assistance 
with medication -related concerns. Each NPC interaction will consist of a brief dialogue 
introducing a single case, followed by one randomly selected question adapted from the 
application's existing challenge modes.


---

## Page 37

37 
The proposed NPC encounters will not attempt to reproduce the complexity of 
comprehensive virtual patient simulation systems. Instead, their purpose is to connect focused 
LASA medication -name recognition exercises with short, recognizable pharmacy situatio ns. 
Corrective feedback will identify the appropriate response, explain the distinguishing 
characteristics of the medication names, and relate the distinction to the presented case. 
By integrating simplified contextual scenarios with existing instructional mechanics, 
LASA-Quest aims to make medication recognition practice more situationally meaningful while 
maintaining a manageable software development scope [12, 29, 40].  
Bloom's Mastery Learning and Remediation-Gated Progression (Non-Punitive Stamina) 
To operationalize productive failure without inducing demotivating lockout penalties, 
LASA-Quest implements a novel architectural model termed "Remediation -Gated Progression", 
directly derived from Bloom's Mastery Learning framework (Guskey, 2020) [32]. Under Bloom's 
classical mastery paradigm, instruction is organized into sequential units; learners complete 
formative assessments and must demonstrate corrective remediation of unmastered concepts 
before progressing to advanced curriculum top ics [32]. Crucially, within LASA -Quest, stamina 
(hearts) is completely decoupled from active session execution: when a student depletes all hearts 
during a lesson, the session is never terminated or aborted. The student completes all remaining 
items, reads all explanatory clinical feedback drawers, and absorbs the instructional rationales 
without disruption. 
Upon concluding the lesson, if the learner finishes with zero hearts, advancement to newly 
unencountered curriculum levels is temporarily paused. Rather than imposing an arbitrary time 
delay or demanding monetary microtransactions (the commercial patterns critiqued by Shortt et 
al., 2023 [13]), LASA -Quest provides immediate restorative agency: the student enters the zero -


---

## Page 38

38 
penalty Practice Hub. By reviewing and clearing five failed drug pairs from their persistent mistake 
queue, the learner restores one heart for free and earns maintenance diamonds. This ensures that 
students are never locked out of learning; they are simply  redirected to master prerequisite 
confusable pairs before advancing to higher-order medication sets, eliminating the learner poverty 
trap while enforcing clinical safety. 
Aspirational Prestige Tiers, Goal-Setting Standards, and Dispensing Precision [33: R. N. 
Landers, et al., 2017] 
Goal-setting research suggests that gamified performance indicators can influence task 
engagement and achievement [33]. In LASA -Quest, the researchers propose an additional 
Platinum rating for error-free completion to provide learners with a clear maximum -performance 
objective. This four -star classification is an application -specific design decision and does not 
represent a clinically validated accuracy threshold. 
In clinical medication dispensing, however, a 90% accuracy rate represents a 10% 
medication error rate, a margin incompatible with patient safety. According to the Institute for Safe 
Medication Practices (ISMP, 2023), look -alike and sound -alike (LASA) medication errors are a 
leading source of preventable adverse drug events, making zero -defect dispensing the  essential 
clinical safety benchmark [9]. 
Grounded in Self-Determination Theory (Ryan & Deci, 2020) [34], serious learning games 
must satisfy learners' psychological need for competence through multi-tiered mastery recognition 
that distinguishes flawless execution from baseline proficiency. To ope rationalize this standard, 
the researchers introduced an aspirational fourth performance tier into LASA-Quest: the Platinum 
Star. Awarded exclusively for achieving 100% accuracy (zero dispensing errors), the Platinum tier 
features an iridescent cyan visual  indicator and awards a premium bounty of 65 diamonds


---

## Page 39

39 
(comprising a 50-diamond base plus a 15-diamond Platinum Precision Bonus). This fourth tier is 
specifically designed as an aspirational institutional challenge to motivate deliberate practice 
toward flawless dispensing precision, distinguishing perfect rec ognition from competent 
performance without imposing punitive grading penalties on developing students who achieve 
baseline mastery. 
Resolving Micro-Learning Discretization via Error-Count Evaluation [32: T. R. Guskey. 
2020] 
A critical psychometric challenge in gamified micro -learning involves the mathematical 
discretization of small question sets. As Guskey (2020) demonstrated in assessment design, when 
formative drills contain small denominators (e.g., 5 to 6 questions per session), rigid percentage 
cutoffs produce distorted evaluation anomalies [32]. Specifically, in a 5 -question drill, scores are 
constrained to discrete 20% increments (100%, 80%, 60%, 40%, 20%). If a 3 -star rating is fixed 
at >= 90%, committing a single error drops the learner from 100% directly to 80% (2 stars), 
rendering the 3 -star tier mathematically unobtainable. To resolve this granul arity flaw, LASA -
Quest adopts a criterion -referenced Error -Count evaluation model: 0 Errors awards Platinum 
(100%), 1 Error awards 3 Gold Stars (Mastery), 2 Errors awards 2 Gold Stars (Proficient), 3 Errors 
awards 1 Gold Star (Competent), and 4+ Errors awards 0 Stars (Needs Practice). 
As established by Zainuddin et al. (2020), this transparent, error -based metric provides 
intuitive performance feedback that fosters self -efficacy and clear goal orientation [35]. 
Furthermore, by pairing star ratings with a structured "bounty retrieval" me chanism (wherein 
uncollected diamonds on 1 -star, 2-star, or 3-star levels remain claimable upon subsequent error -
free replays), the system activates the spaced retrieval practice effect. As proven in a meta-analysis 
by Latimier, Peyre, and Ramus (2021), distributed testing yields statistically robust enhancements


---

## Page 40

40 
in long -term memory consolidation compared to massed practice [36]. Grounded in Self -
Determination Theory, Ryan and Deci (2020) demonstrated that educational environments foster 
optimal motivation when extrinsic rewards (such as virtual diamonds for shop customizations) are 
informational rather than controlling, reinforcing perceived competence and learner autonomy 
without displacing intrinsic interest in domain mastery [34]. 
Traditional teaching method versus simulation-based teaching method in the prevention of 
medication errors among nursing students [6: R. Ramamurthy, F. Chitra, and Kavitha. 
2024] 
The researchers, Ramamurthy, Chitra, and Kavitha (2024), in their study “Traditional 
Teaching Method versus Simulation -Based Teaching Method in the Prevention of Medication 
Errors Among Nursing Students,” investigated the effectiveness of traditional lectu re-based 
teaching compared with simulation -based learning in reducing medication errors among nursing 
students. 
They aimed to determine which approach better prepares students for safe medication 
administration and overall patient safety.  The study revealed that students trained through 
simulation-based methods demonstrated greater proficiency in medication administration and 
made fewer errors than those who received traditional instruction.  Simulation-based learning 
provided interactive, realistic scenarios that promoted hands -on practice, critical thinking, and 
immediate feedback, highlighting the benefits of experiential learning for clinical preparedness. 
Based on their findings, the researchers recommend integrating simulation-based teaching 
into nursing curricula alongside conventional methods.  This strategy enhances practical skills, 
builds confidence, improves decision -making, and emphasizes patient safety, underscoring the 
importance of innovative educational approaches to reduce preventable medication errors [6]


---

## Page 41

41 
Workload as the most Important Influencing Factor of Medication Errors by Nurses [37: 
Ratanto, R.T.S. Hariyati, et al., 2021] 
In their 2021 study, “Workload as the Most Important Influencing Factor of Medication 
Errors by Nurses,” Ratanto, Hariyati, Rr.T.S., Mediawati, A.S., and Eryando explored how nurse 
workload contributes to the occurrence of medication errors. The study aimed to identify the most 
significant factors influencing errors in medication administration and to highlight areas for 
improvement in patient safety management [37]. 
The researchers found that workload was the leading factor affecting medication errors 
among nurses. High patient-to-nurse ratios, long working hours, and the complexity of clinical 
tasks increased fatigue and cognitive load, leading to a higher likelihood of mistakes in medication 
handling. The study emphasizes that managing workload is critical to reducing errors and ensuring 
patient safety in healthcare settings [37]. 
Based on their findings, the authors recommend strategies such as optimized nurse staffing, 
workload monitoring, and the integration of supportive systems or digital tools to assist nurses in 
medication administration.  These interventions aim to reduce fatigue -related errors, enhance 
decision-making, and improve overall quality of care.  By highlighting workload as a key 
determinant, the study provides actionable insights for healthcare administrators to implement 
policies that support safer medication practices [37]. 
Exploring the invisible work of nursing: A case study of simulated increases in intensity 
of care on nurses' cognitive load, clinical judgment, stress, and errors [38]. This study looks at the 
hidden mental work that nurses do and how it affects their decision-making, stress, and chances of 
making mistakes. Vasel explored what happens when nurses are asked to care for more patients or


---

## Page 42

42 
more complex cases, showing that higher care demands increase the mental effort required to 
prioritize tasks, make quick decisions, and manage information [38]. 
Using simulated high-intensity patient care scenarios, the study found that as care demands 
went up, nurses experienced higher mental workload, made more errors, and felt more stressed. A 
key strength of the study is that it used realistic simulations to show the “invisible work” nurses 
do, which is often ignored in regular workload measures.  However, because it was based on 
simulated situations, the results may not completely match what happens in real hospitals [38]. 
The study suggests that healthcare systems and educators should focus on helping nurses 
manage mental workload, not just increasing staffing numbers.  Recommendations include using 
simulation training to prepare nurses for challenging situations, designing workflows that reduce 
mental strain, and adding tools that support decision -making. By highlighting this hidden work, 
the study shows ways to make patient care safer and reduce errors [38], improving assessment and 
learning environments for graduate medical trainees to advance healthcare language equity [25] 
The article by Dube et al. (202 4) contributes to medical education research by highlighting the 
need to improve assessment frameworks and learning environments for graduate medical trainees 
These frameworks and pathways are highlighted with defined milestones to better prepare them 
for providing language-appropriate care, which is increasingly recognized as a factor in patient 
safety and equitable healthcare delivery. 
The work succeeds through its multidisciplinary approach, bringing together linguistic, 
educational, and clinical perspectives to propose a new subcompetency and expanded Clinical 
Learning Environment Review (CLER) pathways that explicitly address healthca re language 
equity. Findings offer curricular and assessment guidance for residency and fellowship programs. 
The study is limited in that it is primarily conceptual and editorial in nature, outlining frameworks


---

## Page 43

43 
and proposals without providing empirical evaluation of how these changes improve learner 
competence or patient safety outcomes in practice. 
These findings suggest further research to validate and measure the real -world impact of 
these proposed assessment enhancements on trainee communication skills and downstream patient 
safety metrics. A greater importance is also highlighted in diverse linguistic and clinical settings.  
The usability aspects of medication -related decision support systems in the inpatient setting: A 
systematic review [39] This study looks at how usable medication-related decision support systems 
(CDSS) are in hospitals and how usability affects patient safety. 
Knols et al. (2020) reviewed multiple studies to understand how these digital systems help 
or hinder healthcare professionals when making medication -related decisions [39].  The review 
found that while decision support systems can reduce medication errors and improve patient safety, 
many systems have usability problems.  Issues such as confusing interfaces, unclear alerts, and 
poor integration into clinical workflow can cause frustration, reduce effectiveness, and sometimes 
even contribute to errors. 
The study emphasizes that just having a system is not enough; it must be designed so that 
nurses and doctors can use it easily and efficiently [39]. The authors recommend improving system 
design by considering user needs, simplifying interfaces, and testing systems in real clinical 
environments. They also highlight the importance of training healthcare professionals to use these 
tools effectively. 
Overall, the study shows that usability is a critical factor in the success of decision support 
systems and in preventing medication errors [39] Human factors and safety analysis methods used 
in the design and redesign of electronic medication management s ystems: A systematic review


---

## Page 44

44 
[23] This study addresses the role of human factors in designing and improving electronic 
medication management systems (EMMS) to reduce errors and improve patient safety. 
Awad et al. (2023) systematically reviewed research on how safety and usability methods 
are applied in the development and redesign of these systems in healthcare settings [23].  The 
review found that many EMMS incorporate safety and usability evaluations, such as workflow 
analysis, heuristic evaluation, and user testing. These methods help identify potential errors, design 
flaws, and areas where the system may be difficult for healthcare professionals to use. 
However, the study also noted that not all systems consistently apply human factors 
principles, and some lack formal evaluation during implementation, which can reduce 
effectiveness and increase the risk of medication errors [23].  The authors recommend that 
healthcare organizations integrate human factors and safety analysis early in system design and 
during ongoing updates. This includes involving end -users in testing, considering workflow and 
cognitive workload, and continuously monitoring system performance. 
The study highlights that understanding human factors is essential for designing EMMS 
that truly support clinicians and minimize errors, ultimately improving patient safety [23] 
Review of Related and Existing Systems: 
MyDispense Virtual Pharmacy Simulation [40: H. K. Khera, 2023]


---

## Page 45

45 
Figure 2.1: User Interface of MyDispense Virtual Pharmacy Simulation [40] 
 MyDispense is an online virtual pharmacy simulation application developed by Monash 
University to support pharmacy education through realistic medication dispensing and patient 
interaction scenarios. The system provides simulated pharmacy environments in which stude nts 
perform activities associated with prescription verification, medication selection, patient 
communication, and dispensing-related decisions. 
The system's educational relevance has been examined by Khera et al. (2023), whose 
scoping review of forty -three publications identified its applications in pharmacy skills 
development, knowledge application, feedback, and simulated professional practice. Students can 
experience pharmacy-related situations in a controlled environment without exposing real patients 
to medication errors [40].


---

## Page 46

46 
MyDispense provides an important point of comparison for LASA -Quest because it 
demonstrates how simulated pharmacy interactions can contextualize educational activities. 
However, whereas MyDispense  supports a broad range of pharmacy practice competencies, 
LASA-Quest will focus specifically on Look -Alike/Sound-Alike medication -name recognition 
through short, repeatable challenges. Its proposed NPC interactions will be integrated with map -
based learning progression, quests, and the existing LASA recognition game modes, rather than 
providing a comprehensive virtual dispensing environment. 
Pharmacy Simulator [41: I. Bindoff, G. Hancock, and T. Garland. 2018] 
Figure 2.2: Simulated Prescription Interface of the Pharmacy Simulator [41] 
Pharmacy Simulator is a comprehensive 3D simulated learning environment designed for 
pharmacy professionals and students. The application requires users to navigate virtual 
pharmacies, utilize a virtual dispensing computer, and manage realistic clinical scenarios and 
patient encounters. It is designed to make learning engaging by providing over 150 customizable


---

## Page 47

47 
cases, immediate detailed feedback, and tools to track student progress [41]. It proves  that 
software-based scenario training and visual recognition tasks effectively replicate the cognitive 
load of physical medication dispensing.  
LASA-Quest utilizes this foundational concept by translating the challenge of visually 
scanning the correct medication into targeted exercises. Furthermore, it adopts proven educational 
mechanics – specifically its reliance on immediate feedback, situational practices, and continuous 
progress tracking – to drive its various game challenges and LASA recognition modes. 
Duolingo [13: M. Shortt, et al., 2023]


---

## Page 48

48 
 
Figure 2.3: Duolingo [13] 
Duolingo is a globally recognized mobile learning application that utilizes gamification to 
teach languages. It relies on a design of bite -sized micro-learning, spaced repetition, immediate 
corrective feedback, and a stamina system, such as hearts or lives, that penalizes rapid guessing. 
According to the systematic review by Shortt et al., these gamified elements , particularly 
structured incentives and continuous performance feedback , effectively foster persistent learning


---

## Page 49

49 
habits, long-term memory retention, and sustained learner engagement over repeated, low-friction 
sessions [13]. 
It provides the core gamification architecture for the proposed system. Rather than adopting 
passive e -learning modules, LASA -Quest adapts Duolingo's validated mechanics  specifically 
instant feedback loops, score accumulation, and heart deductions  into the context of clinical 
medication safety and drug name recognition. This framework builds strong perceptual 
discrimination habits for Look -Alike/Sound-Alike (LASA) drug recognition through bite -sized, 
repetitive drills, while carefully calibrating re source deductions to reinforce accuracy without 
imposing the rigid lockout penalties identified by Shortt et al. (2023) as detrimental to learner 
persistence [13]. 
UpDraft Rx [42: D. Scott. 2026]


---

## Page 50

50 
 
Figure 2.4: Sample User Interface of UpDraft Rx [42] 
UpDraft Rx is a mobile medical learning platform that utilizes active recall and gamified 
practice drills to help healthcare students memorize complex medication nomenclature. It 
specifically focuses on building fluency in recognizing and differentiating h igh-risk drug names, 
including Look-Alike Sound-Alike (LASA) medication pairs [42].


---

## Page 51

51 
UpDraft Rx provides a relevant example of an educational application that integrates 
medication-name recognition, auditory identification, and repeated practice. Its design 
demonstrates how these activities can be organized into short, interactive exercises. LASA-Quest 
will incorporate similar recognition tasks while emphasizing pharmacy-themed map progression, 
mastery requirements, and contextual NPC encounters. 
LASARx [43: PharmaNUS. 2026] 
Figure 2.5: LASARx Platform [43] 
LASARx is a medication -safety learning game created by PharmaNUS designed 
specifically to train users on Look -Alike/Sound-Alike (LASA) recognition, high -alert medicine 
risks, and safe selection habits. The application utilizes a combination of Singapore formular y


---

## Page 52

52 
naming contexts and selected international references to contextualize its medication pairs. 
Furthermore, it incorporates gamified elements such as progress tracking, themes, and 
achievements that are saved directly to the user's browser [43].  
Review Synthesis: 
Medication Errors, LASA, and System Limitations 
The reviewed literature confirms that medication errors continue to represent a severe, 
widespread risk to patient safety across healthcare systems [4, 5]. Among these errors, Look -
Alike/Sound-Alike (LASA) drug name confusion constitutes an insidious challenge that standard 
administrative guidelines and passive warning labels fail to eliminate entirely [7, 8, 10]. While 
Clinical Decision Support Systems (CDSS) attempt to mitigate these errors, they rely heavily on 
automated alerts and frequently suffer from high alert override rates and cognitive fatigue [14, 23].  
Consequently, there is an urgent need for instructional solutions that proactively build perceptual 
discrimination and cognitive error resistance directly within dispensers prior to clinical practice. 
Digital Systems, Human Factors, and Cognitive Load in Healthcare Education 
Human factors research emphasizes that usability, clear visual hierarchy, and intuitive 
information architecture are paramount in designing digital health and educational tools [18, 23, 
39]. Heavy cognitive workloads, complex user interfaces, and non -contextualized information 
exacerbate error rates among healthcare practitioners and trainees [37, 38]. Interactive learning 
applications must balance information richness with manageable cognitive load, ensuring that 
critical medication differentiators  such as Tall Man lettering distinctions and dosage forms  are 
immediately salient [26, 19]. Applying validated human -computer interaction principles ensures


---

## Page 53

53 
that learning tools remain engaging, accessible, and pedagogically effective without inducing 
fatigue [18, 25]. 
Gamified Systems and Educational Interventions 
Evidence from medical and healthcare education demonstrates that experiential, 
simulation-based, and gamified instructional strategies significantly outperform traditional passive 
lectures in fostering clinical skills, decision -making under pressure, and l ong-term knowledge 
retention [1, 6, 12, 13, 24]. Game mechanics  such as progressive difficulty levels, immediate 
corrective feedback, score and life point deduction  stimulate active cognitive engagement and 
promote repetitive, habit-forming practice [1, 12, 13]. Foundational systems like MyDispense and 
Pharmacy Simulator prove that digital practice environments enhance clinical readiness [40, 41]. 
While platforms like  Duolingo validate the power of points, levels, and immediate feedback to 
sustain learner engagement [ 13]. Furthermore, applications like UpDraft Rx and LASARx  
emphasize that targeted cognitive drills for specific LASA drug pairs effectively improve memory 
retrieval [42, 43].  
Integrating standardized evaluation instruments, including the Post -Study System 
Usability Questionnaire (PSSUQ), provides the rigorous empirical framework necessary to 
validate whether gamified systems achieve high usability and satisfaction [ 44] while knowledge 
assessments characterize respondents’ recognition scores across the three assessments [45]. These 
insights directly inform the design, implementation, and empirical evaluation of LASA-Quest. 
The reviewed literature further supports the integration of struc tured progression, explicit 
learning objectives, and contextualized educational challenges within LASA -Quest. Research on 
gamified learning environments highlights the instructional relevance of progressive tasks, visible 
achievements, and meaningful quest activities [29, 52, 53, 54]. Meanwhile, pharmacy simulation


---

## Page 54

54 
research demonstrates the value of practicing medication -related decisions through contextual 
scenarios and immediate feedback [40]. 
Consequently, the proposed system will combine these complementary approaches by 
presenting its existing LASA recognition curriculum through a pharmacy -themed progression 
map, emphasizing quest-based learning objectives, and incorporating simplified NPC interactions. 
These additions are intended to connect the application's recognition exercises with visible mastery 
goals and simulated professional situations while preserving its primary focus on Look -
Alike/Sound-Alike medication safety.


---

## Page 55

55 
CHAPTER 3 
METHODOLOGY 
Methodological Framework 
This chapter presents the methodology of the study, encompassing the software 
development process and the empirical research evaluation. To maintain methodological rigor and 
clarity, the study establishes two distinct, non-conflated methodology pillars: 
1. Research Methodology (Descriptive Quantitative): The empirical research design used to 
evaluate the developed application and analyze quantitative data collected from respondents. It 
systematically characterizes respondents' knowledge assessment scores across three assessment 
points and measures their perceived usability and satisfaction through standardized instruments. 
2. Software Development Life Cycle Model (Iterative-Incremental Model): The SDLC model that 
governs the software engineering process. Rather than building the application in a single, 
monolithic, linear sequence, software development progresses cyclically through successive 
iterations delivering functional increments across structured phases: Initial Planning, Planning, 
Requirements, Analysis & Design, Implementation, Testing, Evaluation, Iterate, and Deployment 
[44]. 
As established by this framework, the research methodology does not serve as the software 
development model, nor does the SDLC model substitute for the empirical research evaluation. 
Instead, the descriptive quantitative research design provides the object ive evaluation framework 
that assesses the software product progressively built through the Iterative-Incremental Model.


---

## Page 56

56 
Software Development Life Cycle: Iterative-Incremental Model 
 
Figure 3.1: Iterative-Incremental Software Development Model 
The software development of LASA -Quest will be guided by the Iterative -Incremental 
Model, an established software engineering process model in which system development is 
partitioned into repeated cycles that progressively build, verify, and expand functio nal software 
increments [46]. Rather than attempting to develop the entire application in a single rigid, one-way 
sequence, the iterative-incremental approach combines the adaptability of iterative refinement with 
the structured delivery of operational increments [46]. As illustrated in Figure 3.1, the development 
process begins with an initial planning phase and progresses through structured iterative stages: 
1. Initial Planning: In this preliminary phase, the researchers establish the overarching project 
scope, technological stack requirements, baseline medication safety objectives, and feasibility 
considerations before entering iterative development cycles. 
2. Planning: In this phase, the researchers plan each specific development cycle, defining the 
operational scope, targeted features, resource allocations, and deliverables for the upcoming 
software increment.


---

## Page 57

57 
3. Requirements: In this phase, functional and educational requirements for Look -Alike/Sound-
Alike (LASA) medication recognition are elicited and analyzed, incorporating clinical guidelines, 
drug name pairs, and Tall Man lettering conventions. 
4. Analysis & Design: In this phase, requirements are translated into system architecture, database 
schemas, interactive gameplay mechanics, and user interface wireframes for the planned 
increment. 
5. Implementation: In this phase, the software components, front-end interfaces, and backend logic 
for the planned increment are programmed, coded, and integrated into the evolving application 
codebase. 
6. Testing: In this phase, the developed increment undergoes comprehensive technical, functional, 
and interface testing to verify code stability, feedback responsiveness, and error-free execution. 
7. Evaluation: In this phase, the increment is evaluated against instructional objectives, usability 
guidelines, and user expectations to gather diagnostic feedback for refinement. In the final system 
iteration, this phase interfaces directly with the stud y's descriptive quantitative research design, 
wherein the completed application is empirically evaluated by respondents through knowledge 
assessments, the Post-Study System Usability Questionnaire (PSSUQ) [44]. 
8. Iterate: Acting as the central feedback and refinement mechanism between planning, 
implementation, and evaluation, this stage channels diagnostic findings and empirical insights 
from evaluation back into the planning phase of subsequent cycles to drive continuous iterative 
refinement. 
9. Deployment: In this phase, a verified, working increment of the application is packaged, hosted, 
and deployed, establishing a stable operational baseline that culminates in the deployment of the 
completed system for end-user access and research evaluation.


---

## Page 58

58 
In the development of LASA -Quest, the Iterative -Incremental Model will structure the 
progressive construction of the software across planned functional increments: 
• Increment 1 (Foundational Architecture and User Management): Development will focus on the 
initial planning, interface design, programming, and testing of core system infrastructure, 
including user registration, login authentication, session persistence,  and the central dashboard 
navigation interface. 
• Increment 2 (Core Recognition Mechanics and Drug Database Integration): Development will 
design, implement, and verify the underlying medication database, integrating initial challenge 
modes specifically the Sound -Alike Detector and Look -Alike Spotter along with basic scoring 
calculations and immediate corrective feedback mechanisms. 
Within the Look-Alike Spotter challenge mode, the user will be presented with a specific 
medication name, which may be displayed either with or without Tall Man lettering. The user will 
then be asked to select the corresponding LASA medication pair or iden tify the medication name 
with the correct application of Tall Man lettering from a set of choices. If the user selects the 
correct response, the system will allow progression to the next question or level. If the response is 
incorrect, the system will provide immediate corrective feedback by identifying the correct answer 
and briefly explaining the distinguishing characteristics of the medication names and the 
importance of accurate recognition. 
 The Sound-Alike Spotter challenge mode will follow a similar interaction flow. However, 
instead of displaying the medication name visually, the system will present an audio recording of 
the medication name. The user will then select the corresponding LASA medication pair or the 
option with the correct Tall Man lettering. Correct responses will allow the user to proceed, while


---

## Page 59

59 
incorrect responses will trigger corrective feedback that identifies the correct answer and explains 
the relevant distinction. 
• Increment 3 (Advanced Gamified Challenges and Retention Mechanics): Development will 
expand the application by implementing advanced challenge modes, including Tall Man Rescue 
(utilizing FDA/ISMP Tall Man lettering conventions), Dispensing Defense, and L ASA Survival 
Mode, accompanied by gamification systems such as points accumulation life point deduction 
mechanics, and challenge retry options. 
In the Tall Man Rescue challenge mode, the user will first be presented with a single 
medication name. The user will then be required to enter the appropriate Tall Man lettering format 
in a designated text field. If the response is correct, the user may pr oceed to the next question. If 
the response is incorrect, the system will display the correct Tall Man lettering application and 
visually emphasize the distinguishing segment between the associated LASA medication pair. The 
system will also provide a brief explanation of why the distinction is clinically relevant, including 
the medications’ effects and/or classifications. The same explanatory information may also be 
shown after a correct response to reinforce learning.  
Tall Man Rescue will follow the same life point, remediation, star -rating, and reward mechanics 
used in the Look-Alike Spotter and Sound-Alike Spotter challenge modes. 
• Increment 4 (System Integration, Progress Tracking, and Deployment): Development will 
integrate all challenge modules, complete the lesson progress and profile achievement tracking 
components, execute end -to-end system testing, and deploy the fully funct ional application in 
preparation for descriptive quantitative evaluation. 
The integration of map-based progression, quest management, and NPC encounters will be 
distributed across the existing development increments. During the foundational development


---

## Page 60

60 
stage, the main dashboard will be designed to accommodate the persistent HUD and pharmacy -
themed learning map. The core recognition mechanics will remain responsible for question 
presentation, answer validation, and educational feedback. 
During the development of advanced gamified challenges, the researchers will establish 
the quest management logic, including condition monitoring, completion tracking, diamond 
reward allocation, and NPC case -question selection. The finalized system integra tion increment 
will incorporate the four pharmacy -themed maps, sequential stage unlocking, unit mastery 
validation, and contextual NPC interaction interfaces. 
These features will be tested for consistency with the existing star evaluation system, life 
point mechanics, lesson progress tracking, and Practice Hub. Specific verification activities will 
include testing locked -level conditions, validating full -star re quirements for succeeding units, 
checking quest completion triggers, confirming randomized NPC question selection, and 
preventing duplicate reward claims. The additions will therefore be developed and evaluated 
within the existing Iterative -Incremental fra mework rather than requiring a separate software 
development model [46]. 
This iterative -incremental approach ensures that each module of LASA -Quest is 
systematically designed, verified, and refined prior to subsequent feature expansion. This 
minimizes technical defects, enables early detection of instructional or interface flaws, and ensures 
consistent, verifiable software development progress. As this describes a proposed methodology, 
all development activities are framed in the future tense to reflect planned execution. 
Proposed System Process Flow


---

## Page 61

61 
  
Figure 3.2: Proposed Process Flow for LASA-Quest 
The proposed process flow of LASA -Quest is illustrated in Figure 3.2. The system 
workflow initiates when the user launches the LASA -Quest web application. Upon accessing the 
application, an authentication gateway verifies whether the user is currently logg ed in. If the user


---

## Page 62

62 
does not possess an active authenticated session, the system routes the user to the registration 
interface. Upon successful account registration, the user is redirected via Connector A back to the 
login verification gateway. Once authenticated, the system transitions to the main navigational 
interface, displaying the user's Learning Path (Connector B). 
From the Learning Path, the user enters the Select Actions decision state, which provides 
access to the application's core navigational hubs: Units & Level Progress, Profile, Log Out, Shop, 
and Practice Hub. When the user selects the Units & Level Progress hub (Connector C), the system 
displays the organized curriculum units, instructional sections, and progressive level progress 
across four thematic units and twenty -four progressive levels. Prior to stage entry, the system 
evaluates the learner's current s tamina (Is heart <= 0). If hearts are fully depleted, progression to 
active curriculum stages is temporarily locked, routing the user via Connector F directly into the 
Practice Hub for zero-penalty error recovery. 
When sufficient hearts are available, the application verifies curriculum mastery (Is 
Current Unit Mastery 100%?). If the learner has successfully completed all six stages of the current 
unit with the maximum four -star Platinum rating (24 out of 24 stars),  the succeeding curriculum 
unit is unlocked (Unlock Next Unit) and the learner returns via Connector C to select the new unit. 
If mastery criteria remain pending, the user continues within the active unit (Continue Current 
Unit) and initiates the assigned stage section via Connector H (Start Section). 
During section execution, the application presents confusable medication discrimination 
questions derived from validated ISMP [9] and WHO [7] confusable drug lists (Show Question, 
accessed via Connector E). Upon response submission (User Submits Answer), t he system 
evaluates the accuracy of the answer. If the response is correct, the system displays immediate 
positive feedback (Show Positive Feedback) and evaluates whether the section is complete (Is


---

## Page 63

63 
Section Complete?). If questions remain in the section, the workflow loops via Connector E to 
present the next item. When all items in the section are completed, the system displays the Section 
Complete Screen. The learner is then prompted with a decision to continue to the next section 
(Continue to Next Section?). Selecting affirmative progression routes via Connector H to start the 
subsequent section; selecting negative progression returns the user via Connector C to the unit 
overview. 
Conversely, if the submitted answer is incorrect, the system provides immediate corrective 
feedback displaying the correct medication name with highlighted Tall Man lettering to address 
the visual or phonetic error driver (Show Corrective Feedback and Corr ect Answer). A heart or 
life is then deducted from the user's reserve (Deduct Heart / Life), and the mistake is recorded in 
the mistake queue via Connector D. Furthermore, the Practice Hub module (accessed directly or 
routed via Connector F) displays revie wer status and confusable LASA terms (Show Reviewer 
Status and Lasa Terms), offering four specialized practice modes: Daily Spaced Review, Targeted 
Mistakes Review, Quick Practice, and Sound -Alike Audio Practice. Practice items loop via 
Connector G until t he learner answers correctly, restoring +1 heart (Earn a Heart +1) to resume 
core curriculum progression. 
Pharmacy-Themed Map-Based Progression 
The application's curriculum will be presented through a two -dimensional, interactive 
learning map composed of four pharmacy -themed zones. Each zone will represent one of the 
existing curriculum units and contain six sequential learning stages, maintaining a total of twenty-
four levels. 
The designated zones are:


---

## Page 64

64 
• Unit 1, Storage: A pharmacy storage environment featuring medication inventory areas, 
stock cabinets, and related visual elements. 
• Unit 2, Shelving: An organized medication shelving environment representing the 
selection and differentiation of similarly named medications. 
• Unit 3, Prescription Counter: A pharmacy dispensing environment incorporating 
prescription preparation and verification imagery. 
• Unit 4, Counseling Booth: A consultation environment representing patient 
communication and medication safety verification. 
Each zone will feature a pharmacy-related background image, interactive level nodes, quest 
markers, and designated NPC interaction points. The backgrounds will provide a recognizable 
professional setting while the level nodes will indicate the learner's cu rrent position, stage 
availability, and previously obtained star ratings. The map will serve as the primary interface for 
curriculum navigation rather than introducing unrestricted character movement or an open -world 
environment. 
The progression system will follow sequential level unlocking. A level will remain 
inaccessible until its immediately preceding level has been successfully completed under the 
application's established completion rules. Completed stages will remain availab le for replay so 
learners may improve their performance ratings and review previously encountered medication 
pairs. 
Advancement between curriculum units will employ a stricter mastery requirement. The 
succeeding unit will remain locked until the learner obtains the maximum four-star Platinum rating 
in all six levels of the preceding unit. Given the existing four -star evaluation system, a unit will


---

## Page 65

65 
therefore require twenty -four out of twenty -four attainable stars for full mastery. The unit will 
become accessible only after this condition has been satisfied. 
This progression requirement extends the application's existing criterion -referenced 
performance framework and remediation-oriented learning principles. It is intended to encourage 
repeated engagement with previously encountered material and provide a clearly defined mastery 
condition before learners proceed to subsequent curriculum units [32, 35, 36]. 
Persistent Heads-Up Display (HUD) 
A stationary Heads-Up Display (HUD) will be integrated into the main learning interface 
to provide learners with continuous access to essential profile and gameplay information. The 
HUD will contain the learner's profile, remaining life points, accumulated  diamonds, and current 
quest objectives. 
The quest portion of the HUD will display active tasks, progress indicators, completion 
checkmarks, and corresponding diamond rewards. On desktop interfaces, the HUD will appear as 
a persistent navigational panel. On smaller screens, the interface may adop t a compact or 
collapsible layout to maintain accessibility without obstructing the learning map. 
The HUD is intended to reduce unnecessary navigation between separate application 
screens and make progress information accessible during learning activities. By presenting current 
objectives and achievement indicators in a consistent location, the interfa ce will support the 
application's goal-oriented progression framework [29, 34, 52]. 
Quest Management System


---

## Page 66

66 
The existing quest feature will be expanded into an integrated task management system 
incorporating progression quests, optional daily and milestone quests, and global one -time 
achievements. 
Progression quests will be directly associated with the curriculum map and will present 
specific objectives that correspond to the learner's current stages and units. Examples include 
completing Stages 1–3 of Unit 1, earning the maximum star rating in a designated unit, and meeting 
and assisting an assigned NPC. Each progression quest will display its completion requirements 
and diamond reward. Completed tasks will be marked with a checkmark, allowing learners to 
identify fulfilled objectives and remaining activities. 
Optional quests will include recurring daily challenges and milestone -based 
accomplishments. These tasks will encourage continued participation and replay without 
modifying the established level and unit unlocking requirements. They will appear alongside 
progression quests within the HUD. 
Global one-time quests will monitor cumulative achievements throughout the application. 
Examples include assisting three NPCs, earning twenty stars across completed levels, and 
obtaining the maximum star rating in five levels. Once fulfilled, these achieve ments will remain 
permanently recorded and their corresponding diamond rewards may be claimed only once. 
Quest completion will be evaluated through recorded player actions and saved progress 
data. The system will update the quest status when its required conditions are satisfied, display the 
appropriate completion indicator, and make the corresponding diamond reward available. Reward 
transactions will be recorded to prevent repeated collection of rewards intended for single 
completion.


---

## Page 67

67 
The proposed quest system is informed by gamified learning approaches that incorporate 
explicit goals, progressive challenges, visible accomplishments, and narrative learning tasks. 
Research by Grabner -Hagen and Kingsley (2023) and Scholz, Komornicka, and Moore (2021) 
provides support for using structured quest activities within educational learning environments 
[53, 54]. 
Contextual Non-Player Character (NPC) Interactions 
Non-Player Characters will be placed at designated locations throughout the learning map 
to introduce brief, case -specific medication safety challenges. These characters will represent 
simulated pharmacy personnel and patients, allowing learners to encount er medication -name 
recognition problems within simplified professional scenarios. 
Each NPC interaction will follow a five-part process: 
1. NPC Introduction: A character becomes available at a designated map location. Upon 
selection, the application displays a brief dialogue introducing the character and the situation 
requiring assistance. 
2. Case Presentation: The system provides a short medication-related scenario, such as verifying 
a prescription, distinguishing similar medication names, or confirming appropriate Tall Man 
lettering. 
3. Randomized Challenge: The learner receives exactly one question selected from a predefined 
collection of valid case -specific questions. The question will use an adapted version of one 
existing LASA-Quest challenge mode. 
4. Immediate Feedback: After the learner submits a response, the application indicates whether 
the answer is correct, identifies the appropriate response, and provides a brief explanation 
connecting the medication distinction to the scenario.


---

## Page 68

68 
5. Reward and Progress Update: Upon successful completion, the system records the 
corresponding NPC interaction, updates relevant quest and map progress, and awards the 
designated number of diamonds. 
The application will incorporate four primary NPC interaction categories: 
• Patient: A simulated patient requests assistance in confirming a medication name, using a 
shortened Sound-Alike Detector challenge. 
• Fellow Pharmacist: A colleague asks the learner to review a potentially confusing 
prescription, using an adapted Dispensing Defense challenge. 
• Pharmacy Assistant: An assistant requests help identifying a medication among visually 
similar options, using a modified Look-Alike Spotter challenge. 
• Nurse: A nurse requests confirmation of medication -name formatting within a displayed 
medication order, using an adapted Tall Man Rescue challenge that may require completion 
of missing text. 
The nurse's scenario may include medication names, quantities, and dosage details as 
contextual information. The assessed task will remain focused on LASA medication -name 
recognition and correct Tall Man lettering rather than independent prescribing or cli nical dosing 
decisions. 
These interactions will reuse the established LASA recognition mechanics and educational 
feedback structures. Rather than introducing separate game engines, each NPC will provide a 
contextualized presentation of an existing exercise. This design is informed by virtual pharmacy 
simulation research demonstrating the educational relevance of patient interactions, prescription 
verification, simulated pharmacy tasks, and corrective feedback [40].


---

## Page 69

69 
NPC Question Randomization and Rewards 
To reduce reliance on memorized responses, each NPC will be associated with a curated 
collection of possible case -specific questions and corresponding validated answers. During an 
encounter, the system will randomly select one question from the available c ollection. Where 
applicable, the order of answer choices will also be randomized while preserving the correct 
answer mapping. 
The question collection will draw from relevant medication -name pairs and safety 
guidance, including established WHO and ISMP references [7, 9]. Each question will contain an 
appropriate scenario, expected response, and instructional explanation. 
If the learner answers incorrectly, the system will provide corrective feedback. Subsequent 
attempts may present a different randomly selected case from the available question collection. 
This approach is intended to encourage recognition of the underlying  medication distinctions 
rather than repeated selection of a memorized answer. 
NPC challenges will award diamonds and update relevant map or quest progress when 
successfully completed. One -time encounter rewards will be recorded to prevent repeated 
collection. NPC rewards will not substitute for the maximum star ratings required to u nlock 
succeeding curriculum units. 
Together, the map -based progression, quest management, and NPC interaction systems 
will establish an integrated learning environment that combines structured curriculum navigation, 
mastery-based objectives, and contextual medication safety practice. These features are intended 
to reinforce the existing educational purpose of LASA-Quest while providing a more coherent and 
interactive game experience.


---

## Page 70

70 
System Performance & Economy Balancing Architecture 
Table 3.1 details the operational parameters, star thresholds, diamond bounties, and 
pedagogical rationales of the integrated performance evaluation system implemented in LASA -
Quest. 
Table 3.1: Criterion-Referenced Error-Count Star Evaluation and Economy Matrix 
Performance 
Tier 
Error Count 
Benchmark 
Stars Awarded Lifetime Bounty Pedagogical Rationale & 
Clinical Standard 
Platinum Tier 0 Errors (100% 
Accuracy) 
Platinum Star (4 
Stars) 
65 Diamonds (50 
base + 15 bonus) 
Zero Dispensing Errors 
clinical safety benchmark 
(ISMP, 2023) [9]. Aspirational 
precision tier motivating error-
free dispensing mastery. 
Gold Mastery 1 Error (80% – 
90%) 
3 Gold Stars 50 Diamonds (Full 
Base Bounty) 
Clinical Mastery standard 
(Guskey, 2020) [32]. 
Criterion-referenced 
evaluation permitting 1 minor 
slip in micro-drills without 
disproportionate grading 
penalty. 
Proficient 2 Errors (60% – 
80%) 
2 Gold Stars 30 Diamonds (+15 
delta from 1 star) 
Strong conceptual familiarity; 
minor phonetic/orthographic 
slips remediated via 
explanatory clinical feedback 
drawer. 
Competent 3 Errors (40% – 
60%) 
1 Gold Star 15 Diamonds 
(Baseline Stipend) 
Baseline Clinical Passing 
Standard. Demonstrates 
emerging retrieval requiring 
deliberate reinforcement. 
Needs Practice 4+ Errors (< 40%) 0 Stars 0 Diamonds 
(Points awarded 
only) 
Below Clinical Competency 
Threshold. Signals non-
mastery and requires zero-
penalty remediation in 
Practice Hub prior to 
advancing. 
System Use Case Architecture 
To formally specify the operational scope, functional boundaries, and user interactions of 
the proposed LASA-Quest educational platform, two comprehensive Unified Modeling Language 
(UML 2.5) use case models were developed. The models delineate the function al interaction


---

## Page 71

71 
pathways between the system and its primary human actors: the Student (learner) and the 
Administrator. By separating these behavioral perspectives, the architecture cleanly decouples 
learner deliberate practice, quest progression, and gamified study loops from administrative 
account governance, curriculum authoring, and clinical medication reference maintenance. Figure 
3.3 illustrates the use case architecture for student users, while Figure 3.4 illustrates the 
administrative architecture.


---

## Page 72

72 
Figure 3.3: Use Case Diagram for Students in LASA-Quest 
As illustrated in Figure 3.3, the system boundary encapsulates the complete learner -facing 
operational environment of LASA -Quest. The primary actor, designated as Student, represents 
undergraduate pharmacy students and healthcare learners who actively inte ract with the 
application to cultivate perceptual discrimination fluency against look -alike and sound -alike 
medications. Within the Authentication module, the student interacts with three foundational use 
cases: Register Accounts, Log In, and Log Out. Register Accounts provisions the student's profile, 
initializes baseline stamina (five lives), and establishes initial diamond economy balances; Log In 
verifies student credentials and loads their persistent learning history, star ratings, and active 
mistake queue; and Log Out securely revokes active session tokens, clears local state, and returns 
the learner to the login gateway. 
Upon successful authentication, the student accesses five core operational hubs: View HUD, Select 
Learn, Select Practice, Select Shop, and Manage Profile. The View HUD hub provides persistent 
status monitoring and interface navigation controls, displaying the learner's profile emblem, 
remaining heart stamina, accumulated diamond balance, active quests, and direct access to Manage 
Profile. From the HUD, the learner accesses View Quest Board, which is extended by Complete 
Quest and Claim Quest Reward. This ar chitecture enables students to fulfill progression, daily, 
and milestone learning goals, receiving diamond currency rewards upon completion while 
enforcing one-time bounty protections. 
The Select Learn hub serves as the primary deliberate practice pipeline. Initiating Select Learn 
mandatorily includes View Learning Map, which renders the four progressive pharmacy -themed 
zones (Storage, Shelving, Prescription Counter, and Counseling Booth). From the map, the student 
initiates Select Unit & Level across the twenty -four sequential stages. Select Unit & Level


---

## Page 73

73 
mandatorily includes Verify Stage Availability (Requires Preceding Level Cleared), ensuring 
prerequisite completion before stage access, and includes Attempt LASA Drill. In addition, Select 
Unit & Level includes Interact with NPC at designated milestone no des, which mandatorily 
includes Attempt NPC Challenge (presenting a scenario -grounded clinical medication question) 
and Review NPC Explanatory Feedback (providing immediate rationales and clinical context, 
which simultaneously extends Complete Quest). With in the drill pipeline, Attempt LASA Drill 
mandatorily includes Verify Unit Mastery (evaluating full four -star Platinum attainment before 
subsequent unit unlock) and is dynamically extended by four specialized challenge modes 
targeting distinct cognitive drivers of medication errors: Look-Alike Visual Matching (evaluating 
orthographic discrimination of similar drug names), Sound -Alike Discrimination (evaluating 
auditory discrimination cues against phonetic distractors), Tall Man Lettering Selection 
(reinforcing FDA/ISMP standardized capitalized syllable distinctions), and Dispensing Defense 
Drill (simulating clinical prescription order verification against erroneous look -alike 
substitutions). 
Complementing the structured curriculum, the student actor can enter the Practice Hub via Select 
Practice. This hub incorporates Track Review Statistics to monitor longitudinal learning gains and 
mistake resolution. To support self -paced deliberate remedia tion, Select Practice is extended by 
six specialized review modes: Select Start Remediation (enabling students to practice previously 
failed items to replenish lost heart stamina), Select Daily Spaced Review (providing 
algorithmically scheduled practice on  confusable pairs at 24 -hour cognitive intervals), Select 
Target Mistakes Review (specifically targeting the learner's active mistake queue to achieve 
mastery and clear error records), Select Quick Practice (generating rapid randomized drills from 
all prev iously unlocked curriculum levels), Select Sound -Alike Audio Practice (focusing


---

## Page 74

74 
specifically on auditory pronunciation cues and phonetic discrimination), and View Confusable 
Medication Pairs Reference (providing an accessible, searchable reference repository of LASA 
drug pairs, clinical error notes, and official Tall Man lettering conventions). 
Finally, the student actor interacts with Select Shop and Manage Profile. Within Select Shop, the 
student can execute Select Power -Ups & Boosts to exchange earned diamonds for heart stamina 
replenishment, or execute Select Customization to acquire cosmetic  emblems and interface 
themes. The Manage Profile use case visualizes comprehensive learning analytics, including 
longitudinal accuracy percentages, error vulnerability patterns, stage star ratings, and earned unit 
mastery badges.


---

## Page 75

75 
 
 
Figure 3.4: Use Case Diagram for Administrators in LASA-Quest 
Figure 3.4 delineates the administrative and pedagogical management architecture of 
LASA-Quest. The Admin actor represents course instructors, clinical pharmacy faculty, and


---

## Page 76

76 
authorized system administrators responsible for curriculum maintenance, content authoring, 
clinical reference updates, and account governance. 
Within the administrative boundary, the Admin actor directly interacts with three 
foundational use cases: Manage Accounts, Log In, and Log Out. Crucially, the Manage Accounts 
use case —a dedicated administrative capability absent from student -level access —empowers 
administrators to provision, oversee, edit, and deactivate user accounts, manage instructor 
privileges, monitor participant registration statuses, and reset credentials to guarantee institutional 
security and structured access control during research evaluations. 
To maintain academic rigor and adapt learning drills to evolving pharmacy curricula, the 
administrator possesses specialized content authoring capabilities directly linked to the 
instructional pipeline (highlighted in red in Figure 3.4). Through Select Lea rn, the administrator 
can navigate View Learning Map and Select Unit & Level to inspect curriculum stages. Crucially, 
Select Unit & Level is extended by Edit Questions, enabling administrators to create, update, 
modify, or archive specific LASA recognition  questions, prompt stems, distractor options, and 
answer keys across all 24 stages and four challenge modes. Furthermore, within stage-level clinical 
vignettes, Interact with NPC is extended by Edit NPC Interaction, allowing administrators to 
author and re vise simulated patient and healthcare professional dialogues, case presentation 
scenarios, and post-submission explanatory rationales. 
In the Practice Hub, the administrator maintains operational oversight of review mechanics 
and reference repositories. While retaining access to Select Practice and its associated review drill 
structures, the administrator possesses a critical content cura tion capability: View Confusable 
Medication Pairs Reference is extended by Edit Confusable Medication Pairs Reference. This 
enables administrators to continuously update the application's underlying Look -Alike/Sound-


---

## Page 77

77 
Alike drug reference repository with newly issued FDA and ISMP safety alerts, incorporate newly 
identified confusable drug pairings, and update standardized Tall Man lettering syllable 
capitalizations. 
In addition to content authoring and account management, the administrator retains access 
to View HUD, Select Shop (encompassing Select Power-Ups & Boosts and Select Customization), 
and Manage Profile. This comprehensive access permits instructors and syst em administrators to 
preview gameplay economies, audit diamond and stamina parameters, and inspect learner profile 
analytics to evaluate pedagogical effectiveness across student cohorts. 
Table 3.2: Functional Use Case Specifications of the LASA-Quest Application  
Use Case Subsystem Primary Actor UML 
Relationship 
Functional Summary 
Register Accounts Authentication Student Primary 
Association 
Captures student registration 
credentials, initializes learner 
profile state, baseline heart 
stamina (5 lives), and initial 
diamond balance. 
Manage Accounts Authentication / 
Account 
Administration 
Admin Primary 
Association 
Enables administrators to create, 
oversee, modify, and manage 
student and instructor user 
accounts, role-based access 
permissions, and session 
credentials. 
Log In Authentication Student, Admin Primary 
Association 
Validates user credentials, 
authenticates active session 
tokens, and retrieves persistent 
learning progress, star ratings, and 
active mistake queue. 
Log Out Authentication Student, Admin Primary 
Association 
Revokes active authentication 
session tokens, purges local 
cached state, and securely returns 
user to the login gateway. 
Select Learn Dashboard 
(Learn) 
Student, Admin Primary 
Association (via 
HUD) 
Main entry point for structured 
curriculum progression, deliberate


---

## Page 78

78 
practice navigation, and 
administrative stage inspection. 
View Learning Map Dashboard 
(Learn) 
Student, Admin «includes» by 
Select Learn 
Displays the two-dimensional 
interactive map featuring four 
pharmacy-themed zones, 24 level 
nodes, quest markers, and NPC 
encounters. 
Select Unit & Level Dashboard 
(Learn) 
Student, Admin «includes» by 
View Learning 
Map 
Navigates thematic curriculum 
units and selects level nodes 
across 24 progressive learning 
stages. 
Verify Stage 
Availability 
Dashboard 
(Learn) 
Student 
(System), 
Admin 
«includes» by 
Select Unit & 
Level 
Verifies prerequisite completion 
(requiring preceding level cleared) 
and enforces sequential stage 
unlocking. 
Verify Unit Mastery Dashboard 
(Learn) 
Student 
(System), 
Admin 
«includes» by 
Attempt LASA 
Drill 
Evaluates recorded stage ratings 
across all six unit stages to 
confirm full 4-star Platinum 
mastery before granting access to 
succeeding units. 
View HUD Dashboard 
(HUD) 
Student, Admin Primary 
Association 
Provides persistent interface status 
monitoring displaying profile 
information, remaining heart 
stamina, diamond balance, and 
active quests. 
View Quest Board Dashboard 
(HUD) 
Student, Admin «includes» by 
View HUD 
Displays progression quests, daily 
tasks, milestone accomplishments, 
and global achievements with 
progress bars and diamond reward 
indicators. 
Complete Quest Dashboard 
(HUD) 
Student, Admin «extends» View 
Quest Board 
Validates accomplishment of 
designated learning milestones, 
NPC encounters, and practice 
objectives to fulfill quest 
requirements. 
Claim Quest Reward Dashboard 
(HUD) 
Student, Admin «extends» 
Complete Quest 
Allows learners to claim diamond 
currency rewards upon fulfilling 
quest requirements while 
enforcing one-time bounty 
protections.


---

## Page 79

79 
Attempt LASA Drill Dashboard 
(Learn) 
Student, Admin «includes» by 
Select Unit & 
Level 
Executes active recall prompt 
sequence for confusable drug 
name discrimination across 
selected unit stages. 
Select Look-Alike 
Visual Matching 
Challenge Modes 
(Drill) 
Student, Admin «extends» 
Attempt LASA 
Drill 
Specialized challenge mode 
evaluating visual orthographic 
discrimination of confusable drug 
names with similar letter 
sequences. 
Select Sound-Alike 
Discrimination 
Challenge Modes 
(Drill) 
Student, Admin «extends» 
Attempt LASA 
Drill 
Specialized challenge mode 
evaluating auditory discrimination 
using clear spoken audio playback 
against phonetic distractors. 
Select Tall Man 
Lettering Selection 
Challenge Modes 
(Drill) 
Student, Admin «extends» 
Attempt LASA 
Drill 
Specialized challenge mode 
reinforcing FDA and ISMP 
standardized capitalized syllable 
distinctions for high-risk 
confusable pairs. 
Select Dispensing 
Defense Drill 
Challenge Modes 
(Drill) 
Student, Admin «extends» 
Attempt LASA 
Drill 
Specialized challenge mode 
simulating clinical prescription 
order verification against 
erroneous look-alike medication 
substitutions. 
Interact with NPC NPC Case 
System 
Student, Admin «includes» by 
Select Unit & 
Level 
Initiates clinical dialogue 
vignettes with simulated patients, 
pharmacists, pharmacy assistants, 
and nurses presenting contextual 
safety problems. 
Attempt NPC 
Challenge 
NPC Case 
System 
Student, Admin «includes» by 
Interact with 
NPC 
Presents a randomized, scenario-
grounded medication recognition 
question adapted from validated 
LASA case challenges. 
Review NPC 
Explanatory 
Feedback 
NPC Case 
System 
Student, Admin «includes» by 
Attempt NPC 
Challenge 
Presents immediate corrective 
feedback, verified answers, 
clinical error rationales, and 
«extends» quest completion. 
Select Practice Practice Hub Student, Admin Primary 
Association 
Main entry point for self-paced 
deliberate review, heart stamina 
remediation, mistake retraining, 
and clinical reference exploration. 
Track Review 
Statistics 
Practice Hub Student, Admin «includes» by 
Select Practice 
Monitors longitudinal review 
activity, question volume, error


---

## Page 80

80 
resolution rates, and deliberate 
practice frequency. 
Select Start 
Remediation 
Practice Hub Student, Admin «extends» Select 
Practice 
Allows students to practice 
previously failed medication 
questions to regenerate depleted 
heart stamina (lives). 
Select Daily Spaced 
Review 
Practice Hub Student, Admin «extends» Select 
Practice 
Presents scheduled review drills 
updated every 24 hours based on 
spaced repetition intervals to 
reinforce long-term memory 
retention. 
Select Target 
Mistakes Review 
Practice Hub Student, Admin «extends» Select 
Practice 
Enables focused drilling 
specifically on items in the 
learner's active mistake queue 
until mastery is demonstrated, 
clearing resolved errors. 
Select Quick Practice Practice Hub Student, Admin «extends» Select 
Practice 
Generates rapid, randomized 
practice sessions pooling 
questions from all previously 
unlocked curriculum stages. 
Select Sound-Alike 
Audio Practice 
Practice Hub Student, Admin «extends» Select 
Practice 
Provides focused auditory practice 
utilizing spoken audio 
pronunciation prompts to train 
phonetic discrimination without 
visual cues. 
View Confusable 
Medication Pairs 
Reference 
Practice Hub Student, Admin «extends» Select 
Practice 
Provides a searchable reference 
repository of confusable drug 
pairs, risk profiles, therapeutic 
classes, and official FDA/ISMP 
Tall Man representations. 
Select Shop Item Shop Student, Admin Primary 
Association 
Main entry point for learners to 
spend earned diamond currency 
on non-punitive boosts and 
interface customizations. 
Select Power-Ups & 
Boosts 
Item Shop Student, Admin «includes» by 
Select Shop 
Enables stamina refills and heart 
replenishment using accumulated 
diamond rewards to support 
uninterrupted deliberate practice. 
Select Customization Item Shop Student, Admin «includes» by 
Select Shop 
Enables learners to unlock and 
equip aesthetic profile avatars, 
badges, and interface themes.


---

## Page 81

81 
Manage Profile User Profile & 
Analytics 
Student, Admin Primary 
Association 
Visualizes longitudinal accuracy 
percentages, error vulnerability 
patterns, stage star ratings, and 
earned unit mastery badges. 
Edit Questions Curriculum 
Authoring 
(Learn) 
Admin «extends» Select 
Unit & Level 
Enables administrators to author, 
update, modify, and retire 
medication recognition questions, 
distractor choices, and answer 
keys across stages. 
Edit NPC Interaction Curriculum 
Authoring (NPC) 
Admin «extends» 
Interact with 
NPC 
Enables administrators to author, 
edit, and configure clinical case 
vignettes, simulated stakeholder 
dialogues, and explanatory 
feedback rationales. 
Edit Confusable 
Medication Pairs 
Reference 
Clinical 
Reference 
Management 
Admin «extends» View 
Confusable 
Medication Pairs 
Reference 
Enables administrators to update, 
expand, and curate the master 
confusable medication pair 
database and Tall Man lettering 
conventions in accordance with 
FDA and ISMP updates. 
 
Software Specifications 
The proposed LASA -Quest system will be developed as a responsive Single -Page 
Application (SPA) to provide accessible medication safety training across desktop, tablet, and 
mobile devices. To ensure fast performance, immediate feedback, and reliable data storage during 
training drills, the application will use client-server architecture powered by React, Vite, and 
Supabase. 
The user interface will be built using React (React.js), using a modular component 
structure. React will handle all dynamic screen updates, including the interactive challenge modes 
(Look-Alike Spotter, Sound-Alike Detector, Tall Man Rescue, and Dispensing Defense), Tall Man 
lettering highlights, heart deductions, and profile progress tracking. The build tool and


---

## Page 82

82 
development environment will be powered by Vite, which ensures fast load times and smooth 
screen transitions during practice sessions. 
The backend services and database will be managed through Supabase, which uses a cloud-
hosted PostgreSQL relational database. Supabase will handle three primary functions . Saving 
individual lesson completion, star ratings, earned points, diamond balances, and the practice 
mistake queue. 
The application will be hosted and continuously deployed online using Vercel , making it 
accessible through standard web browsers without needing local installation. This ensures that 
students can access the training anytime on both mobile phones and computers. 
Additional data structures will support the pharmacy -themed learning map, stage 
unlocking conditions, per-stage best star ratings, quest definitions and completion records, NPC 
case-question banks, and reward transactions. The system will verify level avai lability and unit 
mastery using stored progression data, randomly select validated questions for NPC encounters, 
and prevent duplicate claims of one -time quest rewards. These functions will be integrated with 
the existing player profile and performance tracking system. 
A. Research Design 
The study will employ a descriptive quantitative research design to evaluate the developed 
LASA-Quest gamified application in terms of respondents' knowledge assessment scores, 
perceived usability, and user satisfaction [47]. As established in the methodological framework of 
this chapter, this research design governs the empirical evaluation of the application and is distinct 
from the software development life cycle model (the Iterative -Incremental Model) utilized to 
engineer the software.


---

## Page 83

83 
A descriptive quantitative approach is appropriate for this study because the primary 
objective is to characterize and describe the respondents' measured responses to the application 
rather than to establish causal relationships or compare treatment effects between groups [45]. This 
design enables the researchers to systematically collect numerical data through structured 
instruments and to summarize findings using descriptive statistical measures, thereby providing 
an objective account of respondents' experiences and performance outcomes [47]. 
Data will be gathered through knowledge assessment tests administered at multiple points 
prior to application use, immediately after application use, and one week after application use  to 
characterize respondents' scores at each assessment point. Perceived usability and user satisfaction 
will be measured using the Post -Study System Usability Questionnaire (PSSUQ) [ 44]. These 
standardized instruments will produce quantitative scores that will be analyzed descriptively to 
summarize the application's usability profile and the respondents' satisfaction levels. 
To support the descriptive evaluation, the study will establish a target sample size based 
on the desired precision in estimating respondents' mean usability ratings. The calculation will use 
the overall score of the Post -Study System Usability Questionnai re (PSSUQ) as the primary 
planning variable, while knowledge assessment scores and satisfaction-related responses will also 
be summarized descriptively. The sample -size determination will not be intended for hypothesis 
testing or establishing causal effects, but rather to establish a systematic and transparent basis for 
determining the number of participants required for the evaluation [49]. 
B. Research Locale 
The data gathering will be conducted in an on -site setting at Mapúa  University Makati 
using a designated room as the data gathering area. Respondents will access the LASA -Quest 
system using provided or personal devices while the researchers supervise the session. This


---

## Page 84

84 
ensures that standardized instructions and consistent time allotment will be followed. The 
researchers will also provide immediate assistance in case of technical issues. Online survey tools, 
such as Google Forms, will be used to collect questionnaire responses after the session. 
C. Research Respondents 
The primary respondents of this study will be undergraduate pharmacy students enrolled 
at Mapúa University. Pharmacy students represent the target user population because dispensing 
accuracy, drug classification, and Look -Alike/Sound-Alike recognition are foundational 
competencies in their curriculum and professional practice. 
While nursing students also handle medication administration, pharmacy students remain 
the primary designated cohort in the current approved thesis proposal due to their specialized 
curricular focus on pharmacology and medication dispensing. The inclusion or substitution of 
nursing students remains an open institutional option pending final panel confirmation. The 
sampling framework will draw from eligible pharmacy cohorts who have completed introductory 
pharmacology coursework. 
D. Research Instrument 
The study will utilize a two-part research instrument to collect quantitative evaluation data: 
a Knowledge Assessment Test, and the Post-Study System Usability Questionnaire (PSSUQ) [44]. 
Knowledge Assessment Test. 
The knowledge assessment will consist of a 25 -item multiple -choice test designed to 
evaluate respondents' recognition and discrimination of Look -Alike/Sound-Alike medication 
pairs. Test items will be developed based on the LASA pairs and Tall Man lettering  conventions 
integrated into the application, drawing from established WHO and ISMP reference lists [7, 9].


---

## Page 85

85 
The test will be administered at three time points: (1) a pre-test prior to application use to establish 
a baseline score, (2) a post-test immediately after application use to assess immediate recognition, 
and (3) a follow -up test administered one week lat er to evaluate knowledge retention over time. 
Each administration will use isomorphic items of equivalent difficulty to ensure comparability 
across time points. 
To support content validity and comparability across assessment periods, the researchers 
will prepare a test specification matrix identifying the LASA recognition competencies assessed 
by each item. These competencies will include visual medication -name discrimination, sound -
alike recognition, and correct application of Tall Man lettering. 
The three assessment forms will be constructed using comparable distributions of question 
types and difficulty characteristics. Before administration, the questions and answer keys will be 
submitted for review by qualified pharmacy or pharmacology educator s to assess the accuracy, 
clarity, and relevance of the items. Revisions will be made based on the reviewers' 
recommendations. 
Where feasible, a preliminary administration involving students outside the final 
respondent sample will be conducted to identify ambiguous items and examine the difficulty of 
each assessment form. The final instruments will be reviewed to reduce unnecessa ry differences 
in content and difficulty across the three assessment periods. 
Post-Study System Usability Questionnaire (PSSUQ).  
Usability and user satisfaction will be measured using the standardized PSSUQ (Version 
3) [44]. The PSSUQ consists of 16 items rated on a 7-point Likert scale (ranging from 1 = 'Strongly 
Agree' to 7 = 'Strongly Disagree', with a 'Not Applicable' option). The instrument produces an 
overall usability score as well as three subscale scores: System Us efulness (SysUse, Items 1 –6),


---

## Page 86

86 
Information Quality (InfoQual, Items 7 –12), and Interface Quality (IntQual, Items 13 –15), with 
Item 16 contributing to overall satisfaction [44]. Lower scores indicate higher perceived usability. 
The PSSUQ has demonstrated strong psychometric reliability and construct validity across diverse 
digital systems [44]. 
Questionnaire items will use structured Likert -type scales with clearly defined rating 
anchors. The 7-point Likert scale used for the PSSUQ to measure user satisfaction and system 
usability will use the following interpretation guide for mean scores (where lower scores indicate 
higher usability): 
• 1.00 – 1.85: Strongly Agree / Very High Usability 
• 1.86 – 2.71: Agree / High Usability 
• 2.72 – 3.57: Somewhat Agree / Good Usability 
• 3.58 – 4.43: Neutral / Moderate Usability 
• 4.44 – 5.29: Somewhat Disagree / Below Average Usability 
• 5.30 – 6.15: Disagree / Low Usability 
• 6.16 – 7: Strongly Disagree / Very Low Usability 
The preceding interpretation ranges are researcher -defined descriptive categories 
established to facilitate the presentation of questionnaire results. They are not intended to represent 
clinically or psychometrically validated cutoff scores for the PSSUQ. The study will retain the 
standardized scoring direction of the instrument, in which lower mean values indicate higher 
perceived usability. Overall and subscale scores will be reported numerically to preserve the 
interpretation of the original seven-point response scale [44]. 
Responses marked Not Applicable will be excluded from the calculation of the relevant 
item and scale means, with the number of applicable responses documented during analysis.


---

## Page 87

87 
E. Data Gathering 
The data gathering procedure will follow a structured protocol across six sequential steps 
to ensure standardized conditions for all respondents: 
1. Ethical Clearance and Informed Consent: The researchers will obtain necessary institutional 
permissions from the School of Information Technology and relevant departments. Eligible 
students will receive an information sheet detailing the study's purpose , voluntary nature, and 
confidentiality safeguards. Written informed consent will be secured from all participants prior to 
any data collection activities. 
2. Pre-Test Administration: In the designated testing room, respondents will complete the baseline 
Knowledge Assessment Test via Google Forms. The pre-test will be timed (approximately 15–20 
minutes) and supervised to prevent external reference use. 
3. Application Hands-On Session: Respondents will receive a standardized orientation covering 
the LASA-Quest interface, learning map, level progression, quest management, persistent HUD, 
and contextual NPC interaction mechanics. The researchers will explai n the four pharmacy -
themed zones, stage unlocking conditions, and full-star unit mastery requirements before allowing 
participants to begin. 
Participants will then engage with the application individually during the designated 30 -
to-40-minute practice session. The session will include opportunities to navigate the available 
learning map, complete LASA recognition challenges, observe quest progression, and interact with 
at least one available NPC challenge. The researchers will provide a consistent demonstration of 
features that cannot reasonably be unlocked by all participants during the testing period, without 
modifying individual assessment sc ores or waiving the application's normal progression 
requirements.


---

## Page 88

88 
The purpose of this orientation is to ensure that respondents are sufficiently familiar with 
the major features of the completed system before evaluating its perceived usability and 
satisfaction through the Post -Study System Usability Questionnaire (PSSUQ) . The assessment 
procedure will retain the existing pre-test, immediate post-test, and one-week follow-up structure. 
4. Immediate Post-Test Administration: Immediately following the practice session, respondents 
will complete the post -test Knowledge Assessment via Google Forms to measure immediate 
recognition performance. 
5. Usability Evaluation: Following post -test completion, respondents will complete the PSSUQ 
questionnaire to capture their immediate perceptions of system usability, interface quality, and 
user satisfaction. 
6. One -Week Follow -Up Assessment: One week after the hands -on session, respondents will 
complete the follow -up Knowledge Assessment to measure knowledge score retention. The 
follow-up test will be administered under the same supervised conditions. 
F. Samples and Sampling Techniques 
The study will employ criterion-based purposive sampling to select respondents from the 
target population of undergraduate pharmacy students enrolled at Mapúa  University. This 
sampling technique is appropriate because the study requires participants with an educational 
background relevant to medication safety, pharmacology, and Look -Alike/Sound-Alike (LASA) 
medication recognition. Purposive sampling enables researchers to recruit respondents who 
possess these specific characteristics and can provide relevant evaluations of the LASA -Quest 
application [48, 49]. 
The inclusion criteria are: (1) currently enrolled undergraduate pharmacy students at 
Mapúa University, (2) completion of at least one introductory pharmacology or medication


---

## Page 89

89 
dispensing course, and (3) willingness to participate in the pre-test, post-test, usability assessment, 
and one -week follow -up. Students with prior access to the LASA -Quest prototype during 
development and those unable to participate in the scheduled follo w-up assessment will be 
excluded from the complete-case analysis. 
The required sample size will be estimated using a precision-based formula for determining 
the number of observations needed to estimate a mean. This approach is consistent with the 
descriptive quantitative nature of the research, which aims to summarize perceived usability, user 
satisfaction, and knowledge assessment scores rather than test differences between experimental 
groups [49]. 
 
The formula is expressed as: 
𝑛 = (𝑍𝜎
𝐸 )2 
Where: 
- n = required sample size; 
- Z = standard normal value corresponding to the selected confidence level; 
- σ = anticipated standard deviation of the outcome; 
- E = desired precision or allowable estimation error. 
 
For the calculation, a conventional 95% confidence reference level will be adopted, 
corresponding to a Z-value of 1.96. The anticipated standard deviation will be set at 1.46 PSSUQ 
scale points, based on the overall PSSUQ results reported by Phang et al. ( 2023), who evaluated 
the perceived usability of a digital health platform using the 16 -item PSSUQ [50]. Although the


---

## Page 90

90 
referenced application serves a different population and purpose, its reported variation provides an 
empirical starting point for planning the LASA-Quest usability evaluation. 
The desired precision will be set at ±0.45 points on the PSSUQ's seven -point rating scale. 
Substituting these values into the formula: 
 
n = (
1.96 × 1.46 
0.45 )² 
n = 40.44 
n = 41 respondents (rounded upward) 
 
Therefore, the initial calculated sample-size requirement is 41 respondents with complete 
observations, subject to the stated assumptions. 
To account for potential incomplete questionnaire responses and participant attrition during 
the one-week follow-up assessment, a noncompletion allowance of 15% will be incorporated using 
the following formula: 
 
Adjusted recruitment = n / (1 − r) 
Where r represents the anticipated noncompletion proportion. 
Adjusted recruitment = 41 / (1 − 0.15) 
Adjusted recruitment = 48.24 
Adjusted recruitment = 49 respondents (rounded upward)


---

## Page 91

91 
Accordingly, the researchers will aim to recruit approximately 50 eligible respondents, 
with the objective of obtaining at least 41 complete participant records across the scheduled 
evaluation activities. 
This recruitment target is supported by comparable investigations employing gamified 
pharmacology education. For example, Aloum  et al. (2025) evaluated web -based pharmacology 
games among medical students, with 40 participants completing the pre -test and post -test 
assessments and 30 responding to the perception survey [51]. This provides contextual support for 
the feasibility of evaluating gamified educational applications with a similarly sized cohort; 
however, the present study's sample -size target is determined independently through the stated 
calculation. 
Because the study employs a nonprobability purposive sampling technique, the calculated 
precision will be treated as a planning benchmark rather than a guaranteed population-wide margin 
of error. The findings will therefore be interpreted primarily as desc riptive evidence from the 
participating students and will not be presumed to represent all pharmacy students. The actual 
number of participants recruited, completing each assessment, and retained at the one -week 
follow-up will be reported to document the achieved sample and any participant attrition [49]. 
G. Statistical Treatment 
Data collected from the knowledge assessments and usability instrument will be organized, 
tabulated, and analyzed using descriptive statistical measures. Consistent with the descriptive 
quantitative research design, statistical analysis will focus on summa rizing, describing, and 
characterizing the data distributions without drawing causal inferences or testing hypotheses 
between groups [45, 47]. 
The specific descriptive statistical tools will include:


---

## Page 92

92 
• Frequency and Percentage: Used to summarize respondents' demographic characteristics and the 
distribution of categorical responses across survey items. 
• Mean: Used to compute the central tendency of scores for each knowledge assessment (pre-test, 
post-test, follow -up test), each PSSUQ item and subscale (System Usefulness, Information 
Quality, Interface Quality, Overall Satisfaction). 
• Standard Deviation: Used to measure the dispersion and variability of respondents' scores around 
the mean for all continuous variables. 
• Knowledge Assessment Scoring: Scores on the 25 -item knowledge assessments will be scored 
as the total number of correct responses (ranging from 0 to 25) and expressed as percentage 
accuracy. Means and standard deviations will be reported for the pre-test, post-test, and follow-up 
test to describe the distribution of scores across the three assessment points. 
• PSSUQ Analysis: PSSUQ responses (1 –7 scale) will be averaged across respondents for each 
item, for each of the three subscales (SysUse, InfoQual, IntQual), and overall. Results will be 
presented with means, standard deviations, and numerical summaries and descriptive 
interpretation of PSSUQ scores, with published normative findings discussed separately where 
appropriate [44]. 
To characterize observed knowledge performance across the three assessment periods, the 
researchers will calculate and report the mean, standard deviation, and percentage accuracy of the 
pre-test, immediate post-test, and one-week follow-up scores. The mean score differences between 
assessment periods may also be calculated descriptively to illustrate the direction and magnitude 
of observed changes in respondent performance. 
These results will be presented through tables and graphical representations to illustrate the 
distribution and progression of knowledge assessment scores. Consistent with the descriptive


---

## Page 93

93 
quantitative design, the analysis will not employ inferential significance testing or attribute 
changes in knowledge scores exclusively to the application. 
The number of valid responses collected at each assessment period will be recorded and 
reported. Results from participants who complete all three knowledge assessments will be 
identified separately to support consistent descriptions of within-participant score patterns. 
For the PSSUQ, mean scores and standard deviations will be computed for the overall 
questionnaire and its corresponding subscales. Satisfaction -related responses will be described 
according to the established scoring and interpretation guidelines of the instrument [44]. 
Participant attrition, incomplete questionnaires, and the final number of records included 
in each descriptive analysis will be documented. The findings will be interpreted within the 
characteristics and limitations of the purposively selected respondents,  without making 
unsupported claims of statistical generalizability to the entire pharmacy-student population [49].


---

## Page 94

94 
REFERENCES 
[1] Mohadeseh Zohari, Neda Karim, Shiva Malgard, Maryam Aalaa, Shadi Asadzandi, and 
Sharareh Borhani. 2023. Comparison of game-based learning and traditional training in 
nursing: A scientometric analysis. J. Educ. Health Promot. 12, 1 (2023), 253. DOI: 
10.4103/jehp.jehp_1445_22. 
[2] S. Koivisto and J. Hamari. 2019. The rise of motivational information systems: A review of 
gamification research. Int. J. Inf. Manage. 45, (Apr. 2019), 191–210. DOI: 
10.1016/j.ijinfomgt.2018.10.013. 
[3] D. Dicheva, C. Dichev, G. Agre, and G. Angelova. 2015. Gamification in Education: A 
Systematic Mapping Study. Educ. Technol. Soc. 18, 3 (2015), 75–88. Retrieved February 
6, 2026 from https://www.jstor.org/stable/jeductechsoci.18.3.75. 
[4] World Health Organization. 2024. Patient safety. Fact sheet. September 11, 2024. Retrieved 
February 6, 2026 from https://www.who.int/news-room/fact-sheets/detail/patient-safety. 
[5] World Health Organization. 2024. Medication without harm: Policy brief. March 7, 2024. 
Retrieved February 6, 2026 from 
https://www.who.int/publications/i/item/9789240087798. 
[6] R. Ramamurthy, F. Chitra, and Kavitha. 2024. Traditional teaching method versus 
simulation-based teaching method in the prevention of medication errors among nursing 
students. Int. J. Adv. Res. 12, 02 (Feb. 2024), 211–217. DOI: 10.21474/IJAR01/18269. 
[7] World Health Organization. 2023. Medication safety for look-alike, sound-alike medicines. 
October 20, 2023. Retrieved February 6, 2026 from 
https://www.who.int/publications/i/item/WHO-UHL-IHS-2023.6.


---

## Page 95

95 
[8] Teeraporn Sadira Supapaan et al. 2024. Look-alike/sound-alike medication errors: An in-
depth examination through a healthcare professional lens. Asian J. Health Sci. 10, 2 
(2024), 1–10. 
[9] Institute for Safe Medication Practices (ISMP). 2023. ISMP's List of Look-Alike Drug 
Names with Recommended Tall Man Letters. ISMP, Horsham, PA. Retrieved February 
6, 2026 from https://www.ismp.org/tools/tall-man-letters. 
[10] Rachel Bryan, Jeffrey K. Aronson, Alison Williams, and Sue Jordan. 2021. The problem of 
lookalike, soundalike name confusion in dispensing errors in UK hospitals: retrospective 
analysis of 4591 adverse drug events and incident reports. Eur. J. Hosp. Pharm. 28, 4 (Jul. 
2021), 205–210. DOI: 10.1136/ejhpharm-2019-002131. 
[11] QUM Learning. 2020. Medication safety (Version 3; released June 2020). Retrieved 
February 6, 2026 from https://learning.qum.org.au/. 
[12] Maosen Xu, Yong Luo, Yu Zhang, Ruolan Xia, Hong Qian, and Xiuhe Zou. 2023. Game-
based learning in medical education. Front. Public Health 11, (2023), 1113682. DOI: 
10.3389/fpubh.2023.1113682. 
[13] M. Shortt, S. Tilak, I. Kuznetcova, B. Martens, and B. Akinkuolie. 2023. Gamification in 
mobile-assisted language learning: A systematic review of Duolingo literature from 2012 
to 2020. Comput. Assist. Lang. Learn. 36, 5–6 (2023), 517–542. DOI: 
10.1080/09588221.2021.1933540. 
[14] T. Justinia, W. Qattan, A. Almenhali, A. Khatwa, O. Alharbi, and T. Alharbi. 2021. 
Medication errors and patient safety: A cross-sectional study of physicians' perceptions of 
clinical decision support systems. Saudi Med. J. 42, 10 (Oct. 2021), 1109–1116. DOI: 
10.15537/smj.2021.42.10.20210344.


---

## Page 96

96 
[15] I. Lizano-Díez, C. Figueiredo-Escribá, M.Á. Piñero-López, C.F. Lastra, E.L. Mariño, and P. 
Modamio. 2020. Prevention strategies for look-alike and sound-alike (LASA) medication 
errors: A systematic review. Farm. Hosp. 44, 6 (2020), 268–275. DOI: 10.7399/fh.11478. 
[16] United Nations Statistics Division. 2024. The Sustainable Development Goals Report 2024. 
June 2024. Retrieved February 6, 2026 from https://unstats.un.org/sdgs/report/2024/. 
[17] L. Emmerton, C. Curtain, G. Swaminathan, and H. Dowling. 2020. Development and 
exploratory analysis of software to identify look-alike and sound-alike dispensing errors. 
Res. Social Adm. Pharm. 16, 8 (Aug. 2020), 1084–1091. DOI: 
10.1016/j.sapharm.2019.11.006. 
[18] C. Huang, H.-Y. Pan, and S.-H. Cao. 2024. Utilizing human–computer interaction in 
nursing information: Application and evaluation of an electronic medication 
administration record. BMC Med. Inform. Decis. Mak. 24, 1 (Jan. 2024), 16. DOI: 
10.1186/s12911-024-02422-9. 
[19] S.F. Mahdavi Ardestani, S. Adibi, A. Golshan, and P. Sadeghian. 2023. Factors Influencing 
the Effectiveness of E-Learning in Healthcare: A Systematic Review. Healthcare 11, 20 
(Oct. 2023), 2703. DOI: 10.3390/healthcare11202703. 
[20] O. Tchijevitch et al. 2025. Methodological Approaches for Analyzing Medication Error 
Reports in Patient Safety Reporting Systems: A Systematic Review. J. Patient Saf. 21, 1 
(Jan. 2025), e12–e20. DOI: 10.1097/PTS.0000000000001289. 
[21] S. Guntschnig et al. 2026. Tackling medication errors: how a systems approach improves 
patient safety. European Journal of Hospital Pharmacy 33, 1 (2026), 12–18. DOI: 
10.1136/ejhpharm-2024-004123.


---

## Page 97

97 
[22] M. Almalki, F. Alsehli, and M. Khayyat. 2023. Use of Technology to Reduce Medication 
Errors and Improve Patient Safety: A Review. J. Multidiscip. Healthc. 16, (2023), 1145–
1158. DOI: 10.2147/JMDH.S407421. 
[23] S. Awad, K. Amon, A. Baillie, T. Loveday, and M.T. Baysari. 2023. Human factors and 
safety analysis methods used in healthcare: a systematic review. Ergonomics 66, 12 
(2023), 2137–2154. DOI: 10.1080/00140139.2023.2185675. 
[24] C.-Y. Chang, M.-H. Chung, and J.C. Yang. 2022. Facilitating nursing students' skill training 
in distance education through gamified interactive simulations. Nurse Educ. Today 110, 
(Mar. 2022), 105256. DOI: 10.1016/j.nedt.2021.105256. 
[25] A.R. Dube et al. 2024. Improving Assessment and Learning Environments for Graduate 
Medical Trainees to Advance Health Equity. Teach. Learn. Med. 36, 1 (2024), 1–12. 
DOI: 10.1080/10401334.2023.2189523. 
[26] J. Heck, A. Groh, D.O. Stichtenoth, S. Bleich, and O. Krause. 2020. Lookalikes, 
soundalikes: Three cases of insidious drug name confusion. Eur. J. Clin. Pharmacol. 76, 5 
(May 2020), 735–737. DOI: 10.1007/s00228-020-02839-x. 
[27] J.K. Aronson. 2022. Artificial Intelligence in Pharmacovigilance: An Introduction to Terms, 
Concepts, Applications, and Limitations. Drug Saf. 45, 5 (May 2022), 407–418. DOI: 
10.1007/s40264-022-01174-1. 
[28] S. T. Bai, K. F. Hew, and B. Huang. 2020. Does gamification improve student learning 
outcome? Evidence from a meta-analysis and synthesis of qualitative data in educational 
contexts. Educational Research Review 30, (Jun. 2020), 100322. DOI: 
10.1016/j.edurev.2020.100322.


---

## Page 98

98 
[29] M. Sailer and L. Homner. 2020. The gamification of learning: a meta-analysis. Educational 
Psychology Review 32, 1 (Mar. 2020), 77–112. DOI: 10.1007/s10648-019-09498-w. 
[30] S. L. Wise. 2020. Six insights regarding test-taking disengagement. Educational Research 
and Evaluation 26, 5–6 (2020), 245–261. DOI: 10.1080/13803611.2021.1963493. 
[31] T. Sinha and M. Kapur. 2021. When problem solving followed by instruction works: 
Evidence for productive failure. Review of Educational Research 91, 5 (Oct. 2021), 761–
798. DOI: 10.3102/00346543211019105. 
[32] T. R. Guskey. 2020. Get Set, GO! Creating Successful Grading and Reporting Systems. 
Solution Tree Press, Bloomington, IN. 
[33] R. N. Landers, K. N. Bauer, and R. C. Callan. 2017. Gamification of task performance with 
leaderboards: A goal setting experiment. Computers in Human Behavior 71 (Jun. 2017), 
508–515. DOI: 10.1016/j.chb.2015.08.008.  
[34] R. M. Ryan and E. L. Deci. 2020. Intrinsic and extrinsic motivation from a self-
determination theory perspective: Definitions, theory, practices, and future directions. 
Contemporary Educational Psychology 61, (Apr. 2020), 101860. DOI: 
10.1016/j.cedpsych.2020.101860. 
[35] Z. Zainuddin, S. K. W. Chu, M. Shujahat, and C. J. Perera. 2020. The impact of 
gamification on learning and instruction: A systematic review of empirical evidence. 
Educational Research Review 30, (Jun. 2020), 100326. DOI: 
10.1016/j.edurev.2020.100326. 
[36] A. Latimier, H. Peyre, and F. Ramus. 2021. A meta-analytic review of the benefit of spacing 
out retrieval practice episodes on learning. Educational Psychology Review 33, 3 (Sep. 
2021), 959–987. DOI: 10.1007/s10648-020-09572-8.


---

## Page 99

99 
[37] Ratanto, R.T.S. Hariyati, A.S. Mediawati, and T. Eryando. 2021. Workload as the most 
Important Influencing Factor on Nurse Performance: A Systematic Review. Open Access 
Maced. J. Med. Sci. 9, F (Oct. 2021), 478–484. DOI: 10.3889/oamjms.2021.6888. 
[38] L.A. Vasel. 2020. Exploring the Invisible Work of Nursing: A Case Study of Simulated 
Increases in Intensity of Care. J. Nurs. Adm. 50, 4 (Apr. 2020), 205–211. DOI: 
10.1097/NNA.0000000000000870. 
[39] B. Knols, M. Louws, A. Hardenbol, J. Dehmeshki, and M. Askari. 2020. The usability 
aspects of medication-related decision support systems: a systematic review. Health 
Informatics J. 26, 4 (Dec. 2020), 2434–2452. DOI: 10.1177/1460458220907297. 
[40] H. K. Khera, E. Mannix, R. Moussa, and V. Mak. 2023. MyDispense simulation in 
pharmacy education: A scoping review. Journal of Pharmaceutical Policy and Practice 16 
(Sept. 2023), 110. DOI: 10.1186/s40545-023-00618-0 
[41] I. Bindoff, G. Hancock, and T. Garland. 2018. Pharmacy Simulator. Imitated Environments 
Pty Ltd. https://www.pharmacysim.com  
[42] D. Scott. 2026. UpDraft Rx: NCLEX & PTCE Drug Name Trainer. UpDraft Learn. 
https://apps.apple.com/us/app/updraft-rx/id6792164071 
[43] PharmaNUS. 2026. LASARx: LASA and High-Alert Medication Safety Game. 
PharmaNUS. https://lasarx.app 
[44] J.R. Lewis. 2002. Psychometric evaluation of the PSSUQ using a library of usability study 
data. International Journal of Human-Computer Interaction 14, 3–4 (2002), 463–488. 
DOI: 10.1080/10447318.2002.9669130. 
[45] S. Loeb, S. Dynarski, D. McFarland, P. Morris, S. Reardon, and S. Reber. 2017. Descriptive 
Analysis in Education: A Guide for Researchers. U.S. Department of Education, Institute


---

## Page 100

100 
of Education Sciences, National Center for Education Evaluation and Regional 
Assistance, Washington, DC. 
[46] R.S. Pressman and B.R. Maxim. 2020. Software Engineering: A Practitioner's Approach 
(9th ed.). McGraw-Hill Education, New York, NY. 
[47] J.W. Creswell and J.D. Creswell. 2023. Research Design: Qualitative, Quantitative, and 
Mixed Methods Approaches (6th ed.). SAGE Publications, Thousand Oaks, CA. 
[48] D.F. Polit and C.T. Beck. 2021. Nursing Research: Generating and Assessing Evidence for 
Nursing Practice (11th ed.). Wolters Kluwer Health, Philadelphia, PA. 
[49] S. K. Ahmed. 2024. How to choose a sampling technique and determine sample size for 
research: A simplified guide for researchers. Oral Oncology Reports 12 (Dec. 2024), 
100662. DOI: 10.1016/j.oor.2024.100662. 
[50] Y. S. Phang, C. Heaukulani, W. Martanto, R. Morris, M. M. Tong, and R. Ho. 2023. 
Perceptions of a Digital Mental Health Platform Among Participants With Depressive 
Disorder, Anxiety Disorder, and Other Clinically Diagnosed Mental Disorders in 
Singapore: Usability and Acceptability Study. JMIR Human Factors 10 (Mar. 2023), 
e42167. DOI: 10.2196/42167. 
[51] L. Aloum, H. Ibrahim, S. K. Rajasekaran, and E. Alefishat. 2025. Open-Access Web-Based 
Gamification in Pharmacology Education for Medical Students: Quasi-Experimental 
Study. JMIR Medical Education 11 (Dec. 2025), e73666. DOI: 10.2196/73666. 
[52] A. Khaldi, R. Bouzidi, and F. Nader. 2023. Gamification of e-learning in higher education: 
A systematic literature review. Smart Learning Environments 10 (2023), 10. DOI: 
10.1186/s40561-023-00227-z.


---

## Page 101

101 
[53] M. M. Grabner-Hagen and T. Kingsley. 2023. From badges to boss challenges: 
Gamification through need-supporting scaffolded design to instruct and motivate 
elementary learners. Computers and Education Open 4 (Dec. 2023), 100131. DOI: 
10.1016/j.caeo.2023.100131. 
[54] K. W. Scholz, J. N. Komornicka, and A. Moore. 2021. Gamifying History: Designing and 
Implementing a Game-Based Learning Course Design Framework. Teaching & Learning 
Inquiry 9, 1 (2021), 99–116. DOI: 10.20343/teachlearninqu.9.1.9.
