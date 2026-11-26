# LASA-Quest — Interactive Navigation Design Prototypes Report (Options A, B, and C)

**Document Title**: `LASA_QUEST_NAVIGATION_PROTOTYPE_REPORT.md`  
**Prototype Directory**: [`prototypes/navigation/`](file:///d:/3/duoclonego/prototypes/navigation/index.html)  
**Target Evaluation Phase**: Phase 4 — World Structure, Unit Maps & Central Hub Navigation  
**Application Safety Confirmation**: **100% Isolated.** No existing LASA-Quest application source files (`src/`), routes, styles, curriculum JSONs, or dependencies were modified.

---

## 1. Executive Summary & Purpose

Before committing to a final world-map and navigation architecture for the redesigned **LASA-Quest**, we built three complete, interactive frontend prototypes inside an isolated sandbox directory ([`prototypes/navigation/index.html`](file:///d:/3/duoclonego/prototypes/navigation/index.html)).

All three prototypes share the exact same **visual design system**, **canonical 4-unit / 24-level ISMP curriculum data** (sourced from [`src/data/levels/index.js`](file:///d:/3/duoclonego/src/data/levels/index.js)), **organic 6-node winding game boards**, **environmental clinical landmarks**, **Companion-Mentor mascot interactions**, **persistent player HUD**, and **supporting navigation** (`Practice Hub`, `Quests`, `Shop`, `Profile`).

This ensures a fair, side-by-side UX comparison where the **only variable** is how the learner navigates between the four separate Unit Maps and the connected Medical Center world.

---

## 2. Isolated Prototype Architecture & How to Run It

### File Structure
All prototype files live strictly inside [`d:/3/duoclonego/prototypes/navigation/`](file:///d:/3/duoclonego/prototypes/navigation/index.html):

* [`prototypes/navigation/index.html`](file:///d:/3/duoclonego/prototypes/navigation/index.html) — Self-contained HTML5 entry point for the Comparison Hub and all three interactive prototypes.
* [`prototypes/navigation/styles.css`](file:///d:/3/duoclonego/prototypes/navigation/styles.css) — Shared visual design system using LASA-Quest's official *Apothecary Whale & Mint* color tokens, unit accent colors (`#2dab69`, `#3b82f6`, `#a855f7`, `#ec4899`), 3D pushable Duolingo-style bevel buttons, winding level paths, and responsive desktop/mobile layouts.
* [`prototypes/navigation/data.js`](file:///d:/3/duoclonego/prototypes/navigation/data.js) — Canonical curriculum metadata for Units 1–4, all 24 real level titles, learning objectives, XP bounties, Tall Man medication pairs, clinical landmarks, and side-by-side comparison matrix data.
* [`prototypes/navigation/app.js`](file:///d:/3/duoclonego/prototypes/navigation/app.js) — Interactive state controller powering Option A, Option B, Option C, the Comparison Hub, Mascot Companion-Mentor conversations, level scenario previews, the Unit Mastery Capstone wing-unlock transition, and the Mobile Portrait simulator frame.

### Two Ways to Open & Experience the Prototypes
1. **Direct Browser Open (Zero Server Needed)**:
   * Double-click or open [`d:/3/duoclonego/prototypes/navigation/index.html`](file:///d:/3/duoclonego/prototypes/navigation/index.html) directly in Chrome, Edge, or any modern browser.
2. **Via Vite Dev Server**:
   * If `npm run dev` is running, visit `http://localhost:5173/prototypes/navigation/index.html`.

---

## 3. What Each Interactive Prototype Demonstrates

### Comparison Hub (`⚖️ Comparison Hub` Tab)
* Displays side-by-side launch cards for **Prototype A**, **Prototype B**, and **Prototype C** with visual flow diagrams.
* Includes the comprehensive **10-Point Side-by-Side Architecture Comparison Matrix**.
* The top **Prototype Sandbox Bar** remains pinned at the top of the screen at all times so you can switch between Options A, B, and C, toggle the **Mobile Portrait View (`394×820`)**, trigger **`🏆 Simulate Mastery Win`**, or click **`↺ Reset State`**.

---

### Prototype A — Top Unit Map Switcher / Chapter Carousel (`🅰️ Option A`)
* **Core Concept**: Fast, focused chapter switching inside the active Unit Map without a separate macro campus screen.
* **How to Test Its Interactions**:
  1. Click **`Launch Prototype A`** (or the top `🅰️ Option A: Unit Switcher` tab).
  2. Observe that `Learn` opens **immediately** on your active 6-node Unit Map (**Unit 2: High-Alert & Oncology/Critical Care Pairs** in the *Oncology Cleanroom & Resuscitation Bay*).
  3. Use the top **Unit Switcher Bar** (`◀ Prev Unit`, unit number dots `1 | 2 | 3 | 4`, `Next Unit ▶`) to cycle between all four Unit Maps and watch the clinical theme, color palette, landmarks, and Tall Man drug pairs update dynamically.
  4. Click **`🗺️ View All 4 Regions`** in the unit header to open the 4-Region selection modal drawer, and select any unit to jump straight to its 6-node map.
  5. Click any of the **6 level nodes** (or the **Unit Mastery Capstone** node) to inspect its story scenario briefing and simulate completing the level.

---

### Prototype B — Dedicated Medical Center World Hub (`🅱️ Option B`)
* **Core Concept**: World-first navigation where every visit to `Learn` starts at an illustrated **4-Wing Medical Center Campus Map**.
* **How to Test Its Interactions**:
  1. Click **`Launch Prototype B`** (or the top `🅱️ Option B: Campus World Hub` tab).
  2. Observe that `Learn` lands first on the **LASA-Quest Medical Center Campus** showing all four connected clinical departments:
     * **Wing 1: Community Dispensary** (`#2dab69` Emerald Green — *Completed*)
     * **Wing 2: Oncology & Critical Care** (`#3b82f6` Clinical Blue — *Current Rotation, 4/6 Levels*)
     * **Wing 3: Inpatient & ICU Ward** (`#a855f7` Royal Purple — *Locked*)
     * **Wing 4: Specialty & Cold-Chain Clinic** (`#ec4899` Vibrant Pink — *Locked*)
  3. Click any wing building card to enter its corresponding 6-node Unit Map.
  4. Inside the Unit Map, click **`🏥 ⬅ Back to Medical Center Campus`** in the unit header to return to the Campus Overview and switch to another wing.

---

### Prototype C — Dual-Mode Map (`🅲 Option C`)
* **Core Concept**: Combines **0-click daily lesson access** (landing directly on the active 6-node Unit Map) with a prominent 1-tap **`🏥 View Medical Center Campus (4 Wings)`** zoom toggle and a cinematic **Unit Mastery Capstone wing-unlock transition**.
* **How to Test Its Interactions**:
  1. Click **`Launch Prototype C`** (or the top `🅲 Option C: Dual-Mode Map` tab).
  2. Observe that `Learn` lands **directly on your active Unit Map** (Unit 2) so your next lesson (`Level 5: Critical Care Consolidation & Read-Back`) is one tap away.
  3. Click **`🏥 View Medical Center Campus (4 Wings)`** in the unit header to zoom out to the connected 4-Wing Campus Overview, then click **`⬅ Return to Focused Unit Map`** (or click any wing card) to zoom back in.
  4. **Test the Unit Mastery Capstone Transition**:
     * Click the 6th node (**`MASTERY: Unit 2 Mastery Challenge`**) and click **`🏆 Complete Mastery Capstone & Unlock Next Wing!`** (or click **`🏆 Simulate Mastery Win`** in the top sandbox bar).
     * Experience the **Unit Mastery Celebration Modal** with the cheering Companion-Mentor Mascot (`+25 XP`, `+65 💎`, Wing 3 Clearance).
     * Click **`🏥 Zoom Out to Medical Center Campus & Watch Wing Unlock ➔`** to transition to the Campus Overview, where **Wing 3: Inpatient & ICU Ward** pulses with an animated unlock banner.
     * Click **`Enter Inpatient & ICU Ward ➔`** to zoom directly into the newly unlocked Unit 3 map with Level 1 active.

---

## 4. Shared Interactive Features to Test Across All Three Prototypes

1. **Organic 6-Node Game Board & Environmental Landmarks**:
   * Each Unit Map arranges its 5 normal levels + 1 Unit Mastery Capstone along an S-curve progression spine flanked by 4 clickable clinical landmarks (e.g., *Oncology Preparation Hood*, *ISO-5 Sterile Cleanroom*, *Emergency Resuscitation Bay*, *High-Alert Quarantine Vault* in Unit 2).
   * Click any **Environmental Landmark** card on the map to see how environmental stations contextualize LASA-Quest's learning activities.
2. **Adaptive Companion-Mentor Mascot**:
   * Click the **Mascot Companion** perched beside your current level node on the map, or use the right-hand **Companion-Mentor Panel** buttons (`💡 Clinical Hint`, `📋 Unit LASA Pairs`, `🎉 Encourage Me`, `💬 Open Chat`) to test both contextual and player-initiated mascot dialogues.
3. **Supporting Navigation (`Practice Hub`, `Quests`, `Shop`, `Profile`)**:
   * Use the Left Sidebar (Desktop) or Bottom Navigation Bar (Mobile) to switch between `LEARN`, `PRACTICE HUB`, `QUESTS`, `SHOP`, and `PROFILE`.
4. **Desktop vs. Mobile Portrait Responsiveness**:
   * Click **`📱 Mobile Portrait View`** in the top sandbox bar (or resize your browser window below `768px`) to test the mobile portrait layout, where the desktop sidebars automatically collapse into a thumb-friendly bottom navigation bar and the 6-node path centers cleanly without horizontal overflow.

---

## 5. Side-by-Side Comparison Summary

| Evaluation Area | Option A — Unit Map Switcher | Option B — Medical Center Hub | Option C — Dual-Mode Map |
| :--- | :--- | :--- | :--- |
| **Time to reach next lesson** | **Instant (0 extra clicks).** Opens directly onto the active Unit Map with the current node pulsing. | **2 steps (1 extra click).** Opens on the Medical Center Campus first; player clicks a wing to enter its Unit Map. | **Instant (0 extra clicks).** Opens directly onto the active Unit Map, with a 1-tap *View Medical Center Campus* zoom toggle. |
| **World-building & spatial sense** | **Moderate.** Each unit map is richly illustrated, but the 4 wings feel like separate chapters in a carousel/drawer. | **Very High.** Every session begins with a bird's-eye view of the entire 4-Wing Medical Center Campus. | **Very High.** Combines the focused regional map with the connected 4-Wing Medical Center Campus on demand and during unit transitions. |
| **Navigation simplicity** | Familiar header bar with `Prev / Next` arrows and a *View All 4 Regions* modal list. | Strict 2-tier hierarchy (`Campus Hub` $\rightarrow$ `Wing Map` $\rightarrow$ `Level`), always requiring a *Back to Campus* tap to switch wings. | Seamless bi-directional zoom toggle between the active Unit Map and the Campus Overview. |
| **Unit discovery & big picture** | Discovered by clicking `◀ Prev / Next ▶` or opening the *View All 4 Regions* drawer. | All 4 clinical wings and their unlock connections are immediately visible on the landing screen. | Visible anytime via the prominent *View Medical Center Campus* header button AND automatically spotlighted on Unit Mastery. |
| **Progression & milestone celebration** | Linear chapter advance; completing node 6 switches the carousel to the next unit map. | Completing a wing updates the wing badge on the Campus Hub when you return to it. | **Cinematic Unit Mastery Transition:** completing Node 6 zooms out to the Campus Map, animates the pathway unlocking the next wing, and guides you in. |
| **Mascot Companion-Mentor integration** | Mascot stands beside your active level node and offers unit tips & level briefings. | Mascot greets you at the Campus Plaza entrance, then accompanies you inside the selected wing. | Mascot lives beside your active node for instant hints, acts as Campus tour guide when zoomed out, and leads the wing-unlock celebration. |
| **Mobile portrait usability** | Very compact header bar; minimal vertical chrome above the 6-node winding path. | Requires tapping through the Campus screen before reaching the portrait level path on mobile. | Immediate portrait level path on launch, with a responsive 1-tap toggle to view the Campus map cleanly. |
| **Visual flexibility** | Best if units have no spatial relationship to one another. | Best if the macro campus map is more important than quick daily drills. | Supports both rapid daily micro-learning sessions and macro medical-center world exploration. |
| **Overall strengths** | Fastest minimalist switching; lowest UI complexity. | Strongest sense of entering a physical building with four distinct departments. | Zero-friction daily learning + full Medical Center world-building + dramatic Unit Mastery wing-unlock payoff. |
| **Potential weaknesses** | Weakest sense of a single connected persistent world; switching units feels like flipping pages. | The extra Campus Hub screen on every visit can create friction for frequent 3-minute micro-learning sessions. | Requires maintaining both the Unit Map view and the Campus Overview toggle state (slightly more UI state than A alone). |

---

## 6. Known Limitations & Prototype Assumptions

* **Prototype State Only**: All progression, level completions, XP/Diamond increments, and wing unlocks operate strictly in local in-memory JavaScript state and reset whenever you refresh or click `↺ Reset State`.
* **Representative Level Previews**: Clicking a level node opens a scenario briefing and interactive preview modal rather than launching the full 15-question React `LessonSession` engine, allowing rapid assessment of the navigation architecture.
* **Zero Production Impact**: Verified via `git status` that no existing application source files in `src/` or `public/` were modified.
