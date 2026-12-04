# CURRENT TASK — Phase 4.18: Diegetic Clinical Props & App-Wide Visual Immersion

**Scope:** Implement **Phase 4.18 ONLY** from `docs/thesis-plan/ROADMAP.md` on `feat/thesis-final-product` *(keeping Phase 5 reserved for Auth Enforcement & Administrator Authoring Console)*.
**Do NOT install** new npm packages, do **NOT** add SQL migrations, and do **NOT** modify Supabase persistence, progression/mastery rules, leveling/shop economics, NPC scoring/audio logic, or `/learn` map coordinates.

---

## Diegetic Clinical Prop PNGs Already Saved in `src/assets/props/`
All 7 crisp, cel-shaded, hand-drawn transparent PNG props (matching Pilly's `#362f2b` dark-espresso ink outlines and pastel emerald/teal/parchment/lavender pharmacy palette) are already saved in the workspace:
1. `src/assets/props/prop-rx-pad.png` (`960×640`) — **Rx Prescription Order Sheet** (warm parchment pad, emerald header with `Rx` badge & cross, subtle center `Rx` watermark, ruled lines, signature footer).
2. `src/assets/props/prop-inventory-clipboard.png` (`960×640`) — **Stockroom Audit Clipboard** (warm oak clipboard, metallic clip & rivets, mint-cream inventory checklist sheet).
3. `src/assets/props/prop-shelf-bin-label.png` (`960×440`) — **Dispensary Shelf Bin & IV Bag Tag** (sky-blue header, punched eyelet + teal tie loop, right amber high-alert caution stripe, bright white readable tag interior).
4. `src/assets/props/prop-counseling-sheet.png` (`960×560`) — **Patient Counseling & Discharge Guide** (lavender consultation header with acoustic waveform emblem, soft cream brochure surface, folded corner).
5. `src/assets/props/prop-memory-vial.png` (`256×256`) — **Spaced Review Memory Vial** (glowing emerald apothecary glass flask with cork stopper & golden stars — for `/practice` Daily Spaced Review).
6. `src/assets/props/prop-quarantine-tray.png` (`256×256`) — **Mistake Quarantine Tray** (steel safety tray holding two look-alike pill bottles separated by an amber caution divider — for `/practice` Targeted Mistakes Review).
7. `src/assets/props/prop-shop-pedestal.png` (`320×160`) — **Apothecary Display Pedestal** (warm wood & brass pedestal with emerald velvet top & soft spotlight glow — for `/shop` Pilly Costume showcase cards).

---

## File-by-File Technical Specification

### 1. Centralized Prop Asset Registry
**File:** `src/config/propAssets.js` *(Create New)*

Mirror `src/config/pillyAssets.js` and `src/config/zoneAssets.js` using Vite eager glob:
```js
const propModules = import.meta.glob("../assets/props/*.png", {
  eager: true,
  import: "default"
});
```
Export:
- `CLINICAL_PROPS`:
  - `rx_pad` → `prop-rx-pad.png`
  - `inventory_clipboard` → `prop-inventory-clipboard.png`
  - `shelf_bin_label` → `prop-shelf-bin-label.png`
  - `counseling_sheet` → `prop-counseling-sheet.png`
  - `memory_vial` → `prop-memory-vial.png`
  - `quarantine_tray` → `prop-quarantine-tray.png`
  - `shop_pedestal` → `prop-shop-pedestal.png`
- `getClinicalPropAsset(propKey)` → returns resolved URL or `null`.
- `getPropKeyForQuestionType(questionType)`:
  - `"dispensing_defense"` → `"rx_pad"`
  - `"multiple_choice"` → `"inventory_clipboard"`
  - `"tall_man"` → `"shelf_bin_label"`
  - `"sound_alike"` → `"counseling_sheet"`
  - fallback → `"inventory_clipboard"`

---

### 2. Reusable High-Contrast `<ClinicalPropCard />` Wrapper
**Files:**
- `src/components/ClinicalPropCard/ClinicalPropCard.jsx` *(Create New)*
- `src/components/ClinicalPropCard/ClinicalPropCard.css` *(Create New)*

Create a focused diegetic framing component (`<ClinicalPropCard propKey headerTitle badgeText ariaLabel compact className>{children}</ClinicalPropCard>`):
1. **Visual Framing:**
   - Renders the matching prop PNG (`getClinicalPropAsset(propKey)`) as a crisp non-interactive frame background (`background-image` / decorative `<img className="clinical-prop-bg" alt="" aria-hidden="true" />` styled cleanly with `object-fit: fill` or `9-slice`-safe padded container) with **generous inner safe-area padding** matching each prop's exact header/margin artwork so overlaid dynamic text NEVER touches the metal clipboard clip, Rx badge, eyelet hole, or amber caution stripe:
     - `prop-rx-pad`: top inset `clamp(2.35rem, 6vw, 3.1rem)`, side insets `clamp(1.2rem, 4vw, 2.2rem)`, bottom inset `clamp(1.3rem, 3.5vw, 2rem)`.
     - `prop-inventory-clipboard`: top inset `clamp(2.9rem, 7vw, 3.8rem)`, left inset `clamp(1.7rem, 5vw, 2.8rem)`, right inset `clamp(1.2rem, 3.5vw, 2rem)`, bottom inset `1.35rem`.
     - `prop-shelf-bin-label`: top inset `clamp(2.1rem, 5vw, 2.75rem)`, left inset `clamp(2.6rem, 7.5vw, 4.1rem)` (clears grommet eyelet!), right inset `clamp(1.8rem, 4.5vw, 2.6rem)` (clears amber caution stripe!), bottom inset `1.25rem`.
     - `prop-counseling-sheet`: top inset `clamp(2.4rem, 6vw, 3.15rem)`, side insets `clamp(1.35rem, 4vw, 2.2rem)`, bottom inset `1.35rem`.
2. **CRITICAL — Dark-Ink High-Contrast Typography Inside Light Parchment/Cream Props:**
   - Because all 4 clinical paper/tag props feature light warm parchment (`#faf5e6`), mint cream (`#f8f4ea`), or clean white interiors, `.clinical-prop-card` MUST scope dark high-contrast ink tokens locally inside its interior:
     - Primary text: **`#241f1c`** (WCAG AAA >13:1 contrast on parchment!)
     - Secondary/label text (`dt`, subtle captions): **`#534b45`** (WCAG AA+ >7:1!)
     - Accent text (`TallManText` emphasis, headings, links): **`#166d46`** (Storage/Rx emerald), **`#1e5a9c`** (Shelving sky-blue), **`#5d3ea8`** (Counseling lavender)
     - Inner sub-pills/fields: subtle warm translucent wells (`rgba(36, 31, 28, 0.05)` with `1px solid rgba(36, 31, 28, 0.12)`) instead of dark slate boxes!
   - **Tall Man Input Override inside `prop-shelf-bin-label`:** Ensure `<TallManQuestion compact />` inside `.clinical-prop-shelf_bin_label` renders dark ink affixes (`#4a433d`), a crisp high-contrast emerald/blue bordered inline input (`background: #ffffff; color: #1a1715; border-color: #1e5a9c;`), and crisp dark-ink `<TallManText />` live preview!
3. **Desktop `100dvh` & Mobile `<= 768px` Ergonomics:**
   - Inside `.vn-clinical-slot` (`NpcEncounterModal`), keep `.clinical-prop-card.is-compact` tight enough (`max-height` unconstrained internally, scrolling smoothly inside `.vn-clinical-slot` if needed) so the diegetic prop + 4 VN choices + dual-speaker VN dialogue box + submit footer fit cleanly inside `100dvh` on `1280×720` / `1440×900` desktop without clipping!
   - On narrow mobile (`<= 480px`), soften prop insets gracefully (`padding-inline: 1rem`) and switch `.prop-shelf_bin_label` left/right insets to compact proportions so long drug names (`chlorproMAZINE`, `dexmedeTOMIDine`) never overflow horizontally!

---

### 3. Integrate Diegetic Clinical Props into NPC Encounters & Challenge Runner
**Files:**
- `src/components/QuestionCard/DispensingDefenseQuestion.jsx` & `DispensingDefenseQuestion.css` *(Edit)*
- `src/components/PharmacyMap/NpcEncounterModal.jsx` & `NpcEncounterModal.css` *(Edit)*
- `src/components/QuestionCard/TallManQuestion.css` *(Edit — light-surface scoping when nested inside `.clinical-prop-card`)*

1. **`DispensingDefenseQuestion.jsx` & `.css` (Curriculum Lesson Challenge Mode):**
   - Wrap the `.defense-rx-card` order sheet in `<ClinicalPropCard propKey="rx_pad" headerTitle="Simulated Prescription Order" ariaLabel="Simulated prescription order">`, preserving the exact `"Simulated Prescription Order"` heading text, `<dl>` fields (`Patient`, `Prescriber`, `Indication`, `Ordered medication`, `Dosage / formulation`, `Quantity`), `order.alertNote`, and all 4 `role="radio"` `.defense-choice` buttons below (preserving 100% of `scripts/testPhase3.js` lines 153–156!).
2. **`NpcEncounterModal.jsx` & `.css` (All 4 Zone NPC Encounter Decision Cards):**
   - In Act 2 (`stage === "decision"`), wrap each zone's clinical decision artifact inside the matching `<ClinicalPropCard compact propKey={...}>`:
     - **Zone 1 Storage / Alex (`multiple_choice` — Look-Alike Spotter):** `<ClinicalPropCard compact propKey="inventory_clipboard" headerTitle="Stockroom Intake Sheet" ariaLabel="Stockroom intake verification">` presenting the stock scenario (`activeQuestion.scenario`) cleanly on the illustrated oak clipboard above the 4 VN label choices!
     - **Zone 2 Shelving / Sam (`tall_man` — Tall Man Rescue):** `<ClinicalPropCard compact propKey="shelf_bin_label" headerTitle="Shelf & IV Handoff Tag" ariaLabel="Medication handoff tag">` containing the compact `orderContext` handoff pills (`Medication handoff context`) + the seamless inline `<QuestionRenderer compact />` Tall Man word builder!
     - **Zone 3 Prescription Counter / Jordan (`dispensing_defense` — Dispensing Defense):** `<ClinicalPropCard compact propKey="rx_pad" headerTitle="Simulated Prescription Order" ariaLabel="Simulated Prescription Order">` presenting the `rxOrder` `<dl>` fields on the parchment Rx sheet above the 4 VN shelf choices!
     - **Zone 4 Counseling Booth / Taylor (`sound_alike` — Sound-Alike Detector):** `<ClinicalPropCard compact propKey="counseling_sheet" headerTitle="Patient Read-Back Guide" ariaLabel="Patient counseling read-back guide">` framing the `"Spoken medication read-back · Play and replay before choosing."` instruction + `<AudioPronounceButton />` on the lavender consultation brochure above the 4 VN choices!
   - Keep Act 1 (`intro`), Act 3 (`debrief`), dual-speaker `stageCast`, `DialogueLogDrawer`, `evaluateAnswer()`, audio playback, and atomic `completeNpcEncounter()` 100% untouched!

---

### 4. Wire High-Impact Hub Page Props (`/practice` & `/shop`)
**Files:**
- `src/pages/Practice/Practice.jsx` & `Practice.css` *(Edit)*
- `src/pages/Shop/Shop.jsx` & `Shop.css` *(Edit)*

1. **`Practice.jsx` & `Practice.css`:**
   - Replace the generic `<Calendar />` icon inside the **Daily Spaced Review** mode card header with the illustrated **`prop-memory-vial.png`** (`<img src={getClinicalPropAsset("memory_vial")} alt="" className="practice-prop-icon" />`, `48px × 48px`, `object-fit: contain`, gentle subtle hover float respecting `prefers-reduced-motion`).
   - Replace the generic `<RotateCcw />` icon inside the **Targeted Mistakes Review** mode card header with the illustrated **`prop-quarantine-tray.png`** (`<img src={getClinicalPropAsset("quarantine_tray")} alt="" className="practice-prop-icon" />`, `48px × 48px`, `object-fit: contain`).
   - Preserve `data-guide-target="practice-modes"`, `data-guide-target="practice-reference-search"`, `icon-energy.png`, remediation banner, search, and Levels 1–5 tabs 100% intact!
2. **`Shop.jsx` & `Shop.css`:**
   - Inside the **Pilly Costumes** showcase cards (`[data-guide-target="shop-customizations"]`), place the illustrated **`prop-shop-pedestal.png`** cleanly beneath each costume's Pilly sprite (`.shop-costume-stage` with `<img src={getClinicalPropAsset("shop_pedestal")} alt="" aria-hidden="true" className="shop-pedestal-img" />` grounded right under Pilly's feet) so every costume looks like a collectible apothecary figurine on display—without increasing vertical card bloat or breaking mobile grids!
   - Preserve all `data-guide-target` selectors, level-gate / milestone badges, `"Profile Avatars"`, `"Profile Emblems"`, and purchase/equip handlers 100% intact!

---

## Verification Checklist (Must Pass Before Finishing Phase 4.18)

1. **Add Dedicated Phase 4.18 Regression Suite (`scripts/testPhase418.js`):**
   - **Prop Asset & Registry Checks:**
     - Verify all 7 PNG files exist in `src/assets/props/` with valid PNG headers and non-zero RGBA dimensions, and `getClinicalPropAsset(...)` resolves all 7 keys (`rx_pad`, `inventory_clipboard`, `shelf_bin_label`, `counseling_sheet`, `memory_vial`, `quarantine_tray`, `shop_pedestal`) — never returning `null` or `icon-energy.png`.
     - Verify `getPropKeyForQuestionType` maps all 4 challenge modes accurately.
   - **SSR Render Checks:**
     - `<DispensingDefenseQuestion />` renders `.clinical-prop-card`, `prop-rx-pad.png`, `"Simulated Prescription Order"`, and all 4 `role="radio"` choices.
     - `<NpcEncounterModal />` in `decision` stage renders:
       - Zone 1 (Alex) → `prop-inventory-clipboard.png`
       - Zone 2 (Sam) → `prop-shelf-bin-label.png` + inline `.tm-guided-frame`
       - Zone 3 (Jordan) → `prop-rx-pad.png` + `"Simulated Prescription Order"`
       - Zone 4 (Taylor) → `prop-counseling-sheet.png` + `"Spoken medication read-back"`
     - `<Practice />` renders `prop-memory-vial.png` and `prop-quarantine-tray.png` while preserving both `data-guide-target` anchors.
     - `<Shop />` renders `prop-shop-pedestal.png` inside Pilly Costumes while preserving all 3 `data-guide-target` anchors, dual-gate badges, avatars, and emblems.
   - **Static CSS Contrast & Responsive Checks:**
     - Verify `ClinicalPropCard.css` scopes dark ink color (`#241f1c` or equivalent dark-on-light contrast tokens), responsive mobile (`<= 768px` / `<= 480px`) insets, and `prefers-reduced-motion` safety.
2. **Static Lint, All Regression Suites & Production Build:**
   - Run `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testPhase411.js scripts/testPhase412.js scripts/testPhase413.js scripts/testPhase414.js scripts/testPhase415.js scripts/testPhase416.js scripts/testPhase417.js scripts/testPhase418.js scripts/testCelebrationEffects.js` → **0 errors, 0 warnings**.
   - Run **all 18 regression scripts** (`testPhase1` through `testPhase418` + `testCelebrationEffects`) → all exit 0.
   - Run `npm run build` → exit 0 (bundling all 7 `prop-*.png` assets cleanly).
3. **Handoff Log:**
   - Append a `## Phase 4.18 Execution Log` section at the bottom of `docs/thesis-plan/CURRENT_TASK.md` summarizing modified files, exact verification output, and a desktop (`1280×720`, `1440×900`) + mobile (`360px`, `390px`, `430px`, `768px`) visual contrast & fit checklist.


## Phase 4.18 Execution Log

Implemented on `feat/thesis-final-product` (2026-12-03), using the existing component paths specified above (`QuestionCard/` and `PharmacyMap/`).

Created:
- `src/config/propAssets.js`: eager PNG registry, seven keys, own-property-safe/SSR-safe URL lookups, four challenge-type mappings and inventory fallback.
- `src/components/ClinicalPropCard/ClinicalPropCard.jsx` and `.css`: four clinical document variants (underscore keys and hyphenated aliases), compact mode, heading/stamp, accessible document label and sliced PNG frames. Variant-specific safe insets protect the Rx header, metal clip, eyelet and caution stripe; narrow screens soften the side insets. Dark espresso primary/secondary ink and emerald/blue/lavender accents are scoped locally, including TallManText, focus rings, audio buttons and placeholder text. No global theme changes.
- `scripts/testPhase418.js`: exact seven PNG dimensions/RGBA signatures, registry/prototype-key safety, challenge/zone mappings, four card variants, all 24 decision cases, curriculum Rx fields/radio choices, Practice props and Shop pedestals/guide anchors. Checks local CSS scoping, responsive/reduced-motion rules and >7:1 primary/secondary ink contrast on parchment, mint cream and white.

Modified:
- `src/components/QuestionCard/DispensingDefenseQuestion.jsx` and `.css`: Rx prop wrapper and training stamp; exact order heading/fields, alert note, four radio choices, handlers and scoring retained.
- `src/components/PharmacyMap/NpcEncounterModal.jsx` and `.css`: Act 2 maps Alex/Sam/Jordan/Taylor to clipboard/shelf tag/Rx pad/counseling sheet. Stock scenario, handoff context, Tall Man builder, Rx fields and MP3 playback remain intact. Local warm field wells replace slate surfaces inside the documents. The existing clinical slot may scroll when needed so the document, choices, portraits, dialogue and footer remain reachable; Act 1/3 and VN mechanics remain unchanged.
- `src/components/QuestionCard/TallManQuestion.css`: shelf-tag-only dark affixes, white inline input with blue border, dark preview and narrow-screen typography. Standalone curriculum styling retained.
- `src/pages/Practice/Practice.jsx` and `.css`: 48px memory-vial and quarantine-tray artwork for the two review mode headers, with reduced-motion-safe hover lift. Review/remediation logic, icon-energy heading, search, level tabs and guide anchors retained.
- `src/pages/Shop/Shop.jsx` and `.css`: compact display pedestal beneath Classic Pilly and all four costume previews; existing prices, level/milestone gates, purchase/equip handlers, avatars, emblems and guide anchors retained.
- `docs/thesis-plan/CURRENT_TASK.md`: appended this execution log. Existing ROADMAP edits and PHASE_417_COMPLETE.md left intact. The seven provided PNGs were consumed unchanged.

Verification:

```text
npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js scripts/testPhase48.js scripts/testPhase49.js scripts/testPhase410.js scripts/testPhase411.js scripts/testPhase412.js scripts/testPhase413.js scripts/testPhase414.js scripts/testPhase415.js scripts/testPhase416.js scripts/testPhase417.js scripts/testPhase418.js scripts/testCelebrationEffects.js scripts/testNpcViewportFit.js --max-warnings 0
(no output; exit 0 — 0 errors, 0 warnings)

node scripts/testPhase{1,2,3,4,45,46,48,49,410,411,412,413,414,415,416,417,418}.js
(each script executed separately/sequentially; all 17 phase scripts exited 0)
node scripts/testCelebrationEffects.js
Celebration tier palettes/cues, mute, SSR/reduced motion, autoplay rejection, and audio/canvas cleanup checks passed.
(all 18 required scripts exited 0)

Phase 4.18 passed: seven RGBA props and safe registry mappings; four sliced-frame variants; all 24 NPC decisions and Rx order fields/choices; scoped >7:1 paper ink, compact Tall Man, Practice props and five Shop pedestals with guide/economy anchors preserved.

node scripts/testNpcViewportFit.js
NPC briefing checks passed: all 24 scenarios, three live dialogue beats, reward/replay stakes, shared card anchor, responsive framing and reduced-motion guards.
NPC viewport-fit presentation checks passed: all 24 decision cases retain full clinical metadata, controls, Tall Man preview, dual cast and CTA; desktop-only sizing and mobile fallback verified.
(exit 0)

npm run build
vite v8.0.16 building client environment for production...
transforming...✓ 2036 modules transformed.
✓ built in 2.32s
(exit 0)
```

Build includes all seven `prop-*.png` files (14.84–32.90 kB each). Vite retains the existing advisory: `Some chunks are larger than 500 kB after minification.` `git diff --check` passed. No new npm dependencies, SQL migrations, Phase 5 work, persistence/economy/scoring changes or nine-stop map edits.

Manual visual contrast/fit checklist — pending; SSR, contrast calculations and static CSS checks above passed, but browser geometry has not been measured (browser access was unavailable in the preceding layout work):
- [ ] At 1280×720 and 1440×900, verify all four decision props clear the illustrated headers/clip/eyelet/caution stripe; complete clinical content and CTA remain reachable within the viewport.
- [ ] At 360px, 390px, 430px and 768px, check Sam's inline word and live preview (including long names), keyboard access, clinical-slot scroll, audio button contrast, safe-area spacing and zero horizontal overflow.
- [ ] Verify Rx Patient/Prescriber/Indication/Ordered medication/Dosage/Quantity and alert stamp remain readable; all four choices and feedback behave normally.
- [ ] Confirm Briefing/Decision/Debrief, dialogue Log, Skip/Escape, MP3 playback and reward/replay behavior remain intact.
- [ ] Confirm Practice vial/tray images, remediation/search/Levels 1–5 and guide spotlight anchors; check reduced-motion hover behavior.
- [ ] Confirm five costume previews sit on their pedestals at all widths without card bloat; level/milestone badges, ownership/equip buttons, avatars and emblems remain intact. Check that dark hub/VN text colors outside props have not changed.


## Resolution-Independent Clinical Stationery Fix

This supersedes the Phase 4.18 raster/sliced-frame rendering approach for the four clinical documents.

- `src/components/ClinicalPropCard/ClinicalPropCard.jsx` and `.css`: removed PNG URL/frame rendering and border-image slicing. Rx now uses cream `#F8F6F0` paper, slate `#1E293B` ink, an emerald stripe, square SVG Rx monogram, header rule and an in-flow signature footer. Clipboard uses an oak CSS frame, off-white sheet and a fixed 3:1 metallic clip SVG. Shelf tags use ice-blue paper, a circular CSS grommet and a narrow repeating-gradient amber/teal caution strip. Counseling uses a green/white pamphlet surface and a square SVG cross. Vector accents explicitly preserve aspect ratio; decoration cannot cross dynamic text. Document content determines card height.
- Shared cards remain 100% width / 680px maximum, centered; mobile <=768px uses compact 12px padding with only the clip/tag clearances added locally. Dark-ink/input/audio/focus styles remain scoped to the light documents. Clinical content, scoring, audio, rewards and encounter transitions remain unchanged.
- `src/components/QuestionCard/DispensingDefenseQuestion.css`: removed obsolete raster padding/background overrides so curriculum Rx questions inherit the same vector stationery and signature layout.
- `scripts/testPhase418.js`: retained all seven original asset/registry checks and hub artwork checks, but updated clinical rendering assertions to require CSS/SVG variants and reject raster document references. Added fixed-aspect accents, signature/grommet/caution strip, no border-image/PNG frame rules, current paper colors and >7:1 ink contrast checks. All 24 NPC cases, order fields and radio choices remain covered.
- Original PNG assets and registry remain available; Practice vial/tray and Shop pedestal illustrations are unchanged.

Verification: full `npx eslint src` plus all Phase 1–4.18, celebration and viewport-fit scripts with `--max-warnings 0`: exit 0, no diagnostics (0 errors, 0 warnings). All 18 required regression scripts exited 0; the extra `testNpcViewportFit.js` passed. Exact updated success output: `Phase 4.18 passed: seven RGBA props and safe registry mappings; four CSS/SVG stationery variants without raster frames; all 24 NPC decisions and Rx order fields/choices; scoped >7:1 paper ink, compact Tall Man, Practice props and five Shop pedestals with guide/economy anchors preserved.`

`npm run build`: exit 0; `transforming...✓ 2036 modules transformed.` / `✓ built in 920ms`. Existing >500 kB chunk-size advisory remains. `git diff --check`: exit 0.

Visual viewport checks remain pending: the browser inventory was retried and returned `The browser access host is unavailable`. SSR/static checks verify removal of stretched document images and preservation of clinical content; they do not measure browser layout or establish zero clipping at a specific viewport.
- [ ] At 1366×768 and 1920×1080, inspect Alex/Sam/Jordan/Taylor decisions for proportional clip/Rx/cross/grommet accents, readable paper ink, no text/decoration collisions, visible portraits/dialogue and reachable CTA.
- [ ] At 375×812 (also 360px and ultrawide desktop), confirm full-width clinical slot, wrapping order metadata, Sam's inline input/live preview and no horizontal overflow or vertical clipping; check audio, Log and keyboard submission.


## NPC Encounter & Shared VN Active-Theme Integration

- Traced existing theme flow: Shop/equip updates profile and `duoclongo:user-updated`; `App.jsx` applies `data-theme` to both html and body via `applyThemeToDocument`. VN/body portals already inherit that state, so no extra React theme state or persistence changes were needed.
- `src/styles/themes.css`: added root/data-theme `--vn-theme-*` aliases for surface/page/border/primary/secondary/hover/shadow/ink, muted labels, selected surfaces and focus glow. Capturing aliases at the theme root prevents clinical-paper local tokens from replacing the app accent. Primary/hover foregrounds are contrast-safe black, with white hover text for Cloud Nine's darker hover fill.
- `VNDialogueBox.jsx`/`.css`, `DialogueLogDrawer.jsx`, `PillyDialogueBox.css`: themed overlay/clinical/choice surfaces and borders, hover/selected states, CTA/Next fill/hover/focus, dialogue glow, nameplates, transcript surfaces/scrollbars and portrait expression accents. Speaker metadata remains a subtle 15% contribution to the theme's dominant speaker accent; halo colors follow primary/secondary palettes. Small labels use contrast-safe muted ink instead of hardcoded mint. Log, typing, Skip/Escape and focus behavior unchanged.
- `NpcEncounterModal.jsx`/`.css`: replaced fixed Pilly teal, dark-green gradients, briefing/debrief/reward pills, beat/progress glows and muted labels with shared theme tokens. Gameplay, scoring, audio and rewards unchanged.
- `ClinicalPropCard.jsx`/`.css`: paper ink/interiors remain high-contrast; only frame borders, header tint, Rx/cross SVG badges and caution trim pick up theme accents. SVG badge ink follows the contrast-safe foreground; fixed SVG/CSS aspect ratios and stationery content preserved.
- Added `scripts/testEncounterThemes.js`: default + all 15 catalog themes, root/body application/reset, four-zone Briefing/Decision and legacy Pilly SSR, CTA normal/hover and selected/nameplate/muted contrast calculations >=4.5:1, root-captured accents, paper ink isolation, responsive/reduced-motion rules and removal of stale teal surfaces. These are SSR/service/palette/static checks, not browser-computed pixel checks.

Verification: full ESLint over `src`, all Phase 1–4.18/celebration/layout scripts and `testEncounterThemes.js`, using `--max-warnings 0`, exited 0 with no diagnostics (0 errors, 0 warnings). All 18 required regression scripts passed, plus `testNpcViewportFit.js` and `testEncounterThemes.js`. Final targeted lint/theme rerun after replacing the remaining fixed Pilly accent also passed. Exact theme-test output:

```text
Encounter themes passed: default + 15 unlockables, root/body application, all-zone briefing/decision and Pilly SSR, primary/hover/selected/muted contrast >=4.5:1, captured paper-safe accents, responsive/reduced-motion and no stale teal surfaces.
```

`npm run build`: exit 0, `transforming...✓ 2036 modules transformed.` / `✓ built in 724ms`. Existing >500 kB chunk-size advisory remains. `git diff --check`: exit 0. No changes to theme ownership/equip/purchase persistence, economy, scoring/progression, map coordinates, dependencies or SQL.

Manual desktop/mobile verification remains pending because browser access was unavailable in the preceding checks; automated theme coverage does not establish browser geometry or visual appearance:
- [ ] Default plus Forest Explorer, Ocean Current, Cloud Nine, Midnight Galaxy, Neon Lab, Sakura, Arctic, Sunset, Ember, Mystic Forest, Retro Terminal, Biohazard Lab, Candy Pop, Cosmic Nebula and Golden Scholar: equip each theme and open all four encounters at desktop and <=768px widths.
- [ ] Confirm themed choices/selected/hover/focus, submit/continue buttons, speaker nameplates/halos, Briefing/Decision/Debrief and Log; switch/reset themes with the UI open and verify colors update without remounting or losing an answer.
- [ ] Especially inspect Cloud Nine's light surfaces and Neon Lab/Biohazard/Golden Scholar bright accents: paper fields, inline Tall Man input/preview, Rx badge text and button text remain crisp, with no horizontal overflow or clipped controls.
