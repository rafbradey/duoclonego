# LASA-Quest — Visual Asset Audit & Generation Manifest

**Branch:** `feat/thesis-final-product`  
**Scope:** Complete visual asset audit across Phases 1–4 + Adviser Revision (Phase 4.5).

---

## 1. Global Art Direction & UI Color Palette

All new illustrations should share a **unified, cozy, hand-drawn educational game aesthetic** inspired by the warm ink-lineart and soft pastel/teal storybook feel of the legacy placeholders — while **completely replacing the temporary blue apothecary whale (`mascot_main.png` / `mascot_fill.png`)** with our final **Pilly** pharmacy mascot.

### Style Pillars
- **Linework:** Soft, clean warm-charcoal ink outlines (`#1e293b` / `#2c3a47`), slightly rounded strokes, crisp silhouette readability at small UI sizes (`44px`–`120px`).
- **Shading:** Warm cel-shaded / light gouache-watercolor fills with soft highlights; no harsh photorealism, no noisy textures, no text embedded inside character art.
- **Background Compatibility:** The default UI uses a deep navy dark theme (`#0f172a` page, `#18243c` cards). Transparent character/icon PNGs **must** have clean anti-aliased edges with zero white fringe halos so they sit cleanly on both dark navy and light collectible site themes.

### Core UI Palette Tokens (`src/index.css`)
| Role | Hex | Usage |
|---|---|---|
| Deep Navy Canvas | `#0f172a` | Main page background |
| Slate Card Surface | `#18243c` | Cards, HUD panels, VN dialogue box |
| Apothecary Mint Teal (Primary) | `#2bb696` | Primary buttons, Pilly accents, active highlights |
| Sage / Pharmacy Green | `#2dab69` / `#4a7c59` | Storage zone, cozy clinical coats/cloaks |
| Oceanic Slate Blue (Secondary) | `#4f8ebc` | Shelving zone, secondary accents |
| Warm Gold (Accent / Stars) | `#f0b429` | Gold stars, quest highlights, Pilly nameplate trim |
| Platinum Cyan | `#00f0ff` | 4-Star Platinum mastery tier |
| Clinical Alert Red / Amber | `#ea2b2b` / `#f59e0b` | Hearts, warning expressions, safety checkpoints |
| Warm Cream / Lab White | `#f8fafc` / `#f4f1e8` | Lab coats, pill capsule highlights, paper forms |

---

## 2. Current Codebase Visual Audit Summary

| Asset Group | Current Implementation | Status | Drop-In Mechanism |
|---|---|---|---|
| **Energy / Lightning Icon** | Moved from `src/assets/mascot/mascot_energy.png` → `src/assets/ui/icon-energy.png` (`194×307`) | **Fixed** (decoupled from Pilly) | Imported directly in `Practice.jsx` & `Quests.jsx` |
| **Pilly Mascot & VN Expressions** | `src/assets/pilly/pilly-{neutral,happy,thinking,warning,silhouette}.png` (`512×512` RGBA, zero-halo transparent PNGs) | **Generated & Live** | Auto-loaded via `src/config/pillyAssets.js` |
| **4 Pharmacy Zone Backdrops (Desktop + Mobile)** | Desktop (`1800×1040` WebP): `zone-{storage,shelving,prescription-counter,counseling-booth}.webp`; Mobile (`900×1600` 9:16 WebP): `zone-*-mobile.webp` | **Generated & Ready** | Auto-loaded via `src/config/zoneAssets.js` (`<picture>` switching in Phase 4.7; SVG fallback retained) |
| **4 Contextual NPC Portraits** | `src/assets/npcs/npc-pharmacy-assistant.png` (`512×512` RGBA) **Live**; `npc-nurse.png`, `npc-fellow-pharmacist.png`, `npc-patient.png` pending image-quota reset | **1/4 Live · 3 Pending Quota Reset** | Auto-loaded via `src/config/npcAssets.js` (`<UserRound />` fallback until dropped in) |
| **5 Unlockable Shop Avatars** | `UserAvatar.jsx` renders inline SVG medallions (`default_male` & `default_female` use existing PNGs) | **SVG Stub — Optional Upgrade (Priority 4)** | Optional upgrade in `src/assets/avatars/` + optimize `default_avatar_male.png` (`1.75 MB` → `<150 KB`) |
| **HUD Items (`heart`, `diamond`, `fire_streak`, `coin`)** | `src/assets/items/*.png` (`~240×240` RGBA) | **Working** | Keep as-is; optional style pass later |
| **Profile Badges & Emblems** | `badgeService.js` + `UserAvatar.jsx` use crisp Lucide icons inside styled tier discs | **Working** | Clean vector rendering; no broken paths |

---

## 3. Priority 1 — Final Pilly Mascot Expression Set *(Replaces Temporary Whale)*

> **Important:** The old blue apothecary whale (`src/assets/mascot/mascot_main.png` and `mascot_fill.png`) is a temporary placeholder and is being **completely replaced** by **Pilly**.  
> **Drop-in Wiring:** `src/config/pillyAssets.js` already watches `src/assets/pilly/*.png` via Vite `import.meta.glob`. Dropping these 5 PNGs into `src/assets/pilly/` immediately updates `<PillyDialogueBox />`, `<OnboardingTour />`, `<Mascot />` (Home, Login, Practice, Quests, LessonCompletion, Sidebar, Mobile Header, NotFound), and all tests.

### Character Bible — "Pilly" (LASA-Quest Pharmacy Mentor)
- **Design Concept:** A friendly, approachable chibi capsule/pill-inspired pharmacy mentor character wearing a miniature crisp white-and-sage-green apothecary lab coat (or sage-green clinical collar/capelet) with a tiny gold Rx/mortar pin and a small teal mint accent band. Expressive dark storybook eyes, soft rosy cheeks, warm friendly posture, and consistent proportions across all 5 files so VN expression swaps feel seamless.

| # | Exact Target File Path | Used By (`pillyAssets.js` Keys) | Dimensions & Aspect Ratio | Transparency | Art Direction & Prompt Notes |
|---|---|---|---|---|---|
| 1 | `src/assets/pilly/pilly-neutral.png` | `default`, `neutral`, `normal`, `main` | `512×512` (1:1 bust/full chibi portrait, centered with ~10% margin) | **Transparent PNG** (RGBA, zero fringe) | **Neutral / Friendly Mentor Pose:** Pilly smiling warmly, facing slightly 3/4 toward the viewer, holding a small clinical clipboard or neatly resting hands at sides. Cozy hand-drawn charcoal ink lineart, pastel teal (`#2bb696`) and sage-green (`#4a7c59`) apothecary coat accents, warm cream capsule body, soft rosy cheeks. Clean transparent background. |
| 2 | `src/assets/pilly/pilly-happy.png` | `happy`, `excited`, `proud`, `maracas`, `party` | `512×512` (1:1) | **Transparent PNG** | **Happy / Celebratory Pose:** Pilly beaming with joyful sparkling eyes and both arms raised in encouragement (small floating gold sparkles `#f0b429` or mint stars around shoulders). Used on Lesson Completion, Quests header, Home hero, and celebratory VN beats (`excited` / `proud`). Exact same character proportions, coat, and ink style as `pilly-neutral.png`. |
| 3 | `src/assets/pilly/pilly-thinking.png` | `thinking`, `guide`, `grad`, `doctor` | `512×512` (1:1) | **Transparent PNG** | **Thinking / Guiding Mentor Pose:** Pilly tilting head thoughtfully with one hand holding a small magnifying glass or pointing upward with an attentive clinical expression, inspecting a tiny stylized medication label. Used for Zone Briefings (`guide`) and onboarding instruction steps. Exact same character model and cozy pastel teal/sage palette. |
| 4 | `src/assets/pilly/pilly-warning.png` | `warning`, `alert` | `512×512` (1:1) | **Transparent PNG** | **Warning / Safety Alert Pose:** Pilly looking focused and gently concerned, holding up one hand in a "pause and double-check" gesture with a small warm amber/coral caution spark (`#f59e0b` / `#ea2b2b`) beside their head (friendly clinical vigilance, not scary). Used when warning interns about 24/24 Platinum gates or high-alert LASA look-alikes (`alert`). Same character model & ink style. |
| 5 | `src/assets/pilly/pilly-silhouette.png` | `silhouette`, `fill`, `shadow` | `512×512` (1:1) | **Transparent PNG** | **Compact Logo Emblem / Monochrome Mark:** Clean simplified flat-teal (`#2bb696`) and deep-slate (`#18243c`) badge version of Pilly's head/capsule silhouette designed to stay crisp and readable at `26px`–`54px` inside the Sidebar logo, Navbar, Mobile Header, and `NotFound` sleepy state. |

---

## 4. Priority 2 — 4 Pharmacy Zone 2D Map Backdrops *(Upgrades SVG Floor Plans)*

Currently rendered via clean inline SVG in `src/components/PharmacyMap/PharmacyZoneBackdrop.jsx` (`viewBox="0 0 900 520"`). Replacing or layering these with atmospheric illustrated backdrops will elevate the 2D learning map while keeping level nodes (`left: 13%–87%`, `top: 24%–78%`) highly legible.

> **Readability Rule:** Keep the center path area moderately calm, slightly desaturated/low-contrast (`dark-slate` ambient lighting), with richer pharmacy props framing the top, corners, and edges so level circles, star pills, and NPC pins pop cleanly.

| # | Exact Target File Path | Zone / Unit | Dimensions & Aspect Ratio | Transparency | Art Direction & Prompt Notes |
|---|---|---|---|---|---|
| 6 | `src/assets/zones/zone-storage.png` | Unit 1 — **Storage** (`storage`) | `1800×1040` (approx. 16:9 / exact `900:520` map ratio) | **Opaque PNG/WebP** | Cozy top-down / angled 2D illustrated **pharmacy stockroom & storage bay**. Wooden/steel inventory shelves along upper edges, glass-front cold-chain refrigerator in upper right, sealed medication crates near bottom corners, subtle tiled floor grid in muted deep slate-teal (`#142436` / `#1d3549`) with soft sage-green (`#2dab69`) accent lighting. Hand-drawn ink lineart matching Pilly; open low-contrast center floor for 6 stage nodes. |
| 7 | `src/assets/zones/zone-shelving.png` | Unit 2 — **Shelving** (`shelving`) | `1800×1040` (`900:520` ratio) | **Opaque PNG/WebP** | Cozy 2D illustrated **organized pharmacy shelving aisles**. Neat rows of labeled medication bins separated by color-coded divider tabs along top and sides, step stool and shelf-audit cart near edges, cool oceanic-blue (`#488bd6` / `#182b44`) lighting accents. Soft hand-drawn ink outlines, calm center walkway for interactive nodes. No readable gibberish text. |
| 8 | `src/assets/zones/zone-prescription-counter.png` | Unit 3 — **Prescription Counter** (`prescription_counter`) | `1800×1040` (`900:520` ratio) | **Opaque PNG/WebP** | Cozy 2D illustrated **pharmacy dispensing & verification counter**. Long upper dispensing counter with intake window, glowing teal verification computer monitor, label printer, pill counting tray and ceramic mortar & pestle at lower right. Warm amber-oak (`#ba8451`) and deep navy (`#162238`) atmospheric palette, clean uncluttered center for stage nodes. |
| 9 | `src/assets/zones/zone-counseling-booth.png` | Unit 4 — **Counseling Booth** (`counseling_booth`) | `1800×1040` (`900:520` ratio) | **Opaque PNG/WebP** | Cozy 2D illustrated **private pharmacy patient consultation booth**. Rounded privacy partitions framing the top, consultation desk with patient chairs, framed medication safety poster on wall, potted clinic plant in lower left corner. Calming soft lavender-slate (`#9b79d5`) and mint-teal (`#2bb696`) lighting on dark navy floor; clear center floor for nodes. |

---

## 5. Priority 3 — 4 Contextual NPC Category Portraits *(Replaces Generic `UserRound` Icon)*

Currently `PharmacyMap.jsx` (map pins) and `NpcEncounterModal.jsx` (encounter header) render a generic Lucide `<UserRound />` icon for all 4 NPCs. Dedicated bust portraits will make each clinical encounter immediately recognizable.

| # | Exact Target File Path | NPC ID & Zone | Dimensions & Aspect Ratio | Transparency | Art Direction & Prompt Notes |
|---|---|---|---|---|---|
| 10 | `src/assets/npcs/npc-pharmacy-assistant.png` | `npc_storage_assistant` — **Alex (Pharmacy Assistant)** · Zone 1 Storage | `512×512` (1:1 bust portrait) | **Transparent PNG** | Friendly young pharmacy assistant wearing a sage-green scrubs top (`#2dab69`) and lanyard badge, holding a small stockroom clipboard/inventory scanner, approachable expression. Cozy hand-drawn ink lineart and soft pastel shading matching Pilly's art style. |
| 11 | `src/assets/npcs/npc-nurse.png` | `npc_shelving_nurse` — **Sam (Nurse)** · Zone 2 Shelving | `512×512` (1:1 bust portrait) | **Transparent PNG** | Attentive clinical nurse wearing oceanic-blue scrubs (`#488bd6`) with a stethoscope draped around the neck and holding a medication order chart, earnest helpful expression. Same cozy hand-drawn storybook lineart & pastel palette. |
| 12 | `src/assets/npcs/npc-fellow-pharmacist.png` | `npc_counter_pharmacist` — **Jordan (Fellow Pharmacist)** · Zone 3 Prescription Counter | `512×512` (1:1 bust portrait) | **Transparent PNG** | Confident fellow pharmacist in a crisp white lab coat with warm-gold/teal pocket emblem (`#ba8451` / `#2bb696`) and glasses, holding a prescription verification tablet, focused mentoring smile. Same hand-drawn storybook ink style. |
| 13 | `src/assets/npcs/npc-patient.png` | `npc_booth_patient` — **Taylor (Patient)** · Zone 4 Counseling Booth | `512×512` (1:1 bust portrait) | **Transparent PNG** | Friendly everyday outpatient wearing a cozy casual pastel-lavender cardigan/sweater (`#9b79d5`), holding a small paper pharmacy prescription bag with a polite, curious expression. Same hand-drawn storybook ink style. |

---

## 6. Priority 4 — Shop Avatars & Existing Asset Optimization *(Optional Polish)*

Currently `src/components/UserAvatar/UserAvatar.jsx` renders 2 real PNGs (`default_avatar_male.png`, `default_avatar_female.png`) and 5 clean inline SVG medallions.

| # | Exact Target File Path | Item ID / Role | Dimensions & Aspect Ratio | Transparency | Art Direction & Prompt Notes |
|---|---|---|---|---|---|
| 14 | `src/assets/avatars/default_avatar_male.png` | `default_male` *(Existing — Optimize Size)* | Resize `1570×1544` (`1.75 MB`) → `512×512` (`<150 KB`) | **Transparent PNG** | Keep existing illustration (or refresh to match Pilly's cozy ink style); downscaling eliminates the largest single image in `dist/assets/`. |
| 15 | `src/assets/avatars/default_avatar_female.png` | `default_female` *(Existing — Optimize Size)* | Resize `785×772` → `512×512` | **Transparent PNG** | Keep existing illustration (or refresh to match Pilly's cozy ink style). |
| 16 | `src/assets/avatars/avatar-rx-coat.png` | `avatar_rx_coat` — **Lab Coat Scholar** (`150 💎`) | `512×512` (1:1 circular bust) | **Transparent PNG** | Chibi pharmacy student bust in crisp white lab coat with sage-green `#2dab69` collar trim and lapel Rx pin, soft mint circular aura. |
| 17 | `src/assets/avatars/avatar-mortar.png` | `avatar_mortar` — **Compounding Specialist** (`250 💎`) | `512×512` (1:1 circular bust) | **Transparent PNG** | Chibi pharmacist bust holding a classic ceramic mortar and pestle with oceanic-blue `#488bd6` apothecary accents. |
| 18 | `src/assets/avatars/avatar-stethoscope.png` | `avatar_stethoscope` — **Ward Clinician** (`300 💎`) | `512×512` (1:1 circular bust) | **Transparent PNG** | Chibi clinical trainee bust with teal `#268c9b` scrubs and polished stethoscope, confident smile. |
| 19 | `src/assets/avatars/avatar-shield.png` | `avatar_shield` — **Safety Sentinel** (`450 💎`) | `512×512` (1:1 circular bust) | **Transparent PNG** | Chibi medication-safety guardian bust wearing a royal-violet `#9471d1` clinical capelet with a glowing check-shield crest. |
| 20 | `src/assets/avatars/avatar-platinum-rx.png` | `avatar_platinum_rx` — **Platinum Apothecary** (`650 💎`) | `512×512` (1:1 circular bust) | **Transparent PNG** | Legendary chibi apothecary bust in luminous Platinum-cyan `#00a9bb` / `#00f0ff` trimmed coat with a delicate golden-cyan crown emblem. |

---

## 7. UI Icons & Remaining Emoji Fallback Audit

| File / Location | Current State | Action Needed |
|---|---|---|
| `src/assets/ui/icon-energy.png` | Renamed from `mascot_energy.png` (`194×307` teal lightning bolt). Used in `Practice.jsx` & `Quests.jsx`. | **Done** — no longer confused with Pilly. Optional square `256×256` crop later for tighter alignment. |
| `src/assets/items/heart.png`, `diamond.png`, `fire_streak.png`, `coin.png` | Working `~240×240` transparent PNGs. | Keep as-is. |
| Inline Unicode emojis (`💎`, `🏆`, `🎨`) in `LessonCompletion.jsx`, `NpcEncounterModal.jsx`, `AppLayout.jsx`, `Profile.jsx`, `Shop.jsx`, `shopService.js` | Used purely inside short text strings/toasts (not broken image paths). | Optional polish later; zero broken renders. |

---

## 8. Integration Handoff Checklist (When Generated PNGs Are Ready)
1. **Pilly Set (Priority 1):** Drop the 5 PNGs directly into `src/assets/pilly/` using the exact filenames in Section 3 → `src/config/pillyAssets.js` automatically switches all `<PillyDialogueBox />` and `<Mascot />` renders from `mascot_main.png` to the new Pilly art with **zero code edits**. Once verified, delete legacy `src/assets/mascot/mascot_main.png` and `src/assets/mascot/mascot_fill.png` (and update the fallback imports in `pillyAssets.js`).
2. **Zone Backdrops & NPC Portraits (Priorities 2–3):** Drop into `src/assets/zones/` and `src/assets/npcs/`, then wire via small asset config maps (`zoneAssets.js` / `npcAssets.js`) with graceful fallback to the existing SVG backdrops and `UserRound` icons.
