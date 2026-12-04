# CURRENT TASK — Phase 4.22b (Final Cleanup): Strip Redundant Map Subtitles, Verify 3-Star Platinum Cap & Edge-to-Edge Circular NPC Avatars

**Scope:** Implement this focused **Phase 4.22b** polish pass on `feat/thesis-final-product` *(keeping Phase 5 strictly reserved for Auth Enforcement & Administrator Authoring Console)*.
**Constraints:** Edit **only** `PharmacyMap.jsx`, `PharmacyMap.css`, `LessonCompletion.jsx`, `NodePreviewPopover.jsx`, and `NodePreviewPopover.css` (plus optional legacy test updates only if running full suites). Do **NOT** install packages, add SQL migrations, alter `/learn` map coordinates/routes, change underlying mastery/progression math (`0..4` stars, `24/24` unit mastery gate, `STAR_BOUNTIES`), or introduce unbound CSS color literals (`auditThemeSurfaces.js` must remain `0 unreviewed literals`).

---

## File-by-File Technical Specification

### 1. Strip Redundant Level Subtitles on World Map Nodes (`PharmacyMap.jsx` & `PharmacyMap.css`)
**Files:**
- `src/components/PharmacyMap/PharmacyMap.jsx` *(Edit)*
- `src/components/PharmacyMap/PharmacyMap.css` *(Edit)*

1. **`PharmacyMap.jsx` (line 153):**
   - Completely remove `<span className="pharmacy-node-title" title={level.title}>{level.title}</span>` from each rendered stage node so long stage titles (e.g., `"Antimicrobial Tall Man Batch B & Acoustic"`) are never printed directly on the map canvas.
   - Each stage node on `/learn` must render **only**:
     1. The circular station button (`.pharmacy-node-circle`) + optional quest `<Compass />` badge
     2. Its compact identifier pill (`.pharmacy-stage-label`: `STAGE 1`–`STAGE 5` or `UNIT MASTERY`)
     3. Its single compact status/rating pill (`.pharmacy-star-badge` when completed, `.pharmacy-xp-tag` when unlocked/uncompleted, or `.pharmacy-locked-label` when locked)
   - `<NodePreviewPopover />` remains the exclusive place where learners see the full `level.title`, clinical focus tag, and launch CTA.
2. **`PharmacyMap.css` (lines 39, 41–42, 93, 104, 112):**
   - Remove `.pharmacy-node-title` from the shared label rule (line 39) and delete all `.pharmacy-node-title` selectors across desktop, `<= 768px`, `<= 480px`, and `prefers-reduced-motion` media queries so no dead subtitle layout rules remain.

---

### 2. Verify & Preserve 3-Star Platinum Visual Cap (`PharmacyMap.jsx`, `PharmacyMap.css`, `LessonCompletion.jsx`, `NodePreviewPopover.jsx`)
**Files:**
- `src/components/PharmacyMap/PharmacyMap.jsx` & `PharmacyMap.css` *(Verify / Keep)*
- `src/components/LessonCompletion/LessonCompletion.jsx` *(Verify / Keep)*
- `src/components/PharmacyMap/NodePreviewPopover.jsx` *(Verify / Keep)*

Ensure all three surfaces strictly follow the **3-star visual cap** while keeping underlying mastery data (`stars` `0..4`, `24/24` unit mastery math, `STAR_BOUNTIES`) untouched:
1. **`PharmacyMap.jsx` (`StarBadge`) & `PharmacyMap.css`:**
   - Never render 4 stars or `"4★ Platinum"` inside the map node pill.
   - Always render **3 star icons** (`Array.from({ length: 3 }, ...)`) + compact **`1★` / `2★` / `3★`** label:
     - **1–3 Gold Stars:** Warm gold `<AppIcon name="star" tone="gold" filled={i < filledCount} />` + gold-bordered dark pill.
     - **Flawless 100% (`stars === 4`, Platinum Tier):** All **3 stars + `3★` label** switch to gleaming silver-platinum / ice-cyan (`tone="platinum"`, `#F8FAFC → #BAE6FD → #38BDF8` + `.pharmacy-star-badge.platinum` border & text), keeping the exact same compact pill width as `★★★ 3★`.
2. **`LessonCompletion.jsx`:**
   - Renders **3 large stars** (`[1, 2, 3]`) turning all 3 gleaming silver-platinum (`tone="platinum"` / `tier="platinum"`) on flawless Platinum runs (1–3 gold stars otherwise), keeping `.star-slot-4` intact in `LessonCompletion.css` for `testPhase48.js`.
3. **`NodePreviewPopover.jsx`:**
   - Renders **3 stars** (`[0, 1, 2]`) turning all 3 silver-platinum when `model.isPlatinum` (gold otherwise).

---

### 3. Fix Edge-to-Edge Circular NPC Avatar Framing (`PharmacyMap.css` & `NodePreviewPopover.css`)
**Files:**
- `src/components/PharmacyMap/PharmacyMap.css` *(Edit)*
- `src/components/PharmacyMap/NodePreviewPopover.css` *(Edit — mirror avatar framing for popover thumbnail)*

**Why a Subtle Inner Gap Still Appeared:**
All 4 illustrated NPC PNGs in `src/assets/npcs/` (`npc-pharmacy-assistant.png`, `npc-nurse.png`, `npc-fellow-pharmacist.png`, `npc-patient.png`) are `512×512` (`1:1`) transparent busts with a ~9% transparent margin around the shoulders/curved bust bottom. Inside a `1:1` `56×56px` circular medallion, `object-fit: cover` at `scale(1)` applies 0% zoom and cannot pan past the transparent bust edge.

**Exact Fix:**
1. Keep `.pharmacy-npc-node-portrait` with `padding: 0; border-radius: 50%; overflow: hidden;` and the soft zone-tinted studio backdrop (`background: radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--zone-accent) 22%, var(--bg-surface)), var(--bg-surface));` — zero unbound color literals!).
2. Update `.pharmacy-npc-node-portrait img, .pharmacy-npc-node-portrait .pharmacy-npc-portrait-art` in `PharmacyMap.css` (and `.node-popover-npc img` in `NodePreviewPopover.css`) to gently zoom past the outer transparent bust margin so shoulders & bust meet the circular rim cleanly without clipping the face or head:
   ```css
   .pharmacy-npc-node-portrait img,
   .pharmacy-npc-node-portrait .pharmacy-npc-portrait-art {
       width: 100%;
       height: 100%;
       object-fit: cover;
       object-position: center 20%;
       border-radius: 50%;
       transform: scale(1.18);
       transform-origin: center 26%;
       display: block;
   }
   ```
   *(Keep locked medallions' centered `<Lock size={22} />` unaffected — it does NOT carry `.pharmacy-npc-portrait-art` and is not an `<img>`!)*

---

## Lightweight Verification & Handoff Log

1. Run strict ESLint on modified files (`npx eslint src/components/PharmacyMap src/components/LessonCompletion --max-warnings 0`) → **0 errors, 0 warnings**.
2. Run `node scripts/auditThemeSurfaces.js` → **0 unreviewed literals**.
3. Run `npm run build` → exit 0.
4. *(Strict Token Guardrail: do NOT launch headless browser screenshot loops or custom hash wrappers.)*
5. Append a concise `## Phase 4.22b Final Cleanup Log` at the bottom of `docs/thesis-plan/CURRENT_TASK.md` and stop.

## Phase 4.22b Final Cleanup Log

- Removed the map's level-title subtitle JSX and all `.pharmacy-node-title` CSS rules, including desktop, mobile, and reduced-motion rules. No `.node-subtitle` rules were present. Stage identifiers and status/rating pills remain; full titles remain in `NodePreviewPopover.jsx`.
- Confirmed the existing three-star visual cap and Platinum tint in `PharmacyMap.jsx`, `LessonCompletion.jsx`, and `NodePreviewPopover.jsx`; no further edits were needed in the latter two. Underlying 0–4 mastery scores, rewards, coordinates, routes, and progression remain unchanged.
- Updated `PharmacyMap.css` portrait framing with `scale(1.18)` and `transform-origin: center 26%`, retaining full-size cover framing, `center 20%` positioning, circular clipping, zero padding, and the theme-variable studio backdrop. Matching preview-image framing remains scoped in this permitted CSS file. Locked glyphs are unaffected.
- `npm run lint` → exit 1: `13 problems (13 errors, 0 warnings)`, all in existing out-of-scope prototype files (`guided-original`, `level-flow`, `navigation`, `visual-novel`); no edited-component errors reported. These files were left untouched.
- `npm run build` → exit 0: Vite v8.0.16, 2050 modules transformed, `built in 1.56s`; all four NPC portraits bundled. Vite reported its >500 kB chunk-size advisory.
- Verification was limited to the two requested npm commands. No browser screenshot loops, custom wrappers, additional regression suites, or theme audit were run, per the execution request.
