# CURRENT TASK — Phase 4.7: Mobile Portrait (`9:16`) Pharmacy Zone Backdrops & Responsive Map Layout

**Scope:** Implement **Phase 4.7 ONLY** from `docs/thesis-plan/ROADMAP.md` on `feat/thesis-final-product`.
**Do NOT implement** Phase 5 (Auth enforcement / Admin console) and do **NOT** modify gameplay/progression/quest/guide business logic.

---

## Mobile Assets Already Saved in `src/assets/zones/`
All 4 portrait (`9:16`, `900×1600` WebP) mobile backdrops matching the existing desktop naming convention are already saved alongside the widescreen desktop rooms:
- `src/assets/zones/zone-storage-mobile.webp` (`900×1600`, 39 KB) — pairs with `zone-storage.webp`
- `src/assets/zones/zone-shelving-mobile.webp` (`900×1600`, 48 KB) — pairs with `zone-shelving.webp`
- `src/assets/zones/zone-prescription-counter-mobile.webp` (`900×1600`, 22 KB) — pairs with `zone-prescription-counter.webp`
- `src/assets/zones/zone-counseling-booth-mobile.webp` (`900×1600`, 31 KB) — pairs with `zone-counseling-booth.webp`

*(Each mobile backdrop preserves the zone's top room furniture wall, bottom corner props, and a wide, clean vertical tiled center corridor so the NPC pin and 6 staggered level nodes sit cleanly without clashing with busy background details.)*

---

## File-by-File Technical Specification

### 1. Extend Zone Backdrop Asset Registry for Desktop + Mobile
**File:** `src/config/zoneAssets.js` *(Edit)*

1. Keep existing `ZONE_BACKDROPS` and `getZoneBackdropAsset(zoneKey)` intact for 100% backward compatibility.
2. Add `ZONE_MOBILE_BACKDROPS` resolving `zone-${key}-mobile.{webp,png,jpg}` via the existing eager `import.meta.glob("../assets/zones/*.{webp,png,jpg}")`:
   - `storage` → `zone-storage-mobile`
   - `shelving` → `zone-shelving-mobile`
   - `prescription_counter` → `zone-prescription-counter-mobile`
   - `counseling_booth` → `zone-counseling-booth-mobile`
3. Export helper:
   ```js
   export function getZoneBackdropAssets(zoneKey) {
       return {
           desktop: ZONE_BACKDROPS[zoneKey] || null,
           mobile: ZONE_MOBILE_BACKDROPS[zoneKey] || null
       };
   }
   ```

---

### 2. Responsive `<picture>` Art-Direction Switching
**File:** `src/components/PharmacyMap/PharmacyZoneBackdrop.jsx` *(Edit)*

Replace the single `<img>` branch with a native `<picture>` element so mobile viewports (`<= 768px`) automatically load the `9:16` portrait backdrop while desktop keeps the `1800×1040` widescreen room:

```jsx
const { desktop, mobile } = getZoneBackdropAssets(zoneKey);
if (desktop || mobile) {
    return (
        <picture
            className={`pharmacy-backdrop-picture ${isLocked ? "is-locked" : ""}`}
            aria-hidden="true"
        >
            {mobile && <source media="(max-width: 768px)" srcSet={mobile} />}
            <img
                src={desktop || mobile}
                alt=""
                className={`pharmacy-backdrop pharmacy-backdrop-art ${isLocked ? "is-locked" : ""}`}
            />
        </picture>
    );
}
```
- Keep the existing inline SVG `<svg className="pharmacy-backdrop ...">` fallback untouched when both `desktop` and `mobile` are `null`.

---

### 3. Responsive Container Sizing, Safe Padding & Mobile Node/NPC Alignment
**Files:**
- `src/components/PharmacyMap/PharmacyMap.css` *(Edit)*
- `src/pages/Learn/Learn.css` *(Edit — only if minor mobile spacing tweak needed)*

#### Required CSS Fixes in `PharmacyMap.css`:
1. **Base `.pharmacy-backdrop-picture` Styling (Desktop & Mobile):**
   - `.pharmacy-backdrop-picture { position: absolute; inset: 0; width: 100%; height: 100%; z-index: -2; pointer-events: none; border-radius: inherit; overflow: hidden; display: block; }`
   - `.pharmacy-backdrop-art { width: 100%; height: 100%; object-fit: cover; object-position: center; opacity: 0.78; }`
   - `.pharmacy-backdrop-picture.is-locked .pharmacy-backdrop-art { opacity: 0.25; filter: grayscale(0.7); }`
   - Keep `.pharmacy-map-canvas { overflow: hidden; }` (or `overflow-x: clip;`) so rounded corners cleanly clip the backdrop image without clipping node focus rings or shadows.
2. **Mobile Breakpoint (`@media (max-width: 768px)`):**
   - **Remove the old `height: 180px; opacity: 0.35;` strip hack** on `.pharmacy-backdrop`! Instead, let the `9:16` portrait backdrop fill the **entire height** of `.pharmacy-map-canvas` (`height: 100%; object-fit: cover; object-position: center top; opacity: 0.8;`).
   - Tune `.pharmacy-map-canvas` vertical layout & safe padding so the portrait room's top furniture wall frames the NPC pin and the 6 staggered level nodes sit inside the clean center tiled corridor:
     - `padding: 175px 0.85rem calc(4.25rem + env(safe-area-inset-bottom, 0px));` (leaves room for the top room wall + NPC pin at the top, and bottom corner props + breathing room above `MobileNav` and `<PillyDialogueBox />` at the bottom).
     - Place `.pharmacy-npc-pin` cleanly below the top furniture edge (e.g., `top: 96px; left: 50%; transform: translate(-50%, 0); max-width: calc(100% - 2rem);`) so it never covers the top shelves/fridge/counter and never overlaps Stage 1.
     - Ensure `.pharmacy-map-node` labels (`.pharmacy-stage-label`, `.pharmacy-node-title`, `.pharmacy-star-badge`, `.pharmacy-xp-tag`) use high-contrast semi-opaque dark-surface backdrops (`background: color-mix(in srgb, var(--bg-surface) 92%, transparent); backdrop-filter: blur(4px);`) so every label stays razor-legible over the illustrated floor tiles.
     - Clamp `.pharmacy-map-node::after` dashed connectors so they never extend outside `.pharmacy-map-canvas` and cause horizontal scroll at `320px`, `375px`, or `768px`.
   - Verify `[data-onboarding-target="first-stage-node"]` and `[data-onboarding-target="zone-selector"]` remain cleanly spotlightable by `<OnboardingTour />` / `<ContextualGuide />` on mobile with zero overlap from `<PillyDialogueBox />`.

---

## Verification Checklist (Must Pass Before Finishing Phase 4.7)

1. **Static & Build Checks:**
   - `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js` passes with **0 errors and 0 warnings**.
   - `npm run build` succeeds cleanly and bundles all 4 `zone-*-mobile-*.webp` files alongside the 4 desktop `zone-*.webp` files.
2. **Automated Regression Tests:**
   - Update `scripts/testPhase2.js` to also verify:
     - `getZoneBackdropAssets(zoneKey)` returns both `desktop` and `mobile` URLs for all 4 zones (`storage`, `shelving`, `prescription_counter`, `counseling_booth`).
     - `<PharmacyZoneBackdrop />` renders `<picture>` with `<source media="(max-width: 768px)" srcSet="...zone-...-mobile.webp" />` and fallback `<img>` for every zone.
   - Run all 6 regression suites (`node scripts/testPhase1.js` through `testPhase46.js`) — all must pass with zero regressions.
3. **Handoff Log:**
   - Append a `## Phase 4.7 Execution Log` section at the bottom of `docs/thesis-plan/CURRENT_TASK.md` detailing files modified, exact verification results, and a brief `320px / 375px / 768px` mobile browser checklist.

## Phase 4.7 Execution Log

Implemented on `feat/thesis-final-product`. Existing workspace changes and all supplied assets were preserved. No gameplay, progression, quest, guide logic, dependencies, or Phase 5 code was changed.

### Files modified

- `src/config/zoneAssets.js`: added `ZONE_MOBILE_BACKDROPS` using the existing eager WebP/PNG/JPG resolver and `getZoneBackdropAssets(zoneKey)` returning desktop/mobile URLs. Existing desktop registry and `getZoneBackdropAsset` remain intact.
- `src/components/PharmacyMap/PharmacyZoneBackdrop.jsx`: native `<picture>` with a mobile `<source media="(max-width: 768px)">`, desktop/mobile fallback `<img>`, decorative accessibility attributes, and locked-room styling. The inline SVG fallback remains untouched when neither image exists.
- `src/components/PharmacyMap/PharmacyMap.css`: full-canvas clipped picture positioning, full-height mobile portrait rendering with cover/center-top, 175px top padding and safe-area bottom spacing, NPC placement at 96px without vertical centering, contrast label pills with blur, and bounded dashed connectors. Existing Learn spacing already provides navigation clearance, so `Learn.css` needed no changes.
- `scripts/testPhase2.js`: checks both asset URLs for all four zones, legacy desktop helper compatibility, responsive picture/source/img rendering in locked and unlocked states, and unknown-zone SVG fallback. Existing map/progression regression assertions remain intact.
- `docs/thesis-plan/CURRENT_TASK.md`: this execution log.

### Verification results

- `npx eslint src scripts/testPhase1.js scripts/testPhase2.js scripts/testPhase3.js scripts/testPhase4.js scripts/testPhase45.js scripts/testPhase46.js`: exit 0, **0 errors and 0 warnings**.
- `node scripts/testPhase1.js`: exit 0; demo persistence and mocked cloud regression assertions passed.
- `node scripts/testPhase2.js`: exit 0; all four zone component-render checks plus new responsive asset/picture/SVG-fallback assertions passed.
- `node scripts/testPhase3.js`: exit 0; NPC pools, rendering, randomization, rewards, replay, and mastery checks passed.
- `node scripts/testPhase4.js`: exit 0; search, cosmetics, cloud failure/concurrency, analytics, reset, and Profile matrix checks passed.
- `node scripts/testPhase45.js`: exit 0; dialogue, selectors, responsive fallback, narrative isolation/mastery, persistence/reset, cloud compatibility, and migration checks passed.
- `node scripts/testPhase46.js`: exit 0; contextual guide persistence/compatibility, hub/mode selectors, rendering, pause guards, animations, and migration checks passed.
- `npm run build`: exit 0, 2,009 modules transformed, zero build errors. The existing Vite advisory for chunks larger than 500 kB remains (main JS approximately 2,412.16 kB / 342.74 kB gzip).
- Build output includes all four supplied portrait assets and all four desktop rooms:
  - `zone-storage-mobile-DsDr1kjM.webp` — 40.68 kB
  - `zone-shelving-mobile-C7DpDSg9.webp` — 50.04 kB
  - `zone-prescription-counter-mobile-DsH-sZ3K.webp` — 23.52 kB
  - `zone-counseling-booth-mobile-BpGwmR-U.webp` — 32.23 kB

### Mobile browser checklist (pending visual verification)

- [ ] At **320px, 375px, and 768px**, visit all four zones; confirm the portrait backdrop fills the canvas, top furniture remains visible, and the center corridor supports the staggered stages.
- [ ] At each width, confirm no horizontal scrolling, connectors stay inside the canvas, labels wrap legibly, and NPC pins at 96px remain separate from Stage 1. Check both locked previews and completed/Platinum labels.
- [ ] Scroll through the final mastery stage and footer: confirm usable bottom spacing above MobileNav, including a device with a bottom safe-area inset; check focus rings and node shadows are visible.
- [ ] Replay onboarding on mobile: confirm the zone-selector and Stage 1 spotlight targets remain clickable, the VN box stays opposite the target, and NPC/stage controls remain clear of Pilly and MobileNav. Check optional Briefing replay too.
- [ ] Resize between 768px and 769px (and rotate a phone): confirm native picture selection swaps portrait/desktop images, desktop room layout remains intact, and locked-room opacity is consistent.

Automated checks verify rendering and asset bundling; live browser geometry, hit testing, and visual overlap checks above have not been performed.
