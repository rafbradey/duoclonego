import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { ArrowLeft, ArrowRight, CheckCircle2, Lock, Map } from "lucide-react";
import { getUnits } from "../../services/unitService.js";
import { isLevelUnlocked, getUnitMasteryStatus } from "../../services/lessonService.js";
import { getCurrentUser, markNarrativeBeatSeen } from "../../services/userService.js";
import { getProgressionQuests } from "../../services/questService.js";
import { PHARMACY_ZONES, getZoneByUnitId } from "../../data/pharmacyZones.js";
import { useLocalToday } from "../../hooks/useLocalToday.js";
import PharmacyMap from "../../components/PharmacyMap/PharmacyMap.jsx";
import NpcEncounterModal from "../../components/PharmacyMap/NpcEncounterModal.jsx";
import GuidebookModal from "../../components/GuidebookModal/GuidebookModal.jsx";
import UnitDescriptionModal from "../../components/UnitDescriptionModal/UnitDescriptionModal.jsx";
import OutOfHeartsModal from "../../components/OutOfHeartsModal/OutOfHeartsModal.jsx";
import OnboardingTour from "../../components/OnboardingTour/OnboardingTour.jsx";
import PillyDialogueBox from "../../components/PillyDialogue/PillyDialogueBox.jsx";
import { shouldStartOnboarding, getPendingNarrativeBeat } from "../../services/pillyService.js";
import { ZONE_NARRATIVE_BEATS } from "../../data/pillyScripts.js";
import "./Learn.css";

function completed(user, id) {
    return (user?.completed_lessons || []).some((entry) => entry.replace(/^lesson_/, "level_") === id);
}

function Learn() {
    const location = useLocation();
    const navigate = useNavigate();
    useLocalToday();
    const [layoutOverlayOpen, setLayoutOverlayOpen] = useState(false);
    const [replay, setReplay] = useState(null);
    const [dismissed, setDismissed] = useState({ userId: null, ids: [] });
    const [units, setUnits] = useState([]);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedZoneIdx, setSelectedZoneIdx] = useState(null);
    const [selectedUnitForModal, setSelectedUnitForModal] = useState(null);
    const [selectedNpc, setSelectedNpc] = useState(null);
    const [guidebookState, setGuidebookState] = useState({ isOpen: false, levelId: 1, levelTitle: "Level 1" });
    const [remediationModal, setRemediationModal] = useState({ isOpen: false, title: "" });

    useEffect(() => {
        const handleOverlay = (event) => setLayoutOverlayOpen(Boolean(event.detail?.open));
        window.addEventListener("duoclongo:layout-overlay", handleOverlay);
        return () => window.removeEventListener("duoclongo:layout-overlay", handleOverlay);
    }, []);

    useEffect(() => {
        let mounted = true;
        let receivedUpdate = false;
        const handleUserUpdated = (event) => {
            receivedUpdate = true;
            setUser(event.detail?.user || null);
            if (!event.detail?.user?.has_completed_onboarding) {
                setDismissed({ userId: null, ids: [] });
                setReplay(null);
            }
        };
        window.addEventListener("duoclongo:user-updated", handleUserUpdated);
        async function load() {
            try {
                const [unitsData, userData] = await Promise.all([getUnits(), getCurrentUser()]);
                if (mounted) {
                    setUnits(unitsData || []);
                    if (!receivedUpdate) setUser(userData);
                }
            } catch (error) {
                console.error("Failed to load pharmacy map:", error);
            } finally {
                if (mounted) setLoading(false);
            }
        }
        load();
        return () => {
            mounted = false;
            window.removeEventListener("duoclongo:user-updated", handleUserUpdated);
        };
    }, []);

    // Hash is the navigation source of truth, including browser Back/Forward.
    const targetId = location.hash.slice(1).replace(/^lesson_/, "level_");
    const hashZoneIdx = units.findIndex((unit) => unit.levels.some((level) => level.id === targetId));
    const nextZones = units.map((unit, index) => ({ unit, index })).filter(({ unit, index }) =>
        (index === 0 || getUnitMasteryStatus(units[index - 1], user).isUnitMastered)
        && unit.levels.some((level) => !completed(user, level.id) && isLevelUnlocked(level, user)));
    const defaultZoneIdx = nextZones.at(-1)?.index ?? 0;
    const activeZoneIdx = hashZoneIdx >= 0 ? hashZoneIdx : (selectedZoneIdx ?? defaultZoneIdx);
    const unit = units[activeZoneIdx];
    const zone = unit ? getZoneByUnitId(unit.id) : null;
    const currentLevelId = unit?.levels.find((level) => !completed(user, level.id) && isLevelUnlocked(level, user))?.id || unit?.levels[0]?.id;

    useEffect(() => {
        const handleNavigateLevel = (event) => {
            const id = event.detail?.levelId;
            if (typeof id !== "string") return;
            const normalized = id.replace(/^lesson_/, "level_");
            if (!units.some((entry) => entry.levels.some((level) => level.id === normalized))) return;
            navigate(`/learn#${normalized}`);
            // Repeated clicks on the same hash still scroll and focus the node.
            const node = document.getElementById(normalized);
            if (node) {
                node.scrollIntoView({ behavior: "smooth", block: "center" });
                node.focus({ preventScroll: true });
            }
        };
        window.addEventListener("duoclongo:navigate-level", handleNavigateLevel);
        return () => window.removeEventListener("duoclongo:navigate-level", handleNavigateLevel);
    }, [units, navigate]);

    useEffect(() => {
        if (loading || !unit) return;
        const activeId = hashZoneIdx >= 0 ? targetId : currentLevelId;
        window.dispatchEvent(new CustomEvent("duoclongo:active-level", { detail: { levelId: activeId } }));
        if (hashZoneIdx < 0) return;
        const frame = requestAnimationFrame(() => {
            const node = document.getElementById(targetId);
            node?.scrollIntoView({ behavior: "smooth", block: "center" });
            node?.focus({ preventScroll: true });
        });
        return () => cancelAnimationFrame(frame);
    }, [loading, unit, hashZoneIdx, targetId, currentLevelId]);

    const selectZone = (index) => {
        setReplay(null);
        setSelectedZoneIdx(index);
        setSelectedNpc(null);
        navigate({ pathname: "/learn", search: location.search, hash: "" });
    };
    const handleAttemptLevel = (event, level) => {
        if ((user?.hearts ?? 5) <= 0) {
            event.preventDefault();
            setRemediationModal({ isOpen: true, title: level.title });
        }
    };
    const unitMastery = unit ? getUnitMasteryStatus(unit, user) : null;
    const prevUnitMastery = activeZoneIdx > 0 ? getUnitMasteryStatus(units[activeZoneIdx - 1], user) : null;
    const isUnitUnlocked = activeZoneIdx === 0 || Boolean(prevUnitMastery?.isUnitMastered);
    // Reevaluate with profile updates and the local calendar rollover used by the HUD.
    const progressionQuests = getProgressionQuests(user);
    const npcUnitIdx = selectedNpc ? units.findIndex((entry) => entry.id === selectedNpc.unitId) : -1;
    const npcUnit = units[npcUnitIdx];
    const npcZone = npcUnit ? getZoneByUnitId(npcUnit.id) : null;
    const npcUnitUnlocked = npcUnitIdx === 0 || (npcUnitIdx > 0 && getUnitMasteryStatus(units[npcUnitIdx - 1], user).isUnitMastered);

    const modalOpen = Boolean(layoutOverlayOpen || selectedNpc || selectedUnitForModal || guidebookState.isOpen || remediationModal.isOpen);
    const onboardingActive = shouldStartOnboarding({ pathname: location.pathname, user, loading: loading || !unit, modalOpen });
    const narrativeUser = user ? { ...user, seen_narrative_beats: [...(user.seen_narrative_beats || []), ...(dismissed.userId === user.id ? dismissed.ids : [])] } : null;
    const pendingBeat = getPendingNarrativeBeat({ pathname: location.pathname, user: narrativeUser, units, zone, isUnitUnlocked, loading, modalOpen, onboardingActive });
    const canReplay = location.pathname === "/learn" && user?.has_completed_onboarding && !modalOpen && !onboardingActive && isUnitUnlocked;
    const replayBeat = canReplay && replay?.userId === user.id && replay.zoneKey === zone?.zoneKey ? replay : null;
    const narrativeBeat = replayBeat?.beat || pendingBeat;
    const dismissNarrative = () => {
        if (!narrativeBeat) return;
        const beatId = narrativeBeat.beatId;
        setDismissed((previous) => ({ userId: user.id, ids: [...(previous.userId === user.id ? previous.ids : []), beatId] }));
        setReplay(null);
        markNarrativeBeatSeen(beatId).catch((error) => console.error("Could not save briefing:", error));
    };

    return (
        <div className="learn-layout">
            <div className="learn-map-heading"><Map size={20} /><span>YOUR PHARMACY LEARNING MAP</span></div>
            <nav data-onboarding-target="zone-selector" className="learn-zone-selector" aria-label="Pharmacy zones">
                {PHARMACY_ZONES.map((entry, index) => {
                    const mastery = getUnitMasteryStatus(units[index], user);
                    const unlocked = index === 0 || getUnitMasteryStatus(units[index - 1], user).isUnitMastered;
                    return (
                        <button data-onboarding-target={`zone-tab-${entry.unitNumber}`} key={entry.unitId} type="button" onClick={() => selectZone(index)} aria-current={index === activeZoneIdx ? "location" : undefined} className={`learn-zone-tab ${index === activeZoneIdx ? "selected" : ""}`} style={{ "--zone-accent": entry.accentColor }}>
                            <span className="learn-zone-tab-name"><span>{entry.unitNumber}. {entry.zoneName}</span>{mastery.isUnitMastered ? <CheckCircle2 size={15} className="learn-zone-platinum" /> : !unlocked ? <Lock size={14} aria-label="Locked zone preview" /> : null}</span>
                            <span className="learn-zone-tab-stars">{mastery.earnedStars}/{mastery.maxStars || 24} ★</span>
                        </button>
                    );
                })}
            </nav>
            {loading ? <p className="learn-loading">Loading pharmacy map…</p> : unit && zone ? <>
                <div key={zone.zoneKey} className="ui-zone-enter"><PharmacyMap unit={unit} unitIdx={activeZoneIdx} zone={zone} user={user} isUnitUnlocked={isUnitUnlocked} unitMastery={unitMastery} prevUnitMastery={prevUnitMastery}
                    activeProgressionQuests={progressionQuests.filter((quest) => zone.progressionQuestIds.includes(quest.id) && !quest.isClaimed)}
                    onAttemptLevel={handleAttemptLevel} onOpenOverview={() => setSelectedUnitForModal(unit)}
                    onOpenGuidebook={() => setGuidebookState({ isOpen: true, levelId: zone.unitNumber, levelTitle: unit.description || unit.title })}
                    onOpenBriefing={() => { if (canReplay) setReplay({ userId: user.id, zoneKey: zone.zoneKey, beat: ZONE_NARRATIVE_BEATS[zone.zoneKey], key: Date.now() }); }}
                    onSelectNpc={(pin) => setSelectedNpc({ ...pin, unitId: unit.id })} /></div>
                <nav className="learn-zone-footer" aria-label="Switch pharmacy zone">
                    <button type="button" disabled={activeZoneIdx === 0} onClick={() => selectZone(activeZoneIdx - 1)}><ArrowLeft size={16} /> Previous Zone</button>
                    <span>{activeZoneIdx + 1} / {PHARMACY_ZONES.length}</span>
                    <button type="button" disabled={activeZoneIdx === PHARMACY_ZONES.length - 1} onClick={() => selectZone(activeZoneIdx + 1)}>Next Zone <ArrowRight size={16} /></button>
                </nav>
            </> : <p className="learn-loading">The pharmacy map could not be loaded. Please refresh to try again.</p>}
            {onboardingActive && <OnboardingTour key={user.id} />}
            {narrativeBeat && <PillyDialogueBox key={`${user.id}:${narrativeBeat.beatId}:${replayBeat?.key || "automatic"}`} lines={narrativeBeat.lines} badgeText={narrativeBeat.title} allowSkip onComplete={dismissNarrative} onSkip={dismissNarrative} />}
            <GuidebookModal isOpen={guidebookState.isOpen} onClose={() => setGuidebookState((previous) => ({ ...previous, isOpen: false }))} levelId={guidebookState.levelId} levelTitle={guidebookState.levelTitle} />
            <UnitDescriptionModal isOpen={Boolean(selectedUnitForModal)} onClose={() => setSelectedUnitForModal(null)} unit={selectedUnitForModal} />
            <OutOfHeartsModal isOpen={remediationModal.isOpen} levelTitle={remediationModal.title} onClose={() => setRemediationModal({ isOpen: false, title: "" })} />
            {selectedNpc && npcZone && <NpcEncounterModal key={selectedNpc.id} npcPin={selectedNpc} zoneName={npcZone.zoneName} unit={npcUnit} isUnitUnlocked={npcUnitUnlocked} user={user} onClose={() => setSelectedNpc(null)} />}
        </div>
    );
}

export default Learn;
