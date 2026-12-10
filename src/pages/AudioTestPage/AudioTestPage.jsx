import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowLeft, ArrowLeftRight, Check, Copy, Flag, Search, Square, Trash2, Volume2 } from "lucide-react";
import TallManText from "../../components/TallManText/TallManText.jsx";
import lasaPairsRaw from "../../data/lasaPairs.json" with { type: "json" };
import audioManifest from "../../data/audioManifest.json" with { type: "json" };
import audioVoicesConfig from "../../data/audioVoices.json" with { type: "json" };
import audioUpdatedClips from "../../data/audioUpdatedClips.json" with { type: "json" };
import sfxManifest from "../../data/sfxManifest.json" with { type: "json" };
import { allUnits } from "../../data/levels/index.js";
import {
    playCorrectSound,
    playIncorrectSound,
    playDiamondLaunch,
    stopSpeech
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
    playStudioSfx,
    preloadStudioSfx,
    stopAllStudioSfx,
    withOriginalSynthOnly
} from "../../services/sfxBankService.js";
import "./AudioTestPage.css";

const FLAG_STORAGE_KEY = "lasa_audio_test_flags_v1";

const SFX_ITEMS = [
    { id: "nav_tap", label: "Nav / Button Tap", where: "Tabs, drawers, buttons", playOld: () => playNavTapSound({ forceUnmuted: true }) },
    { id: "correct", label: "Correct Answer", where: "Lesson & NPC right answer", playOld: () => playCorrectSound() },
    { id: "incorrect", label: "Incorrect Answer", where: "Lesson & NPC wrong answer", playOld: () => playIncorrectSound() },
    { id: "heart_loss", label: "Heart Lost", where: "Heart deducted on mistake", playOld: () => playHeartLossSound({ forceUnmuted: true }) },
    { id: "diamond_launch", label: "Diamond Launch", where: "Flying diamond burst start", playOld: () => playDiamondLaunch() },
    { id: "quest_claim", label: "Quest Claim / Level Up", where: "Claiming quest rewards", playOld: () => playQuestClaimSound({ forceUnmuted: true }) },
    { id: "purchase", label: "Shop Purchase", where: "Buying shop items", playOld: () => playPurchaseSound({ forceUnmuted: true }) },
    { id: "equip_whoosh", label: "Wardrobe Equip", where: "Equipping costume/frame/avatar", playOld: () => playEquipWhooshSound({ forceUnmuted: true }) },
    { id: "match_success", label: "Match Pair Lock-In", where: "Matching board pair matched", playOld: () => playMatchSuccessSound({ matchedCount: 2, totalPairs: 4, forceUnmuted: true }) },
    { id: "match_complete", label: "Match Board Complete", where: "All matching pairs solved", playOld: () => playMatchCompleteFlourish({ forceUnmuted: true }) },
    { id: "victory_standard", label: "Stage Clear (2★)", where: "Standard stage completion", playOld: () => playVictorySound(2, { muted: false }) },
    { id: "victory_platinum", label: "Platinum Mastery (3★+)", where: "High-star / mastery victory", playOld: () => playVictorySound(4, { muted: false }) },
    { id: "streak_ignite", label: "Streak Ignition (Fire)", where: "First stage/drill of the day streak flame", playOld: () => playStreakIgniteSound({ forceUnmuted: true }) },
    { id: "streak_freeze", label: "Streak Freeze Protected", where: "Login overlay when Streak Freeze saves missed day(s)", playOld: () => playStreakFreezeSound({ forceUnmuted: true }) },
    { id: "streak_broken", label: "Streak Lost / Reset", where: "Login overlay when streak resets to 0", playOld: () => playStreakBrokenSound({ forceUnmuted: true }) }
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

export default function AudioTestPage() {
    const [activeTab, setActiveTab] = useState("updated");
    const [search, setSearch] = useState("");
    const [zoneFilter, setZoneFilter] = useState("all");
    const [playbackRate, setPlaybackRate] = useState(1.0);
    const [activeKey, setActiveKey] = useState(null);
    const [azureArchive, setAzureArchive] = useState({ checked: false, available: false, count: 0 });
    const [flagged, setFlagged] = useState(() => loadSavedFlags());
    const [copiedFlags, setCopiedFlags] = useState(false);

    const activeAudioRef = useRef(null);
    const activeStopRef = useRef(null);
    const seqTimerRef = useRef(null);
    const seqIdRef = useRef(0);

    const voices = useMemo(() => audioVoicesConfig?.voices || [], []);
    const voiceLabelMap = useMemo(() => {
        const m = new Map();
        for (const v of voices) m.set(v.key, v.label);
        return m;
    }, [voices]);
    const pairs = useMemo(() => lasaPairsRaw?.pairs || [], []);
    const drugByCanonicalId = useMemo(() => {
        const m = new Map();
        for (const pair of pairs) {
            m.set(`${pair.id}_a`, { pair, side: "a", drug: pair.drugA });
            m.set(`${pair.id}_b`, { pair, side: "b", drug: pair.drugB });
        }
        return m;
    }, [pairs]);

    const zoneLookup = useMemo(() => {
        const map = new Map();
        const zoneList = [];
        for (const unit of allUnits) {
            const label = unit.zoneName || unit.title || unit.id;
            zoneList.push({ id: unit.id, label });
            for (const lvl of unit.levels || []) {
                for (const pid of lvl.lasaPairIds || []) {
                    if (!map.has(pid)) map.set(pid, unit.id);
                }
            }
        }
        return { map, zoneList };
    }, []);

    useEffect(() => {
        preloadStudioSfx().catch(() => {});
        fetch("/api/dev-archive/status")
            .then((r) => (r.ok ? r.json() : { available: false, count: 0 }))
            .then((data) => setAzureArchive({ checked: true, available: Boolean(data.available), count: Number(data.count) || 0 }))
            .catch(() => setAzureArchive({ checked: true, available: false, count: 0 }));
    }, []);

    const stopEverything = useCallback(() => {
        seqIdRef.current += 1;
        if (seqTimerRef.current) {
            window.clearTimeout(seqTimerRef.current);
            seqTimerRef.current = null;
        }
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
        stopSpeech();
        stopAllStudioSfx();
        setActiveKey(null);
    }, []);

    useEffect(() => () => stopEverything(), [stopEverything]);

    const toggleFlag = (flagId) => {
        setFlagged((prev) => {
            const next = prev.includes(flagId) ? prev.filter((x) => x !== flagId) : [...prev, flagId];
            try { localStorage.setItem(FLAG_STORAGE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
            return next;
        });
    };

    const clearAllFlags = () => {
        setFlagged([]);
        try { localStorage.removeItem(FLAG_STORAGE_KEY); } catch { /* ignore */ }
    };

    const copyFlaggedList = () => {
        if (flagged.length === 0) return;
        navigator.clipboard?.writeText(flagged.join(", ")).then(() => {
            setCopiedFlags(true);
            window.setTimeout(() => setCopiedFlags(false), 1800);
        }).catch(() => {});
    };

    const playAudioUrl = useCallback((url, keyId, { rate = 1.0, onDone = null } = {}) => {
        stopEverything();
        const mySeq = seqIdRef.current;
        setActiveKey(keyId);
        try {
            const audio = new window.Audio(url);
            audio.preload = "auto";
            audio.playbackRate = rate;
            activeAudioRef.current = audio;
            const finish = () => {
                if (activeAudioRef.current === audio) activeAudioRef.current = null;
                if (seqIdRef.current === mySeq) {
                    setActiveKey(null);
                    if (typeof onDone === "function") onDone();
                }
            };
            audio.addEventListener("ended", finish, { once: true });
            audio.addEventListener("error", finish, { once: true });
            audio.play().catch(finish);
        } catch {
            setActiveKey(null);
        }
    }, [stopEverything]);

    const playOldSfxItem = useCallback((item, onDone = null) => {
        stopEverything();
        const mySeq = seqIdRef.current;
        setActiveKey(`sfx-old-${item.id}`);
        const maybeStop = withOriginalSynthOnly(() => item.playOld());
        if (typeof maybeStop === "function") {
            activeStopRef.current = maybeStop;
        }
        const meta = sfxManifest?.cues?.[item.id];
        const waitMs = Math.max(450, Math.round(((meta?.durationSeconds || 0.7) * 1000) + 120));
        seqTimerRef.current = window.setTimeout(() => {
            if (seqIdRef.current !== mySeq) return;
            setActiveKey(null);
            if (typeof onDone === "function") onDone();
        }, waitMs);
    }, [stopEverything]);

    const playNewSfxItem = useCallback((item, onDone = null) => {
        stopEverything();
        const mySeq = seqIdRef.current;
        const meta = sfxManifest?.cues?.[item.id];
        setActiveKey(`sfx-new-${item.id}`);
        const studio = playStudioSfx(item.id, { forceUnmuted: true, allowDisabled: true });
        if (studio.played) {
            activeStopRef.current = studio.stop;
            const waitMs = Math.max(450, Math.round(((meta?.durationSeconds || 0.7) * 1000) + 120));
            seqTimerRef.current = window.setTimeout(() => {
                if (seqIdRef.current !== mySeq) return;
                setActiveKey(null);
                if (typeof onDone === "function") onDone();
            }, waitMs);
            return;
        }
        if (meta?.path) {
            playAudioUrl(meta.path, `sfx-new-${item.id}`, { onDone });
        } else {
            setActiveKey(null);
        }
    }, [stopEverything, playAudioUrl]);

    const playAbSfx = (item) => {
        const mySeqAfterStart = seqIdRef.current + 1;
        playOldSfxItem(item, () => {
            if (seqIdRef.current !== mySeqAfterStart) return;
            seqTimerRef.current = window.setTimeout(() => {
                playNewSfxItem(item);
            }, 320);
        });
    };

    const playAbVoice = (canonicalId, fileName) => {
        const azureUrl = `/audio/lasa/jenny/${fileName}?v=arpabet`;
        const compareVoice = voices.find((v) => v.key !== "jenny")?.key || "eric";
        const newUrl = `/audio/lasa/${compareVoice}/${fileName}?v=arpabet`;
        const mySeqAfterStart = seqIdRef.current + 1;
        playAudioUrl(azureUrl, `voice-${canonicalId}-jenny`, {
            rate: playbackRate,
            onDone: () => {
                if (seqIdRef.current !== mySeqAfterStart) return;
                seqTimerRef.current = window.setTimeout(() => {
                    playAudioUrl(newUrl, `voice-${canonicalId}-${compareVoice}`, { rate: playbackRate });
                }, 320);
            }
        });
    };

    const playTwoClips = (firstUrl, firstKey, secondUrl, secondKey) => {
        const mySeqAfterStart = seqIdRef.current + 1;
        playAudioUrl(firstUrl, firstKey, {
            rate: playbackRate,
            onDone: () => {
                if (seqIdRef.current !== mySeqAfterStart) return;
                seqTimerRef.current = window.setTimeout(() => {
                    playAudioUrl(secondUrl, secondKey, { rate: playbackRate });
                }, 320);
            }
        });
    };

    const filteredUpdatedItems = useMemo(() => {
        const q = search.trim().toLowerCase();
        const rawItems = Array.isArray(audioUpdatedClips?.items) ? audioUpdatedClips.items : [];
        return rawItems.filter((item) => {
            if (!q) return true;
            const info = drugByCanonicalId.get(item.canonicalId);
            const drug = info?.drug;
            return (
                item.canonicalId.toLowerCase().includes(q) ||
                String(drug?.tallManName || "").toLowerCase().includes(q) ||
                String(drug?.genericName || "").toLowerCase().includes(q) ||
                String(drug?.brandName || "").toLowerCase().includes(q)
            );
        });
    }, [search, drugByCanonicalId]);

    const filteredPairs = useMemo(() => {
        const q = search.trim().toLowerCase();
        return pairs.filter((pair) => {
            if (zoneFilter === "flagged") {
                const hasFlag = flagged.some(
                    (f) => f === `${pair.id}_a` || f === `${pair.id}_b` || f.startsWith(`${pair.id}_a:`) || f.startsWith(`${pair.id}_b:`)
                );
                if (!hasFlag) return false;
            } else if (zoneFilter !== "all" && zoneLookup.map.get(pair.id) !== zoneFilter) {
                return false;
            }
            if (!q) return true;
            return (
                pair.id.toLowerCase().includes(q) ||
                String(pair.drugA?.tallManName || "").toLowerCase().includes(q) ||
                String(pair.drugA?.genericName || "").toLowerCase().includes(q) ||
                String(pair.drugB?.tallManName || "").toLowerCase().includes(q) ||
                String(pair.drugB?.genericName || "").toLowerCase().includes(q)
            );
        });
    }, [pairs, search, zoneFilter, zoneLookup, flagged]);

    return (
        <div className="audio-lab-page">
            <header className="audio-lab-header">
                <div className="audio-lab-header-left">
                    <Link to="/learn" className="audio-lab-back-btn">
                        <ArrowLeft size={16} />
                        <span>Back to App</span>
                    </Link>
                    <Link to="/sfx-lab" className="audio-lab-back-btn">
                        <Volume2 size={16} />
                        <span>Open SFX Lab</span>
                    </Link>
                    <div>
                        <h1 className="audio-lab-title">Audio A/B Testing Lab</h1>
                        <p className="audio-lab-subtitle">
                            Compare Old Web Audio SFX vs. New ElevenLabs Studio SFX, and Old Azure Jenny vs. 4 New US English Voices.
                        </p>
                    </div>
                </div>
                <div className="audio-lab-header-actions">
                    {flagged.length > 0 && (
                        <>
                            <button type="button" className="audio-lab-chip-btn" onClick={copyFlaggedList}>
                                {copiedFlags ? <Check size={14} /> : <Copy size={14} />}
                                <span>{copiedFlags ? "Copied!" : `Copy ${flagged.length} Flagged`}</span>
                            </button>
                            <button type="button" className="audio-lab-clear-btn" onClick={clearAllFlags} title="Clear all flags">
                                <Trash2 size={14} />
                                <span>Clear</span>
                            </button>
                        </>
                    )}
                    <button type="button" className="audio-lab-stop-btn" onClick={stopEverything}>
                        <Square size={14} />
                        <span>Stop All</span>
                    </button>
                </div>
            </header>

            <nav className="audio-lab-tabs" role="tablist" aria-label="Audio comparison sections">
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "updated"}
                    className={`audio-lab-tab ${activeTab === "updated" ? "is-active" : ""}`}
                    onClick={() => { stopEverything(); setActiveTab("updated"); }}
                >
                    <Check size={16} />
                    <span>Updated Clips · Before vs After ({audioUpdatedClips?.totalChangedClips || 0})</span>
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "voices"}
                    className={`audio-lab-tab ${activeTab === "voices" ? "is-active" : ""}`}
                    onClick={() => { stopEverything(); setActiveTab("voices"); }}
                >
                    <ArrowLeftRight size={16} />
                    <span>All Drug Voices ({pairs.length} Pairs)</span>
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "sfx"}
                    className={`audio-lab-tab ${activeTab === "sfx" ? "is-active" : ""}`}
                    onClick={() => { stopEverything(); setActiveTab("sfx"); }}
                >
                    <Volume2 size={16} />
                    <span>Sound Effects · Old vs New ({SFX_ITEMS.length})</span>
                </button>
            </nav>

            {activeTab === "updated" ? (
                <section className="audio-lab-panel" aria-label="Updated clips before and after comparison">
                    <div className="audio-lab-info-bar">
                        <span>
                            <strong>Correct Reference:</strong> Unchanged voices you already approved for each drug (green buttons)
                        </span>
                        <span>
                            <strong>Old vs New:</strong> Pre-fix archived clip vs. newly regenerated <code>CMU-Arpabet</code> clip ({audioUpdatedClips?.totalDrugs || 0} drugs · {audioUpdatedClips?.totalChangedClips || 0} clips)
                        </span>
                    </div>

                    <div className="audio-lab-toolbar">
                        <label className="audio-lab-search">
                            <Search size={15} />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Filter updated drugs (e.g. hydroxyzine, humalog, lasa_049)…"
                            />
                        </label>
                        <div className="audio-lab-speed">
                            <button
                                type="button"
                                className={`audio-lab-pill ${playbackRate === 1.0 ? "is-active" : ""}`}
                                onClick={() => setPlaybackRate(1.0)}
                            >
                                1.0x
                            </button>
                            <button
                                type="button"
                                className={`audio-lab-pill ${playbackRate === 0.75 ? "is-active" : ""}`}
                                onClick={() => setPlaybackRate(0.75)}
                            >
                                0.75x Slow
                            </button>
                        </div>
                    </div>

                    <div className="audio-lab-updated-grid">
                        {filteredUpdatedItems.map((item) => {
                            const info = drugByCanonicalId.get(item.canonicalId);
                            if (!info) return null;
                            const { pair, drug } = info;
                            const entry = audioManifest[item.canonicalId];
                            const fileName = entry?.descriptiveFileName || "";
                            const primaryRefVoice = item.approvedVoices[0] || null;
                            const primaryRefUrl = primaryRefVoice ? `/audio/lasa/${primaryRefVoice}/${fileName}?v=arpabet` : null;
                            const primaryRefLabel = primaryRefVoice ? (voiceLabelMap.get(primaryRefVoice) || primaryRefVoice).split(" ")[0] : null;
                            const hasAnyFlag = flagged.some((f) => f === item.canonicalId || f.startsWith(`${item.canonicalId}:`));

                            return (
                                <article key={item.canonicalId} className={`audio-lab-updated-card ${hasAnyFlag ? "is-flagged" : ""}`}>
                                    <div className="audio-lab-updated-head">
                                        <div>
                                            <div className="audio-lab-updated-title-row">
                                                <span className="audio-lab-pair-id">{item.canonicalId.toUpperCase()}</span>
                                                <span className="audio-lab-drug-name">
                                                    <TallManText name={drug.tallManName} />
                                                </span>
                                            </div>
                                            <p className="audio-lab-meta">
                                                {entry?.referencePronunciation ? `Guide: ${entry.referencePronunciation}` : drug.genericName}
                                                {entry?.ipa ? ` · /${entry.ipa}/` : ""}
                                                {pair?.riskSummary ? ` · ${pair.id.toUpperCase()}` : ""}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="audio-lab-ref-strip">
                                        <span className="audio-lab-ref-label">
                                            <Check size={13} />
                                            <span>Correct Reference:</span>
                                        </span>
                                        {item.approvedVoices.length > 0 ? (
                                            <div className="audio-lab-ref-btns">
                                                {item.approvedVoices.map((rv) => {
                                                    const refKey = `upd-ref-${item.canonicalId}-${rv}`;
                                                    const refUrl = `/audio/lasa/${rv}/${fileName}?v=arpabet`;
                                                    const shortLabel = (voiceLabelMap.get(rv) || rv).split(" ")[0];
                                                    return (
                                                        <button
                                                            key={rv}
                                                            type="button"
                                                            disabled={!fileName}
                                                            className={`audio-lab-play-btn is-ref ${activeKey === refKey ? "is-playing" : ""}`}
                                                            onClick={() => playAudioUrl(refUrl, refKey, { rate: playbackRate })}
                                                        >
                                                            <Volume2 size={13} />
                                                            <span>{shortLabel} (Approved)</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <span className="audio-lab-meta">
                                                All 4 voices were regenerated — compare Old vs New below against the phonetic guide.
                                            </span>
                                        )}
                                    </div>

                                    <div className="audio-lab-changed-list">
                                        {item.changedVoices.map((cv) => {
                                            const oldUrl = `/api/dev-archive/before/${cv}/${fileName}`;
                                            const newUrl = `/audio/lasa/${cv}/${fileName}?v=arpabet`;
                                            const oldKey = `upd-old-${item.canonicalId}-${cv}`;
                                            const newKey = `upd-new-${item.canonicalId}-${cv}`;
                                            const voiceFlagId = `${item.canonicalId}:${cv}`;
                                            const isVoiceFlagged = flagged.includes(voiceFlagId);
                                            const shortName = cv === "jenny"
                                                ? "Jenny → Sarah"
                                                : (voiceLabelMap.get(cv) || cv).split(" ")[0];

                                            return (
                                                <div key={cv} className={`audio-lab-changed-row ${isVoiceFlagged ? "is-flagged" : ""}`}>
                                                    <span className="audio-lab-changed-voice">{shortName}</span>
                                                    <div className="audio-lab-changed-actions">
                                                        <button
                                                            type="button"
                                                            disabled={!fileName}
                                                            className={`audio-lab-play-btn is-old ${activeKey === oldKey ? "is-playing" : ""}`}
                                                            onClick={() => playAudioUrl(oldUrl, oldKey, { rate: playbackRate })}
                                                            title="Play archived clip from before this fix"
                                                        >
                                                            <Volume2 size={12} />
                                                            <span>Old</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={!fileName}
                                                            className={`audio-lab-play-btn is-new ${activeKey === newKey ? "is-playing" : ""}`}
                                                            onClick={() => playAudioUrl(newUrl, newKey, { rate: playbackRate })}
                                                            title="Play newly regenerated CMU-Arpabet clip"
                                                        >
                                                            <Volume2 size={12} />
                                                            <span>New</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={!fileName}
                                                            className="audio-lab-play-btn is-ab"
                                                            onClick={() => playTwoClips(oldUrl, oldKey, newUrl, newKey)}
                                                            title="Play Old then New back-to-back"
                                                        >
                                                            <ArrowLeftRight size={12} />
                                                            <span>Old → New</span>
                                                        </button>
                                                        {primaryRefUrl && (
                                                            <button
                                                                type="button"
                                                                disabled={!fileName}
                                                                className="audio-lab-play-btn is-ref-ab"
                                                                onClick={() => playTwoClips(
                                                                    primaryRefUrl,
                                                                    `upd-ref-${item.canonicalId}-${primaryRefVoice}`,
                                                                    newUrl,
                                                                    newKey
                                                                )}
                                                                title={`Play approved ${primaryRefLabel} reference then New ${shortName}`}
                                                            >
                                                                <ArrowLeftRight size={12} />
                                                                <span>{primaryRefLabel} → New</span>
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            className={`audio-lab-flag-btn is-compact ${isVoiceFlagged ? "is-flagged" : ""}`}
                                                            onClick={() => toggleFlag(voiceFlagId)}
                                                            aria-label={`Flag ${shortName} for ${drug.genericName}`}
                                                            title={`Flag ${voiceFlagId} if it still needs revision`}
                                                        >
                                                            <Flag size={12} />
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </section>
            ) : activeTab === "sfx" ? (
                <section className="audio-lab-panel" aria-label="Sound effects comparison">
                    <div className="audio-lab-info-bar">
                        <span><strong>Old:</strong> Original Web Audio synthesizers (backed up in <code>archive/sfx-backup-v1/</code>)</span>
                        <span><strong>New:</strong> ElevenLabs 44.1 kHz / 128 kbps MP3s (<code>public/audio/sfx/</code>, 194 KB total)</span>
                    </div>

                    <div className="audio-lab-sfx-grid">
                        {SFX_ITEMS.map((item) => {
                            const meta = sfxManifest?.cues?.[item.id];
                            const flagId = `sfx:${item.id}`;
                            const isFlagged = flagged.includes(flagId);
                            return (
                                <article key={item.id} className={`audio-lab-card ${isFlagged ? "is-flagged" : ""}`}>
                                    <div className="audio-lab-card-top">
                                        <div>
                                            <h2>{item.label}</h2>
                                            <p className="audio-lab-meta">
                                                {item.where} · <code>{item.id}</code>
                                                {meta ? ` · ${meta.durationSeconds}s · ${(meta.fileSizeBytes / 1024).toFixed(1)} KB` : ""}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            className={`audio-lab-flag-btn ${isFlagged ? "is-flagged" : ""}`}
                                            onClick={() => toggleFlag(flagId)}
                                            aria-label={`Flag ${item.label} for revision`}
                                            title="Flag for tweak/regeneration"
                                        >
                                            <Flag size={14} />
                                        </button>
                                    </div>
                                    <div className="audio-lab-btn-row">
                                        <button
                                            type="button"
                                            className={`audio-lab-play-btn is-old ${activeKey === `sfx-old-${item.id}` ? "is-playing" : ""}`}
                                            onClick={() => playOldSfxItem(item)}
                                        >
                                            <Volume2 size={14} />
                                            <span>Old Synth</span>
                                        </button>
                                        <button
                                            type="button"
                                            className={`audio-lab-play-btn is-new ${activeKey === `sfx-new-${item.id}` ? "is-playing" : ""}`}
                                            onClick={() => playNewSfxItem(item)}
                                        >
                                            <Volume2 size={14} />
                                            <span>New Studio</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="audio-lab-play-btn is-ab"
                                            onClick={() => playAbSfx(item)}
                                        >
                                            <ArrowLeftRight size={14} />
                                            <span>A → B</span>
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </section>
            ) : (
                <section className="audio-lab-panel" aria-label="Medication voice comparison">
                    <div className="audio-lab-info-bar">
                        <span>
                            <strong>Active Default Voice:</strong> Azure Jenny (<code>public/audio/lasa/jenny/</code>, 100 clinical baseline clips{azureArchive.available ? ` · ${azureArchive.count} archived` : ""})
                        </span>
                        <span><strong>IPA-Guided ElevenLabs Voices:</strong> <code>eleven_turbo_v2</code> + verified IPA <code>&lt;phoneme&gt;</code> (Eric, Matilda, Brian)</span>
                    </div>

                    <div className="audio-lab-toolbar">
                        <label className="audio-lab-search">
                            <Search size={15} />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search drug or pair ID (e.g. clonazepam, lasa_049)…"
                            />
                        </label>
                        <div className="audio-lab-filters">
                            <button
                                type="button"
                                className={`audio-lab-pill ${zoneFilter === "all" ? "is-active" : ""}`}
                                onClick={() => setZoneFilter("all")}
                            >
                                All ({pairs.length})
                            </button>
                            {zoneLookup.zoneList.map((z) => (
                                <button
                                    key={z.id}
                                    type="button"
                                    className={`audio-lab-pill ${zoneFilter === z.id ? "is-active" : ""}`}
                                    onClick={() => setZoneFilter(z.id)}
                                >
                                    {z.label}
                                </button>
                            ))}
                            <button
                                type="button"
                                className={`audio-lab-pill ${zoneFilter === "flagged" ? "is-active" : ""}`}
                                onClick={() => setZoneFilter("flagged")}
                            >
                                Flagged ({flagged.filter((f) => !f.startsWith("sfx:")).length})
                            </button>
                        </div>
                        <div className="audio-lab-speed">
                            <button
                                type="button"
                                className={`audio-lab-pill ${playbackRate === 1.0 ? "is-active" : ""}`}
                                onClick={() => setPlaybackRate(1.0)}
                            >
                                1.0x
                            </button>
                            <button
                                type="button"
                                className={`audio-lab-pill ${playbackRate === 0.75 ? "is-active" : ""}`}
                                onClick={() => setPlaybackRate(0.75)}
                            >
                                0.75x Slow
                            </button>
                        </div>
                    </div>

                    <div className="audio-lab-pairs-list">
                        {filteredPairs.map((pair) => {
                            const sides = [
                                { key: "a", drug: pair.drugA },
                                { key: "b", drug: pair.drugB }
                            ];
                            return (
                                <article key={pair.id} className="audio-lab-pair-card">
                                    <div className="audio-lab-pair-head">
                                        <span className="audio-lab-pair-id">{pair.id.toUpperCase()}</span>
                                        <span className="audio-lab-pair-tip">{pair.riskSummary}</span>
                                    </div>
                                    <div className="audio-lab-pair-grid">
                                        {sides.map(({ key, drug }) => {
                                            const canonicalId = `${pair.id}_${key}`;
                                            const entry = audioManifest[canonicalId];
                                            const fileName = entry?.descriptiveFileName || "";
                                            const hasAnyVoiceFlag = flagged.some((f) => f === canonicalId || f.startsWith(`${canonicalId}:`));
                                            return (
                                                <div key={canonicalId} className={`audio-lab-drug-box ${hasAnyVoiceFlag ? "is-flagged" : ""}`}>
                                                    <div className="audio-lab-drug-top">
                                                        <div>
                                                            <div className="audio-lab-drug-name">
                                                                <TallManText name={drug.tallManName} />
                                                            </div>
                                                            <p className="audio-lab-meta">
                                                                {entry?.referencePronunciation ? `Ref: ${entry.referencePronunciation}` : drug.genericName}
                                                                {entry?.ipa ? ` · /${entry.ipa}/` : ""}
                                                            </p>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            className={`audio-lab-flag-btn ${flagged.includes(canonicalId) ? "is-flagged" : ""}`}
                                                            onClick={() => toggleFlag(canonicalId)}
                                                            aria-label={`Flag all voices for ${drug.genericName}`}
                                                            title="Flag all voices for this drug"
                                                        >
                                                            <Flag size={14} />
                                                        </button>
                                                    </div>

                                                    <div className="audio-lab-voice-btns">
                                                        <button
                                                            type="button"
                                                            disabled={!fileName}
                                                            className="audio-lab-play-btn is-ab"
                                                            onClick={() => playAbVoice(canonicalId, fileName)}
                                                            title="Play Azure Jenny then IPA-guided Eric"
                                                        >
                                                            <ArrowLeftRight size={13} />
                                                            <span>Jenny → Eric</span>
                                                        </button>
                                                        {voices.map((v) => {
                                                            const vUrl = `/audio/lasa/${v.key}/${fileName}?v=arpabet`;
                                                            const btnKey = `voice-${canonicalId}-${v.key}`;
                                                            const voiceFlagId = `${canonicalId}:${v.key}`;
                                                            const isVoiceFlagged = flagged.includes(voiceFlagId);
                                                            const isAzure = v.key === "jenny";
                                                            return (
                                                                <div key={v.key} className={`audio-lab-voice-group ${isVoiceFlagged ? "is-flagged" : ""}`}>
                                                                    <button
                                                                        type="button"
                                                                        disabled={!fileName}
                                                                        className={`audio-lab-play-btn ${isAzure ? "is-old" : "is-new"} ${activeKey === btnKey ? "is-playing" : ""}`}
                                                                        onClick={() => playAudioUrl(vUrl, btnKey, { rate: playbackRate })}
                                                                    >
                                                                        <Volume2 size={13} />
                                                                        <span>{v.label}</span>
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        disabled={!fileName}
                                                                        className={`audio-lab-voice-flag ${isVoiceFlagged ? "is-flagged" : ""}`}
                                                                        onClick={() => toggleFlag(voiceFlagId)}
                                                                        aria-label={`Flag ${v.label} for ${drug.genericName}`}
                                                                        title={`Flag ${v.label} (${voiceFlagId})`}
                                                                    >
                                                                        <Flag size={12} />
                                                                    </button>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </section>
            )}
        </div>
    );
}
