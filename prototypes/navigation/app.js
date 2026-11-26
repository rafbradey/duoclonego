/**
 * LASA-Quest — Interactive Navigation Design Prototypes (Options A, B, and C)
 * Interactive State & View Controller
 * Isolated prototype controller — zero connection to production database or user state.
 */

(function () {
  const DATA = window.LASA_PROTO_DATA;

  // Deep clone units so we can simulate Mastery Completion & Reset cleanly
  function cloneUnits() {
    return JSON.parse(JSON.stringify(DATA.units));
  }

  const state = {
    mode: "compare", // "compare" | "A" | "B" | "C"
    mobileFrame: false,
    activeNavTab: "learn", // "learn" | "practice" | "quests" | "shop" | "profile"
    units: cloneUnits(),
    activeUnitIndex: 1, // Default to Unit 2 (Oncology & Critical Care - current active unit)
    subView: "unit_map", // "unit_map" | "campus_hub"
    mascotMessage: "",
    mascotMood: "Companion-Mentor Ready",
    modal: null, // { type: "regions" | "level" | "mascot" | "mastery_celebration" | "landmark", payload: ... }
    newlyUnlockedWingIndex: null,
    playerStats: { ...DATA.player }
  };

  // Initialize mascot message for current unit
  state.mascotMessage = state.units[state.activeUnitIndex].mascotIntro;

  /**
   * Formats a Tall Man drug name by wrapping contiguous uppercase blocks (2+ chars) in <b>
   */
  function formatTallMan(drugName) {
    if (!drugName) return "";
    return String(drugName).replace(/([A-Z]{2,})/g, "<b>$1</b>");
  }

  /**
   * Switch between Comparison Hub, Prototype A, Prototype B, and Prototype C
   */
  window.switchPrototypeMode = function (newMode) {
    state.mode = newMode;
    state.activeNavTab = "learn";
    state.modal = null;

    if (newMode === "A") {
      // Option A opens Learn directly on the active Unit Map
      state.subView = "unit_map";
      const u = state.units[state.activeUnitIndex];
      state.mascotMessage = `[Option A] Welcome back to ${u.wingShort}! Use the top Chapter Switcher or 'View All 4 Regions' anytime.`;
    } else if (newMode === "B") {
      // Option B opens Learn on the Medical Center Campus World Hub first
      state.subView = "campus_hub";
      state.mascotMessage = "[Option B] Welcome to the LASA-Quest Medical Center Campus! Select any of the 4 clinical wings to enter its Unit Map.";
    } else if (newMode === "C") {
      // Option C opens Learn directly on the active Unit Map with 1-tap Campus Zoom toggle
      state.subView = "unit_map";
      const u = state.units[state.activeUnitIndex];
      state.mascotMessage = `[Option C] Ready for your shift in ${u.wingShort}! Tap 'View Medical Center Campus' above to zoom out, or finish the Mastery Capstone to watch the wing-unlock transition!`;
    }
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /**
   * Toggle Desktop Full vs Mobile Portrait 390x844 Simulator Frame
   */
  window.toggleMobileFrame = function () {
    state.mobileFrame = !state.mobileFrame;
    render();
  };

  /**
   * Primary Supporting Navigation (Learn, Practice, Quests, Shop, Profile)
   */
  window.selectNavTab = function (tabId) {
    state.activeNavTab = tabId;
    if (tabId === "learn") {
      if (state.mode === "B") {
        state.subView = "campus_hub";
      } else {
        state.subView = "unit_map";
      }
    }
    render();
  };

  /**
   * Select a Unit by index (0..3)
   */
  window.selectUnitIndex = function (idx, fromCampus = false) {
    if (idx < 0 || idx >= state.units.length) return;
    state.activeUnitIndex = idx;
    state.subView = "unit_map";
    state.modal = null;
    const u = state.units[idx];
    state.mascotMood = `${u.wingShort} Guide`;
    state.mascotMessage = fromCampus
      ? `Entering ${u.wingName}! ${u.mascotIntro}`
      : u.mascotIntro;
    render();
  };

  /**
   * Toggle between Unit Map and Medical Center Campus Overview (for Options B & C)
   */
  window.setSubView = function (viewName) {
    state.subView = viewName;
    if (viewName === "campus_hub") {
      state.mascotMood = "Medical Center Tour Guide";
      state.mascotMessage = "Here is the complete 4-Wing Medical Center Campus! Connected pathways show how your medication-safety clearance expands across departments.";
    } else {
      const u = state.units[state.activeUnitIndex];
      state.mascotMood = `${u.wingShort} Mentor`;
      state.mascotMessage = u.mascotIntro;
    }
    render();
  };

  /**
   * Open 'View All 4 Regions' drawer/modal (Option A)
   */
  window.openAllRegionsModal = function () {
    state.modal = { type: "regions" };
    render();
  };

  /**
   * Close any active modal
   */
  window.closeProtoModal = function () {
    state.modal = null;
    render();
  };

  /**
   * Interact with a Level Node (1..5 or M)
   */
  window.openLevelNode = function (unitIdx, levelId) {
    const unit = state.units[unitIdx];
    const level = unit.levels.find((l) => l.id === levelId);
    if (!level) return;

    state.modal = {
      type: "level",
      payload: { unitIdx, unit, level }
    };
    render();
  };

  /**
   * Interact with an Environmental Landmark on the Unit Map
   */
  window.inspectLandmark = function (unitIdx, landmarkId) {
    const unit = state.units[unitIdx];
    const lm = unit.landmarks.find((l) => l.id === landmarkId);
    if (!lm) return;

    state.mascotMood = `Inspecting ${lm.name}`;
    state.mascotMessage = `${lm.icon} ${lm.name}: ${lm.desc}. In gameplay, tapping this station launches hands-on LASA sorting and label verification!`;
    state.modal = {
      type: "landmark",
      payload: { unit, lm }
    };
    render();
  };

  /**
   * Player-Initiated Mascot Companion-Mentor Interaction
   */
  window.triggerMascotAction = function (actionType) {
    const u = state.units[state.activeUnitIndex];
    if (actionType === "hint") {
      const hints = u.mascotHints || [];
      const randomHint = hints[Math.floor(Math.random() * hints.length)] || u.mascotIntro;
      state.mascotMood = "Clinical Safety Hint 💡";
      state.mascotMessage = randomHint;
    } else if (actionType === "pairs") {
      const pairList = u.lasaPairs.slice(0, 3).map((p) => `${p.primary} vs ${p.counterpart}`).join(" • ");
      state.mascotMood = "ISMP Target Pairs 📋";
      state.mascotMessage = `Key confusable pairs in ${u.wingShort}: ${pairList}. Pay special attention to the capitalized Tall Man letters!`;
    } else if (actionType === "cheer") {
      state.mascotMood = "Cheering You On! 🎉";
      state.mascotMessage = `You're doing fantastic, ${state.playerStats.name}! Every look-alike stem you master prevents a real-world medication error.`;
    } else if (actionType === "modal") {
      state.modal = {
        type: "mascot",
        payload: { unit: u }
      };
    }
    render();
  };

  /**
   * Complete a regular level inside the prototype preview
   */
  window.simulateCompleteLevel = function (unitIdx, levelId) {
    const unit = state.units[unitIdx];
    const lvlIdx = unit.levels.findIndex((l) => l.id === levelId);
    if (lvlIdx === -1) return;

    const lvl = unit.levels[lvlIdx];
    if (lvl.isMasteryLevel) {
      window.simulateUnitMasteryTransition(unitIdx);
      return;
    }

    lvl.state = "completed";
    lvl.stars = 4;
    state.playerStats.xp += lvl.xp;
    state.playerStats.diamonds += 30;

    // Unlock next level in unit if locked/available
    if (lvlIdx + 1 < unit.levels.length) {
      const nextLvl = unit.levels[lvlIdx + 1];
      if (nextLvl.state === "locked" || nextLvl.state === "available") {
        nextLvl.state = nextLvl.isMasteryLevel ? "available" : "current";
      }
    }

    const doneCount = unit.levels.filter((l) => l.state === "completed").length;
    unit.progressPercent = Math.round((doneCount / unit.levels.length) * 100);
    unit.progressText = `${doneCount} / 6 Levels Completed`;

    state.modal = null;
    state.mascotMood = "Level Cleared! 🌟";
    state.mascotMessage = `Awesome job completing "${lvl.title}"! You earned +${lvl.xp} XP and +30 💎. Ready for the next station?`;
    render();
  };

  /**
   * Special Feature (Highlighted in Option C, available to test anytime):
   * Simulate completing a Unit Mastery Capstone -> Celebration -> Campus Zoom-Out -> Next Wing Unlock!
   */
  window.simulateUnitMasteryTransition = function (targetUnitIdx) {
    if (state.mode === "compare") {
      state.mode = "C";
    }
    const uIdx = typeof targetUnitIdx === "number" ? targetUnitIdx : 1; // Default Unit 2 Mastery -> unlocks Unit 3
    const currentUnit = state.units[uIdx];
    const nextUnitIdx = Math.min(uIdx + 1, state.units.length - 1);
    const nextUnit = state.units[nextUnitIdx];

    // Mark all levels in currentUnit as completed
    currentUnit.levels.forEach((l) => {
      l.state = "completed";
      if (l.stars === 0) l.stars = 4;
    });
    currentUnit.status = "completed";
    currentUnit.progressPercent = 100;
    currentUnit.progressText = "6 / 6 Levels Mastered";

    // Unlock next unit
    if (nextUnit && nextUnit.id !== currentUnit.id) {
      nextUnit.status = "active";
      nextUnit.progressPercent = 16;
      nextUnit.progressText = "Unlocked! • Level 1 Ready";
      nextUnit.levels.forEach((l, idx) => {
        if (idx === 0) l.state = "current";
        else if (idx === 5) l.state = "available";
      });
      state.newlyUnlockedWingIndex = nextUnitIdx;
    }

    state.playerStats.xp += 25;
    state.playerStats.diamonds += 65;
    state.activeNavTab = "learn";

    state.modal = {
      type: "mastery_celebration",
      payload: {
        completedUnit: currentUnit,
        unlockedUnit: nextUnit,
        unlockedUnitIdx: nextUnitIdx
      }
    };

    state.mascotMood = "Unit Mastery Achieved! 🏆";
    state.mascotMessage = `Incredible clinical vigilance! You mastered ${currentUnit.wingShort} and unlocked ${nextUnit.wingName}!`;
    render();
  };

  /**
   * Step 2 of Unit Mastery Transition: Zoom Out to Medical Center Campus & Spotlight Newly Unlocked Wing
   */
  window.zoomToCampusUnlockTransition = function (unlockedUnitIdx) {
    state.modal = null;
    state.subView = "campus_hub";
    state.newlyUnlockedWingIndex = unlockedUnitIdx;
    const nextUnit = state.units[unlockedUnitIdx];
    state.mascotMood = "New Clinical Wing Unlocked! 🔓";
    state.mascotMessage = `Look at the Campus Map! The pathway to ${nextUnit.wingName} is now open and glowing. Tap the wing card to begin your first shift there!`;
    render();
  };

  /**
   * Reset prototype sample progression back to initial state
   */
  window.resetPrototypeState = function () {
    state.units = cloneUnits();
    state.activeUnitIndex = 1;
    state.newlyUnlockedWingIndex = null;
    state.playerStats = { ...DATA.player };
    state.modal = null;
    if (state.mode === "B") {
      state.subView = "campus_hub";
    } else {
      state.subView = "unit_map";
    }
    state.mascotMood = "State Reset 🔄";
    state.mascotMessage = "Prototype progression reset to default (Unit 1 Completed, Unit 2 Active at Level 5, Units 3–4 Locked).";
    render();
  };

  /* ==========================================================================
     RENDERING FUNCTIONS
     ========================================================================== */

  function renderEvaluatorBar() {
    return `
      <header class="proto-evaluator-bar" aria-label="Prototype Switcher and Tools">
        <div class="proto-brand-cluster">
          <a href="../index.html" class="proto-tool-btn" style="text-decoration:none; border-color:#f0b429; color:#fde047;">🏠 All Prototypes Hub</a>
          <span class="proto-badge-pill">Prototype 1</span>
          <strong style="font-size: 0.9rem;">LASA-Quest Navigation Comparison</strong>
        </div>

        <nav class="proto-mode-tabs" aria-label="Select Prototype Architecture">
          <button type="button" class="proto-mode-tab tab-compare ${state.mode === "compare" ? "active" : ""}" onclick="switchPrototypeMode('compare')">
            <span>⚖️</span><span>Comparison Hub</span>
          </button>
          <button type="button" class="proto-mode-tab ${state.mode === "A" ? "active" : ""}" onclick="switchPrototypeMode('A')">
            <span>🅰️</span><span>Option A: Unit Switcher</span>
          </button>
          <button type="button" class="proto-mode-tab ${state.mode === "B" ? "active" : ""}" onclick="switchPrototypeMode('B')">
            <span>🅱️</span><span>Option B: Campus World Hub</span>
          </button>
          <button type="button" class="proto-mode-tab ${state.mode === "C" ? "active" : ""}" onclick="switchPrototypeMode('C')">
            <span>🅲</span><span>Option C: Dual-Mode Map</span>
          </button>
        </nav>

        <div class="proto-tools-cluster">
          <button type="button" class="proto-tool-btn mastery-sim-btn" onclick="simulateUnitMasteryTransition(1)" title="Simulate beating Unit 2 Mastery Capstone">
            <span>🏆</span><span>Simulate Mastery Win</span>
          </button>
          <button type="button" class="proto-tool-btn ${state.mobileFrame ? "active-frame" : ""}" onclick="toggleMobileFrame()" title="Preview Mobile Portrait Layout">
            <span>📱</span><span>${state.mobileFrame ? "Exit Mobile Frame" : "Mobile Portrait View"}</span>
          </button>
          <button type="button" class="proto-tool-btn" onclick="resetPrototypeState()" title="Reset sample state">
            <span>↺</span><span>Reset State</span>
          </button>
        </div>
      </header>
    `;
  }

  function renderComparisonHub() {
    const rowsHtml = DATA.comparisonMatrix.map((row) => `
      <tr>
        <td>${row.area}</td>
        <td>${row.optA}</td>
        <td>${row.optB}</td>
        <td>${row.optC}</td>
      </tr>
    `).join("");

    return `
      <main class="comparison-hub-screen">
        <section class="comparison-hero">
          <span class="proto-badge-pill" style="margin-bottom: 0.75rem; display: inline-block;">Phase 4 • World & Navigation Architecture</span>
          <h1>Experience & Compare Options A, B, and C</h1>
          <p>
            All three interactive prototypes share the exact same 4-unit / 24-level canonical ISMP curriculum, organic 6-node illustrated game boards,
            Companion-Mentor mascot, and persistent player HUD. Test each architecture below on both Desktop and Mobile Portrait views.
          </p>
        </section>

        <section class="proto-cards-grid" aria-label="Prototype Launch Cards">
          <!-- Option A Card -->
          <article class="proto-option-card card-opt-a">
            <div>
              <span class="proto-card-tag">🅰️ Prototype A</span>
              <h2>Top Unit Map Switcher / Chapter Carousel</h2>
              <p class="proto-card-summary">
                Lands immediately on your active 6-node Unit Map. A compact top Unit Selector provides Prev/Next unit cycling and a "View All 4 Regions" modal drawer.
              </p>
              <div class="proto-flow-diagram">
                <span>Open Learn</span> <span>➔</span> <strong>Active Unit Map</strong> <span>⇄</span> <span>Regions Drawer</span>
              </div>
              <ul class="proto-feature-list">
                <li><span>✅</span><span><strong>0-Click Lesson Entry:</strong> Drops straight onto your current level node.</span></li>
                <li><span>✅</span><span><strong>Chapter Switcher:</strong> Cycle Units 1–4 or open the 4-Region overview drawer.</span></li>
                <li><span>⚠️</span><span><strong>Trade-off:</strong> Units feel more like separate chapters than wings of one building.</span></li>
              </ul>
            </div>
            <button type="button" class="duo-btn duo-btn-primary" onclick="switchPrototypeMode('A')">
              Launch Prototype A ➔
            </button>
          </article>

          <!-- Option B Card -->
          <article class="proto-option-card card-opt-b">
            <div>
              <span class="proto-card-tag">🅱️ Prototype B</span>
              <h2>Dedicated Medical Center World Hub</h2>
              <p class="proto-card-summary">
                Lands first on an illustrated 4-Wing Medical Center Campus Map. Players select a clinical wing building to enter its 6-node Unit Map, and return to the Campus to switch wings.
              </p>
              <div class="proto-flow-diagram">
                <span>Open Learn</span> <span>➔</span> <strong>Campus World Hub</strong> <span>➔</span> <span>Select Wing Map</span>
              </div>
              <ul class="proto-feature-list">
                <li><span>✅</span><span><strong>Maximum World-Building:</strong> Every session starts with the full 4-wing hospital campus.</span></li>
                <li><span>✅</span><span><strong>Clear Spatial Identity:</strong> Connected walkways show how wings unlock across the medical center.</span></li>
                <li><span>⚠️</span><span><strong>Trade-off:</strong> Adds 1 extra click before reaching your current level node every session.</span></li>
              </ul>
            </div>
            <button type="button" class="duo-btn duo-btn-blue" onclick="switchPrototypeMode('B')">
              Launch Prototype B ➔
            </button>
          </article>

          <!-- Option C Card -->
          <article class="proto-option-card card-opt-c">
            <div>
              <span class="proto-card-tag">🅲 Prototype C</span>
              <h2>Dual-Mode Map (Unit Map + Campus Zoom Toggle)</h2>
              <p class="proto-card-summary">
                Lands directly on your active Unit Map for instant daily play, paired with a prominent 1-tap "View Medical Center Campus" zoom toggle and an animated Unit Mastery wing-unlock transition.
              </p>
              <div class="proto-flow-diagram">
                <span>Open Learn</span> <span>➔</span> <strong>Active Unit Map</strong> <span>⇄</span> <strong>1-Tap Campus Zoom</strong>
              </div>
              <ul class="proto-feature-list">
                <li><span>✅</span><span><strong>Best of Both Worlds:</strong> 0-click daily lesson access + full 4-wing Medical Center Campus on demand.</span></li>
                <li><span>✅</span><span><strong>Cinematic Mastery Transition:</strong> Beating Node 6 zooms out to the Campus and unlocks the next wing!</span></li>
                <li><span>✨</span><span><strong>Try It Live:</strong> Click "Simulate Mastery Win" inside Prototype C to test the transition.</span></li>
              </ul>
            </div>
            <button type="button" class="duo-btn duo-btn-gold" onclick="switchPrototypeMode('C')">
              Launch Prototype C ➔
            </button>
          </article>
        </section>

        <section class="comparison-matrix-section" aria-label="Side-by-Side Architecture Evaluation Matrix">
          <h3>Side-by-Side Architecture Comparison Matrix</h3>
          <p>Use this matrix alongside the live interactive prototypes above to evaluate which flow fits LASA-Quest best.</p>
          <div class="matrix-table-wrap">
            <table class="matrix-table">
              <thead>
                <tr>
                  <th>Evaluation Area</th>
                  <th>Option A — Unit Map Switcher</th>
                  <th>Option B — Medical Center Hub</th>
                  <th>Option C — Dual-Mode Map</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    `;
  }

  function renderSidebar() {
    const modeLabel =
      state.mode === "A"
        ? "Option A: Top Unit Switcher"
        : state.mode === "B"
        ? "Option B: Campus World Hub"
        : "Option C: Dual-Mode Map";

    return `
      <aside class="app-sidebar" aria-label="Primary Game Navigation">
        <div>
          <div class="sidebar-logo-box">
            <img src="../../src/assets/mascot/mascot_main.png" alt="LASA-Quest Mascot" class="sidebar-logo-img" onerror="this.style.display='none'" />
            <div>
              <span class="sidebar-logo-title">LASA-Quest</span>
              <span class="sidebar-logo-sub">${modeLabel}</span>
            </div>
          </div>

          <ul class="sidebar-nav-list">
            <li>
              <button type="button" class="sidebar-nav-btn ${state.activeNavTab === "learn" ? "active" : ""}" onclick="selectNavTab('learn')">
                <span class="sidebar-nav-icon">🗺️</span><span>LEARN</span>
              </button>
            </li>
            <li>
              <button type="button" class="sidebar-nav-btn ${state.activeNavTab === "practice" ? "active" : ""}" onclick="selectNavTab('practice')">
                <span class="sidebar-nav-icon">🏋️</span><span>PRACTICE HUB</span>
              </button>
            </li>
            <li>
              <button type="button" class="sidebar-nav-btn ${state.activeNavTab === "quests" ? "active" : ""}" onclick="selectNavTab('quests')">
                <span class="sidebar-nav-icon">🏆</span><span>QUESTS</span>
              </button>
            </li>
            <li>
              <button type="button" class="sidebar-nav-btn ${state.activeNavTab === "shop" ? "active" : ""}" onclick="selectNavTab('shop')">
                <span class="sidebar-nav-icon">🛍️</span><span>SHOP</span>
              </button>
            </li>
            <li>
              <button type="button" class="sidebar-nav-btn ${state.activeNavTab === "profile" ? "active" : ""}" onclick="selectNavTab('profile')">
                <span class="sidebar-nav-icon">🧑‍⚕️</span><span>PROFILE</span>
              </button>
            </li>
          </ul>
        </div>

        <div class="sidebar-prototype-info">
          <strong>Active Prototype: ${modeLabel}</strong>
          <span>Use the top sandbox bar to switch between Options A, B, and C or return to the Comparison Hub.</span>
          <button type="button" class="duo-btn duo-btn-surface" style="width: 100%; margin-top: 0.65rem; padding: 0.5rem; font-size: 0.76rem;" onclick="switchPrototypeMode('compare')">
            ⬅ Back to Comparison Hub
          </button>
        </div>
      </aside>
    `;
  }

  function renderMobileBottomNav() {
    return `
      <nav class="mobile-bottom-nav" aria-label="Mobile Bottom Navigation">
        <button type="button" class="mobile-nav-btn ${state.activeNavTab === "learn" ? "active" : ""}" onclick="selectNavTab('learn')">
          <span class="m-icon">🗺️</span><span>Learn</span>
        </button>
        <button type="button" class="mobile-nav-btn ${state.activeNavTab === "practice" ? "active" : ""}" onclick="selectNavTab('practice')">
          <span class="m-icon">🏋️</span><span>Practice</span>
        </button>
        <button type="button" class="mobile-nav-btn ${state.activeNavTab === "quests" ? "active" : ""}" onclick="selectNavTab('quests')">
          <span class="m-icon">🏆</span><span>Quests</span>
        </button>
        <button type="button" class="mobile-nav-btn ${state.activeNavTab === "shop" ? "active" : ""}" onclick="selectNavTab('shop')">
          <span class="m-icon">🛍️</span><span>Shop</span>
        </button>
        <button type="button" class="mobile-nav-btn ${state.activeNavTab === "profile" ? "active" : ""}" onclick="selectNavTab('profile')">
          <span class="m-icon">🧑‍⚕️</span><span>Profile</span>
        </button>
      </nav>
    `;
  }

  function renderPersistentHUD() {
    const p = state.playerStats;
    const currentUnit = state.units[state.activeUnitIndex];

    return `
      <div class="persistent-hud-bar" role="region" aria-label="Player Progression HUD">
        <div class="hud-player-pill" onclick="selectNavTab('profile')" style="cursor: pointer;" title="Option C Adaptive Avatar Identity — Click for Profile">
          <div class="hud-avatar-circle">${p.avatarEmoji}</div>
          <div class="hud-player-meta">
            <span class="hud-player-name">${p.name} • Lv.${p.level}</span>
            <span class="hud-player-role">${p.roleTitle} • ${currentUnit.wingShort}</span>
          </div>
        </div>

        <div class="hud-stats-cluster">
          <div class="hud-stat-chip streak" title="12-Day Medication Vigilance Streak">
            <span>🔥</span><span>${p.streakDays}d</span>
          </div>
          <div class="hud-stat-chip hearts" title="5-Heart Soft-Stamina System">
            <span>❤️</span><span>${p.hearts}/${p.maxHearts}</span>
          </div>
          <div class="hud-stat-chip xp" title="Experience Points">
            <span>⚡</span><span>${p.xp} XP</span>
          </div>
          <div class="hud-stat-chip diamonds" title="Apothecary Diamonds">
            <span>💎</span><span>${p.diamonds}</span>
          </div>
        </div>
      </div>
    `;
  }

  function renderUnitHeader(unit, unitIdx) {
    let navigationControlsHtml = "";

    if (state.mode === "A") {
      // OPTION A: Top Unit Switcher with Prev, Unit Dots, Next, and View All 4 Regions
      const prevDisabled = unitIdx === 0 ? "disabled" : "";
      const nextDisabled = unitIdx === state.units.length - 1 ? "disabled" : "";
      const dotsHtml = state.units.map((u, idx) => `
        <button type="button" class="unit-dot ${idx === unitIdx ? "active" : ""}" onclick="selectUnitIndex(${idx})" title="Switch to Unit ${idx + 1}: ${u.wingShort}">
          ${idx + 1}
        </button>
      `).join("");

      navigationControlsHtml = `
        <div class="opt-a-switcher-bar" aria-label="Option A Unit Map Switcher">
          <div class="switcher-nav-group">
            <button type="button" class="unit-ctrl-btn" ${prevDisabled} onclick="selectUnitIndex(${unitIdx - 1})">
              ◀ Prev Unit
            </button>
            <div class="unit-dots-indicator">
              ${dotsHtml}
            </div>
            <button type="button" class="unit-ctrl-btn" ${nextDisabled} onclick="selectUnitIndex(${unitIdx + 1})">
              Next Unit ▶
            </button>
          </div>
          <button type="button" class="unit-ctrl-btn btn-highlight" onclick="openAllRegionsModal()">
            <span>🗺️</span><span>View All 4 Regions</span>
          </button>
        </div>
      `;
    } else if (state.mode === "B") {
      // OPTION B: Dedicated return button back to the Medical Center Campus Hub
      navigationControlsHtml = `
        <div class="opt-a-switcher-bar" aria-label="Option B Campus Return Bar">
          <button type="button" class="unit-ctrl-btn btn-highlight" onclick="setSubView('campus_hub')">
            <span>🏥</span><span>⬅ Back to Medical Center Campus</span>
          </button>
          <span style="font-size: 0.78rem; font-weight: 800; opacity: 0.92;">
            ${unit.progressText}
          </span>
        </div>
      `;
    } else if (state.mode === "C") {
      // OPTION C: Prominent "View Medical Center Campus" 1-tap Zoom Toggle + Quick Wing Pill
      navigationControlsHtml = `
        <div class="opt-a-switcher-bar" aria-label="Option C Dual-Mode Campus Toggle">
          <button type="button" class="unit-ctrl-btn btn-highlight" onclick="setSubView('campus_hub')">
            <span>🏥</span><span>View Medical Center Campus (4 Wings)</span>
          </button>
          <div style="display: flex; align-items: center; gap: 0.45rem;">
            <span style="font-size: 0.78rem; font-weight: 800; opacity: 0.95;">${unit.progressText}</span>
            <button type="button" class="unit-ctrl-btn" onclick="simulateUnitMasteryTransition(${unitIdx})" title="Test the Option C Unit Mastery -> Campus Zoom Transition">
              <span>✨</span><span>Demo Mastery Win</span>
            </button>
          </div>
        </div>
      `;
    }

    return `
      <header class="unit-header-card">
        <div class="unit-header-top-row">
          <span class="unit-pill-tag">${unit.wingIcon} ${unit.title} • ${unit.wingName}</span>
          <span class="unit-pill-tag">${unit.sectionTitle}</span>
        </div>
        <h1 class="unit-header-title">${unit.description}</h1>
        <div class="unit-header-env">
          <span>📍 Clinical Environment:</span>
          <strong>${unit.environmentName}</strong>
        </div>
        ${navigationControlsHtml}
      </header>
    `;
  }

  function renderUnitMapBoard(unit, unitIdx) {
    // S-curve alignment offsets for the 6 connected nodes
    const rowOffsets = ["offset-center", "offset-left", "offset-right", "offset-left", "offset-right", "offset-center"];

    // Map landmarks by nearNode index
    const landmarkByNode = {};
    (unit.landmarks || []).forEach((lm) => {
      landmarkByNode[lm.nearNode] = lm;
    });

    // Determine which node the mascot should stand next to (current or mastery node)
    let mascotNodeIdx = unit.levels.findIndex((l) => l.state === "current");
    if (mascotNodeIdx === -1) {
      mascotNodeIdx = unit.levels.findIndex((l) => l.isMasteryLevel);
    }
    if (mascotNodeIdx === -1) mascotNodeIdx = 0;

    const pairsTickerHtml = (unit.lasaPairs || []).slice(0, 3).map((p) => `
      <span class="tallman-chip">${formatTallMan(p.primary)} / ${formatTallMan(p.counterpart)}</span>
    `).join("");

    const nodesHtml = unit.levels.map((lvl, idx) => {
      const offsetClass = rowOffsets[idx] || "offset-center";
      const lm = landmarkByNode[idx + 1];
      const showMascotHere = idx === mascotNodeIdx;

      // Node Icon & Floating Tag
      let nodeIcon = "⭐";
      let floatTag = "";
      if (lvl.isMasteryLevel) {
        nodeIcon = "🏆";
        if (lvl.state === "available" || lvl.state === "current") {
          floatTag = `<span class="node-float-tag">CAPSTONE READY</span>`;
        }
      } else if (lvl.state === "completed") {
        nodeIcon = "✅";
      } else if (lvl.state === "current") {
        nodeIcon = "▶";
        floatTag = `<span class="node-float-tag">${state.playerStats.avatarEmoji} CURRENT SHIFT</span>`;
      } else if (lvl.state === "locked") {
        nodeIcon = "🔒";
      }

      const starsText =
        lvl.state === "completed"
          ? lvl.stars === 4
            ? "💎 Platinum • 100%"
            : "⭐⭐⭐ 3/3 Stars"
          : `+${lvl.xp} XP`;

      const landmarkHtml = lm
        ? `
          <div class="landmark-prop-card" onclick="inspectLandmark(${unitIdx}, '${lm.id}')" title="Click to inspect clinical landmark">
            <span class="landmark-prop-icon">${lm.icon}</span>
            <div>
              <div class="landmark-prop-name">${lm.name}</div>
              <span class="landmark-prop-tag">Interactive Station</span>
            </div>
          </div>
        `
        : `<div></div>`;

      const mascotHtml = showMascotHere
        ? `
          <div class="map-mascot-companion" onclick="triggerMascotAction('modal')" title="Click to talk with your Companion-Mentor Mascot!">
            <img src="../../src/assets/mascot/mascot_main.png" alt="Mascot Companion" class="map-mascot-avatar" onerror="this.outerHTML='<span style=font-size:2rem>🐳</span>'" />
            <div class="map-mascot-bubble">
              <strong>Companion-Mentor</strong>
              <div>"${unit.mascotHints[0].slice(0, 68)}..."</div>
              <span class="map-mascot-cta">💬 Tap for Hints & Guide</span>
            </div>
          </div>
        `
        : `<div></div>`;

      // Place landmark on one side and mascot (or spacer) on the other side
      const leftSlot = lm && lm.side === "left" ? landmarkHtml : showMascotHere ? mascotHtml : `<div></div>`;
      const rightSlot = lm && lm.side === "right" ? landmarkHtml : showMascotHere && (!lm || lm.side === "left") ? mascotHtml : `<div></div>`;

      const connectorHtml =
        idx < unit.levels.length - 1
          ? `<div class="node-connector-line ${lvl.state === "completed" ? "completed" : ""}"></div>`
          : "";

      return `
        <div class="path-row ${offsetClass}">
          <div style="display: flex; justify-content: flex-end;">${leftSlot}</div>

          <div class="node-center-col">
            <button
              type="button"
              class="level-node-btn ${lvl.isMasteryLevel ? "node-mastery" : ""} state-${lvl.state}"
              onclick="openLevelNode(${unitIdx}, '${lvl.id}')"
              aria-label="Level ${lvl.levelNumber}: ${lvl.title}"
            >
              ${floatTag}
              <span class="node-icon-main">${nodeIcon}</span>
              <span class="node-num-sub">${lvl.isMasteryLevel ? "MASTERY" : `LVL ${lvl.levelNumber}`}</span>
            </button>
            <div class="node-caption-card">
              <div class="node-caption-title">${lvl.title}</div>
              <div class="node-stars-row">${starsText}</div>
            </div>
          </div>

          <div style="display: flex; justify-content: flex-start;">${rightSlot}</div>
        </div>
        ${connectorHtml}
      `;
    }).join("");

    return `
      <div class="unit-stage-container" style="--unit-color: ${unit.color}; --unit-color-dark: ${unit.colorDark}; --unit-color-soft: ${unit.colorSoft}; --unit-color-glow: ${unit.colorGlow};">
        ${renderUnitHeader(unit, unitIdx)}

        <section class="unit-gameboard-canvas" aria-label="${unit.wingName} Learning Path">
          <div class="gameboard-env-backdrop">
            <div>
              <strong>🏥 Active Floor Landmarks:</strong>
              <span style="color: var(--text-muted); margin-left: 0.35rem;">Tap any station or level node to interact</span>
            </div>
            <div class="env-pairs-ticker">
              ${pairsTickerHtml}
            </div>
          </div>

          <div class="winding-path-stage">
            ${nodesHtml}
          </div>
        </section>
      </div>
    `;
  }

  function renderMedicalCenterCampusHub() {
    const completedWingsCount = state.units.filter((u) => u.status === "completed").length;
    const totalLevelsDone = state.units.reduce(
      (acc, u) => acc + u.levels.filter((l) => l.state === "completed").length,
      0
    );

    const wingCardsHtml = state.units.map((u, idx) => {
      const isNewlyUnlocked = state.newlyUnlockedWingIndex === idx;
      const statusBadgeClass =
        u.status === "completed"
          ? "status-completed"
          : u.status === "active"
          ? "status-active"
          : "status-locked";

      const statusLabel =
        u.status === "completed"
          ? "✅ Wing Mastered"
          : isNewlyUnlocked
          ? "🔓 NEWLY UNLOCKED!"
          : u.status === "active"
          ? `${state.playerStats.avatarEmoji} Current Rotation`
          : "🔒 Locked Wing";

      const landmarksMiniHtml = (u.landmarks || []).map((lm) => `
        <span class="wing-landmark-pill">${lm.icon} ${lm.name}</span>
      `).join("");

      const pairsMiniHtml = (u.lasaPairs || []).slice(0, 2).map((p) => `
        <span class="tallman-chip">${formatTallMan(p.primary)} / ${formatTallMan(p.counterpart)}</span>
      `).join(" ");

      return `
        <article
          class="campus-wing-building wing-${u.status} ${isNewlyUnlocked ? "wing-newly-unlocked" : ""}"
          onclick="selectUnitIndex(${idx}, true)"
          role="button"
          tabindex="0"
          aria-label="Enter ${u.wingName}"
        >
          <div>
            <div class="wing-roof-banner">
              <div class="wing-building-icon" style="background: ${u.color}; color: #fff;">
                ${u.wingIcon}
              </div>
              <span class="wing-status-badge ${statusBadgeClass}">${statusLabel}</span>
            </div>

            <div style="font-size: 0.72rem; font-weight: 900; color: ${u.color}; text-transform: uppercase; letter-spacing: 0.05em;">
              ${u.title}
            </div>
            <h3 class="wing-building-title">${u.wingName}</h3>
            <p class="wing-building-sub">${u.description} — <em>${u.environmentName}</em></p>

            <div class="wing-landmarks-mini">
              ${landmarksMiniHtml}
            </div>

            <div style="margin-bottom: 0.85rem; display: flex; gap: 0.35rem; flex-wrap: wrap;">
              ${pairsMiniHtml}
            </div>
          </div>

          <div>
            <div class="wing-progress-track">
              <div class="wing-progress-fill" style="width: ${u.progressPercent}%; background: ${u.color};"></div>
            </div>
            <div class="wing-footer-row">
              <span>${u.progressText}</span>
              <span style="color: ${u.color};">Enter Wing Map ➔</span>
            </div>
          </div>
        </article>
      `;
    }).join("");

    const returnToActiveUnitBtn =
      state.mode === "C"
        ? `
          <button type="button" class="duo-btn duo-btn-primary" style="padding: 0.55rem 1rem; font-size: 0.8rem;" onclick="setSubView('unit_map')">
            ⬅ Return to Focused Unit Map (${state.units[state.activeUnitIndex].wingShort})
          </button>
        `
        : "";

    return `
      <div class="unit-stage-container" style="max-width: 960px;">
        <section class="campus-world-container" aria-label="LASA-Quest Medical Center Campus Overview">
          <div class="campus-world-header">
            <div class="campus-world-title-box">
              <span class="proto-badge-pill" style="margin-bottom: 0.4rem; display: inline-block;">
                ${state.mode === "B" ? "Option B • Primary Landing Hub" : "Option C • Connected Campus Overview"}
              </span>
              <h2>🏥 LASA-Quest Medical Center Campus</h2>
              <p>Four connected clinical departments. Select any wing building below to enter its 6-node Unit Map.</p>
            </div>

            <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 0.5rem;">
              <div class="campus-progress-pill">
                <span>🏆 Campus Clearance: ${completedWingsCount}/4 Wings • ${totalLevelsDone}/24 Levels</span>
              </div>
              ${returnToActiveUnitBtn}
            </div>
          </div>

          ${state.newlyUnlockedWingIndex !== null ? `
            <div style="background: linear-gradient(135deg, rgba(168, 85, 247, 0.25), rgba(59, 130, 246, 0.25)); border: 2px solid #a855f7; border-radius: 14px; padding: 0.9rem 1.15rem; margin-bottom: 1.15rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
              <div style="display: flex; align-items: center; gap: 0.75rem;">
                <span style="font-size: 1.65rem;">🎉</span>
                <div>
                  <strong style="color: #f3e8ff; display: block;">Pathway Unlocked: ${state.units[state.newlyUnlockedWingIndex].wingName}!</strong>
                  <span style="font-size: 0.82rem; color: var(--text-light);">Your Unit Mastery clearance opened the corridor to the next department.</span>
                </div>
              </div>
              <button type="button" class="duo-btn duo-btn-gold" style="padding: 0.55rem 1rem; font-size: 0.8rem;" onclick="selectUnitIndex(${state.newlyUnlockedWingIndex}, true)">
                Enter ${state.units[state.newlyUnlockedWingIndex].wingShort} ➔
              </button>
            </div>
          ` : ""}

          <div class="campus-illustrated-board">
            <!-- Connected Campus Walkways SVG -->
            <svg class="campus-pathways-svg" viewBox="0 0 800 500" preserveAspectRatio="none">
              <path d="M 220 130 L 580 130 L 220 370 L 580 370" fill="none" stroke="rgba(43, 182, 150, 0.28)" stroke-width="6" stroke-dasharray="12 10" />
            </svg>

            <div class="campus-wings-grid">
              ${wingCardsHtml}
            </div>
          </div>

          <!-- Campus Mascot Guide Strip -->
          <div class="map-mascot-companion" onclick="triggerMascotAction('modal')" style="max-width: 100%;">
            <img src="../../src/assets/mascot/mascot_main.png" alt="Mascot Guide" class="map-mascot-avatar" onerror="this.outerHTML='<span style=font-size:2rem>🐳</span>'" />
            <div class="map-mascot-bubble" style="flex: 1;">
              <strong>Companion-Mentor • Campus Plaza Guide</strong>
              <div>"${state.mascotMessage}"</div>
              <span class="map-mascot-cta">💬 Tap to ask your Companion-Mentor about any wing</span>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  function renderSupportingView(sectionKey) {
    const sec = DATA.supportingSections[sectionKey];
    if (!sec) return "";

    const cardsHtml = sec.cards.map((c) => `
      <article class="supporting-item-card" style="border-left: 5px solid ${c.color};">
        <div style="max-width: 520px;">
          <span class="proto-badge-pill" style="margin-bottom: 0.35rem; display: inline-block;">${c.badge}</span>
          <h3 style="font-size: 1.05rem; font-weight: 900; margin-bottom: 0.25rem;">${c.title}</h3>
          <p style="font-size: 0.86rem; color: var(--text-muted);">${c.desc}</p>
        </div>
        <button type="button" class="duo-btn duo-btn-surface" style="font-size: 0.8rem; padding: 0.6rem 1rem;" onclick="selectNavTab('learn')">
          ${c.actionText} ➔
        </button>
      </article>
    `).join("");

    return `
      <div class="supporting-view-container">
        <header class="supporting-header-banner">
          <div>
            <span class="proto-badge-pill" style="margin-bottom: 0.4rem; display: inline-block;">Preserved Core Subsystem</span>
            <h1 style="font-size: 1.45rem; font-weight: 900;">${sec.icon} ${sec.title}</h1>
            <p style="font-size: 0.88rem; color: var(--text-muted); margin-top: 0.25rem;">${sec.subtitle}</p>
          </div>
          <button type="button" class="duo-btn duo-btn-primary" style="font-size: 0.82rem; padding: 0.6rem 1rem;" onclick="selectNavTab('learn')">
            ⬅ Back to Learn Map
          </button>
        </header>

        <div class="supporting-cards-list">
          ${cardsHtml}
        </div>
      </div>
    `;
  }

  function renderRightRail() {
    const currentUnit = state.units[state.activeUnitIndex];

    return `
      <aside class="app-right-rail" aria-label="Companion Mentor and Unit Telemetry">
        <!-- Interactive Mascot Companion-Mentor Panel -->
        <section class="rail-card mascot-mentor-panel">
          <div class="mascot-panel-top">
            <img src="../../src/assets/mascot/mascot_main.png" alt="Companion Mascot" class="mascot-panel-img" onerror="this.outerHTML='<span style=font-size:2.4rem>🐳</span>'" />
            <div>
              <span class="proto-badge-pill">Companion-Mentor</span>
              <h3 style="font-size: 0.95rem; font-weight: 900; margin-top: 0.2rem;">${state.mascotMood}</h3>
            </div>
          </div>

          <div class="mascot-dialogue-box">
            "${state.mascotMessage}"
          </div>

          <div class="mascot-actions-grid">
            <button type="button" class="mascot-action-chip" onclick="triggerMascotAction('hint')">
              💡 Clinical Hint
            </button>
            <button type="button" class="mascot-action-chip" onclick="triggerMascotAction('pairs')">
              📋 Unit LASA Pairs
            </button>
            <button type="button" class="mascot-action-chip" onclick="triggerMascotAction('cheer')">
              🎉 Encourage Me
            </button>
            <button type="button" class="mascot-action-chip" onclick="triggerMascotAction('modal')">
              💬 Open Chat
            </button>
          </div>
        </section>

        <!-- Active Unit Clinical Target Pairs -->
        <section class="rail-card">
          <div class="rail-card-header">
            <span class="rail-card-title">${currentUnit.wingIcon} ${currentUnit.wingShort} Pairs</span>
          </div>
          <div style="display: flex; flex-direction: column; gap: 0.55rem;">
            ${currentUnit.lasaPairs.slice(0, 4).map((p) => `
              <div style="background: rgba(24, 36, 60, 0.8); border: 1px solid var(--border-color); border-radius: 10px; padding: 0.55rem 0.7rem;">
                <div style="font-size: 0.82rem; font-weight: 900; color: #fde047;">
                  ${formatTallMan(p.primary)} <span style="color: var(--text-muted);">vs</span> ${formatTallMan(p.counterpart)}
                </div>
                <div style="font-size: 0.72rem; color: var(--text-muted); margin-top: 0.15rem; line-height: 1.3;">
                  ${p.risk}
                </div>
              </div>
            `).join("")}
          </div>
        </section>

        <!-- Quick Prototype Architecture Notes -->
        <section class="rail-card">
          <div class="rail-card-header">
            <span class="rail-card-title">🧭 Architecture Behavior</span>
          </div>
          <p style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.45;">
            ${state.mode === "A"
              ? "Option A keeps you on the 6-node Unit Map and uses the top Unit Switcher & 'View All 4 Regions' drawer to change units."
              : state.mode === "B"
              ? "Option B starts every Learn visit at the 4-Wing Medical Center Campus Hub before entering an individual Unit Map."
              : "Option C lands directly on your active Unit Map for 0-click play, with a 1-tap 'View Medical Center Campus' zoom toggle and an animated Unit Mastery wing-unlock transition."}
          </p>
        </section>
      </aside>
    `;
  }

  function renderModal() {
    if (!state.modal) return "";

    if (state.modal.type === "regions") {
      // Option A: View All 4 Regions Modal Drawer
      const rows = state.units.map((u, idx) => `
        <div class="region-select-row ${idx === state.activeUnitIndex ? "current-unit" : ""}" onclick="selectUnitIndex(${idx})">
          <div style="display: flex; align-items: center; gap: 0.85rem;">
            <div style="width: 44px; height: 44px; border-radius: 12px; background: ${u.color}; display: flex; align-items: center; justify-content: center; font-size: 1.4rem;">
              ${u.wingIcon}
            </div>
            <div>
              <div style="font-size: 0.72rem; font-weight: 900; color: ${u.color}; text-transform: uppercase;">
                ${u.title} • ${u.status.toUpperCase()}
              </div>
              <div style="font-size: 1rem; font-weight: 900;">${u.wingName}</div>
              <div style="font-size: 0.78rem; color: var(--text-muted);">${u.description} (${u.progressText})</div>
            </div>
          </div>
          <span class="duo-btn duo-btn-surface" style="padding: 0.45rem 0.8rem; font-size: 0.75rem;">
            Select ➔
          </span>
        </div>
      `).join("");

      return `
        <div class="proto-modal-backdrop" onclick="if(event.target===this) closeProtoModal()">
          <div class="proto-modal-card" role="dialog" aria-label="View All 4 Clinical Regions">
            <div class="modal-header-row">
              <div>
                <span class="proto-badge-pill">Option A • Region Selector</span>
                <h2 style="font-size: 1.25rem; font-weight: 900; margin-top: 0.2rem;">All 4 Clinical Curriculum Regions</h2>
              </div>
              <button type="button" class="modal-close-x" onclick="closeProtoModal()">✕</button>
            </div>
            <div class="regions-drawer-list">
              ${rows}
            </div>
          </div>
        </div>
      `;
    }

    if (state.modal.type === "level") {
      const { unitIdx, unit, level } = state.modal.payload;
      const isLocked = level.state === "locked";

      return `
        <div class="proto-modal-backdrop" onclick="if(event.target===this) closeProtoModal()">
          <div class="proto-modal-card" role="dialog" aria-label="Level Scenario Preview">
            <div class="modal-header-row">
              <div>
                <span class="proto-badge-pill" style="background: ${unit.colorSoft}; color: #fff; border-color: ${unit.color};">
                  ${unit.wingName} • ${level.isMasteryLevel ? "UNIT MASTERY CAPSTONE" : `LEVEL ${level.levelNumber} OF 5`}
                </span>
                <h2 style="font-size: 1.3rem; font-weight: 900; margin-top: 0.3rem;">${level.title}</h2>
              </div>
              <button type="button" class="modal-close-x" onclick="closeProtoModal()">✕</button>
            </div>

            <!-- Story & Mascot Scenario Briefing -->
            <div style="background: rgba(15, 23, 42, 0.8); border: 1px solid var(--border-color); border-radius: 14px; padding: 1rem; margin-bottom: 1rem;">
              <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.65rem;">
                <img src="../../src/assets/mascot/mascot_main.png" alt="Mascot" style="width: 48px; height: 48px; object-fit: contain;" onerror="this.outerHTML='<span style=font-size:1.8rem>🐳</span>'" />
                <div>
                  <span style="font-size: 0.72rem; font-weight: 900; color: #4ee3c1; text-transform: uppercase;">Story Scenario • ${level.scenarioTitle}</span>
                  <p style="font-size: 0.88rem; color: var(--text-white); line-height: 1.4;">"${level.scenarioDesc}"</p>
                </div>
              </div>

              <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; padding-top: 0.65rem; border-top: 1px solid var(--border-color); font-size: 0.78rem;">
                <span class="tallman-chip">🎮 Activity: ${level.activityType}</span>
                <span class="tallman-chip">💊 Pair: ${formatTallMan(level.samplePair.primary)} vs ${formatTallMan(level.samplePair.counterpart)}</span>
                <span class="tallman-chip">⚡ Reward: +${level.xp} XP & 💎 Diamonds</span>
              </div>
            </div>

            <div style="font-size: 0.84rem; color: var(--text-muted); margin-bottom: 1.25rem; line-height: 1.45;">
              <strong>Educational Objective:</strong> ${level.learningObjective}
            </div>

            <div style="display: flex; align-items: center; justify-content: flex-end; gap: 0.65rem; flex-wrap: wrap;">
              <button type="button" class="duo-btn duo-btn-surface" onclick="closeProtoModal()">
                Close Preview
              </button>
              ${isLocked ? `
                <button type="button" class="duo-btn duo-btn-gold" onclick="simulateCompleteLevel(${unitIdx}, '${level.id}')">
                  🔓 Unlock & Simulate Level Win
                </button>
              ` : level.isMasteryLevel ? `
                <button type="button" class="duo-btn duo-btn-gold" onclick="simulateUnitMasteryTransition(${unitIdx})">
                  🏆 Complete Mastery Capstone & Unlock Next Wing!
                </button>
              ` : `
                <button type="button" class="duo-btn duo-btn-primary" onclick="simulateCompleteLevel(${unitIdx}, '${level.id}')">
                  ▶ Start & Complete Level (+${level.xp} XP)
                </button>
              `}
            </div>
          </div>
        </div>
      `;
    }

    if (state.modal.type === "landmark") {
      const { unit, lm } = state.modal.payload;
      return `
        <div class="proto-modal-backdrop" onclick="if(event.target===this) closeProtoModal()">
          <div class="proto-modal-card" role="dialog" aria-label="Clinical Landmark Interaction">
            <div class="modal-header-row">
              <div>
                <span class="proto-badge-pill">Interactive Environmental Landmark</span>
                <h2 style="font-size: 1.25rem; font-weight: 900; margin-top: 0.25rem;">${lm.icon} ${lm.name}</h2>
              </div>
              <button type="button" class="modal-close-x" onclick="closeProtoModal()">✕</button>
            </div>
            <p style="font-size: 0.92rem; color: var(--text-light); line-height: 1.5; margin-bottom: 1rem;">
              <strong>Location:</strong> ${unit.environmentName}<br/>
              <strong>Clinical Function:</strong> ${lm.desc}
            </p>
            <div style="background: rgba(43, 182, 150, 0.12); border: 1px solid rgba(43, 182, 150, 0.4); border-radius: 12px; padding: 0.9rem; margin-bottom: 1.2rem; font-size: 0.85rem;">
              🐳 <strong>Companion-Mentor Note:</strong> In our story-driven levels, interacting with the <em>${lm.name}</em> contextualizes existing LASA-Quest activities (such as dragging look-alike vials to segregated shelves, applying Tall Man labels, or answering a triage read-back phone call).
            </div>
            <div style="display: flex; justify-content: flex-end;">
              <button type="button" class="duo-btn duo-btn-primary" onclick="closeProtoModal()">Got It!</button>
            </div>
          </div>
        </div>
      `;
    }

    if (state.modal.type === "mascot") {
      const { unit } = state.modal.payload;
      return `
        <div class="proto-modal-backdrop" onclick="if(event.target===this) closeProtoModal()">
          <div class="proto-modal-card" role="dialog" aria-label="Companion-Mentor Mascot Dialogue">
            <div class="modal-header-row">
              <div style="display: flex; align-items: center; gap: 0.75rem;">
                <img src="../../src/assets/mascot/mascot_main.png" alt="Mascot" style="width: 52px; height: 52px; object-fit: contain;" onerror="this.outerHTML='<span style=font-size:2rem>🐳</span>'" />
                <div>
                  <span class="proto-badge-pill">Companion-Mentor Conversation Mode</span>
                  <h2 style="font-size: 1.2rem; font-weight: 900; margin-top: 0.2rem;">Ask Your Clinical Safety Mentor</h2>
                </div>
              </div>
              <button type="button" class="modal-close-x" onclick="closeProtoModal()">✕</button>
            </div>

            <div style="background: rgba(15, 23, 42, 0.85); border: 1px solid var(--border-color); border-radius: 14px; padding: 1rem; margin-bottom: 1rem; font-size: 0.9rem; line-height: 1.5;">
              "${state.mascotMessage}"
            </div>

            <p style="font-size: 0.8rem; font-weight: 800; color: var(--text-muted); text-transform: uppercase; margin-bottom: 0.55rem;">
              Choose a player-initiated dialogue prompt (${state.playerStats.avatarEmoji} ${state.playerStats.name}):
            </p>
            <div style="display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 1.2rem;">
              ${(unit.mascotHints || []).map((hint, idx) => `
                <button type="button" class="region-select-row" style="padding: 0.75rem 0.95rem; text-align: left;" onclick="triggerMascotAction('hint')">
                  <span style="font-size: 0.85rem;">💬 <strong>Prompt ${idx + 1}:</strong> "${hint}"</span>
                </button>
              `).join("")}
            </div>

            <div style="display: flex; justify-content: flex-end;">
              <button type="button" class="duo-btn duo-btn-primary" onclick="closeProtoModal()">Back to Map</button>
            </div>
          </div>
        </div>
      `;
    }

    if (state.modal.type === "mastery_celebration") {
      const { completedUnit, unlockedUnit, unlockedUnitIdx } = state.modal.payload;
      return `
        <div class="proto-modal-backdrop">
          <div class="proto-modal-card" role="dialog" aria-label="Unit Mastery Capstone Celebration" style="text-align: center; border-color: #f0b429;">
            <div style="margin: 0.5rem auto 0.75rem;">
              <img src="../../src/assets/mascot/mascot_main.png" alt="Celebrating Mascot" style="width: 96px; height: 96px; object-fit: contain; animation: mascotFloat 1.2s infinite;" onerror="this.outerHTML='<span style=font-size:3.5rem>🐳🎉</span>'" />
            </div>
            <span class="proto-badge-pill" style="background: rgba(240, 180, 41, 0.22); color: #fde047; border-color: #f0b429;">
              🏆 UNIT MASTERY CAPSTONE COMPLETED!
            </span>
            <h2 style="font-size: 1.55rem; font-weight: 900; margin: 0.55rem 0 0.35rem;">
              ${completedUnit.wingName} Mastered!
            </h2>
            <p style="font-size: 0.9rem; color: var(--text-muted); max-width: 460px; margin: 0 auto 1.15rem; line-height: 1.5;">
              Your Companion-Mentor is cheering! You demonstrated 100% unassisted mastery across ${completedUnit.description} and earned clearance for the next clinical department.
            </p>

            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.65rem; margin-bottom: 1.25rem;">
              <div style="background: rgba(15, 23, 42, 0.8); border: 1px solid var(--border-color); border-radius: 12px; padding: 0.75rem;">
                <div style="font-size: 1.2rem; font-weight: 900; color: #facc15;">+25 XP</div>
                <div style="font-size: 0.72rem; color: var(--text-muted);">Capstone XP</div>
              </div>
              <div style="background: rgba(15, 23, 42, 0.8); border: 1px solid var(--border-color); border-radius: 12px; padding: 0.75rem;">
                <div style="font-size: 1.2rem; font-weight: 900; color: #38bdf8;">+65 💎</div>
                <div style="font-size: 0.72rem; color: var(--text-muted);">Platinum Bounty</div>
              </div>
              <div style="background: rgba(15, 23, 42, 0.8); border: 1px solid var(--border-color); border-radius: 12px; padding: 0.75rem;">
                <div style="font-size: 1.2rem; font-weight: 900; color: #4ade80;">🔓 Wing ${unlockedUnitIdx + 1}</div>
                <div style="font-size: 0.72rem; color: var(--text-muted);">${unlockedUnit.wingShort}</div>
              </div>
            </div>

            <div style="display: flex; flex-direction: column; gap: 0.6rem;">
              <button type="button" class="duo-btn duo-btn-gold" style="width: 100%;" onclick="zoomToCampusUnlockTransition(${unlockedUnitIdx})">
                🏥 Zoom Out to Medical Center Campus & Watch Wing Unlock ➔
              </button>
              <button type="button" class="duo-btn duo-btn-surface" style="width: 100%; font-size: 0.8rem;" onclick="selectUnitIndex(${unlockedUnitIdx}, true)">
                Skip Campus & Enter ${unlockedUnit.wingName} Directly
              </button>
            </div>
          </div>
        </div>
      `;
    }

    return "";
  }

  function renderActivePrototypeShell() {
    const activeUnit = state.units[state.activeUnitIndex];
    let centerContentHtml = "";

    if (state.activeNavTab !== "learn") {
      centerContentHtml = renderSupportingView(state.activeNavTab);
    } else if (state.subView === "campus_hub") {
      centerContentHtml = renderMedicalCenterCampusHub();
    } else {
      centerContentHtml = renderUnitMapBoard(activeUnit, state.activeUnitIndex);
    }

    return `
      <div class="prototype-stage-wrapper ${state.mobileFrame ? "mobile-frame-mode" : ""}">
        <div class="prototype-app-shell">
          ${renderSidebar()}
          <div class="app-center-column">
            ${renderPersistentHUD()}
            ${centerContentHtml}
          </div>
          ${renderRightRail()}
          ${renderMobileBottomNav()}
        </div>
      </div>
    `;
  }

  function render() {
    const root = document.getElementById("prototype-root");
    if (!root) return;

    const bodyHtml =
      state.mode === "compare"
        ? renderComparisonHub()
        : renderActivePrototypeShell();

    root.innerHTML = `
      ${renderEvaluatorBar()}
      ${bodyHtml}
      ${renderModal()}
    `;
  }

  document.addEventListener("DOMContentLoaded", render);
})();
