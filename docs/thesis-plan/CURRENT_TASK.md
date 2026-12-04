# CURRENT TASK — Phase 4.25: Minimalist Tall Man Typing Card Polish & Remove `COMPLETION CONCEPTS` Dev Button

**Scope:** Implement **Phase 4.25 ONLY** from `docs/thesis-plan/ROADMAP.md` on `feat/thesis-final-product` *(keeping Phase 5 strictly reserved for Auth Enforcement & Administrator Authoring Console)*.
**Files In Scope (4 files only):**
1. `src/components/QuestionCard/TallManQuestion.jsx`
2. `src/components/QuestionCard/TallManQuestion.css`
3. `src/pages/Lesson/LessonSession.jsx`
4. `src/pages/Lesson/LessonSession.css`

**Constraints:**
- Do **NOT** install npm packages, modify data/JSON files, alter evaluation/scoring/progression logic, or edit `CompletionPreview.jsx` / `App.jsx`.
- **Theme Audit Compliance:** Use ONLY semantic theme CSS tokens (`var(--bg-surface)`, `var(--bg-page)`, `var(--border-color)`, `var(--color-primary)`, `var(--color-primary-hover)`, `var(--color-primary-shadow)`, `var(--ui-focus)`, `var(--ui-accent-ink)`, `var(--ui-on-primary)`, `var(--ui-muted)`, `var(--text-white)`, `var(--text-light)`, `var(--ui-gold)`) and `color-mix(in srgb, ...)`. Introduce **zero** new hardcoded hex/rgba literals so `node scripts/auditThemeSurfaces.js` stays at **0 unreviewed literals**.

---

## Protected Regression Contracts (DO NOT BREAK)

- `scripts/testPhase417.js`, `scripts/testPhase418.js`, `scripts/testNpcViewportFit.js`:
  - Guided mode (`compact` false & true) must retain `.tm-guided-frame` (`display: inline-flex; flex-wrap: nowrap;`), `.tm-prefix`, `.tm-suffix`, `--tm-seg-len`, `.tm-preview-deck`, `.tm-preview-value`, and `className="tm-header"` when `!compact` (and no `size={15}` icons).
  - `TallManQuestion.css` must NOT contain `#1c1c1e` or `#2c2c2e`, and must preserve `.clinical-prop-shelf_bin_label .tm-compact ...` paper-ink overrides for NPC Tall Man Rescue encounters.
  - `LessonSession.jsx` must keep the exact source strings asserted by `testPhase417.js` line 91 (specifically keep `if (modeGuideActive || !selectedAnswer` intact inside `handleCheckAnswer`).

---

## 1. Unified Minimalist Tall Man Typing Card (`TallManQuestion.jsx` & `TallManQuestion.css`)

### A. Cohesive Single Focal Card (Remove Double-Box Gap)
- Wrap both `.tm-target-card` and `.tm-input-section` inside a single unified container `<div className={`tm-focal-card ${isMastery ? "tm-focal-mastery" : "tm-focal-guided"}`}>` (removing the `.duo-card` class from the two inner sections so they no longer render as two disconnected bordered boxes with a gap between them).
- Style `.tm-focal-card` as one clean, elevated dark-surface focal panel:
  - `background: var(--bg-surface);`
  - `border: 1.5px solid color-mix(in srgb, var(--color-primary) 24%, var(--border-color));`
  - `border-radius: 18px; overflow: hidden;`
  - `box-shadow: var(--shadow-md);`
  - `.tm-focal-mastery` uses a subtle warm accent border: `border-color: color-mix(in srgb, var(--ui-gold) 36%, var(--border-color));`.
- Separate the top target region (`.tm-target-card`) and bottom input region (`.tm-input-section`) with a crisp inner hairline divider (`border-bottom: 1px solid color-mix(in srgb, var(--border-color) 85%, transparent);`) and transparent/seamless inner surfaces (zero double borders, zero inner shadows).
- Inside `.tm-target-card` (top half):
  - Use a clean balanced 3-column grid (`grid-template-columns: 40px 1fr 40px; align-items: center;`) so the target drug name sits **dead-center** while `<AudioPronounceButton />` sits cleanly in the right column (first column empty spacer `aria-hidden="true"`).
  - Stack a crisp micro-label `<span className="tm-target-label">GENERIC / BRAND NAME</span>` (`font-size: 0.68rem; font-weight: 800; letter-spacing: 0.11em; text-transform: uppercase; color: var(--ui-muted);`) directly above `<span className="tm-target-name">{standardName}</span>` inside a centered `.tm-target-meta` column (hide `.tm-target-label` in `.tm-compact` mode to preserve NPC shelf-tag height).
- Preserve `.tm-compact` and `.clinical-prop-shelf_bin_label .tm-compact` rules cleanly (`.clinical-prop-shelf_bin_label .tm-compact .tm-focal-card` gets `background: transparent; border: none; box-shadow: none; gap: 0.45rem;` or lightweight paper-tinted border so NPC Tall Man Rescue stays compact and legible).

### B. Clean Mastery Input & Live Tall Man Visual Cue (No Cramped Placeholder Icon)
- In `TallManQuestion.jsx` (Mastery mode, lines 110–132):
  - **Remove** `<AppIcon name="overview" size={18} className="tm-input-icon" />` and delete the broken `.tm-input-icon` CSS rule in `TallManQuestion.css` (which previously overlapped the left side of the placeholder text).
  - Replace `placeholder="e.g., DOBUtamine"` with `placeholder="Type Tall Man capitalization…"`.
  - Style `.tm-full-input` cleanly with centered monospace typography (`text-align: center; padding: 0.85rem 1.1rem;`), crisp default border (`1.5px solid color-mix(in srgb, var(--color-primary) 42%, var(--border-color))`), and smooth active-theme focus ring (`border-color: var(--ui-focus); box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-primary) 24%, transparent);`).
  - **Live Tall Man Visual Cue + `SHIFT / CAPS` Badge:**
    - Track CapsLock state via lightweight `const [capsLockOn, setCapsLockOn] = useState(false);` updated on `onKeyDown` and `onKeyUp` (`if (typeof e.getModifierState === "function") setCapsLockOn(e.getModifierState("CapsLock"));`).
    - Compute `const hasUpper = /[A-Z]/.test(currentValue);` and `const hasTyped = currentValue.trim().length > 0;`.
    - Replace the plain `.tm-hint-note` beneath the Mastery input with a sleek, single-row `.tm-live-bar`:
      - **Left/Center (`.tm-live-cue`):**
        - When `hasTyped` is true, render each character of `currentValue` inline inside `<span className="tm-live-preview" aria-live="polite">` so every uppercase ASCII letter (`/[A-Z]/`) is wrapped in `<strong className="tm-live-upper">{char}</strong>` (`color: var(--ui-accent-ink); font-weight: 900; text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--color-primary) 70%, transparent); text-underline-offset: 3px;`) and lowercase/other characters render in `var(--text-light)`. This highlights uppercase Tall Man letters immediately from the very first capital letter typed.
        - When empty, render `<span className="tm-hint-note">Case-sensitive · capitalize the distinguishing letters</span>`.
      - **Right (`.tm-caps-badge`):**
        - Render a compact pill `<span className={`tm-caps-badge ${capsLockOn || hasUpper ? "is-active" : ""}`}>{capsLockOn ? "CAPS ON" : "SHIFT / CAPS"}</span>` (`font-size: 0.66rem; font-weight: 800; letter-spacing: 0.08em; padding: 0.22rem 0.55rem; border-radius: 9999px;`).
        - Default state: subtle muted pill (`color: var(--ui-muted); border: 1px solid var(--border-color); background: color-mix(in srgb, var(--bg-page) 60%, transparent);`).
        - Active state (`.is-active`): lights up cleanly in active theme accent (`color: var(--ui-accent-ink); border-color: color-mix(in srgb, var(--color-primary) 55%, transparent); background: color-mix(in srgb, var(--color-primary) 14%, transparent);`).
  - Keep `Enter` key submission working cleanly (`handleKeyDown` checks `e.key === "Enter" && !isSubmitted && currentValue.trim() && onSubmit`).

---

## 2. Crisp Footer `CHECK` Button States (`LessonSession.jsx` & `LessonSession.css`)

- In `src/pages/Lesson/LessonSession.jsx`:
  - Add a clean helper right before the footer render:
    `const hasCheckableAnswer = typeof selectedAnswer === "string" ? selectedAnswer.trim().length > 0 : Boolean(selectedAnswer);`
  - Update the `CHECK` button's `disabled` prop (line 506) to:
    `disabled={!hasCheckableAnswer || modeGuideActive || stageIntroActive}`
    so whitespace-only typing stays disabled and typing any 1 real character lights up `CHECK` immediately.
  - Inside `handleCheckAnswer`, keep the exact existing guard line `if (modeGuideActive || !selectedAnswer || isSubmitted || answerRecordedRef.current || !lesson || !session) return;` untouched (for `testPhase417.js`), and add `if (typeof selectedAnswer === "string" && !selectedAnswer.trim()) return;` right after it so pressing `Enter` or clicking with spaces-only is also safely guarded.
- In `src/pages/Lesson/LessonSession.css`:
  - Refine `.lesson-check-btn` and `.lesson-check-btn:disabled` for unmistakable, theme-synced disabled vs. ready contrast:
    - `.lesson-check-btn`: add smooth state transition (`transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease, transform 0.12s ease;`).
    - `.lesson-check-btn:not(:disabled)`: crisp active-theme primary glow (`box-shadow: 0 4px var(--color-primary-shadow), 0 0 18px color-mix(in srgb, var(--color-primary) 24%, transparent);`).
    - `.lesson-check-btn:disabled`: intentionally frosted idle state (`background-color: color-mix(in srgb, var(--bg-surface) 74%, transparent); color: var(--ui-muted); border: 1.5px solid color-mix(in srgb, var(--border-color) 85%, transparent); backdrop-filter: blur(8px); box-shadow: none; opacity: 0.72; cursor: not-allowed; transform: none;`).

---

## 3. Remove `COMPLETION CONCEPTS` From `DEVELOPER CONTROLS` (`LessonSession.jsx` & `LessonSession.css`)

- In `src/pages/Lesson/LessonSession.jsx` (lines 476–485):
  - Delete the `<Link to="/completion-preview" ...><span>COMPLETION CONCEPTS</span></Link>` element inside `.dev-controls-actions`, leaving ONLY `ANSWER CORRECTLY` and `ANSWER INCORRECTLY` cleanly stacked.
  - *(Keep the `Link` import on line 12 because it is still used on line 379 for the error screen.)*
- In `src/pages/Lesson/LessonSession.css` (lines 308–319):
  - Remove the unused `.dev-btn-preview` and `.dev-btn-preview:hover` rules.

---

## Lightweight Verification & Handoff Log

1. Run strict ESLint on modified JS/JSX files:
   `npx eslint src/components/QuestionCard/TallManQuestion.jsx src/pages/Lesson/LessonSession.jsx --max-warnings 0` → **0 errors, 0 warnings**.
2. Run theme audit:
   `node scripts/auditThemeSurfaces.js` → **0 unreviewed literals**.
3. Run targeted regressions:
   `node scripts/testPhase417.js`, `node scripts/testPhase418.js`, `node scripts/testNpcViewportFit.js` → **exit 0**.
4. Run `npm run build` → **exit 0**.
5. *(Strict Token Guardrail: no headless browser screenshot loops or custom test wrappers.)*
6. Append a concise `## Phase 4.25 Execution Log` at the bottom of `docs/thesis-plan/CURRENT_TASK.md` and stop.
