import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import {
    ArrowLeft,
    ArrowLeftRight,
    Check,
    Copy,
    Flag,
    Flame,
    Play,
    RotateCcw,
    Search,
    Sliders,
    Snowflake,
    Square,
    Star,
    Upload,
    Volume2
} from "lucide-react";
import sfxManifest from "../../data/sfxManifest.json" with { type: "json" };
import sfxLabTakes from "../../data/sfxLabTakes.json" with { type: "json" };
import themeSfxManifest from "../../data/themeSfxManifest.json" with { type: "json" };
import StreakFlame from "../../components/Streak/StreakFlame.jsx";
import StreakCalendarCard from "../../components/Streak/StreakCalendarCard.jsx";
import StreakStatusOverlay from "../../components/Streak/StreakStatusOverlay.jsx";
import { getOffsetLocalDate } from "../../services/streakService.js";
import {
    playCorrectSound,
    playIncorrectSound,
    playDiamondLaunch
} from "../../services/audioService.js";
import {
    playNavTapSound,
    playHeartLossSound,
    playQuestClaimSound,
    playPurchaseSound,
    playEquipWhooshSound,
    playMatchSuccessSound,
    playMatchCompleteFlourish,
    playStreakIgniteSound,
    playStreakFreezeSound,
    playStreakBrokenSound
} from "../../utils/uiSfx.js";
import { playVictorySound } from "../../utils/celebrationEffects.js";
import {
    DISABLED_STUDIO_SFX_CUES,
    playStudioSfx,
    preloadStudioSfx,
    stopAllStudioSfx,
    withOriginalSynthOnly
} from "../../services/sfxBankService.js";
import "../../styles/hubWorkspace.css";
import "./SfxLab.css";

const FLAG_STORAGE_KEY = "lasa_sfx_lab_flags_v1";

const CORE_SFX_ITEMS = [
    { id: "streak_ignite", category: "rewards", label: "Streak Ignition (Fire)", where: "First stage/drill of the day streak flame", playLive: () => playStreakIgniteSound({ forceUnmuted: true }), playOld: () => playStreakIgniteSound({ forceUnmuted: true }) },
    { id: "streak_freeze", category: "rewards", label: "Streak Freeze Protected", where: "Login overlay when Streak Freeze saves missed day(s)", playLive: () => playStreakFreezeSound({ forceUnmuted: true }), playOld: () => playStreakFreezeSound({ forceUnmuted: true }) },
    { id: "streak_broken", category: "rewards", label: "Streak Lost / Reset", where: "Login overlay when streak resets to 0", playLive: () => playStreakBrokenSound({ forceUnmuted: true }), playOld: () => playStreakBrokenSound({ forceUnmuted: true }) },
    { id: "victory_standard", category: "rewards", label: "Stage Clear (Standard)", where: "Standard stage completion", playLive: () => playVictorySound(2, { muted: false }), playOld: () => playVictorySound(2, { muted: false }) },
    { id: "victory_platinum", category: "rewards", label: "Platinum Mastery (3★+)", where: "0-error / mastery victory", playLive: () => playVictorySound(4, { muted: false }), playOld: () => playVictorySound(4, { muted: false }) },
    { id: "quest_claim", category: "rewards", label: "Quest Claim", where: "Claiming daily or milestone quest", playLive: () => playQuestClaimSound({ forceUnmuted: true }), playOld: () => playQuestClaimSound({ forceUnmuted: true }) },
    { id: "diamond_launch", category: "rewards", label: "Diamond Launch", where: "Flying diamond reward burst", playLive: () => playDiamondLaunch(), playOld: () => playDiamondLaunch() },
    { id: "purchase", category: "rewards", label: "Shop Purchase", where: "Buying shop cosmetics or hearts", playLive: () => playPurchaseSound({ forceUnmuted: true }), playOld: () => playPurchaseSound({ forceUnmuted: true }) },
    { id: "nav_tap", category: "gameplay", label: "Nav / Button Tap", where: "Tabs, drawers, buttons", playLive: () => playNavTapSound({ forceUnmuted: true }), playOld: () => playNavTapSound({ forceUnmuted: true }) },
    { id: "correct", category: "gameplay", label: "Correct Answer", where: "Lesson & Practice right answer", playLive: () => playCorrectSound(), playOld: () => playCorrectSound() },
    { id: "incorrect", category: "gameplay", label: "Incorrect Answer", where: "Lesson & Practice wrong answer", playLive: () => playIncorrectSound(), playOld: () => playIncorrectSound() },
    { id: "heart_loss", category: "gameplay", label: "Heart Lost", where: "Heart deducted on mistake", playLive: () => playHeartLossSound({ forceUnmuted: true }), playOld: () => playHeartLossSound({ forceUnmuted: true }) },
    { id: "match_success", category: "gameplay", label: "Match Pair Lock-In", where: "Matching board pair matched", playLive: () => playMatchSuccessSound({ matchedCount: 2, totalPairs: 4, forceUnmuted: true }), playOld: () => playMatchSuccessSound({ matchedCount: 2, totalPairs: 4, forceUnmuted: true }) },
    { id: "match_complete", category: "gameplay", label: "Match Board Complete", where: "All matching pairs solved", playLive: () => playMatchCompleteFlourish({ forceUnmuted: true }), playOld: () => playMatchCompleteFlourish({ forceUnmuted: true }) },
    { id: "equip_whoosh", category: "gameplay", label: "Wardrobe Equip", where: "Equipping costume/frame/avatar", playLive: () => playEquipWhooshSound({ forceUnmuted: true }), playOld: () => playEquipWhooshSound({ forceUnmuted: true }) }
];

function loadSavedFlags() {
    try {
        const raw = localStorage.getItem(FLAG_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function formatThemeLabel(themeId) {
    return String(themeId || "")
        .split("_")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
}

export default function SfxLab() {
    const [gainScale, setGainScale] = useState(0.85);
    const [playbackRate, setPlaybackRate] = useState(1.0);
    const [selectedTakeId, setSelectedTakeId] = useState(() => sfxLabTakes?.takes?.[0]?.id || "");
    const [preferredTakeId, setPreferredTakeId] = useState("");
    const [customUploads, setCustomUploads] = useState([]);
    const [streakStagePhase, setStreakStagePhase] = useState("lit"); // "dead" | "igniting" | "lit" | "frozen" | "broken"
    const [previewFullOverlay, setPreviewFullOverlay] = useState(null); // null | "freeze_protected" | "streak_broken"
    const [syncDelayMs, setSyncDelayMs] = useState(480);
    const [activePlayKey, setActivePlayKey] = useState(null);
    const [filterTab, setFilterTab] = useState("all"); // "all" | "rewards" | "gameplay" | "themes"
    const [search, setSearch] = useState("");
    const [flagged, setFlagged] = useState(() => loadSavedFlags());
    const [copiedNote, setCopiedNote] = useState(false);

    const activeAudioRef = useRef(null);
    const activeStopRef = useRef(null);
    const timersRef = useRef([]);
    const seqIdRef = useRef(0);
    const objectUrlsRef = useRef([]);

    const allTakes = useMemo(() => {
        const base = Array.isArray(sfxLabTakes?.takes) ? sfxLabTakes.takes : [];
        return [...base, ...customUploads];
    }, [customUploads]);

    const selectedTake = useMemo(
        () => allTakes.find((t) => t.id === selectedTakeId) || allTakes[0] || null,
        [allTakes, selectedTakeId]
    );

    const themeEntries = useMemo(() => {
        const raw = themeSfxManifest?.themes || {};
        return Object.entries(raw).map(([id, data]) => ({
            id,
            label: formatThemeLabel(id),
            rarity: data.rarity || "common",
            cues: data.cues || {}
        }));
    }, []);

    useEffect(() => {
        preloadStudioSfx().catch(() => {});
        const createdUrls = objectUrlsRef.current;
        return () => {
            timersRef.current.forEach((id) => window.clearTimeout(id));
            timersRef.current = [];
            createdUrls.forEach((url) => URL.revokeObjectURL(url));
        };
    }, []);

    const scheduleTimer = useCallback((fn, ms) => {
        const id = window.setTimeout(fn, ms);
        timersRef.current.push(id);
        return id;
    }, []);

    const stopEverything = useCallback(() => {
        seqIdRef.current += 1;
        timersRef.current.forEach((id) => window.clearTimeout(id));
        timersRef.current = [];
        if (activeAudioRef.current) {
            try {
                activeAudioRef.current.pause();
                activeAudioRef.current.currentTime = 0;
            } catch { /* ignore */ }
            activeAudioRef.current = null;
        }
        if (typeof activeStopRef.current === "function") {
            try { activeStopRef.current(); } catch { /* ignore */ }
            activeStopRef.current = null;
        }
        stopAllStudioSfx();
        setActivePlayKey(null);
    }, []);

    useEffect(() => () => stopEverything(), [stopEverything]);

    const playDirectUrl = useCallback((url, playKey, { gain = gainScale, rate = playbackRate, onDone = null } = {}) => {
        stopEverything();
        const mySeq = seqIdRef.current;
        setActivePlayKey(playKey);
        try {
            const bustUrl = url.startsWith("blob:") ? url : `${url}?t=${Date.now()}`;
            const audio = new window.Audio(bustUrl);
            audio.preload = "auto";
            audio.volume = Math.max(0, Math.min(1, Number(gain) || 0.8));
            audio.playbackRate = Math.max(0.5, Math.min(2.0, Number(rate) || 1.0));
            activeAudioRef.current = audio;
            const finish = () => {
                if (activeAudioRef.current === audio) activeAudioRef.current = null;
                if (seqIdRef.current === mySeq) {
                    setActivePlayKey(null);
                    onDone?.();
                }
            };
            audio.addEventListener("ended", finish, { once: true });
            audio.addEventListener("error", finish, { once: true });
            audio.play().catch(finish);
        } catch {
            setActivePlayKey(null);
        }
    }, [stopEverything, gainScale, playbackRate]);

    const handleIgnitePreview = useCallback((takeOverride = null) => {
        const take = takeOverride || selectedTake;
        if (!take) return;
        stopEverything();
        setSelectedTakeId(take.id);
        const mySeq = seqIdRef.current;
        setStreakStagePhase("dead");

        const fire = () => {
            if (seqIdRef.current !== mySeq) return;
            setStreakStagePhase("igniting");
            const bustUrl = take.path.startsWith("blob:") ? take.path : `${take.path}?t=${Date.now()}`;
            try {
                const audio = new window.Audio(bustUrl);
                audio.preload = "auto";
                audio.volume = Math.max(0, Math.min(1, gainScale));
                audio.playbackRate = Math.max(0.5, Math.min(2.0, playbackRate));
                activeAudioRef.current = audio;
                setActivePlayKey(`take-${take.id}`);
                const finish = () => {
                    if (activeAudioRef.current === audio) activeAudioRef.current = null;
                    if (seqIdRef.current === mySeq) setActivePlayKey(null);
                };
                audio.addEventListener("ended", finish, { once: true });
                audio.addEventListener("error", finish, { once: true });
                audio.play().catch(finish);
            } catch { /* ignore */ }
        };

        if (syncDelayMs > 0) {
            scheduleTimer(fire, syncDelayMs);
            scheduleTimer(() => {
                if (seqIdRef.current === mySeq) setStreakStagePhase("lit");
            }, syncDelayMs + 780);
        } else {
            fire();
            scheduleTimer(() => {
                if (seqIdRef.current === mySeq) setStreakStagePhase("lit");
            }, 780);
        }
    }, [selectedTake, stopEverything, gainScale, playbackRate, syncDelayMs, scheduleTimer]);

    const handleCompareTakeVsLive = useCallback((take) => {
        const liveTake = allTakes.find((t) => t.isLive);
        if (!liveTake) return;
        const mySeqAfterFirst = seqIdRef.current + 1;
        playDirectUrl(liveTake.path, `take-${liveTake.id}`, {
            onDone: () => {
                if (seqIdRef.current !== mySeqAfterFirst) return;
                scheduleTimer(() => {
                    playDirectUrl(take.path, `take-${take.id}`);
                }, 300);
            }
        });
    }, [allTakes, playDirectUrl, scheduleTimer]);

    const handleUploadLocalAudio = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        const blobUrl = URL.createObjectURL(file);
        objectUrlsRef.current.push(blobUrl);
        const newTake = {
            id: `upload_${Date.now()}`,
            targetCue: "custom",
            label: `Uploaded — ${file.name}`,
            styleNote: "Local file loaded in browser memory for instant auditioning on the Streak stage.",
            path: blobUrl,
            durationSeconds: null,
            defaultGain: gainScale,
            fileSizeBytes: file.size,
            isLive: false,
            isUpload: true
        };
        setCustomUploads((prev) => [...prev, newTake]);
        setSelectedTakeId(newTake.id);
        event.target.value = "";
    };

    const handlePlayCoreLive = (item) => {
        stopEverything();
        const mySeq = seqIdRef.current;
        setActivePlayKey(`live-${item.id}`);
        const maybeStop = item.playLive();
        if (typeof maybeStop === "function") activeStopRef.current = maybeStop;
        const meta = sfxManifest?.cues?.[item.id];
        scheduleTimer(() => {
            if (seqIdRef.current === mySeq) setActivePlayKey(null);
        }, Math.max(450, Math.round(((meta?.durationSeconds || 0.8) * 1000) + 120)));
    };

    const handlePlayCoreStudio = (item, onDone = null) => {
        const meta = sfxManifest?.cues?.[item.id];
        if (meta?.path) {
            playDirectUrl(meta.path, `studio-${item.id}`, {
                gain: Math.min(1, gainScale),
                rate: playbackRate,
                onDone
            });
            return;
        }
        stopEverything();
        const studio = playStudioSfx(item.id, { forceUnmuted: true, allowDisabled: true, gain: gainScale, playbackRate });
        if (studio.played) activeStopRef.current = studio.stop;
    };

    const handlePlayCoreSynth = (item, onDone = null) => {
        stopEverything();
        const mySeq = seqIdRef.current;
        setActivePlayKey(`synth-${item.id}`);
        const maybeStop = withOriginalSynthOnly(() => item.playOld());
        if (typeof maybeStop === "function") activeStopRef.current = maybeStop;
        const meta = sfxManifest?.cues?.[item.id];
        scheduleTimer(() => {
            if (seqIdRef.current !== mySeq) return;
            setActivePlayKey(null);
            onDone?.();
        }, Math.max(450, Math.round(((meta?.durationSeconds || 0.7) * 1000) + 120)));
    };

    const handlePlayCoreAB = (item) => {
        const mySeqAfterStart = seqIdRef.current + 1;
        handlePlayCoreSynth(item, () => {
            if (seqIdRef.current !== mySeqAfterStart) return;
            scheduleTimer(() => handlePlayCoreStudio(item), 300);
        });
    };

    const toggleFlag = (flagId) => {
        setFlagged((prev) => {
            const next = prev.includes(flagId) ? prev.filter((x) => x !== flagId) : [...prev, flagId];
            try { localStorage.setItem(FLAG_STORAGE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
            return next;
        });
    };

    const copyLabReport = () => {
        const lines = [];
        const chosen = allTakes.find((t) => t.id === (preferredTakeId || selectedTakeId));
        if (chosen) {
            lines.push(`Preferred Take: ${chosen.id} (${chosen.label}) @ gain=${gainScale.toFixed(2)}, speed=${playbackRate.toFixed(2)}x`);
        }
        if (flagged.length > 0) {
            lines.push(`Flagged SFX: ${flagged.join(", ")}`);
        }
        const text = lines.join("\n") || `SFX Lab Settings: gain=${gainScale.toFixed(2)}, speed=${playbackRate.toFixed(2)}x`;
        navigator.clipboard?.writeText(text).then(() => {
            setCopiedNote(true);
            scheduleTimer(() => setCopiedNote(false), 1800);
        }).catch(() => {});
    };

    const filteredCoreItems = useMemo(() => {
        const q = search.trim().toLowerCase();
        return CORE_SFX_ITEMS.filter((item) => {
            if (filterTab === "rewards" && item.category !== "rewards") return false;
            if (filterTab === "gameplay" && item.category !== "gameplay") return false;
            if (!q) return true;
            return (
                item.id.toLowerCase().includes(q) ||
                item.label.toLowerCase().includes(q) ||
                item.where.toLowerCase().includes(q)
            );
        });
    }, [filterTab, search]);

    const filteredThemes = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return themeEntries;
        return themeEntries.filter((t) => t.id.toLowerCase().includes(q) || t.label.toLowerCase().includes(q));
    }, [themeEntries, search]);

    const isStageDead = streakStagePhase === "dead" || streakStagePhase === "broken";
    const isStageFrozen = streakStagePhase === "frozen";
    const yesterdayKey = getOffsetLocalDate(-1);
    const previewFreezeUser = useMemo(() => ({
        streak: 4,
        streak_freeze_count: 1,
        daily_activity: { [yesterdayKey]: { frozen: true } }
    }), [yesterdayKey]);
    const previewBrokenUser = useMemo(() => ({
        streak: 0,
        streak_freeze_count: 0,
        daily_activity: {}
    }), []);

    return (
        <div className="sfx-lab-page">
            {previewFullOverlay && (
                <StreakStatusOverlay
                    event={previewFullOverlay === "freeze_protected"
                        ? {
                            type: "freeze_protected",
                            previousStreak: 4,
                            currentStreak: 4,
                            freezesConsumed: 1,
                            freezesRemaining: 1,
                            frozenDates: [yesterdayKey]
                        }
                        : {
                            type: "streak_broken",
                            previousStreak: 5,
                            currentStreak: 0,
                            freezesConsumed: 0,
                            freezesRemaining: 0,
                            frozenDates: []
                        }}
                    user={previewFullOverlay === "freeze_protected" ? previewFreezeUser : previewBrokenUser}
                    allowReplay
                    onContinue={() => setPreviewFullOverlay(null)}
                />
            )}
            <div className="sfx-lab-shell">
                {/* Header */}
                <header className="sfx-lab-header">
                    <div className="sfx-lab-header-left">
                        <div className="sfx-lab-nav-links">
                            <Link to="/learn" className="sfx-lab-link-pill">
                                <ArrowLeft size={14} aria-hidden="true" />
                                <span>Back to App</span>
                            </Link>
                            <Link to="/test-audio" className="sfx-lab-link-pill">
                                <Volume2 size={14} aria-hidden="true" />
                                <span>Drug Voice Lab</span>
                            </Link>
                            <Link to="/streak-lab" className="sfx-lab-link-pill">
                                <Flame size={14} aria-hidden="true" />
                                <span>Streak Lab</span>
                            </Link>
                        </div>
                        <h1 className="sfx-lab-title">LASA-Quest SFX Lab</h1>
                        <p className="sfx-lab-subtitle">
                            Audition candidate ElevenLabs takes synced to live animations, test custom uploads, tune gain/pitch, and inspect every core &amp; theme SFX across the app.
                        </p>
                    </div>

                    <div className="sfx-lab-header-actions">
                        <button type="button" className="sfx-lab-chip-btn is-primary" onClick={copyLabReport}>
                            {copiedNote ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                            <span>{copiedNote ? "Copied Spec!" : "Copy Pick & Flags"}</span>
                        </button>
                        <button type="button" className="sfx-lab-chip-btn" onClick={stopEverything}>
                            <Square size={14} aria-hidden="true" />
                            <span>Stop All</span>
                        </button>
                    </div>
                </header>

                {/* Global Gain + Pitch Controls */}
                <section className="sfx-lab-mixer-bar" aria-label="Playback tuning controls">
                    <label className="sfx-lab-slider-field">
                        <span className="sfx-lab-slider-head">
                            <span>Test Volume / Gain</span>
                            <strong>{Math.round(gainScale * 100)}% ({gainScale.toFixed(2)})</strong>
                        </span>
                        <input
                            type="range"
                            min="0.15"
                            max="1"
                            step="0.05"
                            value={gainScale}
                            onChange={(e) => setGainScale(Number(e.target.value))}
                            className="sfx-lab-range"
                        />
                    </label>

                    <label className="sfx-lab-slider-field">
                        <span className="sfx-lab-slider-head">
                            <span>Playback Speed / Pitch</span>
                            <strong>{playbackRate.toFixed(2)}×</strong>
                        </span>
                        <input
                            type="range"
                            min="0.7"
                            max="1.35"
                            step="0.05"
                            value={playbackRate}
                            onChange={(e) => setPlaybackRate(Number(e.target.value))}
                            className="sfx-lab-range"
                        />
                    </label>

                    <button
                        type="button"
                        className="sfx-lab-chip-btn"
                        onClick={() => { setGainScale(0.85); setPlaybackRate(1.0); }}
                        title="Reset gain and pitch sliders"
                    >
                        <RotateCcw size={14} aria-hidden="true" />
                        <span>Reset</span>
                    </button>
                </section>

                {/* Section 1: Interactive Streak Fire Stage + Fiery Candidate Takes */}
                <section className="sfx-lab-section" aria-labelledby="sfx-lab-streak-heading">
                    <div className="sfx-lab-section-head">
                        <h2 id="sfx-lab-streak-heading" className="sfx-lab-section-title">
                            <Flame size={19} aria-hidden="true" />
                            <span>Streak Fire Stage &amp; Candidate Takes</span>
                        </h2>
                        <span className="sfx-lab-badge is-gold">{allTakes.length} Takes Loaded</span>
                    </div>

                    <div className="sfx-lab-streak-grid">
                        {/* Live Synced Animation Preview */}
                        <div className="sfx-lab-stage-card" data-testid="sfx-lab-streak-stage">
                            <span className="sfx-lab-stage-eyebrow">Live Sync Preview</span>
                            <StreakFlame state={streakStagePhase} size={106} />
                            <div>
                                <p className={`sfx-lab-stage-count${isStageDead ? " is-dead" : ""}${isStageFrozen ? " is-frozen" : ""}`}>
                                    {streakStagePhase === "broken" ? 0 : isStageFrozen ? 4 : isStageDead ? 0 : 1}
                                </p>
                                <p className="sfx-lab-stage-sub">
                                    {isStageFrozen ? "streak saved!" : streakStagePhase === "broken" ? "streak reset" : "day streak"}
                                </p>
                            </div>

                            <StreakCalendarCard
                                user={isStageFrozen ? previewFreezeUser : streakStagePhase === "broken" ? previewBrokenUser : { streak: isStageDead ? 0 : 1 }}
                                daysCount={5}
                                todayLit={!isStageDead && !isStageFrozen}
                                animateToday={streakStagePhase === "igniting"}
                                frozenDatesOverride={isStageFrozen ? [yesterdayKey] : null}
                                compact
                                caption=""
                            />

                            <div className="sfx-lab-stage-controls">
                                <button
                                    type="button"
                                    data-testid="sfx-lab-ignite-btn"
                                    className="duo-button duo-button-primary"
                                    onClick={() => handleIgnitePreview(selectedTake)}
                                >
                                    <Flame size={16} aria-hidden="true" />
                                    <span>Ignite Preview</span>
                                </button>
                                <div className="sfx-lab-timing-row" role="group" aria-label="Full streak scene previews">
                                    <button
                                        type="button"
                                        data-testid="sfx-lab-freeze-scene-btn"
                                        className="sfx-lab-chip-btn is-primary"
                                        onClick={() => {
                                            stopEverything();
                                            setStreakStagePhase("frozen");
                                            setPreviewFullOverlay("freeze_protected");
                                        }}
                                    >
                                        <Snowflake size={13} aria-hidden="true" />
                                        <span>Freeze Scene</span>
                                    </button>
                                    <button
                                        type="button"
                                        data-testid="sfx-lab-broken-scene-btn"
                                        className="sfx-lab-chip-btn"
                                        onClick={() => {
                                            stopEverything();
                                            setStreakStagePhase("broken");
                                            setPreviewFullOverlay("streak_broken");
                                        }}
                                    >
                                        <span>Lost Scene</span>
                                    </button>
                                </div>
                                <div className="sfx-lab-timing-row" role="group" aria-label="Ignition trigger timing">
                                    <button
                                        type="button"
                                        className={`sfx-lab-chip-btn${syncDelayMs === 480 ? " is-accent" : ""}`}
                                        onClick={() => setSyncDelayMs(480)}
                                    >
                                        Production Sync (480ms)
                                    </button>
                                    <button
                                        type="button"
                                        className={`sfx-lab-chip-btn${syncDelayMs === 0 ? " is-accent" : ""}`}
                                        onClick={() => setSyncDelayMs(0)}
                                    >
                                        Instant (0ms)
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Candidate Takes Deck + Local Upload */}
                        <div className="sfx-lab-takes-col">
                            {allTakes.map((take) => {
                                const isSelected = selectedTake?.id === take.id;
                                const isPreferred = preferredTakeId === take.id;
                                const isPlaying = activePlayKey === `take-${take.id}`;
                                return (
                                    <article
                                        key={take.id}
                                        className={`sfx-lab-take-card${isSelected ? " is-selected" : ""}${isPreferred ? " is-preferred" : ""}`}
                                        data-testid={`sfx-lab-take-${take.id}`}
                                    >
                                        <div className="sfx-lab-take-top">
                                            <div>
                                                <div className="sfx-lab-take-title-row">
                                                    <h3 className="sfx-lab-take-title">{take.label}</h3>
                                                    {take.isLive && <span className="sfx-lab-badge is-live">Active in App</span>}
                                                    {isPreferred && <span className="sfx-lab-badge is-gold">Preferred</span>}
                                                </div>
                                                <p className="sfx-lab-take-desc">{take.styleNote}</p>
                                            </div>
                                            <span className="sfx-lab-take-meta">
                                                {take.durationSeconds ? `${take.durationSeconds}s · ` : ""}
                                                {take.fileSizeBytes ? `${(take.fileSizeBytes / 1024).toFixed(1)} KB` : ""}
                                            </span>
                                        </div>

                                        <div className="sfx-lab-btn-row">
                                            <button
                                                type="button"
                                                className={`sfx-lab-chip-btn is-accent${isPlaying ? " is-playing" : ""}`}
                                                onClick={() => handleIgnitePreview(take)}
                                            >
                                                <Flame size={13} aria-hidden="true" />
                                                <span>Ignite Stage</span>
                                            </button>
                                            <button
                                                type="button"
                                                className={`sfx-lab-chip-btn${isPlaying ? " is-playing" : ""}`}
                                                onClick={() => {
                                                    setSelectedTakeId(take.id);
                                                    playDirectUrl(take.path, `take-${take.id}`);
                                                }}
                                            >
                                                <Play size={13} aria-hidden="true" />
                                                <span>Play Raw</span>
                                            </button>
                                            {!take.isLive && (
                                                <button
                                                    type="button"
                                                    className="sfx-lab-chip-btn"
                                                    onClick={() => handleCompareTakeVsLive(take)}
                                                >
                                                    <ArrowLeftRight size={13} aria-hidden="true" />
                                                    <span>Live → This</span>
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                className={`sfx-lab-chip-btn${isPreferred ? " is-primary" : ""}`}
                                                onClick={() => setPreferredTakeId(isPreferred ? "" : take.id)}
                                            >
                                                <Star size={13} aria-hidden="true" />
                                                <span>{isPreferred ? "Picked" : "Pick Winner"}</span>
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}

                            {/* Drop / Pick Any Local Audio Clip for Future Testing */}
                            <label className="sfx-lab-upload-row">
                                <div className="sfx-lab-upload-copy">
                                    <strong>Test Any Local Audio File</strong>
                                    <span>Load any .mp3, .wav, or .ogg from your computer to preview it on the Streak stage or tune its gain/speed.</span>
                                </div>
                                <span className="sfx-lab-chip-btn is-primary">
                                    <Upload size={14} aria-hidden="true" />
                                    <span>Load Audio…</span>
                                </span>
                                <input
                                    type="file"
                                    accept="audio/*"
                                    className="sfx-lab-sr-only"
                                    onChange={handleUploadLocalAudio}
                                />
                            </label>
                        </div>
                    </div>
                </section>

                {/* Section 2: Full LASA-Quest SFX Soundboard */}
                <section className="sfx-lab-section" aria-labelledby="sfx-lab-board-heading">
                    <div className="sfx-lab-section-head">
                        <h2 id="sfx-lab-board-heading" className="sfx-lab-section-title">
                            <Sliders size={18} aria-hidden="true" />
                            <span>App SFX Soundboard</span>
                        </h2>
                    </div>

                    <div className="sfx-lab-toolbar">
                        <div className="sfx-lab-filter-tabs" role="tablist" aria-label="SFX categories">
                            <button
                                type="button"
                                role="tab"
                                aria-selected={filterTab === "all"}
                                className={`sfx-lab-chip-btn${filterTab === "all" ? " is-primary" : ""}`}
                                onClick={() => setFilterTab("all")}
                            >
                                All Core ({CORE_SFX_ITEMS.length})
                            </button>
                            <button
                                type="button"
                                role="tab"
                                aria-selected={filterTab === "rewards"}
                                className={`sfx-lab-chip-btn${filterTab === "rewards" ? " is-primary" : ""}`}
                                onClick={() => setFilterTab("rewards")}
                            >
                                Rewards &amp; Streak
                            </button>
                            <button
                                type="button"
                                role="tab"
                                aria-selected={filterTab === "gameplay"}
                                className={`sfx-lab-chip-btn${filterTab === "gameplay" ? " is-primary" : ""}`}
                                onClick={() => setFilterTab("gameplay")}
                            >
                                Gameplay &amp; UI
                            </button>
                            <button
                                type="button"
                                role="tab"
                                aria-selected={filterTab === "themes"}
                                className={`sfx-lab-chip-btn${filterTab === "themes" ? " is-primary" : ""}`}
                                onClick={() => setFilterTab("themes")}
                            >
                                Theme Packs ({themeEntries.length})
                            </button>
                        </div>

                        <label className="sfx-lab-search">
                            <Search size={15} aria-hidden="true" />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Filter cues or themes…"
                                aria-label="Filter sound effects"
                            />
                        </label>
                    </div>

                    {filterTab === "themes" ? (
                        <div className="sfx-lab-board-grid">
                            {filteredThemes.map((theme) => (
                                <article key={theme.id} className="sfx-lab-cue-card">
                                    <div className="sfx-lab-cue-head">
                                        <div>
                                            <h3>{theme.label}</h3>
                                            <p className="sfx-lab-cue-sub">
                                                <code>{theme.id}</code> · {theme.rarity}
                                            </p>
                                        </div>
                                        <span className="sfx-lab-badge is-gold">{theme.rarity}</span>
                                    </div>
                                    <div className="sfx-lab-btn-row">
                                        {["tap", "diamond", "victory"].map((cueKey) => {
                                            const cue = theme.cues?.[cueKey];
                                            if (!cue?.path) return null;
                                            const playId = `theme-${theme.id}-${cueKey}`;
                                            return (
                                                <button
                                                    key={cueKey}
                                                    type="button"
                                                    className={`sfx-lab-chip-btn${activePlayKey === playId ? " is-playing" : ""}`}
                                                    onClick={() => playDirectUrl(cue.path, playId, { gain: Math.min(1, (cue.defaultGain ?? 0.5) * (gainScale / 0.85)) })}
                                                >
                                                    <Volume2 size={13} aria-hidden="true" />
                                                    <span>{cueKey}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </article>
                            ))}
                        </div>
                    ) : (
                        <div className="sfx-lab-board-grid">
                            {filteredCoreItems.map((item) => {
                                const meta = sfxManifest?.cues?.[item.id];
                                const usesStudio = !DISABLED_STUDIO_SFX_CUES.has(item.id);
                                const isFlagged = flagged.includes(item.id);
                                return (
                                    <article
                                        key={item.id}
                                        className={`sfx-lab-cue-card${isFlagged ? " is-flagged" : ""}`}
                                        data-testid={`sfx-lab-cue-${item.id}`}
                                    >
                                        <div className="sfx-lab-cue-head">
                                            <div>
                                                <h3>{item.label}</h3>
                                                <p className="sfx-lab-cue-sub">
                                                    {item.where} · <code>{item.id}</code>
                                                    {meta ? ` · ${meta.durationSeconds}s · gain ${meta.defaultGain}` : ""}
                                                </p>
                                            </div>
                                            <span className={`sfx-lab-badge ${usesStudio ? "is-live" : "is-synth"}`}>
                                                {usesStudio ? "Studio" : "Synth"}
                                            </span>
                                        </div>

                                        <div className="sfx-lab-btn-row">
                                            <button
                                                type="button"
                                                className={`sfx-lab-chip-btn is-primary${activePlayKey === `live-${item.id}` ? " is-playing" : ""}`}
                                                onClick={() => handlePlayCoreLive(item)}
                                            >
                                                <Play size={13} aria-hidden="true" />
                                                <span>Live</span>
                                            </button>
                                            <button
                                                type="button"
                                                className={`sfx-lab-chip-btn${activePlayKey === `studio-${item.id}` ? " is-playing" : ""}`}
                                                onClick={() => handlePlayCoreStudio(item)}
                                            >
                                                <Volume2 size={13} aria-hidden="true" />
                                                <span>MP3</span>
                                            </button>
                                            <button
                                                type="button"
                                                className={`sfx-lab-chip-btn${activePlayKey === `synth-${item.id}` ? " is-playing" : ""}`}
                                                onClick={() => handlePlayCoreSynth(item)}
                                            >
                                                <Volume2 size={13} aria-hidden="true" />
                                                <span>Synth</span>
                                            </button>
                                            <button
                                                type="button"
                                                className="sfx-lab-chip-btn"
                                                onClick={() => handlePlayCoreAB(item)}
                                                title="Play Synth then Studio MP3 back-to-back"
                                            >
                                                <ArrowLeftRight size={13} aria-hidden="true" />
                                                <span>A→B</span>
                                            </button>
                                            <button
                                                type="button"
                                                className={`sfx-lab-chip-btn${isFlagged ? " is-flagged" : ""}`}
                                                onClick={() => toggleFlag(item.id)}
                                                aria-label={`Flag ${item.label}`}
                                                title="Flag cue for revision"
                                            >
                                                <Flag size={13} aria-hidden="true" />
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
