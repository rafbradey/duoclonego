# CURRENT TASK — Phase 4.25b: Remove Redundant Question Card Mode Pills & Purge All Remaining Legacy Stock Icons App-Wide

**Scope:** Implement **Phase 4.25b ONLY** from `docs/thesis-plan/ROADMAP.md` on `feat/thesis-final-product` *(keeping Phase 5 strictly reserved for Auth Enforcement & Administrator Authoring Console)*.
**Constraints:**
- Do **NOT** install npm packages, modify JSON curriculum/LASA datasets, alter scoring/progression logic, or add raw hardcoded hex/rgba literals in CSS (`node scripts/auditThemeSurfaces.js` must exit 0 with **0 unreviewed literals**).
- Keep all **Protected Intentional Exceptions** below strictly intact.

---

## Part 1: Remove Redundant Question Card Mode/Category Pills

Strip redundant titler pills above question prompts across normal stages, Unit Mastery, and Practice drills so every prompt sits cleanly under the slim top header bar (`LessonSession.jsx` keeps its single top-bar `.lesson-runner-practice-tag` / `.lesson-runner-mastery-tag`):

| File | Element(s) to Remove | Cleanup & Spacing Adjustment |
|---|---|---|
| `src/components/QuestionCard/TallManQuestion.jsx` (L1, L83–97) & `TallManQuestion.css` (L22–56) | Remove `{!compact && <div className="tm-header">...UNIT MASTERY · TALL MAN RETRIEVAL / GUIDED PRACTICE · TALL MAN CONSTRUCTION...</div>}` and remove the now-unused `AppIcon` import on L1. | Remove unused `.tm-header`, `.tm-badge`, `.tm-badge-guided`, `.tm-badge-mastery`, `.tm-badge-icon` rules in `TallManQuestion.css` (check `scripts/themeAuditAllowlist.json` — keep `auditThemeSurfaces.js` at 0 unreviewed literals). `<h2 className="tm-prompt">` now sits cleanly at the top of `.tm-question-container`. *(Note: `testPhase417.js` L52 has a legacy assertion for `tm-header` and already exits 1 on L58 due to Phase 4.22 PNG NPC portraits — do NOT leave a dummy `.tm-header` div.)* |
| `src/components/QuestionCard/SoundAlikeQuestion.jsx` (L95–108) & `SoundAlikeQuestion.css` | Remove `<div className="sound-mode-badge ...">...SIMULATED ORAL ORDER • VERIFY READ-BACK / SOUND-ALIKE ACOUSTIC DISCRIMINATION...</div>`. | Remove unused `.sound-mode-badge`, `.badge-read-back`, `.badge-acoustic`, `.badge-icon-pulse` rules in `SoundAlikeQuestion.css`. `<h2 className="sound-question-prompt heading-md">` now leads cleanly directly above `.sound-audio-deck` (which already labels `"Incoming Verbal Prescription Order"` / `"Audio Pronunciation"`). |
| `src/components/QuestionCard/QuestionRenderer.jsx` (L1, L3, L9, L46–48, L134–155) & `QuestionRenderer.css` | Remove `{showHeaderRow && (<div className="question-badge-row">...PREVIOUS MISTAKE • REVIEW / Section X • Level Y • Unit Z...</div>)}`. | Remove now-unused `AppIcon`, `RotateCcw` (`lucide-react`), `getQuestionOrigin`, and `formatQuestionOrigin` imports and unused `isReviewQuestion`/`questionOrigin`/`originText`/`showHeaderRow` variables in `QuestionRenderer.jsx`. Remove unused `.question-badge-row`, `.question-retry-badge`, `.question-retry-icon`, `.question-origin-badge`, `.question-origin-icon`, `.question-origin-text` CSS rules in `QuestionRenderer.css`. *(Keep `isPracticeMode` prop in the signature for backward compatibility with `LessonSession.jsx` — prefix or omit unused destructuring so ESLint passes with `--max-warnings 0`!)* |

*(Keep `MultipleChoiceQuestion.jsx`'s `.mc-scenario-card` clinical scenario block and `DispensingDefenseQuestion.jsx`'s `<ClinicalPropCard propKey="rx_pad">` — those provide clinical case context, not redundant mode pills.)*

---

## Part 2: Purge ALL Remaining Legacy Bitmap Icons, Semantic Stock Lucide Icons & Raw Emojis

Every remaining legacy `src/assets/items/*.png` import (`heart.png`, `diamond.png`, `fire_streak.png`), semantic stock Lucide gameplay icon, and visible raw decorative emoji mapped 1-to-1 to our 25-icon `<AppIcon name="..." />` registry:

| File | Line(s) | Current Legacy Icon / Asset / Emoji | Exact Replacement |
|---|---:|---|---|
| `src/pages/Lesson/LessonSession.jsx` & `LessonSession.css` | L23, L444 | `import heartIcon from "../../assets/items/heart.png"` + `<img src={heartIcon} alt="Hearts" className="lesson-runner-heart-icon" />` | Delete `heartIcon` import; render `<AppIcon name="heart" size={20} tone="danger" className="lesson-runner-heart-icon" aria-label="Hearts" />`. Ensure `.lesson-runner-heart-icon` has `flex-shrink: 0; display: inline-flex;` in `LessonSession.css`. |
| `src/services/shopService.js` | L13–14, L22, L43 | `import heartIcon from "../assets/items/heart.png"`, `import streakIcon from "../assets/items/fire_streak.png"`, `icon: heartIcon`, `icon: streakIcon` | Delete both PNG imports. On `heart_refill`: replace `icon: heartIcon` with `iconName: "heart", iconTone: "danger"`. On `streak_freeze`: replace `icon: streakIcon` with `iconName: "streak", iconTone: "gold"`. |
| `src/pages/Shop/Shop.jsx` & `Shop.css` | L18–19, L187, L195, L256, L266, L277, L412, L476 | `import diamondIcon`, `import heartIcon` + **7** legacy `<img>` elements (balance bar hearts & gems, power-up costs, power-up icon, theme cost, cosmetic cost) | Delete `diamondIcon` and `heartIcon` imports. Replace all 7 `<img>` tags: **L187:** `<AppIcon name="heart" size={18} tone="danger" className="shop-balance-icon" aria-label="Hearts" />`; **L195:** `<AppIcon name="diamond" size={18} className="shop-balance-icon" aria-label="Diamonds" />`; **L256, L266, L412, L476:** `<AppIcon name="diamond" size={15} className="shop-gem-cost-icon" />`; **L277:** `<AppIcon name={item.iconName || "xp"} size={36} tone={item.iconTone || "inherit"} className="shop-item-icon" aria-label={item.name} />`. Verify `.shop-balance-icon`, `.shop-gem-cost-icon`, and `.shop-item-icon` size cleanly as inline `<svg>` in `Shop.css`. |
| `src/pages/CompletionPreview/CompletionPreview.jsx` | L6–7, L519, L543, L657, L681, L785, L864, L873, L973, L995 | `import diamondIcon`, `import heartIcon` + **9** legacy `<img>` elements | Import `AppIcon` from `../../components/icons/AppIcon.jsx`; delete `diamondIcon` & `heartIcon` imports; replace every `diamondIcon` `<img>` with `<AppIcon name="diamond" size={16} className="..." />` (or `size={20}` on `.stat-gem-img`) and every `heartIcon` `<img>` with `<AppIcon name="heart" size={18} tone="danger" className="restore-heart-icon" />`. |
| `src/pages/ThemePreview/ThemePreview.jsx` | L7–9, L170, L193, L343, L604, L650, L711, L720, L728, L737, L782 | `import diamondIcon`, `import heartIcon`, `import streakIcon` + **10** legacy `<img>` elements | Import `AppIcon` from `../../components/icons/AppIcon.jsx`; delete all 3 PNG imports; replace `diamondIcon` with `<AppIcon name="diamond" size={14/16/20} className="..." />`, `heartIcon` (L711) with `<AppIcon name="heart" size={32} tone="danger" className="powerup-icon" />`, and `streakIcon` (L728) with `<AppIcon name="streak" size={32} tone="gold" className="powerup-icon" />`. |
| `src/pages/Quests/Quests.jsx` | L14, L35 | `Users` from `lucide-react` inside `QuestIcon` (`case "Users": return <Users size={size} />;`) | Replace L35 with `case "Users": return <AppIcon name="profile" size={size} />;` and remove `Users` from the `lucide-react` import on L14. |
| `src/components/QuestionCard/DispensingDefenseQuestion.jsx` | L2, L30 | `import { Check, X } from "lucide-react";` + `{correct ? <Check size={18} aria-label="Verified answer" /> : incorrect ? <X size={18} aria-label="Incorrect selection" /> : null}` | Import `AppIcon` from `../icons/AppIcon.jsx`, remove `lucide-react` import, and render `{correct ? <AppIcon name="check-seal" size={18} aria-label="Verified answer" /> : incorrect ? <AppIcon name="alert-seal" size={18} aria-label="Incorrect selection" /> : null}`. |
| `src/components/QuestionCard/MatchingQuestion.jsx` | L4, L156, L194 | `import { X } from "lucide-react";` + `{isShaking && <X size={18} className="tile-icon-wrong" />}` (2 places) | Remove `lucide-react` import; replace both `<X ... className="tile-icon-wrong" />` with `<AppIcon name="alert-seal" size={17} className="tile-icon-wrong" />`. |
| `src/components/PharmacyMap/NodePreviewPopover.jsx` | L67 | Renders raw `"Assisted ✓ · Practice Replay"` (`model.rewardText`) when `model.completed` is true | **Keep `model.rewardText` on L37 unchanged** (protected by `testPhase421.js` L145!), and update JSX on L67 to render `{model.completed ? <span className="node-popover-assisted"><AppIcon name="check-seal" size={14} /> Assisted · Practice Replay</span> : <RewardChips diamonds={model.diamondsReward} xp={model.xpReward} />}` (with clean inline-flex alignment in `NodePreviewPopover.css`). |
| `src/data/themes.js` | L14, L21, L28, L35 | `priceRange: "100–250 💎"`, `"300–500 💎"`, `"600–900 💎"`, `"1,000–1,500 💎"` | Replace raw `💎` with `"100–250 Diamonds"`, `"300–500 Diamonds"`, `"600–900 Diamonds"`, `"1,000–1,500 Diamonds"`. |

---

## Protected Intentional Exceptions (DO NOT TOUCH)

1. **World Map Node Linework (`src/components/PharmacyMap/PharmacyMap.jsx` L6, L150, L152, L161, L163):** Keep the clean flat white `Star` (`strokeWidth={2.2}`), flat white `Check` (`strokeWidth={2.75}`), `Compass` quest indicator, and slate-blue outline `Lock` (`strokeWidth={2}`) — explicitly restored in Phases 4.21 & 4.22.
2. **Pure Structural UI Chrome (`lucide-react`):** Keep minimal monochrome structural icons (`X` close modal, `ArrowLeft`/`ArrowRight`, `ChevronDown`/`ChevronRight`, `Menu`, `Search`, `ExternalLink`, `Loader2`, `LogIn`, `LogOut`, `UserPlus`, `Eye`, `Wrench`, `Calendar`, `Clock`, `Cloud`, `RotateCcw`/`RotateCw`, `Monitor`/`Tablet`/`Smartphone`, `ArrowLeftRight`).
3. **Custom Avatar/Emblem Artwork (`src/components/UserAvatar/UserAvatar.jsx`):** Keep Lucide emblem glyphs (`Type`, `AudioLines`, `BadgeCheck`, `Cross`, `Crown`, `Stethoscope`, `ShieldCheck`) inside the circular avatar/emblem badges (verified by `testPhase4.js`).
4. **Protected Regression Text Strings (`★` in plain-text metrics & emoji parser):**
   - `src/components/Sidebar/Sidebar.jsx` (`7/24 ★`, `4★`, `3★` — `testPhase414.js` L53).
   - `src/pages/Profile/Profile.jsx` (`7 / 96 ★ Platinum` — `testPhase414.js` L99).
   - `src/pages/Profile/LearningAnalytics.jsx` (`4★ Platinum` — `testPhase4.js`).
   - `src/services/mapObjectiveService.js` (`Earn 24/24 ★ Platinum in Zone ...`, `96/96 ★ CLEARANCE` — `testPhase413.js` L40/63; `Learn.jsx` already renders `objective.title` through `<IconText>` so `+20 💎` displays `<AppIcon name="diamond" />`).
   - `src/components/PharmacyMap/NodePreviewPopover.jsx` (`model.message` / `model.rewardText` — `testPhase419.js` L75 & `testPhase421.js` L145).
   - `src/components/icons/IconText.jsx` (legacy emoji-to-`<AppIcon />` parser map).

---

## Lightweight Verification & Handoff Log

1. Run a 1-line check confirming **0** remaining imports of `assets/items/` (`heart.png`, `diamond.png`, `fire_streak.png`) anywhere in `src/` and **0** remaining `.tm-header`, `.sound-mode-badge`, or `.question-badge-row` markup in `src/components/QuestionCard/`.
2. Run strict ESLint on all modified JS/JSX files:
   `npx eslint src/components/QuestionCard src/pages/Lesson/LessonSession.jsx src/services/shopService.js src/pages/Shop/Shop.jsx src/pages/Quests/Quests.jsx src/components/PharmacyMap/NodePreviewPopover.jsx src/pages/CompletionPreview/CompletionPreview.jsx src/pages/ThemePreview/ThemePreview.jsx src/data/themes.js --max-warnings 0` → **0 errors, 0 warnings**.
3. Run `node scripts/auditThemeSurfaces.js` → **0 unreviewed literals**.
4. Run `node scripts/testPhase4.js`, `node scripts/testPhase413.js`, `node scripts/testPhase414.js`, `node scripts/testPhase418.js`, `node scripts/testPhase419.js`, `node scripts/testNpcViewportFit.js`, and `npm run build` → **exit 0**.
5. *(Strict Token Guardrail: no headless browser screenshot loops or custom test wrappers.)*
6. Append a concise `## Phase 4.25b Execution Log` at the bottom of `docs/thesis-plan/CURRENT_TASK.md` and stop.

## Phase 4.25b Execution Log

- Removed Tall Man, Sound-Alike, and renderer review/origin mode pills; pruned their unused imports, variables, CSS, and badge animation. The renderer still accepts callers supplying isPracticeMode, with unused destructuring omitted. Clinical scenario cards and the single lesson top-bar tags remain.
- Replaced all listed item PNG imports/rendering in LessonSession, shopService/Shop, CompletionPreview, and ThemePreview with AppIcon metadata/components and compact inline SVG sizing. Replaced Quests Users, dispensing verification/mismatch glyphs, and matching mismatch glyphs with registry icons.
- Completed NPC preview rows now render a check-seal with aligned Assisted / Practice Replay text; protected model.rewardText and model.message strings remain untouched. Theme price ranges now spell out Diamonds.
- Source scan: 0 assets/items/ references anywhere in src; 0 tm-header / sound-mode-badge / question-badge-row markup or CSS selectors in QuestionCard. Protected map node linework, structural chrome, avatar vectors, metrics, and parser contracts were not edited. No curriculum/LASA JSON or scoring/progression changes.
- Final strict ESLint across all modified JS/JSX files: exit 0, 0 errors / 0 warnings. Theme audit: exit 0, 249 exact documented exceptions; 0 unreviewed literals.
- testPhase4.js, testPhase413.js, testPhase414.js, testPhase418.js, testNpcViewportFit.js: exit 0.
- testPhase419.js: exit 1, invalid hook call / null useState dispatcher when its harness directly invokes PharmacyMap (test line 90; transformed map line 66). The protected, out-of-scope PharmacyMap.jsx and regression script were left untouched.
- Final npm run build: exit 0; Vite v8.0.16, built in 1.01s; existing >500 kB chunk-size advisory remains. Initial duplicate preview imports were corrected before the final lint/build runs.
- No browser screenshot loops or custom test wrappers were used.
