/**
 * LASA-Quest — Prototype 4: Original LASA-Quest UI + Mascot Onboarding & Level-Aware Guide
 * Interactive Controller for:
 *   1. /learn Page (First-Time Spotlight Welcome Tour + Area "1" Mascot Companion Dock)
 *   2. /lesson Page (Level-Specific Mascot Task Briefing, Animated UI Pointers, Hints & Feedback Drawer)
 */

(function () {
  const DATA = window.LASA_GUIDED_ORIGINAL_DATA;

  const state = {
    view: "learn", // "learn" | "lesson"
    isFirstTimeMode: true, // Start in First-Time Player Onboarding mode so user immediately sees it!
    onboardingStepIdx: 0, // 0, 1, 2 (3 steps on /learn)
    showGuidebookModal: false,

    // Active / hovered level on /learn & active lesson in /lesson
    focusedLevelId: "level_001",
    activeLessonId: "level_001",

    // In-Lesson states
    showVisualPointers: true,
    showHintBubble: false,
    selectedAnswer: "",
    matchedPairsCount: 0,
    selectedLeftMatch: null,
    matchedLeftMap: {},
    playbackSpeed: 1.0,
    isSubmitted: false,
    isCorrect: false,
    hearts: DATA.user.hearts
  };

  function formatTallMan(text) {
    if (!text) return "";
    return String(text)
      .replace(/hydrALAZINE/g, 'hydr<span class="tm-upper">ALAZINE</span>')
      .replace(/hydrOXYzine/g, 'hydr<span class="tm-upper">OXY</span>zine')
      .replace(/buPROPion/g, 'bu<span class="tm-upper">PROP</span>ion')
      .replace(/busPIRone/g, 'bus<span class="tm-upper">PIR</span>one')
      .replace(/predniSONE/g, 'predni<span class="tm-upper">SONE</span>')
      .replace(/prednisoLONE/g, 'predniso<span class="tm-upper">LONE</span>')
      .replace(/cloNIDine/g, 'clo<span class="tm-upper">NID</span>ine')
      .replace(/clonazePAM/g, 'clonaze<span class="tm-upper">PAM</span>')
      .replace(/clomiPHENE/g, 'clomi<span class="tm-upper">PHENE</span>')
      .replace(/clomiPRAMINE/g, 'clomi<span class="tm-upper">PRAMINE</span>');
  }

  window.playGoChime = function (type) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime;
      if (type === "correct") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.08);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === "incorrect") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.setValueAtTime(185, now + 0.1);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.start(now);
        osc.stop(now + 0.26);
      } else {
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, now);
        gain.gain.setValueAtTime(0.025, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.start(now);
        osc.stop(now + 0.07);
      }
    } catch { /* Audio is optional when the browser blocks playback. */ }
  };

  window.playGoDrugAudio = function (slug, evt) {
    if (evt && evt.stopPropagation) evt.stopPropagation();
    try {
      const audio = new Audio(`../../public/audio/lasa/${slug}.mp3`);
      audio.playbackRate = state.playbackSpeed;
      audio.play().catch(() => window.playGoChime("step"));
    } catch {
      window.playGoChime("step");
    }
  };

  /**
   * Switch between First-Time Player Tour Mode and Returning Player Mode on /learn
   */
  window.setOnboardingMode = function (isFirstTime) {
    state.view = "learn";
    state.isFirstTimeMode = Boolean(isFirstTime);
    state.onboardingStepIdx = 0;
    state.focusedLevelId = isFirstTime ? "level_001" : "level_003";
    window.playGoChime("step");
    render();
  };

  /**
   * Advance First-Time Player Tour Step (1 -> 2 -> 3 -> Launch Level 1)
   */
  window.nextOnboardingStep = function () {
    window.playGoChime("step");
    if (state.onboardingStepIdx + 1 < DATA.onboardingSteps.length) {
      state.onboardingStepIdx++;
      render();
    } else {
      window.launchGuidedLesson("level_001");
    }
  };

  window.setOnboardingStep = function (idx) {
    state.view = "learn";
    state.isFirstTimeMode = true;
    state.onboardingStepIdx = idx;
    render();
  };

  /**
   * Open any of the 6 Unit 1 Levels inside the Guided Lesson View
   */
  window.launchGuidedLesson = function (levelId) {
    const lvl = DATA.levels.find((l) => l.id === levelId) || DATA.levels[0];
    state.view = "lesson";
    state.activeLessonId = lvl.id;
    state.focusedLevelId = lvl.id;
    state.showVisualPointers = true;
    state.showHintBubble = false;
    state.selectedAnswer = "";
    state.matchedPairsCount = 0;
    state.selectedLeftMatch = null;
    state.matchedLeftMap = {};
    state.isSubmitted = false;
    state.isCorrect = false;
    window.playGoChime("step");
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  window.returnToLearnMap = function () {
    state.view = "learn";
    state.isSubmitted = false;
    render();
  };

  window.toggleGuidebookModal = function () {
    state.showGuidebookModal = !state.showGuidebookModal;
    render();
  };

  window.toggleVisualPointers = function () {
    state.showVisualPointers = !state.showVisualPointers;
    render();
  };

  window.toggleMascotHint = function () {
    state.showHintBubble = !state.showHintBubble;
    window.playGoChime("step");
    render();
  };

  window.selectLessonChoice = function (val) {
    if (state.isSubmitted) return;
    state.selectedAnswer = val;
    window.playGoChime("step");
    render();
  };

  window.updateTallManInput = function (val) {
    if (state.isSubmitted) return;
    state.selectedAnswer = val;
    render();
  };

  window.toggleAudioSpeed = function (slug) {
    state.playbackSpeed = state.playbackSpeed < 1.0 ? 1.0 : 0.75;
    window.playGoDrugAudio(slug);
    render();
  };

  /**
   * Level 5 Matching Interaction
   */
  window.handleMatchClick = function (side, itemValue) {
    if (state.isSubmitted) return;
    const lvl = DATA.levels.find((l) => l.id === state.activeLessonId);
    const pairs = lvl?.question?.pairs || [];

    if (side === "left") {
      if (state.matchedLeftMap[itemValue]) return;
      state.selectedLeftMatch = itemValue;
      window.playGoChime("step");
      render();
    } else if (side === "right" && state.selectedLeftMatch) {
      const pairObj = pairs.find((p) => p.left === state.selectedLeftMatch);
      if (pairObj && pairObj.right === itemValue) {
        state.matchedLeftMap[state.selectedLeftMatch] = itemValue;
        state.selectedLeftMatch = null;
        state.matchedPairsCount = Object.keys(state.matchedLeftMap).length;
        if (state.matchedPairsCount === pairs.length) {
          state.selectedAnswer = "All 3 Unit 1 LASA Pairs Matched";
        }
        window.playGoChime("correct");
      } else {
        state.selectedLeftMatch = null;
        window.playGoChime("incorrect");
      }
      render();
    }
  };

  /**
   * Submit & Evaluate Current Question (or Force Correct/Incorrect for testing)
   */
  window.checkLessonAnswer = function (forcedOutcome) {
    const lvl = DATA.levels.find((l) => l.id === state.activeLessonId);
    if (!lvl) return;

    let correct;
    if (forcedOutcome === "correct") {
      correct = true;
      state.selectedAnswer = lvl.question.correctAnswer;
    } else if (forcedOutcome === "incorrect") {
      correct = false;
      state.selectedAnswer = "Incorrect Choice";
    } else {
      if (lvl.mechanicType === "tall_man_guided") {
        correct = state.selectedAnswer.trim() === lvl.question.expectedSegment;
      } else if (lvl.mechanicType === "tall_man_mastery") {
        correct = state.selectedAnswer.trim() === lvl.question.expectedFull;
      } else {
        correct = state.selectedAnswer === lvl.question.correctAnswer;
      }
    }

    state.isSubmitted = true;
    state.isCorrect = correct;
    if (!correct && state.hearts > 1) {
      state.hearts--;
    }
    window.playGoChime(correct ? "correct" : "incorrect");
    render();
  };

  window.continueAfterFeedback = function () {
    const idx = DATA.levels.findIndex((l) => l.id === state.activeLessonId);
    if (state.isCorrect && idx + 1 < DATA.levels.length) {
      // Advance to next level to preview its unique mascot task briefing!
      window.launchGuidedLesson(DATA.levels[idx + 1].id);
    } else if (!state.isCorrect) {
      // Retry current level
      state.isSubmitted = false;
      state.selectedAnswer = "";
      render();
    } else {
      window.returnToLearnMap();
    }
  };

  /* ==========================================================================
     RENDERING
     ========================================================================== */

  function renderDevToolbar() {
    const levelQuickBtns = DATA.levels.map((l) => `
      <button
        type="button"
        class="dev-state-btn ${state.view === "lesson" && state.activeLessonId === l.id ? "active" : ""}"
        onclick="launchGuidedLesson('${l.id}')"
        title="Jump directly into ${l.title} with Pilly's level-specific guide"
      >
        Lvl ${l.levelNumber}
      </button>
    `).join("");

    return `
      <header class="dev-proto-toolbar" aria-label="Developer Prototype Switcher">
        <div style="display: flex; align-items: center; gap: 0.65rem;">
          <a href="../index.html" class="dev-hub-link">🏠 All Prototypes Hub</a>
          <strong style="font-size: 0.86rem; color: #4ee3c1;">Prototype 4: Original UI + Mascot Onboarding & Level Guide</strong>
        </div>

        <div class="dev-state-pills" aria-label="Switch Onboarding vs Returning vs Levels">
          <button
            type="button"
            class="dev-state-btn ${state.view === "learn" && state.isFirstTimeMode ? "active" : ""}"
            onclick="setOnboardingMode(true)"
          >
            👋 /learn (First-Time Tour)
          </button>
          <button
            type="button"
            class="dev-state-btn ${state.view === "learn" && !state.isFirstTimeMode ? "active" : ""}"
            onclick="setOnboardingMode(false)"
          >
            🗺️ /learn (Area "1" Dock)
          </button>
          <span style="color: var(--border-color); padding: 0 0.2rem;">|</span>
          ${levelQuickBtns}
        </div>
      </header>
    `;
  }

  /**
   * Render Exact Original Left Sidebar
   */
  function renderOriginalSidebar() {
    const treeItemsHtml = DATA.levels.map((l) => {
      const lvlState = state.isFirstTimeMode ? l.firstTimeState : l.defaultState;
      const isComplete = lvlState === "completed";
      const isCurrent = lvlState === "active";
      return `
        <button
          type="button"
          class="orig-tree-level-btn ${isComplete ? "completed" : ""} ${isCurrent ? "active" : ""}"
          onclick="launchGuidedLesson('${l.id}')"
        >
          <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
            <strong>${l.code}</strong> ${l.title}
          </span>
          <span>${isComplete ? "✓" : isCurrent ? "●" : "🔒"}</span>
        </button>
      `;
    }).join("");

    return `
      <aside class="orig-sidebar" aria-label="Main Navigation">
        <div class="orig-sidebar-logo" onclick="returnToLearnMap()" style="cursor:pointer;">
          <img src="../../src/assets/mascot/mascot_fill.png" alt="LASA-Quest" onerror="this.style.display='none'" />
          <span>LASA-Quest</span>
        </div>

        <ul class="orig-nav-list">
          <li><button type="button" class="orig-nav-item active" onclick="returnToLearnMap()"><span>📖</span><span>LEARN</span></button></li>
          <li><button type="button" class="orig-nav-item" onclick="returnToLearnMap()"><span>🏋️</span><span>PRACTICE</span></button></li>
          <li><button type="button" class="orig-nav-item" onclick="returnToLearnMap()"><span>🎬</span><span>STORYBOARD</span></button></li>
          <li><button type="button" class="orig-nav-item" onclick="returnToLearnMap()"><span>🏆</span><span>QUESTS</span></button></li>
          <li><button type="button" class="orig-nav-item" onclick="returnToLearnMap()"><span>🛍️</span><span>SHOP</span></button></li>
          <li><button type="button" class="orig-nav-item" onclick="returnToLearnMap()"><span>👤</span><span>PROFILE</span></button></li>
        </ul>

        <div class="orig-tree-box">
          <div class="orig-tree-header">
            <span>CURRICULUM TREE</span>
            <span>⌄</span>
          </div>
          <div class="orig-tree-unit-row">
            <span class="orig-u1-pill">U1</span>
            <span>SECTION 1, UNIT 1</span>
          </div>
          <div style="margin-top: 0.35rem;">
            ${treeItemsHtml}
          </div>
        </div>

        <div class="orig-sidebar-footer">
          <div class="orig-account-card">
            <div style="width:32px; height:32px; border-radius:50%; background:rgba(43,182,150,0.2); display:flex; align-items:center; justify-content:center; color:#4ee3c1;">👤</div>
            <div>
              <div style="font-size:0.82rem; font-weight:800;">${DATA.user.displayName}</div>
              <div style="font-size:0.7rem; color:#4ee3c1;">👤 Profile & Stats</div>
            </div>
          </div>
        </div>
      </aside>
    `;
  }

  /**
   * Render Exact Original /learn Page + Mascot Guide in Area "1" & Beside Active Node
   */
  function renderOriginalLearnPage() {
    const tourStep = DATA.onboardingSteps[state.onboardingStepIdx] || DATA.onboardingSteps[0];
    const isGuidebookSpotlight = state.isFirstTimeMode && tourStep.targetElement === "guidebook_btn";
    const isLevel1Spotlight = state.isFirstTimeMode && tourStep.targetElement === "level_001_node";

    const nodesHtml = DATA.levels.map((lvl, idx) => {
      const nodeState = state.isFirstTimeMode ? lvl.firstTimeState : lvl.defaultState;
      const isCompleted = nodeState === "completed";
      const isActive = nodeState === "active";
      const isThisSpotlighted =
        (isLevel1Spotlight && lvl.id === "level_001") ||
        (!state.isFirstTimeMode && lvl.id === "level_003");

      const iconHtml = isCompleted
        ? `<span style="font-size:2rem; font-weight:900;">✓</span>`
        : isActive
        ? `<span style="font-size:2rem;">★</span>`
        : `<span style="font-size:1.65rem;">🔒</span>`;

      const xpBadgeHtml = isActive ? `<span class="orig-node-xp-pill">+${lvl.xp} XP</span>` : "";

      const starsPillHtml = isCompleted
        ? lvl.stars === 4
          ? `<div class="orig-node-stars-pill platinum">✨ ★★★ 100%</div>`
          : `<div class="orig-node-stars-pill">★★★</div>`
        : "";

      // Floating Mascot Callout right beside the target Level Circle Node!
      const sideCalloutHtml = isThisSpotlighted
        ? `
          <div class="node-side-mascot-callout" onclick="launchGuidedLesson('${lvl.id}')" style="cursor:pointer;">
            <img src="../../src/assets/mascot/mascot_main.png" alt="Pilly" style="width:44px; height:44px; object-fit:contain;" onerror="this.outerHTML='<span>🐳</span>'" />
            <div style="text-align:left;">
              <div style="font-size:0.68rem; font-weight:900; color:#fde047; text-transform:uppercase;">
                ${state.isFirstTimeMode ? "👈 First Time Here!" : "👈 Current Shift"}
              </div>
              <div style="font-size:0.76rem; font-weight:800; color:#fff; line-height:1.25;">
                ${state.isFirstTimeMode ? "Click Level 1 to start your first guided lesson!" : "Click Level 3 to practice audio orders with me!"}
              </div>
            </div>
          </div>
        `
        : "";

      const connectorHtml =
        idx < DATA.levels.length - 1
          ? `<div class="orig-node-connector ${isCompleted ? "" : "locked"}"></div>`
          : "";

      return `
        <div class="orig-node-wrapper" id="${lvl.id}">
          <div style="position: relative; display: flex; align-items: center; justify-content: center;">
            <button
              type="button"
              class="orig-node-btn state-${nodeState} ${isLevel1Spotlight && lvl.id === "level_001" ? "spotlight-ring" : ""}"
              onclick="launchGuidedLesson('${lvl.id}')"
              aria-label="${lvl.title}"
            >
              ${xpBadgeHtml}
              ${iconHtml}
            </button>
            ${sideCalloutHtml}
          </div>

          ${starsPillHtml}
          <div class="orig-node-title">${lvl.title}</div>
        </div>
        ${connectorHtml}
      `;
    }).join("");

    // AREA "1" (Right Rail below Pharmacy Student card): Mascot Companion-Mentor Card
    const focusedLvl = DATA.levels.find((l) => l.id === state.focusedLevelId) || DATA.levels[0];

    const area1ContentHtml = state.isFirstTimeMode
      ? `
        <div class="area-1-mascot-dock spotlight-active" id="area-1-mascot">
          <div style="display:flex; align-items:center; justify-content:space-between;">
            <span class="area-1-badge">👋 First-Time Player Onboarding (Step ${tourStep.stepNumber}/3)</span>
          </div>

          <div class="area-1-character-row">
            <img src="../../src/assets/mascot/${tourStep.expression === "excited" ? "mascot_energy.png" : "mascot_main.png"}" alt="Pilly Mascot" class="area-1-mascot-img" onerror="this.outerHTML='<span style=font-size:3rem>🐳</span>'" />
            <div>
              <div style="font-size:0.75rem; font-weight:900; color:#fde047; text-transform:uppercase;">
                ${tourStep.emote} Pilly • Companion-Mentor
              </div>
              <h3 style="font-size:1.05rem; font-weight:900; margin-top:2px;">${tourStep.headline}</h3>
            </div>
          </div>

          <div class="area-1-speech-bubble">
            "${tourStep.text}"
          </div>

          <div style="display:flex; flex-direction:column; gap:0.5rem;">
            <button type="button" class="duo-btn duo-btn-gold" style="width:100%;" onclick="nextOnboardingStep()">
              ${tourStep.ctaLabel}
            </button>
            <div style="display:flex; justify-content:space-between; gap:0.4rem;">
              ${DATA.onboardingSteps.map((st, sIdx) => `
                <button
                  type="button"
                  class="dev-state-btn ${state.onboardingStepIdx === sIdx ? "active" : ""}"
                  style="flex:1; background:rgba(15,23,42,0.7); border:1px solid var(--border-color);"
                  onclick="setOnboardingStep(${sIdx})"
                >
                  Step ${st.stepNumber}
                </button>
              `).join("")}
            </div>
          </div>
        </div>
      `
      : `
        <div class="area-1-mascot-dock" id="area-1-mascot">
          <span class="area-1-badge">🐳 Area "1" • Companion-Mentor Guide</span>

          <div class="area-1-character-row">
            <img src="../../src/assets/mascot/mascot_main.png" alt="Pilly Mascot" class="area-1-mascot-img" onerror="this.outerHTML='<span style=font-size:3rem>🐳</span>'" />
            <div>
              <div style="font-size:0.74rem; font-weight:900; color:#4ee3c1; text-transform:uppercase;">
                Ready for Your Shift!
              </div>
              <h3 style="font-size:1.02rem; font-weight:900; margin-top:2px;">${focusedLvl.title}</h3>
            </div>
          </div>

          <div class="area-1-speech-bubble">
            "${focusedLvl.area1PreviewNote} Click any level circle on the left (or below) and I'll guide you through its task!"
          </div>

          <div style="display:flex; flex-direction:column; gap:0.5rem;">
            <button type="button" class="duo-btn duo-btn-primary" style="width:100%;" onclick="launchGuidedLesson('${focusedLvl.id}')">
              ▶ Enter ${focusedLvl.code} with Pilly
            </button>
            <button type="button" class="duo-btn duo-btn-surface" style="width:100%; padding:0.55rem; font-size:0.76rem;" onclick="setOnboardingMode(true)">
              👋 Replay First-Time Welcome Tour
            </button>
          </div>
        </div>
      `;

    return `
      <div class="orig-app-layout">
        ${renderOriginalSidebar()}

        <main class="orig-learn-main">
          <!-- Center Column: Exact Unit 1 Banner & Vertical Level Nodes -->
          <div class="orig-learn-center">
            <div class="orig-unit-banner">
              <div>
                <span class="orig-unit-meta-badge">${DATA.unit1.sectionBadge}</span>
                <h1 class="orig-unit-title">${DATA.unit1.title}</h1>
              </div>

              <div class="orig-banner-actions">
                <button type="button" class="orig-banner-btn" onclick="toggleGuidebookModal()">
                  <span>ⓘ</span><span>OVERVIEW</span>
                </button>
                <div style="position: relative;">
                  <button
                    type="button"
                    class="orig-banner-btn ${isGuidebookSpotlight ? "spotlight-ring" : ""}"
                    onclick="toggleGuidebookModal()"
                  >
                    <span>📖</span><span>GUIDEBOOK</span>
                  </button>
                  ${isGuidebookSpotlight ? `
                    <div class="floating-guide-pointer" style="top: 52px; right: 0;">
                      👆 Tap Guidebook to study Unit 1 pairs!
                    </div>
                  ` : ""}
                </div>
              </div>
            </div>

            <div class="orig-unit-divider">
              <span style="color: var(--color-accent);">✨</span>
              <span>${DATA.unit1.dividerMessage}</span>
            </div>

            <div class="orig-nodes-column">
              ${nodesHtml}
            </div>
          </div>

          <!-- Right Rail Column: Stats Card + Pharmacy Student Card + Area "1" Mascot Dock -->
          <aside class="orig-right-rail" aria-label="Right Info Bar and Mascot Area 1">
            <div class="orig-stats-card">
              <div class="orig-stats-row">
                <span title="Streak">🔥 ${DATA.user.streak}</span>
                <span title="Hearts" style="color:#ff4b4b;">❤️ ${state.hearts}</span>
                <span title="Diamonds" style="color:#38bdf8;">💎 ${DATA.user.diamonds}</span>
              </div>
            </div>

            <div class="orig-profile-card">
              <div class="orig-avatar-circle">🧑‍⚕️</div>
              <div>
                <div style="font-size:0.95rem; font-weight:900;">${DATA.user.displayName}</div>
                <div style="font-size:0.78rem; color:var(--text-muted);">${DATA.user.handle}</div>
              </div>
            </div>

            <!-- AREA "1" FROM SCREENSHOT: MASCOT COMPANION-MENTOR DOCK -->
            ${area1ContentHtml}
          </aside>
        </main>
      </div>
    `;
  }

  /**
   * Render Original /lesson View + Level-Specific Mascot Task Coach, Visual Pointers & Feedback Drawer
   */
  function renderGuidedLessonPage() {
    const lvl = DATA.levels.find((l) => l.id === state.activeLessonId) || DATA.levels[0];
    const q = lvl.question;
    const brief = lvl.lessonBriefing;

    let questionBodyHtml = "";

    // 1. Multiple Choice / Tall Man Recognition (Levels 1 & 2)
    if (lvl.mechanicType === "multiple_choice" || lvl.mechanicType === "tall_man_mcq") {
      questionBodyHtml = `
        ${q.scenario ? `
          <div class="orig-scenario-banner">
            <strong style="color:#4ee3c1; font-size:0.74rem; text-transform:uppercase; display:block; margin-bottom:2px;">● Clinical Context</strong>
            ${q.scenario}
          </div>
        ` : ""}

        <div class="orig-prompt-row">
          <h2 class="orig-prompt-title">${formatTallMan(q.prompt)}</h2>
          <div style="position: relative;">
            <button
              type="button"
              class="orig-speaker-btn ${state.showVisualPointers && brief.pointerTarget === "audio_btn" ? "spotlight-ring" : ""}"
              onclick="playGoDrugAudio('${q.audioDrug}', event)"
              title="Play medication pronunciation"
            >
              🔊
            </button>
            ${state.showVisualPointers && brief.pointerTarget === "audio_btn" ? `
              <div class="floating-guide-pointer" style="top: -42px; right: 0;">
                ${brief.pointerLabel}
              </div>
            ` : ""}
          </div>
        </div>

        <div style="position: relative;">
          ${state.showVisualPointers && brief.pointerTarget === "choices_grid" ? `
            <div class="floating-guide-pointer" style="top: -36px; left: 16px;">
              ${brief.pointerLabel}
            </div>
          ` : ""}
          <div class="orig-choices-grid">
            ${q.choices.map((ch, idx) => `
              <button
                type="button"
                class="orig-choice-btn ${state.selectedAnswer === ch ? "selected" : ""}"
                onclick="selectLessonChoice('${ch}')"
              >
                <span class="orig-choice-index">${idx + 1}</span>
                <span>${formatTallMan(ch)}</span>
              </button>
            `).join("")}
          </div>
        </div>
      `;
    }

    // 2. Sound-Alike Audio Read-Back Deck (Level 3)
    else if (lvl.mechanicType === "sound_alike") {
      questionBodyHtml = `
        <div class="area-1-badge" style="margin-bottom:0.65rem;">📞 SIMULATED ORAL ORDER • VERIFY READ-BACK</div>
        <h2 class="orig-prompt-title" style="margin-bottom:1rem;">${q.prompt}</h2>

        <div
          style="position:relative; background:var(--bg-page); border:2px solid var(--border-color); border-radius:16px; padding:1.1rem; margin-bottom:1.15rem;"
          class="${state.showVisualPointers ? "spotlight-ring" : ""}"
        >
          ${state.showVisualPointers ? `
            <div class="floating-guide-pointer" style="top: -36px; left: 16px;">
              ${brief.pointerLabel}
            </div>
          ` : ""}
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.75rem;">
            <span style="font-size:0.78rem; font-weight:800; color:var(--text-muted);">Incoming Verbal Prescription Order</span>
            <button type="button" class="dev-state-btn active" onclick="toggleAudioSpeed('${q.audioDrug}')">
              ↺ ${state.playbackSpeed < 1.0 ? "0.75x Slow" : "1.0x Normal"}
            </button>
          </div>
          <button
            type="button"
            class="duo-btn duo-btn-primary"
            style="width:100%; padding:1rem;"
            onclick="playGoDrugAudio('${q.audioDrug}', event)"
          >
            🔊 TAP TO HEAR SPOKEN DRUG
          </button>
        </div>

        <div class="orig-choices-grid">
          ${q.choices.map((ch, idx) => `
            <button
              type="button"
              class="orig-choice-btn ${state.selectedAnswer === ch ? "selected" : ""}"
              onclick="selectLessonChoice('${ch}')"
            >
              <span class="orig-choice-index">${idx + 1}</span>
              <span>${formatTallMan(ch)}</span>
            </button>
          `).join("")}
        </div>
      `;
    }

    // 3. Guided or Mastery Tall Man Construction (Levels 4 & 6)
    else if (lvl.mechanicType === "tall_man_guided" || lvl.mechanicType === "tall_man_mastery") {
      const isMastery = lvl.mechanicType === "tall_man_mastery";
      const livePreview = isMastery
        ? (state.selectedAnswer || "predni____")
        : `${q.prefix}${state.selectedAnswer ? state.selectedAnswer.toUpperCase() : "____"}${q.suffix}`;

      questionBodyHtml = `
        <div class="area-1-badge" style="margin-bottom:0.65rem;">
          ${isMastery ? "🏆 UNIT MASTERY • UNASSISTED TALL MAN RETRIEVAL" : "✨ GUIDED PRACTICE • TALL MAN CONSTRUCTION"}
        </div>
        <h2 class="orig-prompt-title" style="margin-bottom:0.9rem;">
          ${isMastery ? "Type the complete drug name with exact Tall Man capitalization:" : "Type the distinguishing uppercase Tall Man letters:"}
        </h2>

        <div style="background:var(--bg-page); border:2px solid var(--border-color); border-radius:14px; padding:0.85rem 1.1rem; display:flex; align-items:center; justify-content:space-between; margin-bottom:1.1rem;">
          <span style="font-size:1.15rem; font-weight:900; letter-spacing:0.03em;">${q.standardName}</span>
          <button type="button" class="orig-speaker-btn" style="width:38px; height:38px;" onclick="playGoDrugAudio('${q.audioDrug}', event)">🔊</button>
        </div>

        <div style="position:relative; background:var(--bg-page); border:2px solid var(--border-color); border-radius:16px; padding:1.2rem; margin-bottom:0.85rem;" class="${state.showVisualPointers ? "spotlight-ring" : ""}">
          ${state.showVisualPointers ? `
            <div class="floating-guide-pointer" style="top: -36px; left: 16px;">
              ${brief.pointerLabel}
            </div>
          ` : ""}

          <div style="display:flex; align-items:center; justify-content:center; gap:0.4rem; font-size:1.35rem; font-weight:900;">
            ${!isMastery && q.prefix ? `<span style="color:var(--text-muted);">${q.prefix}</span>` : ""}
            <input
              type="text"
              value="${state.selectedAnswer}"
              oninput="updateTallManInput(this.value)"
              placeholder="${isMastery ? "e.g. predniSONE" : "____"}"
              style="background:var(--bg-surface); border:2px solid var(--color-primary); color:#fde047; border-radius:10px; padding:0.45rem 0.8rem; font-size:1.2rem; font-weight:900; width:${isMastery ? "220px" : "135px"}; text-align:center;"
            />
            ${!isMastery && q.suffix ? `<span style="color:var(--text-muted);">${q.suffix}</span>` : ""}
          </div>

          <div style="margin-top:0.85rem; text-align:center; font-size:0.88rem; color:var(--text-muted);">
            Live Preview: <strong style="color:#fff; font-size:1.05rem;">${formatTallMan(livePreview)}</strong>
          </div>

          <div style="display:flex; justify-content:center; gap:0.45rem; margin-top:0.75rem; flex-wrap:wrap;">
            ${(isMastery ? ["predniSONE", "prednisoLONE"] : ["ALAZINE", "OXY"]).map((chip) => `
              <button type="button" class="dev-state-btn" style="background:var(--bg-surface); border:1px solid var(--border-color);" onclick="updateTallManInput('${chip}')">
                Quick Fill: ${chip}
              </button>
            `).join("")}
          </div>
        </div>
      `;
    }

    // 4. Two-Column Pair Matching (Level 5)
    else if (lvl.mechanicType === "matching") {
      const pairs = q.pairs || [];
      const rightCol = [pairs[1].right, pairs[0].right, pairs[2].right];

      questionBodyHtml = `
        <h2 class="orig-prompt-title" style="margin-bottom:0.35rem;">${q.prompt}</h2>
        <p style="font-size:0.84rem; color:var(--text-muted); margin-bottom:1rem;">
          Select a medication on the left, then tap its look-alike counterpart on the right (${state.matchedPairsCount} / ${pairs.length} Matched).
        </p>

        <div style="position:relative; display:grid; grid-template-columns:1fr 1fr; gap:1rem;" class="${state.showVisualPointers ? "spotlight-ring" : ""}">
          ${state.showVisualPointers ? `
            <div class="floating-guide-pointer" style="top: -38px; left: 16px;">
              ${brief.pointerLabel}
            </div>
          ` : ""}

          <div style="display:flex; flex-direction:column; gap:0.55rem;">
            <span style="font-size:0.72rem; font-weight:900; color:var(--text-muted); text-transform:uppercase;">Primary Medication</span>
            ${pairs.map((p) => {
              const isDone = Boolean(state.matchedLeftMap[p.left]);
              const isSel = state.selectedLeftMatch === p.left;
              return `
                <button
                  type="button"
                  class="orig-choice-btn ${isSel || isDone ? "selected" : ""}"
                  style="${isDone ? "opacity:0.6;" : ""}"
                  onclick="handleMatchClick('left', '${p.left}')"
                >
                  <span>${isDone ? "✓" : "💊"}</span>
                  <span>${formatTallMan(p.left)}</span>
                </button>
              `;
            }).join("")}
          </div>

          <div style="display:flex; flex-direction:column; gap:0.55rem;">
            <span style="font-size:0.72rem; font-weight:900; color:var(--text-muted); text-transform:uppercase;">Confused Counterpart</span>
            ${rightCol.map((rItem) => {
              const isDone = Object.values(state.matchedLeftMap).includes(rItem);
              return `
                <button
                  type="button"
                  class="orig-choice-btn ${isDone ? "selected" : ""}"
                  style="${isDone ? "opacity:0.6;" : ""}"
                  onclick="handleMatchClick('right', '${rItem}')"
                >
                  <span>${isDone ? "✓" : "⚠️"}</span>
                  <span>${formatTallMan(rItem)}</span>
                </button>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    return `
      <div class="orig-lesson-runner">
        <!-- Original Lesson Header Bar -->
        <header class="orig-lesson-header">
          <button
            type="button"
            class="duo-btn duo-btn-surface"
            style="padding: 0.4rem 0.75rem; font-size: 0.85rem;"
            onclick="returnToLearnMap()"
            title="Exit to /learn"
          >
            ✕ Exit to /learn
          </button>

          <div class="orig-progress-track">
            <div class="orig-progress-fill" style="width: ${state.isSubmitted ? "100%" : "45%"};"></div>
          </div>

          <div style="display:flex; align-items:center; gap:0.85rem; font-weight:900;">
            ${lvl.isMastery ? `<span class="area-1-badge" style="margin:0; color:#fde047; border-color:#f0b429;">🏆 CAPSTONE</span>` : ""}
            <span style="color:#ff4b4b; font-size:1.05rem;">❤️ ${state.hearts}</span>
          </div>
        </header>

        <!-- Lesson Main Stage: Left Mascot Task Coach + Right Original Question Card -->
        <main class="orig-lesson-stage">
          <!-- LEFT: Level-Specific Mascot Companion Coach -->
          <aside class="in-lesson-mascot-coach" aria-label="Pilly Level Task Guide">
            <span class="area-1-badge">🐳 Pilly • Level ${lvl.levelNumber} Guide</span>

            <div style="display:flex; align-items:center; gap:0.75rem; margin-bottom:0.35rem;">
              <img
                src="../../src/assets/mascot/${state.isSubmitted && state.isCorrect ? "mascot_energy.png" : "mascot_main.png"}"
                alt="Pilly Mascot"
                style="width:68px; height:68px; object-fit:contain;"
                onerror="this.outerHTML='<span style=font-size:2.6rem>🐳</span>'"
              />
              <div>
                <div style="font-size:0.72rem; font-weight:900; color:#fde047; text-transform:uppercase;">
                  ${lvl.code} • ${lvl.mechanicType.replace(/_/g, " ")}
                </div>
                <h3 style="font-size:0.98rem; font-weight:900; line-height:1.25;">${brief.headline}</h3>
              </div>
            </div>

            <div class="coach-task-box">
              "${brief.text}"
            </div>

            ${state.showHintBubble ? `
              <div style="background:rgba(240,180,41,0.14); border:1.5px solid #f0b429; border-radius:12px; padding:0.7rem 0.85rem; font-size:0.8rem; color:#fef08a; margin-bottom:0.65rem;">
                💡 <strong>Pilly's Clinical Hint:</strong><br/>
                ${formatTallMan(lvl.mascotHint)}
              </div>
            ` : ""}

            <div style="display:flex; flex-direction:column; gap:0.45rem;">
              <button type="button" class="duo-btn duo-btn-surface" style="width:100%; padding:0.5rem; font-size:0.75rem;" onclick="toggleMascotHint()">
                💡 ${state.showHintBubble ? "Hide Clinical Hint" : "Ask Pilly for a Hint"}
              </button>
              <button type="button" class="duo-btn duo-btn-surface" style="width:100%; padding:0.5rem; font-size:0.75rem;" onclick="toggleVisualPointers()">
                🎯 ${state.showVisualPointers ? "Hide Visual Pointer" : "Show Visual Pointer"}
              </button>
            </div>
          </aside>

          <!-- RIGHT: Original LASA-Quest Question Card -->
          <section class="orig-question-card" aria-label="Lesson Exercise Card">
            ${questionBodyHtml}
          </section>
        </main>

        <!-- Bottom Action Footer OR Original FeedbackDrawer with Mascot Reaction -->
        ${!state.isSubmitted ? `
          <footer class="orig-lesson-footer">
            <div style="max-width:960px; margin:0 auto; display:flex; align-items:center; justify-content:space-between; gap:1rem; flex-wrap:wrap;">
              <div style="display:flex; align-items:center; gap:0.45rem;">
                <span style="font-size:0.75rem; color:var(--text-muted); font-weight:800;">Dev Quick-Test:</span>
                <button type="button" class="dev-state-btn" style="background:rgba(45,171,105,0.18); color:#4ade80;" onclick="checkLessonAnswer('correct')">
                  ✓ Force Correct
                </button>
                <button type="button" class="dev-state-btn" style="background:rgba(239,68,68,0.18); color:#f87171;" onclick="checkLessonAnswer('incorrect')">
                  ✗ Force Mistake
                </button>
              </div>

              <button
                type="button"
                class="duo-btn duo-btn-primary"
                ${!state.selectedAnswer ? "disabled style='opacity:0.45; cursor:not-allowed;'" : ""}
                onclick="checkLessonAnswer()"
              >
                CHECK ANSWER
              </button>
            </div>
          </footer>
        ` : `
          <aside class="orig-feedback-drawer ${state.isCorrect ? "correct" : "incorrect"}" role="status">
            <div style="max-width:960px; margin:0 auto; display:flex; align-items:center; justify-content:space-between; gap:1.25rem; flex-wrap:wrap;">
              <div style="display:flex; align-items:center; gap:1rem; flex:1; min-width:260px;">
                <img
                  src="../../src/assets/mascot/${state.isCorrect ? "mascot_energy.png" : "mascot_main.png"}"
                  alt="Pilly Reaction"
                  style="width:64px; height:64px; object-fit:contain; flex-shrink:0;"
                  onerror="this.outerHTML='<span style=font-size:2.4rem>🐳</span>'"
                />
                <div>
                  <h3 style="font-size:1.15rem; font-weight:900; color:${state.isCorrect ? "#4ade80" : "#fca5a5"};">
                    ${state.isCorrect ? "🎉 Pilly: Excellent work! Spot-on vigilance!" : "💙 Pilly: Hold on—let's review the correct Tall Man form:"}
                  </h3>
                  <div style="font-size:0.95rem; font-weight:900; margin:2px 0;">
                    Solution: ${formatTallMan(q.correctAnswer)}
                  </div>
                  <p style="font-size:0.82rem; color:var(--text-light); line-height:1.4;">
                    ${formatTallMan(q.explanation)} — <em>${q.riskSummary}</em>
                  </p>
                </div>
              </div>

              <button
                type="button"
                class="duo-btn ${state.isCorrect ? "duo-btn-primary" : "duo-btn-danger"}"
                onclick="continueAfterFeedback()"
              >
                ${state.isCorrect ? "NEXT LEVEL TASK ▶" : "TRY AGAIN ↺"}
              </button>
            </div>
          </aside>
        `}
      </div>
    `;
  }

  function renderGuidebookModal() {
    if (!state.showGuidebookModal) return "";
    return `
      <div style="position:fixed; inset:0; z-index:500; background:rgba(7,12,23,0.82); backdrop-filter:blur(5px); display:flex; align-items:center; justify-content:center; padding:1rem;" onclick="if(event.target===this) toggleGuidebookModal()">
        <div style="background:var(--bg-surface); border:2px solid var(--border-color); border-radius:20px; max-width:560px; width:100%; padding:1.4rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.85rem; padding-bottom:0.65rem; border-bottom:1px solid var(--border-color);">
            <div>
              <span class="area-1-badge" style="margin:0;">📖 Unit 1 Guidebook</span>
              <h2 style="font-size:1.2rem; font-weight:900; margin-top:0.25rem;">${DATA.unit1.title}</h2>
            </div>
            <button type="button" class="dev-state-btn" onclick="toggleGuidebookModal()">✕</button>
          </div>
          <div style="display:flex; flex-direction:column; gap:0.55rem; margin-bottom:1.1rem;">
            ${DATA.unit1.guidebookPairs.map((p) => `
              <div style="background:var(--bg-page); border:1px solid var(--border-color); border-radius:12px; padding:0.65rem 0.9rem; display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">
                <span style="font-size:0.92rem; font-weight:900;">${formatTallMan(p.primary)} <span style="color:var(--text-muted);">vs</span> ${formatTallMan(p.counterpart)}</span>
                <span style="font-size:0.75rem; color:var(--text-muted);">${p.note}</span>
              </div>
            `).join("")}
          </div>
          <button type="button" class="duo-btn duo-btn-primary" style="width:100%;" onclick="toggleGuidebookModal()">
            Got It — Back to /learn
          </button>
        </div>
      </div>
    `;
  }

  function render() {
    const root = document.getElementById("guided-original-root");
    if (!root) return;

    root.innerHTML = `
      ${renderDevToolbar()}
      ${state.view === "learn" ? renderOriginalLearnPage() : renderGuidedLessonPage()}
      ${renderGuidebookModal()}
    `;
  }

  document.addEventListener("DOMContentLoaded", render);
})();
