/**
 * LASA-Quest — Phase 2: Core Level Flow & Pacing Architecture Demo
 * Interactive Controller comparing:
 *   Option 1: "Bookend" Flow (1 Intro -> Continuous 3-Exercise Queue -> 1 Outro)
 *   Option 2: "3-Beat Clinical Shift" Flow (3 Guided Station Encounters with 1-Sentence Transitions)
 *   Option 3: "Free-Form Room Exploration" Flow (Open Room Overview — Clear 3 Stations in Any Order)
 */

(function () {
  const DATA = window.LASA_LEVEL_FLOW_DATA;

  const state = {
    mode: "hub", // "hub" | "1" | "2" | "3"
    showBackground: false,
    mobilePortrait: false,

    // Progression state across the 3 encounters (0, 1, 2)
    encounterIndex: 0,
    phase: "intro", // "intro" | "room_overview" | "station_intro" | "station_active" | "station_feedback" | "complete"

    // Option 3 tracks which stations have been cleared in any order
    clearedStations: { enc_1: false, enc_2: false, enc_3: false },

    // Active interaction states
    currentExpression: "greeting",
    mascotText: "",
    lastOutcome: "correct", // "correct" | "incorrect"
    selectedSegment: "",
    dispensedVialId: null
  };

  let draggedVialId = null;

  function formatTallMan(text) {
    if (!text) return "";
    return String(text)
      .replace(/hydrALAZINE/g, 'hydr<span class="tm-highlight">ALAZINE</span>')
      .replace(/hydrOXYzine/g, 'hydr<span class="tm-highlight">OXY</span>zine')
      .replace(/cloNIDine/g, 'clo<span class="tm-highlight">NID</span>ine')
      .replace(/clonazePAM/g, 'clonaze<span class="tm-highlight">PAM</span>')
      .replace(/buPROPion/g, 'bu<span class="tm-highlight">PROP</span>ion')
      .replace(/busPIRone/g, 'bus<span class="tm-highlight">PIR</span>one');
  }

  window.playLfChime = function (type) {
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

  window.playDrugAudio = function (slug, evt) {
    if (evt && evt.stopPropagation) evt.stopPropagation();
    try {
      const audio = new Audio(`../../public/audio/lasa/${slug}.mp3`);
      audio.play().catch(() => window.playLfChime("step"));
    } catch {
      window.playLfChime("step");
    }
  };

  /**
   * Switch between Comparison Hub and Options 1, 2, 3
   */
  window.switchLevelFlowOption = function (optCode) {
    state.mode = optCode;
    state.encounterIndex = 0;
    state.clearedStations = { enc_1: false, enc_2: false, enc_3: false };
    state.selectedSegment = "";
    state.dispensedVialId = null;

    if (optCode === "1") {
      // Option 1 Bookend starts with 1 overall level intro
      state.phase = "intro";
      state.currentExpression = "greeting";
      state.mascotText = "[Option 1: Bookend] Morning shift! Let's knock out today's 3 medication verification exercises back-to-back.";
    } else if (optCode === "2") {
      // Option 2 3-Beat Clinical Shift starts at Encounter 1 Station Intro
      state.phase = "station_intro";
      state.currentExpression = "concerned";
      state.mascotText = DATA.encounters[0].introLine;
    } else if (optCode === "3") {
      // Option 3 Free-Form Room Exploration starts in the Room Overview
      state.phase = "room_overview";
      state.currentExpression = "greeting";
      state.mascotText = "[Option 3: Free-Form Room] Tap any of the 3 glowing stations in the dispensary below in whatever order you like!";
    }
    render();
  };

  window.toggleLfBackground = function () {
    state.showBackground = !state.showBackground;
    render();
  };

  window.toggleLfMobile = function () {
    state.mobilePortrait = !state.mobilePortrait;
    render();
  };

  window.restartCurrentFlow = function () {
    if (state.mode === "hub") {
      window.switchLevelFlowOption("2");
    } else {
      window.switchLevelFlowOption(state.mode);
    }
  };

  /**
   * Jump directly to an encounter (0, 1, 2) or Room Overview
   */
  window.jumpToEncounter = function (encIdx) {
    if (encIdx === "room" && state.mode === "3") {
      state.phase = "room_overview";
      state.currentExpression = "greeting";
      state.mascotText = "Back in the Dispensary Room Overview! Pick your next station.";
      render();
      return;
    }
    state.encounterIndex = encIdx;
    state.selectedSegment = "";
    state.dispensedVialId = null;
    const enc = DATA.encounters[encIdx];

    if (state.mode === "1") {
      state.phase = "station_active";
      state.currentExpression = "mentor";
      state.mascotText = enc.promptLine;
    } else if (state.mode === "2") {
      state.phase = "station_intro";
      state.currentExpression = "concerned";
      state.mascotText = enc.introLine;
    } else if (state.mode === "3") {
      state.phase = "station_active";
      state.currentExpression = "investigating";
      state.mascotText = enc.promptLine;
    }
    window.playLfChime("step");
    render();
  };

  /**
   * Advance from Intro / Feedback to the next logical step based on Option 1, 2, or 3
   */
  window.advanceFlowStep = function () {
    const enc = DATA.encounters[state.encounterIndex];
    window.playLfChime("step");

    // OPTION 1: Bookend Flow (Intro -> Q1 -> Q2 -> Q3 -> Complete)
    if (state.mode === "1") {
      if (state.phase === "intro") {
        state.encounterIndex = 0;
        state.phase = "station_active";
        state.currentExpression = "mentor";
        state.mascotText = DATA.encounters[0].promptLine;
      } else if (state.phase === "station_feedback") {
        if (state.encounterIndex + 1 < DATA.encounters.length) {
          state.encounterIndex++;
          state.selectedSegment = "";
          state.dispensedVialId = null;
          state.phase = "station_active";
          state.currentExpression = "mentor";
          state.mascotText = DATA.encounters[state.encounterIndex].promptLine;
        } else {
          state.phase = "complete";
          state.currentExpression = "excited";
          state.mascotText = "Bookend Outro: Awesome job finishing all 3 exercises in the queue! Here are your shift rewards.";
        }
      }
      render();
      return;
    }

    // OPTION 2: 3-Beat Clinical Shift Flow (Station 1 Intro -> Active -> Feedback -> Station 2 Intro...)
    if (state.mode === "2") {
      if (state.phase === "station_intro") {
        state.phase = "station_active";
        state.currentExpression = "investigating";
        state.mascotText = enc.promptLine;
      } else if (state.phase === "station_feedback") {
        if (state.encounterIndex + 1 < DATA.encounters.length) {
          state.encounterIndex++;
          state.selectedSegment = "";
          state.dispensedVialId = null;
          state.phase = "station_intro";
          state.currentExpression = "concerned";
          state.mascotText = DATA.encounters[state.encounterIndex].introLine;
        } else {
          state.phase = "complete";
          state.currentExpression = "excited";
          state.mascotText = "Shift Complete! We handled Bin H-14, the ER Triage Phone, and the Tall Man Printer without a single error!";
        }
      }
      render();
      return;
    }

    // OPTION 3: Free-Form Room Exploration Flow (Room Overview -> Pick Station -> Feedback -> Return to Room)
    if (state.mode === "3") {
      if (state.phase === "station_feedback") {
        const allCleared = Object.values(state.clearedStations).every(Boolean);
        if (allCleared) {
          state.phase = "complete";
          state.currentExpression = "excited";
          state.mascotText = "All 3 Dispensary Stations cleared! Fantastic autonomous shift, Alex!";
        } else {
          state.phase = "room_overview";
          state.currentExpression = "greeting";
          const doneCount = Object.values(state.clearedStations).filter(Boolean).length;
          state.mascotText = `${doneCount} of 3 stations cleared! Tap your next glowing station in the room above.`;
        }
      }
      render();
    }
  };

  /**
   * Evaluate an answer for the active station (Station 1 Drag-Dispense, Station 2 Audio Read-Back, Station 3 Tall Man)
   */
  window.submitStationAction = function (isCorrect, detailPayload) {
    const enc = DATA.encounters[state.encounterIndex];
    if (!enc) return;

    if (detailPayload && detailPayload.vialId) {
      state.dispensedVialId = detailPayload.vialId;
    }
    if (detailPayload && detailPayload.segment) {
      state.selectedSegment = detailPayload.segment;
    }

    state.lastOutcome = isCorrect ? "correct" : "incorrect";
    state.phase = "station_feedback";

    if (isCorrect) {
      state.clearedStations[enc.id] = true;
      state.currentExpression = "excited";
      state.mascotText = enc.feedback.correct;
      window.playLfChime("correct");
    } else {
      state.currentExpression = "encouraging";
      state.mascotText = enc.feedback.incorrect;
      window.playLfChime("incorrect");
    }
    render();
  };

  window.retryCurrentStation = function () {
    const enc = DATA.encounters[state.encounterIndex];
    state.phase = "station_active";
    state.dispensedVialId = null;
    state.selectedSegment = "";
    state.currentExpression = "mentor";
    state.mascotText = enc.promptLine;
    render();
  };

  /* Drag-and-Drop Handlers for Station 1 */
  window.onLfVialDragStart = function (evt, vialId) {
    draggedVialId = vialId;
    if (evt && evt.dataTransfer) {
      evt.dataTransfer.setData("text/plain", vialId);
    }
  };

  window.onLfTrayDragOver = function (evt) {
    if (evt && evt.preventDefault) evt.preventDefault();
    const tray = document.getElementById("lf-drop-tray");
    if (tray) tray.classList.add("tray-drag-over");
  };

  window.onLfTrayDragLeave = function () {
    const tray = document.getElementById("lf-drop-tray");
    if (tray) tray.classList.remove("tray-drag-over");
  };

  window.onLfTrayDrop = function (evt) {
    if (evt && evt.preventDefault) evt.preventDefault();
    const dropped =
      (evt && evt.dataTransfer && evt.dataTransfer.getData("text/plain")) ||
      draggedVialId;
    if (dropped) {
      const isCorrect = dropped === "vial_hydralazine";
      window.submitStationAction(isCorrect, { vialId: dropped });
    }
  };

  /* ==========================================================================
     RENDERING
     ========================================================================== */

  function renderTopBar() {
    return `
      <header class="lf-top-bar" aria-label="Level Flow Prototype Switcher">
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <a href="../index.html" class="lf-tool-btn" style="text-decoration:none; border-color:#f0b429; color:#fde047;">🏠 All Prototypes Hub</a>
          <strong style="font-size: 0.88rem; color: #4ade80;">Prototype 3: Core Level Flow Demo</strong>
        </div>

        <nav class="lf-mode-tabs" aria-label="Level Flow Options">
          <button type="button" class="lf-mode-tab tab-hub ${state.mode === "hub" ? "active" : ""}" onclick="switchLevelFlowOption('hub')">
            ⚖️ Compare All 3
          </button>
          <button type="button" class="lf-mode-tab ${state.mode === "1" ? "active" : ""}" onclick="switchLevelFlowOption('1')">
            1️⃣ Option 1: Bookend
          </button>
          <button type="button" class="lf-mode-tab ${state.mode === "2" ? "active" : ""}" onclick="switchLevelFlowOption('2')">
            2️⃣ Option 2: 3-Beat Shift
          </button>
          <button type="button" class="lf-mode-tab ${state.mode === "3" ? "active" : ""}" onclick="switchLevelFlowOption('3')">
            3️⃣ Option 3: Free-Form Room
          </button>
        </nav>

        <div class="lf-tools-group">
          <button type="button" class="lf-tool-btn ${state.showBackground ? "active-tool" : ""}" onclick="toggleLfBackground()">
            🖼️ ${state.showBackground ? "BG: ON" : "BG: Blank"}
          </button>
          <button type="button" class="lf-tool-btn ${state.mobilePortrait ? "active-tool" : ""}" onclick="toggleLfMobile()">
            📱 ${state.mobilePortrait ? "Desktop" : "Mobile"}
          </button>
          <button type="button" class="lf-tool-btn" onclick="restartCurrentFlow()">
            ↺ Restart
          </button>
        </div>
      </header>
    `;
  }

  function renderHub() {
    const rows = DATA.comparisonMatrix.map((r) => `
      <tr>
        <td style="padding: 0.75rem; border-bottom: 1px solid var(--border-color); font-weight: 800; color: #fff;">${r.criterion}</td>
        <td style="padding: 0.75rem; border-bottom: 1px solid var(--border-color);">${r.opt1}</td>
        <td style="padding: 0.75rem; border-bottom: 1px solid var(--border-color);">${r.opt2}</td>
        <td style="padding: 0.75rem; border-bottom: 1px solid var(--border-color);">${r.opt3}</td>
      </tr>
    `).join("");

    return `
      <main class="lf-hub-container">
        <section class="lf-hub-hero">
          <h1>Compare the 3 Level Flow Architectures</h1>
          <p>
            All three options below use the exact same 3 LASA-Quest clinical tasks
            (<strong>1. Drag-and-Drop Dispensing</strong>, <strong>2. Triage Phone Audio Read-Back</strong>, and <strong>3. Tall Man Label Printer</strong>)
            inside our confirmed <strong>Variant C Environmental Visual Novel</strong> stage.
          </p>
        </section>

        <section class="lf-options-grid">
          <!-- Option 1 -->
          <article class="lf-option-card card-1">
            <div>
              <span style="color: #7dd3fc; font-size: 0.75rem; font-weight: 900; text-transform: uppercase;">1️⃣ Option 1</span>
              <h2 style="font-size: 1.25rem; font-weight: 900; margin: 0.35rem 0;">The "Bookend" Flow</h2>
              <p style="font-size: 0.88rem; color: var(--text-muted); line-height: 1.45; margin-bottom: 0.75rem;">
                One brief story intro at the beginning, followed by a continuous 3-exercise queue without mid-level story transitions, and a story outro at the end.
              </p>
              <div class="lf-flow-Diagram">
                <strong>Flow:</strong> Story Intro ➔ [Ex 1 ➔ Ex 2 ➔ Ex 3] ➔ Story Outro
              </div>
            </div>
            <button type="button" class="duo-push-btn btn-sky" onclick="switchLevelFlowOption('1')">
              Try Option 1 (Bookend) ➔
            </button>
          </article>

          <!-- Option 2 -->
          <article class="lf-option-card card-2">
            <div>
              <span style="color: #4ade80; font-size: 0.75rem; font-weight: 900; text-transform: uppercase;">2️⃣ Option 2 (Recommended)</span>
              <h2 style="font-size: 1.25rem; font-weight: 900; margin: 0.35rem 0;">The "3-Beat Clinical Shift" Flow</h2>
              <p style="font-size: 0.88rem; color: var(--text-muted); line-height: 1.45; margin-bottom: 0.75rem;">
                Divides the level into 3 connected clinical station encounters. Each station begins with a 1-sentence mascot alert + tactile trigger (e.g., answering the ringing phone) before its challenge.
              </p>
              <div class="lf-flow-Diagram">
                <strong>Flow:</strong> Bin H-14 Beat ➔ Ringing Phone Beat ➔ Label Printer Beat
              </div>
            </div>
            <button type="button" class="duo-push-btn btn-emerald" onclick="switchLevelFlowOption('2')">
              Try Option 2 (3-Beat Shift) ➔
            </button>
          </article>

          <!-- Option 3 -->
          <article class="lf-option-card card-3">
            <div>
              <span style="color: #fde047; font-size: 0.75rem; font-weight: 900; text-transform: uppercase;">3️⃣ Option 3</span>
              <h2 style="font-size: 1.25rem; font-weight: 900; margin: 0.35rem 0;">Free-Form Room Exploration</h2>
              <p style="font-size: 0.88rem; color: var(--text-muted); line-height: 1.45; margin-bottom: 0.75rem;">
                Opens on a full Dispensary Room Overview showing all 3 interactive stations. Tap any station in any order to zoom in and complete its task until all 3 are cleared.
              </p>
              <div class="lf-flow-Diagram">
                <strong>Flow:</strong> Room Overview ⇄ Pick Any of the 3 Stations in Any Order
              </div>
            </div>
            <button type="button" class="duo-push-btn btn-gold" onclick="switchLevelFlowOption('3')">
              Try Option 3 (Free-Form Room) ➔
            </button>
          </article>
        </section>

        <section style="background: var(--bg-surface); border: 2px solid var(--border-color); border-radius: var(--radius-xl); padding: 1.35rem;">
          <h3 style="font-size: 1.1rem; font-weight: 900; margin-bottom: 0.75rem;">Side-by-Side Pacing & UX Comparison</h3>
          <div style="overflow-x: auto;">
            <table style="width: 100%; border-collapse: collapse; font-size: 0.85rem; text-align: left;">
              <thead>
                <tr style="background: rgba(8,17,31,0.6);">
                  <th style="padding: 0.75rem;">Area</th>
                  <th style="padding: 0.75rem;">Option 1 — Bookend</th>
                  <th style="padding: 0.75rem;">Option 2 — 3-Beat Shift</th>
                  <th style="padding: 0.75rem;">Option 3 — Free-Form Room</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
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

  function renderStageHeader() {
    const modeLabel =
      state.mode === "1"
        ? "Option 1 • Bookend Flow"
        : state.mode === "2"
        ? "Option 2 • 3-Beat Clinical Shift"
        : "Option 3 • Free-Form Room";

    const pillsHtml = DATA.encounters.map((e, idx) => {
      const isDone = state.clearedStations[e.id] || (state.mode !== "3" && idx < state.encounterIndex);
      const isAct = state.phase !== "room_overview" && state.phase !== "complete" && state.encounterIndex === idx;
      return `
        <button
          type="button"
          class="lf-step-pill ${isAct ? "active" : ""} ${isDone ? "done" : ""}"
          onclick="jumpToEncounter(${idx})"
        >
          ${isDone ? "✓ " : ""}${e.stationIcon} ${e.stationShort}
        </button>
      `;
    }).join("");

    const roomBtnHtml =
      state.mode === "3"
        ? `
          <button
            type="button"
            class="lf-step-pill ${state.phase === "room_overview" ? "active" : ""}"
            onclick="jumpToEncounter('room')"
          >
            🏥 Room Overview
          </button>
        `
        : "";

    return `
      <div class="lf-stage-header">
        <div class="lf-loc-pill">
          <span>🏥</span>
          <span>${modeLabel}</span>
          <span style="color: #f87171;">❤️ 5</span>
        </div>

        <div class="lf-progress-pills">
          ${roomBtnHtml}
          ${pillsHtml}
        </div>
      </div>
    `;
  }

  /**
   * Render Option 3 Free-Form Room Overview (3 Clickable Clinical Stations)
   */
  function renderFreeFormRoomOverview() {
    const cardsHtml = DATA.encounters.map((e, idx) => {
      const isCleared = state.clearedStations[e.id];
      return `
        <div
          class="room-station-hotspot ${isCleared ? "station-cleared" : ""}"
          onclick="jumpToEncounter(${idx})"
          role="button"
          tabindex="0"
        >
          <div class="station-icon-orb">${e.stationIcon}</div>
          <div style="font-size: 0.72rem; font-weight: 900; text-transform: uppercase; color: ${isCleared ? "#4ade80" : "#fde047"};">
            ${isCleared ? "✓ STATION CLEARED" : `⚡ ${e.activityBadge}`}
          </div>
          <h3 style="font-size: 1.05rem; font-weight: 900; color: #fff;">${e.stationName}</h3>
          <div style="font-size: 0.82rem; color: var(--text-light);">
            ${formatTallMan(e.pairLabel)}
          </div>
          <span class="duo-push-btn ${isCleared ? "btn-slate" : "btn-emerald"}" style="padding: 0.45rem 0.9rem; font-size: 0.76rem; margin-top: 0.35rem;">
            ${isCleared ? "Replay Station" : "Enter Station ➔"}
          </span>
        </div>
      `;
    }).join("");

    return `
      <div class="freeform-room-grid" aria-label="Dispensary Room Stations">
        ${cardsHtml}
      </div>
    `;
  }

  /**
   * Render Option 2 Station Intro Trigger Card (1-click environmental trigger before the activity)
   */
  function renderStationIntroTrigger(enc) {
    return `
      <div
        class="room-station-hotspot"
        style="max-width: 440px; width: 100%; border-color: #fde047;"
        onclick="advanceFlowStep()"
        role="button"
        tabindex="0"
      >
        <div class="station-icon-orb" style="font-size: 2.2rem;">${enc.stationIcon}</div>
        <span style="font-size: 0.74rem; font-weight: 900; color: #fde047; text-transform: uppercase;">
          Encounter ${enc.number} of 3 • ${enc.activityBadge}
        </span>
        <h3 style="font-size: 1.2rem; font-weight: 900;">${enc.stationName}</h3>
        <div style="font-size: 0.9rem; color: var(--text-light);">
          Target Pair: ${formatTallMan(enc.pairLabel)}
        </div>
        <button type="button" class="duo-push-btn btn-gold" style="margin-top: 0.35rem;">
          👆 Interact with ${enc.stationShort} ➔
        </button>
      </div>
    `;
  }

  /**
   * Render Station 1 Active Workbench: Drag-and-Drop Dispensing (hydrALAZINE vs hydrOXYzine)
   */
  function renderStation1DragDispense(enc, isFeedback) {
    const dispensedVial = enc.vials.find((v) => v.id === state.dispensedVialId);
    const shelfVials = enc.vials.filter((v) => !(isFeedback && state.dispensedVialId === v.id));

    return `
      <div class="pharmacy-workbench-stage">
        <div class="rx-order-station">
          <div class="rx-paper-slip">
            <div class="rx-paper-header">
              <span>📋 ${enc.rxSlip.code}</span>
              <span>PATIENT: ${enc.rxSlip.patient}</span>
            </div>
            <div style="font-size: 1rem; font-weight: 900;">Rx: ${enc.rxSlip.orderText}</div>
            <div class="rx-paper-indication">❤️ Indication: ${enc.rxSlip.indication}</div>
          </div>

          <div
            id="lf-drop-tray"
            class="dispensing-drop-tray"
            ondragover="onLfTrayDragOver(event)"
            ondragleave="onLfTrayDragLeave(event)"
            ondrop="onLfTrayDrop(event)"
          >
            ${isFeedback && dispensedVial ? `
              <div style="font-size: 0.95rem; font-weight: 900; color: ${state.lastOutcome === "correct" ? "#4ade80" : "#93c5fd"};">
                ${state.lastOutcome === "correct" ? "✅ " : "⚠️ "}Dispensed: ${formatTallMan(dispensedVial.drugName)} 25 mg
              </div>
            ` : `
              <div style="font-size: 0.8rem; font-weight: 900; color: #fde047;">
                📥 DROP BOTTLE HERE TO DISPENSE
              </div>
              <div style="font-size: 0.7rem; color: var(--text-muted);">
                Drag either 25 mg bottle from Bin H-14 (or tap a bottle)
              </div>
            `}
          </div>
        </div>

        <div class="shelf-bin-station">
          <div style="display:flex; justify-content:space-between; font-size:0.74rem; font-weight:900; color:#fde047;">
            <span>🗄️ BIN H-14 • 25 MG STOCK BOTTLES</span>
            <span>✋ DRAG OR TAP</span>
          </div>
          <div class="vials-rack-row">
            ${shelfVials.map((v) => `
              <div
                class="medication-vial-obj"
                draggable="${!isFeedback}"
                ondragstart="onLfVialDragStart(event, '${v.id}')"
                onclick="${!isFeedback ? `submitStationAction(${v.isCorrect}, { vialId: '${v.id}' })` : ""}"
                role="button"
                tabindex="0"
              >
                <div class="vial-white-cap"></div>
                <div class="vial-amber-body">
                  <div class="vial-white-label">
                    <div style="display:flex; justify-content:space-between; font-size:0.65rem; font-weight:900; color:#64748b;">
                      <span>${v.title}</span>
                      <button type="button" onclick="playDrugAudio('${v.audioSlug}', event)" style="color:#0f172a;">🔊</button>
                    </div>
                    <div class="vial-drug-name">${formatTallMan(v.drugName)}</div>
                    <div style="font-size:0.68rem; font-weight:800; color:#334155;">${v.strength}</div>
                  </div>
                  <div class="vial-clinical-tag">${v.tag}</div>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Render Station 2 Active Workbench: Triage Telephone Audio Read-Back (cloNIDine vs clonazePAM)
   */
  function renderStation2AudioReadBack(enc, isFeedback) {
    return `
      <div class="phone-station-stage">
        <div class="phone-caller-bar">
          <div>
            <span style="font-size: 0.72rem; font-weight: 900; color: #38bdf8; text-transform: uppercase;">
              📞 ${enc.callerName}
            </span>
            <div style="font-size: 0.92rem; font-weight: 800; color: #fff; margin-top: 2px;">
              ${enc.callerQuote}
            </div>
          </div>
          <button
            type="button"
            class="duo-push-btn btn-sky"
            style="padding: 0.5rem 0.95rem; font-size: 0.78rem;"
            onclick="playDrugAudio('${enc.audioSlug}', event)"
          >
            🔊 Play Verbal Order
          </button>
        </div>

        <div class="readback-choices-grid">
          ${enc.choices.map((ch) => `
            <button
              type="button"
              class="readback-card-btn"
              ${isFeedback ? "disabled" : ""}
              onclick="submitStationAction(${ch.isCorrect})"
            >
              <div style="font-size: 1rem; font-weight: 900; color: #fff; margin-bottom: 3px;">
                ${formatTallMan(ch.drugName)}
              </div>
              <div style="font-size: 0.74rem; color: #fde047; font-weight: 900; margin-bottom: 4px;">
                Read-Back: "${ch.phonetic}"
              </div>
              <div style="font-size: 0.74rem; color: var(--text-muted);">
                ${ch.indicationTag}
              </div>
            </button>
          `).join("")}
        </div>
      </div>
    `;
  }

  /**
   * Render Station 3 Active Workbench: Tall Man Label Printer (buPROPion vs busPIRone)
   */
  function renderStation3TallManPrinter(enc, isFeedback) {
    const displaySeg = state.selectedSegment || "____";
    return `
      <div class="printer-station-stage">
        <div style="display:flex; align-items:center; justify-content:space-between; width:100%; flex-wrap:wrap; gap:0.5rem;">
          <div>
            <span style="font-size: 0.72rem; font-weight: 900; color: #d8b4fe; text-transform: uppercase;">
              🖨️ Tall Man Auxiliary Label Printer • Bin B-04
            </span>
            <div style="font-size: 0.85rem; color: var(--text-light);">
              Target: <strong>${enc.targetDrugStandard}</strong> — ${enc.targetRole}
            </div>
          </div>
          <button type="button" class="lf-tool-btn" onclick="playDrugAudio('${enc.audioSlug}', event)">
            🔊 Hear Pronunciation
          </button>
        </div>

        <div class="printer-label-slot">
          <span>${enc.prefix}</span>
          <span class="printer-segment-box">${displaySeg}</span>
          <span>${enc.suffix}</span>
        </div>

        ${!isFeedback ? `
          <div class="tallman-tiles-row">
            ${enc.quickTiles.map((tile) => `
              <button
                type="button"
                class="tallman-tile-btn"
                onclick="submitStationAction(${tile === enc.expectedSegment}, { segment: '${tile}' })"
              >
                ${tile}
              </button>
            `).join("")}
          </div>
        ` : ""}
      </div>
    `;
  }

  /**
   * Render Level Complete Screen
   */
  function renderCompletionStage() {
    return `
      <div class="room-station-hotspot" style="max-width: 560px; width: 100%; border-color: #4ade80;">
        <div style="font-size: 2.2rem;">🏆⭐⭐⭐</div>
        <span style="font-size: 0.75rem; font-weight: 900; color: #4ade80; text-transform: uppercase;">
          ${DATA.levelMeta.levelTitle} • Completed!
        </span>
        <h2 style="font-size: 1.4rem; font-weight: 900;">Dispensary Shift Mastered!</h2>
        <div style="display: flex; gap: 0.75rem; justify-content: center; margin: 0.35rem 0;">
          <span class="lf-loc-pill" style="color: #facc15;">+${DATA.levelMeta.xpReward} XP</span>
          <span class="lf-loc-pill" style="color: #38bdf8;">+${DATA.levelMeta.diamondReward} 💎 Platinum</span>
        </div>
        <div style="display: flex; gap: 0.6rem; flex-wrap: wrap; justify-content: center; margin-top: 0.4rem;">
          <button type="button" class="duo-push-btn btn-slate" onclick="restartCurrentFlow()">
            ↺ Replay This Flow
          </button>
          <button type="button" class="duo-push-btn btn-gold" onclick="switchLevelFlowOption('hub')">
            ⚖️ Compare Other Flow Options
          </button>
        </div>
      </div>
    `;
  }

  function renderCenterPlayfield() {
    const enc = DATA.encounters[state.encounterIndex] || DATA.encounters[0];
    const expr = DATA.expressions[state.currentExpression] || DATA.expressions.greeting;
    const isFeedback = state.phase === "station_feedback";

    let stageContentHtml;

    if (state.phase === "complete") {
      stageContentHtml = renderCompletionStage();
    } else if (state.phase === "room_overview") {
      stageContentHtml = renderFreeFormRoomOverview();
    } else if (state.phase === "station_intro") {
      stageContentHtml = renderStationIntroTrigger(enc);
    } else if (state.phase === "intro") {
      stageContentHtml = `
        <div class="room-station-hotspot" style="max-width: 480px; width: 100%;">
          <div style="font-size: 2rem;">🏥</div>
          <h3 style="font-size: 1.2rem; font-weight: 900;">${DATA.levelMeta.levelTitle}</h3>
          <p style="font-size: 0.86rem; color: var(--text-muted);">
            Option 1 starts with this single story intro, then launches all 3 exercises back-to-back in a continuous queue.
          </p>
          <button type="button" class="duo-push-btn btn-sky" onclick="advanceFlowStep()">
            Start 3-Exercise Queue ▶
          </button>
        </div>
      `;
    } else {
      // station_active or station_feedback
      if (enc.mechanic === "drag_dispense") {
        stageContentHtml = renderStation1DragDispense(enc, isFeedback);
      } else if (enc.mechanic === "audio_readback") {
        stageContentHtml = renderStation2AudioReadBack(enc, isFeedback);
      } else {
        stageContentHtml = renderStation3TallManPrinter(enc, isFeedback);
      }
    }

    return `
      <div class="lf-center-playfield">
        ${stageContentHtml}

        <!-- Expressive Mascot Companion -->
        <div class="mascot-stage-actor ${expr.animClass}" style="--expr-color: ${expr.color};" onclick="if(state.phase==='intro'||state.phase==='station_intro'||state.phase==='station_feedback') advanceFlowStep()">
          <div class="mascot-sprite-rig">
            <div class="mascot-aura-ring"></div>
            <img
              src="${expr.sprite}"
              alt="Pilly Mascot"
              class="mascot-base-img"
              onerror="this.outerHTML='<div style=font-size:4.5rem>🐳</div>'"
            />
            <div class="mascot-emote-bubble">${expr.emote}</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderLowerDock() {
    const expr = DATA.expressions[state.currentExpression] || DATA.expressions.greeting;
    const showContinue =
      state.phase === "intro" ||
      state.phase === "station_intro" ||
      state.phase === "station_feedback";

    const nextBtnLabel =
      state.phase === "station_intro"
        ? "Open Station ▶"
        : state.phase === "station_feedback" && state.mode === "3"
        ? "Back to Room ▶"
        : "Continue ▶";

    return `
      <section class="lf-lower-dock" aria-label="Mascot Dialogue Dock">
        <div class="lf-dialogue-box">
          <div class="lf-nameplate">
            🐳 Pilly • ${expr.label}
          </div>

          <div class="lf-dialogue-row">
            <div class="lf-dialogue-text">
              ${formatTallMan(state.mascotText)}
            </div>

            <div style="display: flex; gap: 0.5rem; align-items: center;">
              ${state.phase === "station_feedback" && state.lastOutcome === "incorrect" ? `
                <button type="button" class="lf-tool-btn" onclick="retryCurrentStation()">
                  ↩ Try Again
                </button>
              ` : ""}

              ${showContinue ? `
                <button
                  type="button"
                  class="duo-push-btn btn-emerald"
                  style="padding: 0.55rem 1.1rem; font-size: 0.82rem;"
                  onclick="advanceFlowStep()"
                >
                  ${nextBtnLabel}
                </button>
              ` : ""}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderStage() {
    return `
      <div class="lf-outer-viewport ${state.mobilePortrait ? "mobile-portrait-mode" : ""}">
        <main class="lf-stage-frame">
          ${renderBackgroundLayer()}
          ${renderStageHeader()}
          ${renderCenterPlayfield()}
          ${renderLowerDock()}
        </main>
      </div>
    `;
  }

  function render() {
    const root = document.getElementById("lf-prototype-root");
    if (!root) return;

    root.innerHTML = `
      ${renderTopBar()}
      ${state.mode === "hub" ? renderHub() : renderStage()}
    `;
  }

  document.addEventListener("DOMContentLoaded", render);
})();
