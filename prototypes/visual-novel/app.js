/**
 * LASA-Quest — Visual Novel Mascot Demo
 * Tactile Drag-and-Drop Dispensing Workbench + Visual Novel Controller
 * Eliminates duplicate cards: uses one cohesive Pharmacy Workbench with a
 * Paper Rx Clipboard, Dispensing Drop Tray, and 3D Draggable Amber Medication Vials.
 */

(function () {
  const DATA = window.LASA_VN_DATA;

  const state = {
    mode: "hub", // "hub" | "A" | "B" | "C"
    showBackground: false,
    mobilePortrait: false,
    sceneIndex: 0, // 0..5 (Scenes 1..6)
    stepIndex: 0,
    currentExpression: "greeting",
    spotlightProp: null, // "prop_rx" | "prop_bottle_a" | "prop_bottle_b" | null

    // Scene 2 Choice state
    selectedChoiceId: null,

    // Scene 3 Inspection state
    inspectedProps: { prop_rx: false, prop_bottle_a: false, prop_bottle_b: false },
    activePropId: null,

    // Scene 4 & 5 Drag-and-Drop Dispensing Tray state
    dispensedBottleId: null, // "prop_bottle_a" | "prop_bottle_b" | null
    isDraggingOverTray: false,
    feedbackOutcome: "correct", // "correct" | "incorrect"

    // Typewriter state
    displayedText: "",
    fullTargetText: "",
    isTyping: false
  };

  let typewriterTimer = null;
  let draggedBottleId = null;

  function formatTallMan(text) {
    if (!text) return "";
    return String(text)
      .replace(/hydrALAZINE/g, 'hydr<span class="tm-highlight">ALAZINE</span>')
      .replace(/hydrOXYzine/g, 'hydr<span class="tm-highlight">OXY</span>zine');
  }

  window.playVnChime = function (type) {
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

  window.playDrugPronunciation = function (drugSlug, evt) {
    if (evt && evt.stopPropagation) evt.stopPropagation();
    try {
      const audio = new Audio(`../../public/audio/lasa/${drugSlug}.mp3`);
      audio.play().catch(() => window.playVnChime("step"));
    } catch {
      window.playVnChime("step");
    }
  };

  function startTypewriter(lineText, expressionId, spotlightProp) {
    if (typewriterTimer) {
      clearInterval(typewriterTimer);
      typewriterTimer = null;
    }
    state.currentExpression = expressionId || "greeting";
    state.spotlightProp = spotlightProp !== undefined ? spotlightProp : null;
    state.fullTargetText = lineText || "";

    if (typeof window.__VN_INSTANT_TEXT__ !== "undefined" && window.__VN_INSTANT_TEXT__) {
      state.displayedText = state.fullTargetText;
      state.isTyping = false;
      render();
      return;
    }

    state.displayedText = "";
    state.isTyping = true;
    let idx = 0;
    render();

    typewriterTimer = setInterval(() => {
      idx += 3;
      if (idx >= state.fullTargetText.length) {
        state.displayedText = state.fullTargetText;
        state.isTyping = false;
        clearInterval(typewriterTimer);
        typewriterTimer = null;
      } else {
        state.displayedText = state.fullTargetText.slice(0, idx);
      }
      const el = document.getElementById("vn-live-text");
      if (el) {
        el.innerHTML =
          formatTallMan(state.displayedText) +
          (state.isTyping ? '<span class="vn-cursor-blink">▌</span>' : '<span class="vn-cursor-blink">▼</span>');
      }
    }, 16);
  }

  window.completeTypewriterIfActive = function () {
    if (state.isTyping) {
      if (typewriterTimer) clearInterval(typewriterTimer);
      typewriterTimer = null;
      state.displayedText = state.fullTargetText;
      state.isTyping = false;
      render();
      return true;
    }
    return false;
  };

  function syncSceneLine() {
    const sc = DATA.scenes[state.sceneIndex];
    if (!sc) return;

    if (sc.number === 1) {
      const st = sc.steps[state.stepIndex] || sc.steps[0];
      startTypewriter(st.text, st.expression, st.spotlightProp);
    } else if (sc.number === 2) {
      if (!state.selectedChoiceId) {
        startTypewriter(sc.promptLine.text, sc.promptLine.expression, sc.promptLine.spotlightProp);
      } else {
        const ch = sc.choices.find((c) => c.id === state.selectedChoiceId);
        if (ch) {
          startTypewriter(ch.replyText, ch.mascotExpression, ch.spotlightProp);
        }
      }
    } else if (sc.number === 3) {
      if (!state.activePropId) {
        startTypewriter(sc.introLine.text, sc.introLine.expression, sc.introLine.spotlightProp);
      } else {
        const prop = DATA.stageProps.find((p) => p.id === state.activePropId);
        if (prop) {
          startTypewriter(prop.mascotLine, prop.mascotExpression, prop.id);
        }
      }
    } else if (sc.number === 4) {
      startTypewriter(
        "Drag the right 25 mg bottle from Bin H-14 into the Rx #409 Dispensing Tray!",
        "mentor",
        null
      );
    } else if (sc.number === 5) {
      const br = sc.branches[state.feedbackOutcome] || sc.branches.correct;
      startTypewriter(br.mascotLine, br.expression, br.spotlightProp);
    } else if (sc.number === 6) {
      const st = sc.steps[0];
      startTypewriter(st.text, st.expression, null);
    }
  }

  window.switchVnVariant = function (variantCode) {
    state.mode = variantCode;
    if (variantCode !== "hub") {
      syncSceneLine();
    } else {
      if (typewriterTimer) clearInterval(typewriterTimer);
      render();
    }
  };

  window.toggleVnBackground = function () {
    state.showBackground = !state.showBackground;
    render();
  };

  window.toggleMobilePortrait = function () {
    state.mobilePortrait = !state.mobilePortrait;
    render();
  };

  window.jumpToScene = function (idx) {
    if (idx < 0 || idx >= DATA.scenes.length) return;
    if (state.mode === "hub") state.mode = "A";
    state.sceneIndex = idx;
    state.stepIndex = 0;
    if (idx === 1) state.selectedChoiceId = null;
    if (idx === 2) state.activePropId = null;
    if (idx === 3) state.dispensedBottleId = null;
    window.playVnChime("step");
    syncSceneLine();
  };

  window.advanceDialogue = function () {
    if (window.completeTypewriterIfActive()) return;

    const sc = DATA.scenes[state.sceneIndex];
    if (!sc) return;
    window.playVnChime("step");

    if (sc.number === 1) {
      if (state.stepIndex + 1 < sc.steps.length) {
        state.stepIndex++;
        syncSceneLine();
      } else {
        window.jumpToScene(1);
      }
    } else if (sc.number === 2) {
      if (state.selectedChoiceId) {
        window.jumpToScene(2);
      }
    } else if (sc.number === 3) {
      window.jumpToScene(3);
    } else if (sc.number === 5) {
      window.jumpToScene(5);
    }
  };

  window.selectPlayerDialogueChoice = function (choiceId) {
    state.selectedChoiceId = choiceId;
    window.playVnChime("step");
    syncSceneLine();
  };

  window.tryAnotherDialogueBranch = function () {
    state.selectedChoiceId = null;
    syncSceneLine();
  };

  /**
   * Inspecting Rx #409 or a Bottle on the Workbench
   * (Or if already in Scene 4 Activity, clicking a bottle can also dispense it for touch accessibility!)
   */
  window.handleWorkbenchObjectClick = function (propId) {
    const normalizedId =
      propId === "ev_rx"
        ? "prop_rx"
        : propId === "ev_bottle_a"
        ? "prop_bottle_a"
        : propId === "ev_bottle_b"
        ? "prop_bottle_b"
        : propId;

    // If we are in Scene 4 (Dispensing Activity) and player taps a bottle, dispense it into the tray!
    if (state.sceneIndex === 3 && (normalizedId === "prop_bottle_a" || normalizedId === "prop_bottle_b")) {
      window.dispenseBottleIntoTray(normalizedId);
      return;
    }

    state.inspectedProps[normalizedId] = true;
    state.activePropId = normalizedId;
    if (state.sceneIndex < 2) state.sceneIndex = 2;
    window.playVnChime("step");
    syncSceneLine();
  };

  // Alias for backward compatibility with test scripts
  window.inspectEvidenceObject = window.handleWorkbenchObjectClick;

  /**
   * Drag-and-Drop Handlers for the 3D Amber Medication Vials -> Dispensing Tray
   */
  window.onVialDragStart = function (evt, bottlePropId) {
    draggedBottleId = bottlePropId;
    if (evt && evt.dataTransfer) {
      evt.dataTransfer.setData("text/plain", bottlePropId);
      evt.dataTransfer.effectAllowed = "move";
    }
  };

  window.onTrayDragOver = function (evt) {
    if (evt && evt.preventDefault) evt.preventDefault();
    if (!state.isDraggingOverTray) {
      state.isDraggingOverTray = true;
      const trayEl = document.getElementById("rx-dispensing-tray");
      if (trayEl) trayEl.classList.add("tray-drag-over");
    }
  };

  window.onTrayDragLeave = function () {
    state.isDraggingOverTray = false;
    const trayEl = document.getElementById("rx-dispensing-tray");
    if (trayEl) trayEl.classList.remove("tray-drag-over");
  };

  window.onTrayDrop = function (evt) {
    if (evt && evt.preventDefault) evt.preventDefault();
    state.isDraggingOverTray = false;
    const droppedId =
      (evt && evt.dataTransfer && evt.dataTransfer.getData("text/plain")) ||
      draggedBottleId;
    if (droppedId === "prop_bottle_a" || droppedId === "prop_bottle_b") {
      window.dispenseBottleIntoTray(droppedId);
    }
  };

  /**
   * Core Dispensing Action (Triggered by dropping a bottle into the Rx #409 Tray)
   */
  window.dispenseBottleIntoTray = function (bottlePropId) {
    const isCorrect =
      bottlePropId === "prop_bottle_a" ||
      bottlePropId === "pick_hydralazine" ||
      bottlePropId === "act_correct";

    state.dispensedBottleId = isCorrect ? "prop_bottle_a" : "prop_bottle_b";
    state.feedbackOutcome = isCorrect ? "correct" : "incorrect";
    state.sceneIndex = 4; // Transition smoothly to Scene 5 Feedback with the bottle sitting in the tray!
    window.playVnChime(isCorrect ? "correct" : "incorrect");
    syncSceneLine();
  };

  // Alias for test compatibility
  window.submitLearningActivityOption = window.dispenseBottleIntoTray;

  window.switchFeedbackOutcome = function (outcomeType) {
    state.feedbackOutcome = outcomeType;
    state.dispensedBottleId = outcomeType === "correct" ? "prop_bottle_a" : "prop_bottle_b";
    state.sceneIndex = 4;
    window.playVnChime(outcomeType === "correct" ? "correct" : "incorrect");
    syncSceneLine();
  };

  window.returnBottleToShelf = function () {
    state.dispensedBottleId = null;
    state.sceneIndex = 3; // Back to Scene 4 Activity to drag the other bottle
    window.playVnChime("step");
    syncSceneLine();
  };

  window.previewMascotExpression = function (exprId) {
    if (!DATA.expressions[exprId]) return;
    state.currentExpression = exprId;
    render();
  };

  window.restartConversation = function () {
    state.sceneIndex = 0;
    state.stepIndex = 0;
    state.selectedChoiceId = null;
    state.inspectedProps = { prop_rx: false, prop_bottle_a: false, prop_bottle_b: false };
    state.activePropId = null;
    state.dispensedBottleId = null;
    state.feedbackOutcome = "correct";
    if (state.mode === "hub") state.mode = "A";
    syncSceneLine();
  };

  /* ==========================================================================
     RENDERING
     ========================================================================== */

  function renderTopBar() {
    return `
      <header class="vn-top-bar" aria-label="Prototype Controls">
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <a href="../index.html" class="vn-tool-btn" style="text-decoration:none; border-color:#f0b429; color:#fde047;">🏠 All Prototypes Hub</a>
          <strong style="font-size: 0.88rem; color: #4ade80;">Prototype 2: Visual Novel Demo</strong>
        </div>

        <nav class="vn-variant-tabs" aria-label="Switch Variant">
          <button type="button" class="vn-variant-tab tab-hub ${state.mode === "hub" ? "active" : ""}" onclick="switchVnVariant('hub')">
            ⚖️ Variants
          </button>
          <button type="button" class="vn-variant-tab ${state.mode === "A" ? "active" : ""}" onclick="switchVnVariant('A')">
            🅰️ Classic VN
          </button>
          <button type="button" class="vn-variant-tab ${state.mode === "B" ? "active" : ""}" onclick="switchVnVariant('B')">
            🅱️ Modern Game
          </button>
          <button type="button" class="vn-variant-tab ${state.mode === "C" ? "active" : ""}" onclick="switchVnVariant('C')">
            🅲 Environmental VN
          </button>
        </nav>

        <div class="vn-tools-group">
          <button type="button" class="vn-tool-btn ${state.showBackground ? "active-tool" : ""}" onclick="toggleVnBackground()">
            🖼️ ${state.showBackground ? "BG: ON" : "BG: Blank"}
          </button>
          <button type="button" class="vn-tool-btn ${state.mobilePortrait ? "active-tool" : ""}" onclick="toggleMobilePortrait()">
            📱 ${state.mobilePortrait ? "Desktop" : "Mobile"}
          </button>
          <button type="button" class="vn-tool-btn" onclick="restartConversation()">
            ↺ Restart
          </button>
        </div>
      </header>
    `;
  }

  function renderHub() {
    const matrixRows = DATA.variantComparison.map((r) => `
      <tr>
        <td style="padding: 0.75rem; border-bottom: 1px solid var(--border-color); font-weight: 800; color: #fff;">${r.criterion}</td>
        <td style="padding: 0.75rem; border-bottom: 1px solid var(--border-color);">${r.varA}</td>
        <td style="padding: 0.75rem; border-bottom: 1px solid var(--border-color);">${r.varB}</td>
        <td style="padding: 0.75rem; border-bottom: 1px solid var(--border-color);">${r.varC}</td>
      </tr>
    `).join("");

    return `
      <main class="vn-hub-container">
        <section class="vn-hub-hero">
          <h1>Experience Visual Novel Mascot Conversations</h1>
          <p>
            Streamlined around <strong>"Show more, say less"</strong> with tactile 3D medication vials, a paper prescription clipboard,
            and interactive <strong>Drag-and-Drop Dispensing</strong> for <strong>hydrALAZINE</strong> vs <strong>hydrOXYzine</strong>.
          </p>
        </section>

        <section class="vn-variants-grid">
          <article class="vn-variant-card card-a">
            <div>
              <span style="color: #4ade80; font-size: 0.75rem; font-weight: 900; text-transform: uppercase;">🅰️ Variant A</span>
              <h2 style="font-size: 1.25rem; font-weight: 900; margin: 0.35rem 0;">Classic Visual Novel</h2>
              <p style="font-size: 0.88rem; color: var(--text-muted); line-height: 1.45;">
                Large mascot center-stage above a clean lower-third dialogue bar.
              </p>
            </div>
            <button type="button" class="duo-push-btn btn-emerald" onclick="switchVnVariant('A')">
              Open Variant A ➔
            </button>
          </article>

          <article class="vn-variant-card card-b">
            <div>
              <span style="color: #7dd3fc; font-size: 0.75rem; font-weight: 900; text-transform: uppercase;">🅱️ Variant B</span>
              <h2 style="font-size: 1.25rem; font-weight: 900; margin: 0.35rem 0;">Modern Game Dialogue</h2>
              <p style="font-size: 0.88rem; color: var(--text-muted); line-height: 1.45;">
                Floating rounded 3D adventure card with tactile Duolingo-style choice buttons.
              </p>
            </div>
            <button type="button" class="duo-push-btn btn-sky" onclick="switchVnVariant('B')">
              Open Variant B ➔
            </button>
          </article>

          <article class="vn-variant-card card-c">
            <div>
              <span style="color: #fde047; font-size: 0.75rem; font-weight: 900; text-transform: uppercase;">🅲 Variant C</span>
              <h2 style="font-size: 1.25rem; font-weight: 900; margin: 0.35rem 0;">Integrated Environmental VN</h2>
              <p style="font-size: 0.88rem; color: var(--text-muted); line-height: 1.45;">
                Pharmacy workbench stays active on stage while Pilly physically shifts and points to the bottles and tray.
              </p>
            </div>
            <button type="button" class="duo-push-btn btn-gold" onclick="switchVnVariant('C')">
              Open Variant C ➔
            </button>
          </article>
        </section>

        <section style="background: var(--bg-surface); border: 2px solid var(--border-color); border-radius: var(--radius-xl); padding: 1.35rem;">
          <h3 style="font-size: 1.1rem; font-weight: 900; margin-bottom: 0.75rem;">Quick Presentation Comparison</h3>
          <div style="overflow-x: auto;">
            <table style="width: 100%; border-collapse: collapse; font-size: 0.85rem; text-align: left;">
              <thead>
                <tr style="background: rgba(8,17,31,0.6);">
                  <th style="padding: 0.75rem;">Area</th>
                  <th style="padding: 0.75rem;">Variant A</th>
                  <th style="padding: 0.75rem;">Variant B</th>
                  <th style="padding: 0.75rem;">Variant C</th>
                </tr>
              </thead>
              <tbody>${matrixRows}</tbody>
            </table>
          </div>
        </section>
      </main>
    `;
  }

  function renderBackgroundLayer() {
    if (!state.showBackground) {
      return `<div class="pharmacy-blank-placeholder" aria-hidden="true"></div>`;
    }
    return `
      <div class="pharmacy-illustrated-backdrop" aria-hidden="true">
        <svg class="pharmacy-bg-svg" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice">
          <rect width="1200" height="460" fill="#10243d" />
          <g transform="translate(55, 90)" opacity="0.35">
            <rect width="260" height="290" rx="12" fill="#0b192c" stroke="#2dab69" stroke-width="2" />
            <line x1="16" y1="100" x2="244" y2="100" stroke="#28466e" stroke-width="4" />
            <line x1="16" y1="200" x2="244" y2="200" stroke="#2dab69" stroke-width="4" />
          </g>
          <g transform="translate(885, 90)" opacity="0.35">
            <rect width="260" height="290" rx="12" fill="#0b192c" stroke="#28466e" stroke-width="2" />
            <rect x="40" y="55" width="180" height="110" rx="10" fill="#0f172a" stroke="#38bdf8" stroke-width="2" />
          </g>
          <rect x="0" y="460" width="1200" height="260" fill="#0c1729" />
          <line x1="0" y1="460" x2="1200" y2="460" stroke="#2dab69" stroke-width="3" />
        </svg>
      </div>
    `;
  }

  function renderMinimalStageHeader() {
    const dotsHtml = DATA.scenes.map((sc, idx) => `
      <button
        type="button"
        class="vn-dot-btn ${state.sceneIndex === idx ? "active" : ""} ${idx < state.sceneIndex ? "done" : ""}"
        onclick="jumpToScene(${idx})"
      >
        ${sc.shortTitle}
      </button>
    `).join("");

    return `
      <div class="vn-minimal-header">
        <div class="vn-loc-pill">
          <span>🏥</span>
          <span>${DATA.meta.locationShort}</span>
          <span style="color: #f87171; margin-left: 0.35rem;">❤️ 5</span>
        </div>
        <div class="vn-scene-dots" aria-label="Scene Progress">
          ${dotsHtml}
        </div>
      </div>
    `;
  }

  /**
   * Renders a physical 3D Amber Medication Vial (draggable in Scene 4, inspectable in Scene 3)
   */
  function renderMedicationVial(prop, isActivityScene) {
    const isSpot = state.spotlightProp === prop.id || state.activePropId === prop.id;
    const isInsp = state.inspectedProps[prop.id];
    const isVasodilator = prop.id === "prop_bottle_a";

    return `
      <div
        class="medication-vial-obj ${isActivityScene ? "vial-draggable" : ""} ${isSpot ? "is-spotlighted" : ""} ${isInsp ? "is-inspected" : ""}"
        draggable="${isActivityScene ? "true" : "false"}"
        ondragstart="onVialDragStart(event, '${prop.id}')"
        onclick="handleWorkbenchObjectClick('${prop.id}')"
        role="button"
        tabindex="0"
        title="${isActivityScene ? `Drag ${prop.highlightText} into the Dispensing Tray (or tap to dispense)` : `Tap to inspect ${prop.highlightText}`}"
      >
        ${isActivityScene ? `
          <span class="vial-drag-cue">✋ Drag to Tray</span>
        ` : isSpot ? `
          <span class="vial-drag-cue">👈 Tap to Inspect</span>
        ` : ""}

        <div class="vial-white-cap"></div>
        <div class="vial-amber-body">
          <div class="vial-white-label ${isVasodilator ? "label-vasodilator" : "label-antihistamine"}">
            <div class="vial-label-top">
              <span>${prop.title}</span>
              ${isInsp ? `<span style="color:#16a34a;">✓ Checked</span>` : `<span>NDC 0143</span>`}
            </div>
            <div class="vial-drug-name">${formatTallMan(prop.highlightText)}</div>
            <div class="vial-strength-row">
              <span>25 mg Tablets</span>
              ${prop.audioDrug ? `
                <button
                  type="button"
                  class="vial-audio-mini"
                  onclick="playDrugPronunciation('${prop.audioDrug}', event)"
                  title="Hear pronunciation"
                >
                  🔊
                </button>
              ` : ""}
            </div>
          </div>

          <div class="vial-clinical-tag">
            ${prop.visualTag}
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Renders the unified Pharmacy Workbench (Left: Rx #409 Clipboard + Dispensing Tray | Right: Bin H-14 with 2 Amber Vials)
   * Zero duplicate cards! The exact same bottles you inspect in Scene 3 are the bottles you drag into the tray in Scene 4.
   */
  function renderPharmacyWorkbench(sc) {
    const isActivityScene = sc.number === 4;
    const isFeedbackScene = sc.number === 5;
    const bottleA = DATA.stageProps[1];
    const bottleB = DATA.stageProps[2];

    const dispensedBottle =
      state.dispensedBottleId === "prop_bottle_a"
        ? bottleA
        : state.dispensedBottleId === "prop_bottle_b"
        ? bottleB
        : null;

    // Filter shelf bottles so if one was dropped into the tray, it physically moves into the tray!
    const shelfBottles = [bottleA, bottleB].filter(
      (b) => !(isFeedbackScene && state.dispensedBottleId === b.id)
    );

    return `
      <div class="pharmacy-workbench-stage" aria-label="Interactive Pharmacy Counter Workbench">
        <!-- LEFT STATION: Rx #409 Paper Clipboard + Dispensing Drop Tray -->
        <div class="rx-order-station ${state.spotlightProp === "prop_rx" ? "is-spotlighted" : ""}">
          <div
            class="rx-paper-slip"
            onclick="handleWorkbenchObjectClick('prop_rx')"
            role="button"
            tabindex="0"
            title="Tap to inspect Prescription #RX-409"
          >
            <div class="rx-paper-header">
              <span>📋 PRESCRIPTION #RX-409</span>
              <span>${state.inspectedProps.prop_rx ? "✓ VERIFIED" : "PATIENT: M. SANTOS"}</span>
            </div>
            <div class="rx-paper-drug">
              <span>Rx: <strong>Hydralazine 25 mg PO</strong></span>
            </div>
            <div class="rx-paper-indication">
              <span>❤️ Indication: High Blood Pressure (Hypertension)</span>
            </div>
          </div>

          <!-- Dispensing Tray Drop Zone -->
          <div
            id="rx-dispensing-tray"
            class="dispensing-drop-tray ${isActivityScene ? "tray-ready" : ""}"
            ondragover="onTrayDragOver(event)"
            ondragleave="onTrayDragLeave(event)"
            ondrop="onTrayDrop(event)"
          >
            ${dispensedBottle && isFeedbackScene ? `
              <div style="display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 0.65rem;">
                <div style="display: flex; align-items: center; gap: 0.55rem; text-align: left;">
                  <span style="font-size: 1.5rem;">${state.feedbackOutcome === "correct" ? "✅" : "⚠️"}</span>
                  <div>
                    <div style="font-size: 0.7rem; font-weight: 900; text-transform: uppercase; color: ${state.feedbackOutcome === "correct" ? "#4ade80" : "#93c5fd"};">
                      Dispensed into Tray:
                    </div>
                    <div style="font-size: 0.95rem; font-weight: 900; color: #fff;">
                      ${formatTallMan(dispensedBottle.highlightText)} 25 mg
                    </div>
                  </div>
                </div>
                <button type="button" class="vn-tool-btn" onclick="returnBottleToShelf()">
                  ↩ Put Back
                </button>
              </div>
            ` : isActivityScene ? `
              <div class="tray-hand-guide">
                <span>📥</span>
                <span>DROP BOTTLE HERE TO DISPENSE FOR RX #409</span>
              </div>
              <div class="tray-sub-hint">
                Drag either 25 mg bottle from Bin H-14 on the right into this tray (or tap a bottle)
              </div>
            ` : `
              <div style="font-size: 0.76rem; font-weight: 800; color: var(--text-muted);">
                📥 Rx #409 Dispensing Tray <span style="opacity:0.75;">(Awaiting bottle selection in Step 4)</span>
              </div>
            `}
          </div>
        </div>

        <!-- RIGHT STATION: Shelf Bin H-14 with Physical 3D Amber Bottles -->
        <div class="shelf-bin-station">
          <div class="shelf-bin-header">
            <span>🗄️ FAST-MOVER SHELF • BIN H-14</span>
            <span>${isActivityScene ? "✋ DRAG A BOTTLE" : "🔍 TAP TO INSPECT"}</span>
          </div>

          <div class="vials-rack-row">
            ${shelfBottles.map((b) => renderMedicationVial(b, isActivityScene)).join("")}
          </div>
        </div>
      </div>
    `;
  }

  function renderCenterPlayfield() {
    const sc = DATA.scenes[state.sceneIndex];
    const expr = DATA.expressions[state.currentExpression] || DATA.expressions.greeting;

    // Show the unified Pharmacy Workbench in Variant C always, or in Scenes 2, 3, 4, and 5
    const showWorkbench =
      state.mode === "C" ||
      sc.number === 2 ||
      sc.number === 3 ||
      sc.number === 4 ||
      sc.number === 5;

    let stageTakeawayHtml = "";
    if (sc.number === 5) {
      const br = sc.branches[state.feedbackOutcome];
      const isCorr = state.feedbackOutcome === "correct";
      stageTakeawayHtml = `
        <div class="stage-visual-card ${isCorr ? "" : "card-warn"}">
          <div style="font-size: 0.74rem; font-weight: 900; text-transform: uppercase; color: ${isCorr ? "#4ade80" : "#93c5fd"}; margin-bottom: 2px;">
            ${isCorr ? "✅ " : "💙 "}${br.clinicalCard.title}
          </div>
          <div style="font-size: 0.9rem; font-weight: 800; color: #fff;">
            ${formatTallMan(br.clinicalCard.summary)}
          </div>
        </div>
      `;
    } else if (sc.number === 6) {
      stageTakeawayHtml = `
        <div class="stage-visual-card">
          <div style="font-size: 0.75rem; font-weight: 900; text-transform: uppercase; color: #fde047; margin-bottom: 2px;">
            🏆 Key Takeaway • +25 XP & +15 💎
          </div>
          <div style="font-size: 0.92rem; font-weight: 800; color: #fff;">
            ${formatTallMan(DATA.meta.targetPair.takeaway)}
          </div>
        </div>
      `;
    }

    return `
      <div class="vn-center-playfield">
        ${showWorkbench ? renderPharmacyWorkbench(sc) : `<div></div>`}
        ${stageTakeawayHtml}

        <!-- Prominent Expressive Mascot Actor -->
        <div
          class="mascot-stage-actor ${expr.animClass} ${state.spotlightProp ? `spot-${state.spotlightProp}` : ""}"
          style="--expr-color: ${expr.color};"
          onclick="advanceDialogue()"
          title="Tap Pilly to advance"
        >
          <div class="mascot-sprite-rig">
            <div class="mascot-aura-ring"></div>
            <img
              src="${expr.sprite}"
              alt="Pilly Mascot - ${expr.label}"
              class="mascot-base-img"
              onerror="this.outerHTML='<div style=font-size:5rem>🐳</div>'"
            />
            <div class="mascot-emote-bubble">${expr.emote}</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderLowerDialogueBox() {
    const sc = DATA.scenes[state.sceneIndex];
    const expr = DATA.expressions[state.currentExpression] || DATA.expressions.greeting;

    const waitingForChoice = sc.number === 2 && !state.selectedChoiceId;
    const waitingForActivity = sc.number === 4;

    let interactiveRowHtml = "";
    if (sc.number === 2) {
      if (!state.selectedChoiceId) {
        interactiveRowHtml = `
          <div class="vn-choices-row" role="group" aria-label="Your Response">
            ${sc.choices.map((ch) => `
              <button
                type="button"
                class="vn-short-choice-btn"
                onclick="selectPlayerDialogueChoice('${ch.id}')"
              >
                <span>💬</span><span>${ch.label}</span>
              </button>
            `).join("")}
          </div>
        `;
      } else {
        interactiveRowHtml = `
          <div class="vn-choices-row">
            <button type="button" class="vn-tool-btn" onclick="tryAnotherDialogueBranch()">
              🔄 Try another response
            </button>
          </div>
        `;
      }
    } else if (sc.number === 5) {
      const isCorr = state.feedbackOutcome === "correct";
      interactiveRowHtml = `
        <div class="vn-choices-row">
          <button
            type="button"
            class="vn-tool-btn ${isCorr ? "active-tool" : ""}"
            onclick="switchFeedbackOutcome('correct')"
          >
            🎉 Correct Reaction
          </button>
          <button
            type="button"
            class="vn-tool-btn ${!isCorr ? "active-tool" : ""}"
            onclick="switchFeedbackOutcome('incorrect')"
          >
            💙 Mistake Reaction
          </button>
          <button
            type="button"
            class="vn-tool-btn"
            onclick="returnBottleToShelf()"
          >
            ↩ Re-Drag Bottles
          </button>
        </div>
      `;
    } else if (sc.number === 6) {
      interactiveRowHtml = `
        <div class="vn-choices-row">
          <button type="button" class="duo-push-btn btn-slate" style="padding: 0.5rem 0.9rem; font-size: 0.78rem;" onclick="restartConversation()">
            ↺ Replay
          </button>
          <button type="button" class="duo-push-btn btn-gold" style="padding: 0.5rem 0.9rem; font-size: 0.78rem;" onclick="switchVnVariant('hub')">
            ⚖️ Compare Variants
          </button>
        </div>
      `;
    }

    return `
      <section class="vn-lower-stage" aria-label="Dialogue Box">
        <div class="vn-dialogue-box">
          <div class="vn-nameplate">
            🐳 ${DATA.meta.mascotName} <span style="opacity:0.8; font-weight:700;">• ${expr.label}</span>
          </div>

          <div class="vn-dialogue-body-row">
            <div
              id="vn-live-text"
              class="vn-dialogue-text"
              onclick="advanceDialogue()"
              style="cursor: pointer;"
            >
              ${formatTallMan(state.displayedText || state.fullTargetText)}
              <span class="vn-cursor-blink">${state.isTyping ? "▌" : "▼"}</span>
            </div>

            ${!waitingForChoice && !waitingForActivity && sc.number < 6 ? `
              <button
                type="button"
                class="duo-push-btn btn-emerald"
                style="padding: 0.6rem 1.15rem; font-size: 0.82rem; flex-shrink: 0;"
                onclick="advanceDialogue()"
              >
                ${state.isTyping ? "Skip ⏩" : "Continue ▶"}
              </button>
            ` : ""}
          </div>

          ${interactiveRowHtml}
        </div>
      </section>
    `;
  }

  function renderStage() {
    return `
      <div class="vn-outer-viewport ${state.mobilePortrait ? "mobile-portrait-mode" : ""}">
        <main class="vn-stage-frame variant-${state.mode}">
          ${renderBackgroundLayer()}
          ${renderMinimalStageHeader()}
          ${renderCenterPlayfield()}
          ${renderLowerDialogueBox()}
        </main>
      </div>
    `;
  }

  function render() {
    const root = document.getElementById("vn-prototype-root");
    if (!root) return;

    root.innerHTML = `
      ${renderTopBar()}
      ${state.mode === "hub" ? renderHub() : renderStage()}
    `;
  }

  document.addEventListener("DOMContentLoaded", render);
})();
