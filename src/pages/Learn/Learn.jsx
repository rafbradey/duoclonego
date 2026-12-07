import { isAdminZonePreviewEnabled, setAdminZonePreviewEnabled } from "../../services/adminPreviewService.js";
import { FEATURE_FLAGS } from "../../config/featureFlags.js";
import emblemClassPortal from "../../assets/ui/emblem-class-portal.png";
import { useCallback } from "react";
import { getJoinedClassZones, joinClassZoneByCodeOrPayload, leaveClassZone, getClassStorageError, getClassZoneMapState, CLASS_MODES } from "../../services/classZoneService.js";
import EnterClassCodeModal from "./EnterClassCodeModal.jsx";
import ClassZoneView, { ClassZoneBriefing } from "./ClassZoneView.jsx";
import ZonePickerModal from "../../components/PharmacyMap/ZonePickerModal.jsx";
import { getZoneBackdropAssets } from "../../config/zoneAssets.js";
import VNDialogueBox from "../../components/VNDialogue/VNDialogueBox.jsx";
import { NPC_GUIDE_STAGE_CAST, NPC_GUIDE_WELCOME_LINES } from "../../data/trialStageData.js";
import IconText from "../../components/icons/IconText.jsx";
import AppIcon from "../../components/icons/AppIcon.jsx";
import { publishActiveZone } from "../../services/zoneRouteService.js";
import { playNavTapSound } from "../../utils/uiSfx.js";
import { triggerDiamondFly, getDiamondBurstCount, peekMapDiamondReward, clearMapDiamondReward } from "../../utils/diamondFly.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ArrowLeft, ArrowRight, ChevronUp, ChevronDown, ClipboardCheck, X } from "lucide-react";
import { getAssessmentSettings, getAssessmentWaveStates, getUserAssessmentAttempts, shouldGateStage1ForPreTest } from "../../services/assessmentService.js";
import { getUnits } from "../../services/unitService.js";
import { isLevelUnlocked, getUnitMasteryStatus } from "../../services/lessonService.js";
import { getCurrentUser, markNarrativeBeatSeen, markGuideSeen } from "../../services/userService.js";
import { isNpcAvailable } from "../../services/npcService.js";
import { getCurrentZoneObjective } from "../../services/mapObjectiveService.js";
import { getProgressionQuests } from "../../services/questService.js";
import { PHARMACY_ZONES, getZoneByUnitId, getZoneNpcPins } from "../../data/pharmacyZones.js";
import { useLocalToday } from "../../hooks/useLocalToday.js";
import PharmacyMap from "../../components/PharmacyMap/PharmacyMap.jsx";
import NpcEncounterModal from "../../components/PharmacyMap/NpcEncounterModal.jsx";
import GuidebookModal from "../../components/GuidebookModal/GuidebookModal.jsx";
import UnitDescriptionModal from "../../components/UnitDescriptionModal/UnitDescriptionModal.jsx";
import OutOfHeartsModal from "../../components/OutOfHeartsModal/OutOfHeartsModal.jsx";
import OnboardingTour from "../../components/OnboardingTour/OnboardingTour.jsx";
import PillyDialogueBox from "../../components/PillyDialogue/PillyDialogueBox.jsx";
import { shouldStartOnboarding, shouldStartNpcWelcomeGuide, getPendingNarrativeBeat, hasCompletedTutorial } from "../../services/pillyService.js";
import { preloadThemeSfx } from "../../services/audioService.js";
import { syncLegendaryBgmForTheme, stopLegendaryBgm } from "../../services/bgmService.js";
import { ZONE_NARRATIVE_BEATS } from "../../data/pillyScripts.js";
import "./Learn.css";

function completed(user, id) {
    return (user?.completed_lessons || []).some((entry) => entry.replace(/^lesson_/, "level_") === id);
}

function Learn() {
    const location = useLocation();
    const navigate = useNavigate();
    useLocalToday();
    const [isMobileViewport, setIsMobileViewport] = useState(() => typeof window !== "undefined" && Boolean(window.matchMedia?.("(max-width: 768px)").matches));
    useEffect(() => { const media = window.matchMedia?.("(max-width: 768px)"); if (!media) return; const update = event => setIsMobileViewport(event.matches); media.addEventListener?.("change", update); return () => media.removeEventListener?.("change", update); }, []);
    const [joinedClasses, setJoinedClasses] = useState(getJoinedClassZones);
    const [selectedClass, setSelectedClass] = useState(null);
    const [classJoinOpen, setClassJoinOpen] = useState(false);
    const [classNotice, setClassNotice] = useState("");
    const [classBriefingOpen, setClassBriefingOpen] = useState(false);
    const closeClassBriefing = useCallback(() => setClassBriefingOpen(false), []);
    useEffect(() => { if (!classNotice) return; const timer = setTimeout(() => setClassNotice(""), 6500); return () => clearTimeout(timer); }, [classNotice]);
    const closeClassJoin = useCallback(() => setClassJoinOpen(false), []);
    const handledInvite = useRef("");
    const pendingMapTool = useRef(null);
    const consumedMapTool = useRef(null);
    const classZonesEnabled = FEATURE_FLAGS.classZones;
    const activeClass = classZonesEnabled ? (joinedClasses.find((m) => m?.code === selectedClass && Array.isArray(m?.frozenSnapshot?.stages) && m.frozenSnapshot.stages.length > 0) || null) : null;
    useEffect(() => { const update = () => setJoinedClasses(getJoinedClassZones()); window.addEventListener("duoclongo:class-zones-updated", update); window.addEventListener("storage", update); return () => { window.removeEventListener("duoclongo:class-zones-updated", update); window.removeEventListener("storage", update); }; }, []);
    useEffect(() => {
        if (handledInvite.current === location.search) return;
        handledInvite.current = location.search;
        const params = new URLSearchParams(location.search);
        const input = params.get("classPayload") || params.get("classCode");
        const activeParam = params.get("activeClass");
        if (!classZonesEnabled) {
            if (input || activeParam) {
                const cleaned = new URLSearchParams(location.search);
                cleaned.delete("classPayload");
                cleaned.delete("classCode");
                cleaned.delete("activeClass");
                const nextSearch = cleaned.toString();
                navigate({ pathname: "/learn", search: nextSearch ? `?${nextSearch}` : "", hash: location.hash }, { replace: true });
            }
            return;
        }
        const timer = setTimeout(() => {
            if (input) { const result = joinClassZoneByCodeOrPayload(input); if (result.ok) { setSelectedClass(result.manifest.code); setJoinedClasses(getJoinedClassZones()); setClassNotice(`Joined "${result.manifest.title}" (${result.manifest.code})${result.warnings?.length ? " · " + result.warnings.join(" ") : ""}`); } else setClassNotice(result.error); navigate("/learn", { replace: true }); }
            else if (location.hash) setSelectedClass(null);
            else if (activeParam) {
                const exists = getJoinedClassZones().some((m) => m?.code === activeParam);
                if (exists) setSelectedClass(activeParam);
                else { setSelectedClass(null); navigate("/learn", { replace: true }); }
            }
        }, 0);
        return () => { clearTimeout(timer); handledInvite.current = ""; };
    }, [classZonesEnabled, location.search, location.hash, navigate]);
    const [npcGuideManualOpen, setNpcGuideManualOpen] = useState(false);
    const [npcGuideDismissed, setNpcGuideDismissed] = useState(false);
    const [manualOnboardingOpen, setManualOnboardingOpen] = useState(false);
    const [isNodePreviewOpen, setIsNodePreviewOpen] = useState(false);
    const [onboardingStepId, setOnboardingStepId] = useState(null);
    const [isZoneMenuOpen, setIsZoneMenuOpen] = useState(false);
    const openClassJoin = useCallback(() => { if (!classZonesEnabled) return; setClassNotice(getClassStorageError()); setClassJoinOpen(true); setIsZoneMenuOpen(false); }, [classZonesEnabled]);
    const consumedNpcHash = useRef("");
    const zoneButtonRef = useRef(null);
    const [layoutOverlayOpen, setLayoutOverlayOpen] = useState(false);
    const [replay, setReplay] = useState(null);
    const [dismissed, setDismissed] = useState({ userId: null, ids: [] });
    const [units, setUnits] = useState([]);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        if (!user) return undefined;
        const themeId = user.equipped_theme || "default";
        preloadThemeSfx(themeId);
        syncLegendaryBgmForTheme(themeId, { active: true });
        return () => {
            stopLegendaryBgm();
        };
    }, [user]);
    const [, refreshPreview] = useState(0);
    const adminPreview = isAdminZonePreviewEnabled(user);
    const [selectedZoneIdx, setSelectedZoneIdx] = useState(null);
    const [selectedUnitForModal, setSelectedUnitForModal] = useState(null);
    const [selectedNpc, setSelectedNpc] = useState(null);
    const [pendingNpcReward, setPendingNpcReward] = useState(null);
    const consumedRewardTokenRef = useRef("");
    useEffect(() => { const update = () => { refreshPreview(n => n + 1); setSelectedNpc(null); }; window.addEventListener("duoclongo:admin-preview-updated", update); return () => window.removeEventListener("duoclongo:admin-preview-updated", update); }, []);
    const [guidebookState, setGuidebookState] = useState({ isOpen: false, levelId: 1, levelTitle: "Stage 1" });
    const [remediationModal, setRemediationModal] = useState({ isOpen: false, title: "" });
    const [assessmentBannerDismissed, setAssessmentBannerDismissed] = useState(false);
    const [assessmentMeta, setAssessmentMeta] = useState({ settings: null, attempts: [] });

    useEffect(() => {
        let active = true;
        const handleUpdateAssessment = async () => {
            try {
                const [cfg, attempts] = await Promise.all([
                    getAssessmentSettings(),
                    user?.id ? getUserAssessmentAttempts(user.id) : Promise.resolve([])
                ]);
                if (active) setAssessmentMeta({ settings: cfg, attempts: attempts || [] });
            } catch {
                // Ignore refresh error
            }
        };
        handleUpdateAssessment();
        window.addEventListener("duoclongo:assessments-updated", handleUpdateAssessment);
        window.addEventListener("duoclongo:assessment-settings-updated", handleUpdateAssessment);
        return () => {
            active = false;
            window.removeEventListener("duoclongo:assessments-updated", handleUpdateAssessment);
            window.removeEventListener("duoclongo:assessment-settings-updated", handleUpdateAssessment);
        };
    }, [user?.id]);

    const waveStates = useMemo(() => {
        if (!user || !assessmentMeta.settings) return null;
        return getAssessmentWaveStates(user, assessmentMeta.attempts, assessmentMeta.settings);
    }, [user, assessmentMeta.attempts, assessmentMeta.settings]);

    const preTestRequiredNow = Boolean(
        assessmentMeta.settings && shouldGateStage1ForPreTest(user, assessmentMeta.attempts, assessmentMeta.settings)
    );

    const activeAssessmentBanner = useMemo(() => {
        if (!waveStates || activeClass || loading) return null;
        if (waveStates.pre.status === "ready" && (preTestRequiredNow || waveStates.completedStages === 0)) {
            return waveStates.pre;
        }
        if (waveStates.post.status === "ready") return waveStates.post;
        if (waveStates.retention.status === "ready") return waveStates.retention;
        return null;
    }, [waveStates, activeClass, loading, preTestRequiredNow]);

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
    const npcHashId = location.hash.startsWith("#npc_") ? location.hash.slice(5) : null;
    const hashZoneIdx = units.findIndex((unit) => npcHashId
        ? getZoneNpcPins(getZoneByUnitId(unit.id)).some((pin) => pin.id === npcHashId)
        : unit.levels.some((level) => level.id === targetId));
    const nextZones = units.map((unit, index) => ({ unit, index })).filter(({ unit, index }) =>
        (adminPreview || index === 0 || getUnitMasteryStatus(units[index - 1], user).isUnitMastered)
        && unit.levels.some((level) => !completed(user, level.id) && isLevelUnlocked(level, user)));
    const defaultZoneIdx = adminPreview ? 0 : nextZones.at(-1)?.index ?? 0;
    const rawZoneIdx = hashZoneIdx >= 0 ? hashZoneIdx : (selectedZoneIdx ?? defaultZoneIdx);
    const activeZoneIdx = units.length > 0 && Number.isInteger(rawZoneIdx) && rawZoneIdx >= 0 && rawZoneIdx < units.length ? rawZoneIdx : 0;
    const unit = units[activeZoneIdx] ?? units[0] ?? null;
    const zone = unit ? (getZoneByUnitId(unit.id) ?? PHARMACY_ZONES[0] ?? null) : null;
    useEffect(() => {
        if (!activeClass && unit?.id && user?.id) publishActiveZone({ unitId: unit.id, ownerId: user.id });
    }, [unit, user, activeClass]);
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
        if (loading || !unit || activeClass) return;
        if (npcHashId) return;
        const activeId = hashZoneIdx >= 0 ? targetId : currentLevelId;
        window.dispatchEvent(new CustomEvent("duoclongo:active-level", { detail: { levelId: activeId } }));
        if (hashZoneIdx < 0) return;
        const frame = requestAnimationFrame(() => {
            const node = document.getElementById(targetId);
            node?.scrollIntoView({ behavior: "smooth", block: "center" });
            node?.focus({ preventScroll: true });
        });
        return () => cancelAnimationFrame(frame);
    }, [loading, unit, hashZoneIdx, targetId, currentLevelId, npcHashId, activeClass]);

    // NPC navigation changes only the selected preview/encounter; eligibility stays in npcService.
    useEffect(() => {
        if (!npcHashId) { consumedNpcHash.current = ""; return; }
        if (loading || consumedNpcHash.current === location.hash) return;
        const idx = units.findIndex((entry) => getZoneNpcPins(getZoneByUnitId(entry.id)).some((pin) => pin.id === npcHashId));
        if (idx < 0) return;
        const owner = units[idx];
        const pin = getZoneNpcPins(getZoneByUnitId(owner.id)).find((entry) => entry.id === npcHashId);
        const unlocked = adminPreview || idx === 0 || getUnitMasteryStatus(units[idx - 1], user).isUnitMastered;
        const frame = requestAnimationFrame(() => {
            consumedNpcHash.current = location.hash;
            setSelectedZoneIdx(idx);
            setReplay(null);
            const available = isNpcAvailable(pin, owner, user, unlocked).available;
            setSelectedNpc(available ? { ...pin, unitId: owner.id } : null);
            if (!available) zoneButtonRef.current?.focus({ preventScroll: true });
        });
        return () => cancelAnimationFrame(frame);
    }, [npcHashId, location.hash, loading, units, user, adminPreview]);

    useEffect(() => {
        const navigateNpc = (event) => {
            const idx = units.findIndex((entry) => entry.id === event.detail?.unitId);
            if (idx < 0) return;
            const owner = units[idx];
            const pin = getZoneNpcPins(getZoneByUnitId(owner.id)).find((entry) => entry.id === event.detail?.npcId);
            if (!pin) return;
            const unlocked = idx === 0 || getUnitMasteryStatus(units[idx - 1], user).isUnitMastered;
            setSelectedZoneIdx(idx);
            setReplay(null);
            setSelectedNpc(event.detail?.openEncounter && isNpcAvailable(pin, owner, user, unlocked).available ? { ...pin, unitId: owner.id } : null);
            navigate({ pathname: "/learn", search: "", hash: "" });
        };
        window.addEventListener("duoclongo:navigate-npc", navigateNpc);
        return () => window.removeEventListener("duoclongo:navigate-npc", navigateNpc);
    }, [units, user, navigate, location.search, adminPreview]);

    const selectZone = (index) => {
        setSelectedClass(null);
        playNavTapSound();
        setReplay(null);
        setIsZoneMenuOpen(false);
        setSelectedZoneIdx(index);
        setSelectedNpc(null);
        navigate({ pathname: "/learn", search: "", hash: "" });
    };
    const handleAttemptLevel = (event, level) => {
        const normalizedId = String(level?.id || "").replace(/^lesson_/, "level_");
        if (normalizedId === "level_001" && preTestRequiredNow) {
            event.preventDefault();
            playNavTapSound();
            navigate("/assessment/pre");
            return;
        }
        if ((user?.hearts ?? 5) <= 0) {
            event.preventDefault();
            setRemediationModal({ isOpen: true, title: level.title });
        }
    };
    const unitMastery = unit ? getUnitMasteryStatus(unit, user) : null;
    const prevUnitMastery = activeZoneIdx > 0 ? getUnitMasteryStatus(units[activeZoneIdx - 1], user) : null;
    const isUnitUnlocked = adminPreview || activeZoneIdx === 0 || Boolean(prevUnitMastery?.isUnitMastered);
    // Reevaluate with profile updates and the local calendar rollover used by the HUD.
    const progressionQuests = getProgressionQuests(user);
    const npcUnitIdx = selectedNpc ? units.findIndex((entry) => entry.id === selectedNpc.unitId) : -1;
    const npcUnit = units[npcUnitIdx];
    const npcZone = npcUnit ? getZoneByUnitId(npcUnit.id) : null;
    const npcUnitUnlocked = adminPreview || npcUnitIdx === 0 || (npcUnitIdx > 0 && getUnitMasteryStatus(units[npcUnitIdx - 1], user).isUnitMastered);

    const baseModalOpen = Boolean(activeClass || new URLSearchParams(location.search).has("classPayload") || new URLSearchParams(location.search).has("classCode") || classJoinOpen || classBriefingOpen || layoutOverlayOpen || selectedNpc || selectedUnitForModal || guidebookState.isOpen || remediationModal.isOpen);
    const autoNpcGuide = !adminPreview && !npcGuideDismissed && shouldStartNpcWelcomeGuide({ pathname: location.pathname, user, loading: loading || !unit, modalOpen: baseModalOpen });
    const npcGuideActive = Boolean(npcGuideManualOpen || autoNpcGuide);
    const modalOpen = Boolean(baseModalOpen || npcGuideActive);
    const onboardingActive = Boolean(!adminPreview && (manualOnboardingOpen || shouldStartOnboarding({ pathname: location.pathname, user, loading: loading || !unit, modalOpen: Boolean(modalOpen || npcGuideActive || (npcGuideDismissed && !user?.has_completed_onboarding)) })));
    const tutorialCompleted = hasCompletedTutorial(user);
    const finishNpcGuide = (startTrial = false) => {
        if (!user?.has_completed_onboarding) markGuideSeen("learn").catch((error) => console.error("Could not save orientation:", error));
        setNpcGuideManualOpen(false); setNpcGuideDismissed(true);
        if (startTrial) navigate("/lesson/trial");
    };
    const startTutorialReplay = useCallback(() => {
        setGuidebookState((prev) => ({ ...prev, isOpen: false }));
        setSelectedUnitForModal(null);
        setSelectedNpc(null);
        setSelectedClass(null);
        setIsZoneMenuOpen(false);
        setSelectedZoneIdx(0);
        setOnboardingStepId("onb_welcome");
        setManualOnboardingOpen(true);
    }, []);
    const narrativeUser = user ? { ...user, seen_narrative_beats: [...(user.seen_narrative_beats || []), ...(dismissed.userId === user?.id ? dismissed.ids : [])] } : null;
    const pendingBeat = getPendingNarrativeBeat({ pathname: location.pathname, user: narrativeUser, units, zone, isUnitUnlocked, loading, modalOpen: Boolean(modalOpen || isNodePreviewOpen || adminPreview), onboardingActive });
    const canReplay = Boolean(user?.id) && location.pathname === "/learn" && !loading && !modalOpen && !onboardingActive;
    const replayBeat = canReplay && replay?.userId && replay.userId === user?.id && replay.zoneKey === zone?.zoneKey ? replay : null;
    const narrativeBeat = npcGuideActive ? null : replayBeat?.beat || pendingBeat;
    const dismissNarrative = () => {
        if (!narrativeBeat) return;
        const beatId = narrativeBeat.beatId;
        const currentUserId = user?.id ?? null;
        setDismissed((previous) => ({ userId: currentUserId, ids: [...(previous.userId === currentUserId ? previous.ids : []), beatId] }));
        setReplay(null);
        markNarrativeBeatSeen(beatId).catch((error) => console.error("Could not save briefing:", error));
    };

    const mapToolZoneKey = zone?.zoneKey;
    const mapToolZoneNumber = zone?.unitNumber;
    const mapToolHandler = useRef(null);
    useEffect(() => {
        mapToolHandler.current = (tool) => {
            if (tool === "class-code") { if (!classZonesEnabled) return false; openClassJoin(); return true; }
            if (activeClass && ["overview", "briefing", "guidebook"].includes(tool)) { setIsZoneMenuOpen(false); setClassBriefingOpen(true); return true; }
            if (!unit || !mapToolZoneKey) return false;
            setIsZoneMenuOpen(false);
            if (tool === "overview") setSelectedUnitForModal(unit);
            else if (tool === "guidebook") setGuidebookState({ isOpen: true, levelId: mapToolZoneNumber, levelTitle: unit.description || unit.title });
            else if (tool === "briefing") {
                if (!ZONE_NARRATIVE_BEATS[mapToolZoneKey]) { setSelectedUnitForModal(unit); }
                else setReplay({ userId: user?.id, zoneKey: mapToolZoneKey, beat: ZONE_NARRATIVE_BEATS[mapToolZoneKey], key: Date.now() });
            } else return false;
            return true;
        };
    }, [unit, mapToolZoneKey, mapToolZoneNumber, user, activeClass, isUnitUnlocked, openClassJoin, classZonesEnabled]);
    const openMapTool = useCallback(tool => mapToolHandler.current?.(tool) ?? false, []);
    useEffect(() => {
        const handle = event => { if (!openMapTool(event.detail?.tool)) pendingMapTool.current = event.detail?.tool; };
        window.addEventListener("duoclongo:map-tool", handle);
        return () => window.removeEventListener("duoclongo:map-tool", handle);
    }, [openMapTool]);
    useEffect(() => {
        if (loading || !unit) return;
        const stateTool = location.state?.openMapTool;
        const requested = stateTool && consumedMapTool.current !== location.key ? stateTool : pendingMapTool.current;
        if (!requested) return;
        const timer = setTimeout(() => {
            if (!openMapTool(requested)) return;
            pendingMapTool.current = null;
            if (stateTool) { consumedMapTool.current = location.key; const nextState = { ...location.state }; delete nextState.openMapTool; navigate({ pathname: location.pathname, search: location.search, hash: location.hash }, { replace: true, state: nextState }); }
        }, 0);
        return () => clearTimeout(timer);
    }, [loading, unit, location.state, location.key, location.pathname, location.search, location.hash, navigate, openMapTool]);

    // Launch one-time flying diamond burst from the just-completed stage/NPC node into the HUD counter.
    useEffect(() => {
        if (loading || !unit || !zone || activeClass || modalOpen || onboardingActive || narrativeBeat) return;

        const stateNodeId = typeof location.state?.completedNodeId === "string" ? location.state.completedNodeId.trim() : "";
        const stateDiamonds = Number(location.state?.diamondsEarned) || 0;
        const storedReward = peekMapDiamondReward(user?.id || null);

        const activeReward = pendingNpcReward
            ? pendingNpcReward
            : stateNodeId && stateDiamonds > 0
                ? {
                    token: `state:${location.key}:${stateNodeId}:${stateDiamonds}`,
                    completedNodeId: stateNodeId,
                    diamondsEarned: stateDiamonds
                }
                : storedReward;

        if (!activeReward || consumedRewardTokenRef.current === activeReward.token) return;

        const timer = setTimeout(() => {
            if (consumedRewardTokenRef.current === activeReward.token) return;
            consumedRewardTokenRef.current = activeReward.token;

            clearMapDiamondReward();
            if (pendingNpcReward?.token === activeReward.token) {
                setPendingNpcReward(null);
            }
            if (stateNodeId || stateDiamonds > 0) {
                const nextState = { ...(location.state || {}) };
                delete nextState.completedNodeId;
                delete nextState.diamondsEarned;
                navigate(
                    { pathname: location.pathname, search: location.search, hash: location.hash },
                    { replace: true, state: Object.keys(nextState).length > 0 ? nextState : null }
                );
            }

            const normalizedId = String(activeReward.completedNodeId).replace(/^lesson_/, "level_");
            const escapedId = typeof CSS !== "undefined" && typeof CSS.escape === "function"
                ? CSS.escape(normalizedId)
                : normalizedId.replace(/["\\]/g, "\\$&");
            const nodeEl = document.querySelector(`[data-node-id="${escapedId}"]`) || document.getElementById(normalizedId);
            const originEl = nodeEl?.querySelector(".pharmacy-node-circle, .pharmacy-npc-medallion") || nodeEl;

            let originRect = null;
            if (originEl) {
                let rect = originEl.getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0 && (rect.top < 56 || rect.bottom > window.innerHeight - 64)) {
                    nodeEl?.scrollIntoView({ behavior: "instant", block: "center" });
                    rect = originEl.getBoundingClientRect();
                }
                if (rect.width > 0 && rect.height > 0) {
                    originRect = rect;
                }
            }

            triggerDiamondFly({
                fromRect: originRect,
                count: getDiamondBurstCount(activeReward.diamondsEarned),
                diamonds: activeReward.diamondsEarned
            });
        }, 200);

        return () => clearTimeout(timer);
    }, [loading, unit, zone, activeClass, modalOpen, onboardingActive, narrativeBeat, pendingNpcReward, location.state, location.key, location.pathname, location.search, location.hash, navigate, user?.id]);

    const onboardingNeedsZoneMenu = onboardingActive && (onboardingStepId === "onb_inspect_shelving" || onboardingStepId === "onb_return_storage");
    const zoneMenuOpen = (onboardingActive || isZoneMenuOpen) && (!onboardingActive || onboardingNeedsZoneMenu);
    const classState = activeClass ? getClassZoneMapState(activeClass) : null;
    const classStage = classState?.currentStage;
    const previewPair = classStage && activeClass.frozenSnapshot.pairs.find(pair => classStage.pairIds.includes(pair.id));
    const objective = classStage ? { kind: "class_stage", badge: `STAGE ${classStage.index} · ${CLASS_MODES[activeClass.drillMode]}`, title: previewPair ? `${previewPair.drugA.tallManName} ↔ ${previewPair.drugB.tallManName}${classStage.pairIds.length > 1 ? ` · +${classStage.pairIds.length - 1} pairs` : ""}` : activeClass.title, ctaLabel: `${classStage.completed ? "Replay" : "Start"} Stage ${classStage.index}`, route: `/class/${activeClass.code}/stage/${classStage.id}`, level: classStage } : getCurrentZoneObjective({ unit, unitIdx: activeZoneIdx, zone, user, isUnitUnlocked, allUnits: units });
    const currentZoneArt = zone ? (getZoneBackdropAssets(zone.zoneKey).desktop || getZoneBackdropAssets(zone.zoneKey).mobile) : null;
    const zoneSelector = zone && unitMastery && <nav className="learn-zone-selector" aria-label="Pharmacy zones">
        <button type="button" className="learn-zone-step" aria-label="Previous Zone" disabled={activeZoneIdx === 0} onClick={() => selectZone(activeZoneIdx - 1)}><ArrowLeft size={13} /></button>
        <button ref={zoneButtonRef} type="button" data-onboarding-target="zone-selector" className={`pharmacy-mastery-pill has-zone-thumb ${unitMastery?.isUnitMastered ? "platinum" : ""}`} aria-expanded={zoneMenuOpen} aria-haspopup="dialog" aria-controls="learn-zone-menu" onClick={() => { playNavTapSound(); setIsZoneMenuOpen((open) => !open); }}>
            {!activeClass && currentZoneArt && <img src={currentZoneArt} alt="" aria-hidden="true" className="learn-zone-trigger-thumb" />}
            {activeClass ? <span>Class Zone: {activeClass.title}</span> : <span>Zone {zone.unitNumber}: {zone.zoneName} · {unitMastery?.earnedStars ?? 0}/{unitMastery?.maxStars ?? 24} <AppIcon name="star" size={12} tone={unitMastery?.isUnitMastered ? "platinum" : "gold"} filled /></span>}{isMobileViewport ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
        <button type="button" className="learn-zone-step" aria-label="Next Zone" disabled={activeZoneIdx === PHARMACY_ZONES.length - 1} onClick={() => selectZone(activeZoneIdx + 1)}><ArrowRight size={13} /></button>
    </nav>;
    const mobileToolsBar = !activeClass && unit && zone && (
        <div className="learn-mobile-tools-bar" role="group" aria-label="Mobile map tools">
            <button type="button" className="learn-mobile-tool-pill is-briefing" data-onboarding-target="mobile-briefing-tool" onClick={() => { playNavTapSound(); openMapTool("briefing"); }}><AppIcon name="briefing" size={14} /><span>Briefing</span></button>
            <button type="button" className="learn-mobile-tool-pill" data-onboarding-target="mobile-zone-info-tool" onClick={() => { playNavTapSound(); openMapTool("overview"); }}><AppIcon name="overview" size={14} /><span>Zone Info</span></button>
            <button type="button" className="learn-mobile-tool-pill" data-onboarding-target="mobile-field-guide-tool" onClick={() => { playNavTapSound(); openMapTool("guidebook"); }}><AppIcon name="guidebook" size={14} /><span>Field Guide</span></button>
        </div>
    );

    const previewControls = adminPreview && !activeClass && <div className="pharmacy-zone-actions educator-preview-pill"><span>Admin Preview ON</span><button type="button" onClick={() => setAdminZonePreviewEnabled(false)}>Exit Preview</button></div>;
    const classControls = activeClass && <div className="pharmacy-zone-actions class-zone-controls"><button type="button" onClick={() => { setSelectedClass(null); setIsZoneMenuOpen(false); navigate("/learn"); }}>← Core Zones</button><button type="button" onClick={() => { const result = leaveClassZone(activeClass.code); if (!result.ok) setClassNotice(result.error); else { setSelectedClass(null); setIsZoneMenuOpen(false); navigate("/learn"); } }}>Leave Class</button></div>;

    return (
        <div className={`learn-layout learn-adventure${activeClass ? " is-class-zone" : ""}`}>
            {!isMobileViewport && <div className="learn-floating-top-left">{zoneSelector}{classZonesEnabled && <div className="pharmacy-zone-actions"><button type="button" onClick={() => { playNavTapSound(); openClassJoin(); }} aria-label="Enter Class Code"><img src={emblemClassPortal} alt="" aria-hidden="true" className="pharmacy-action-emblem" /><span>CLASS CODE</span><span className="beta-feature-pill">BETA</span></button></div>}{classControls}{previewControls}</div>}
            {classNotice && <p className="class-zone-notice" role="status">{classNotice}</p>}
            {activeClass ? <ClassZoneView manifest={activeClass} bottomSlot={isMobileViewport ? <>{zoneSelector}{classControls}</> : null} onAttempt={handleAttemptLevel} /> : loading ? <p className="learn-loading">Loading pharmacy map…</p> : unit && zone ? <>
                <div key={zone.zoneKey} className="ui-zone-enter"><PharmacyMap unit={unit} unitIdx={activeZoneIdx} zone={zone} user={user} isUnitUnlocked={isUnitUnlocked} unitMastery={unitMastery} prevUnitMastery={prevUnitMastery}
                    activeProgressionQuests={progressionQuests.filter((quest) => zone.progressionQuestIds.includes(quest.id) && !quest.isClaimed)}
                    onPreviewOpenChange={setIsNodePreviewOpen} hotspotsDisabled={Boolean(modalOpen || onboardingActive || narrativeBeat)}
                    bottomSlot={isMobileViewport ? <>{zoneSelector}{mobileToolsBar}{previewControls}</> : null}
                    onAttemptLevel={handleAttemptLevel}
                    onSelectNpc={(pin) => setSelectedNpc({ ...pin, unitId: unit.id })} /></div>

            </> : <p className="learn-loading">The pharmacy map could not be loaded. Please refresh to try again.</p>}
            {(objective || activeAssessmentBanner) && <div className="learn-bottom-dock">
                {activeAssessmentBanner && !modalOpen && !onboardingActive && !narrativeBeat && (!assessmentBannerDismissed || preTestRequiredNow) && (
                    <aside
                        className={`learn-assessment-banner${preTestRequiredNow ? " is-required" : ""}`}
                        data-testid="learn-assessment-card"
                        data-wave={activeAssessmentBanner.wave}
                        aria-label={activeAssessmentBanner.title}
                    >
                        <div className="learn-assessment-copy">
                            <span className="learn-assessment-eyebrow">
                                <ClipboardCheck size={13} aria-hidden="true" />
                                <span>{preTestRequiredNow ? "BASELINE CHECK REQUIRED · STAGE 1 GATE" : `RESEARCH ASSESSMENT · FORM ${activeAssessmentBanner.formId}`}</span>
                            </span>
                            <strong>{activeAssessmentBanner.title}</strong>
                            <p>{activeAssessmentBanner.subtitle}</p>
                        </div>
                        <div className="learn-assessment-actions">
                            <Link
                                to={`/assessment/${activeAssessmentBanner.wave}`}
                                data-testid="learn-assessment-start-btn"
                                className="duo-button duo-button-primary"
                                onClick={() => playNavTapSound()}
                            >
                                <span>{activeAssessmentBanner.wave === "pre" ? "Start Baseline Check" : `Start ${activeAssessmentBanner.wave === "post" ? "Post-Test" : "Follow-Up"}`}</span>
                                <ArrowRight size={14} />
                            </Link>
                            {!preTestRequiredNow && (
                                <button
                                    type="button"
                                    className="learn-assessment-dismiss"
                                    aria-label="Dismiss assessment prompt"
                                    onClick={() => setAssessmentBannerDismissed(true)}
                                >
                                    <X size={15} />
                                </button>
                            )}
                        </div>
                    </aside>
                )}
                {objective && <aside className="learn-objective-bar" aria-label="Current Objective">
                    <div className="learn-objective-copy"><span className="learn-objective-label">Current Objective</span><strong>{objective.badge}</strong><p><IconText>{objective.title}</IconText></p></div>
                    {objective.route ? <Link className="duo-button duo-button-primary" to={objective.route} onClick={(event) => { playNavTapSound(); if (objective.kind === "stage" || objective.kind === "class_stage") handleAttemptLevel(event, objective.level); }}>{objective.ctaLabel} <ArrowRight size={15} /></Link>
                        : <button type="button" className="duo-button duo-button-primary" onClick={() => { if (objective.kind === "npc") { playNavTapSound(); setSelectedNpc({ ...objective.pin, unitId: unit.id }); } else selectZone(objective.targetZoneIdx); }}>{objective.ctaLabel} <ArrowRight size={15} /></button>}
                </aside>}
            </div>}
            {classZonesEnabled && activeClass && classBriefingOpen && <ClassZoneBriefing manifest={activeClass} onClose={closeClassBriefing} />}
            {classZonesEnabled && classJoinOpen && <EnterClassCodeModal onClose={closeClassJoin} onJoined={(manifest, warnings) => { setJoinedClasses(getJoinedClassZones()); setSelectedClass(manifest.code); setClassJoinOpen(false); setClassNotice(`Joined "${manifest.title}" (${manifest.code})${warnings?.length ? " · " + warnings.join(" ") : ""}`); navigate(`/learn?activeClass=${manifest.code}`); }} />}
            {npcGuideActive && <VNDialogueBox sceneMode stageCast={NPC_GUIDE_STAGE_CAST} lines={NPC_GUIDE_WELCOME_LINES} badgeText="QUICK ORIENTATION · SAFE TRIAL" allowSkip={tutorialCompleted} showLogButton onComplete={() => finishNpcGuide(true)} onSkip={tutorialCompleted ? () => finishNpcGuide() : undefined} onClose={tutorialCompleted ? () => finishNpcGuide() : undefined} topSlot={({ lineIndex, totalLines }) => lineIndex === totalLines - 1 ? <div className="npc-guide-trial-actions"><button type="button" className="duo-button duo-button-primary" onClick={() => finishNpcGuide(true)}>START TRIAL SHIFT</button>{tutorialCompleted && <button type="button" className="duo-button duo-button-secondary" onClick={() => finishNpcGuide()}>SKIP TO MAP</button>}</div> : null} />}
            <ZonePickerModal
                isOpen={zoneMenuOpen}
                units={units}
                activeZoneIdx={activeZoneIdx}
                activeClass={activeClass}
                user={user}
                classZonesEnabled={classZonesEnabled}
                joinedClasses={joinedClasses}
                onboardingLocked={onboardingActive}
                onSelectZone={selectZone}
                onSelectClass={(code) => { setSelectedClass(code); setIsZoneMenuOpen(false); navigate(`/learn?activeClass=${code}`); }}
                onOpenClassJoin={() => { setIsZoneMenuOpen(false); setClassJoinOpen(true); }}
                onClose={() => { setIsZoneMenuOpen(false); zoneButtonRef.current?.focus(); }}
            />
            {onboardingActive && <OnboardingTour key={manualOnboardingOpen ? "manual-replay" : (user?.id || "anon")} allowSkip={Boolean(manualOnboardingOpen || tutorialCompleted || user?.has_completed_onboarding)} persistOnFinish={!manualOnboardingOpen} onStepChange={(_, step) => setOnboardingStepId(step?.id || null)} onComplete={() => setManualOnboardingOpen(false)} />}
            {narrativeBeat && <PillyDialogueBox key={`${user?.id || "anon"}:${narrativeBeat.beatId}:${replayBeat?.key || "automatic"}`} lines={narrativeBeat.lines} badgeText={narrativeBeat.title} allowSkip onComplete={dismissNarrative} onSkip={dismissNarrative} />}
            <GuidebookModal zone={zone} onReplayTutorial={startTutorialReplay} onStartNpcGuide={() => { setGuidebookState((prev) => ({ ...prev, isOpen: false })); setNpcGuideManualOpen(true); }} isOpen={guidebookState.isOpen} onClose={() => setGuidebookState((previous) => ({ ...previous, isOpen: false }))} levelId={guidebookState.levelId} levelTitle={guidebookState.levelTitle} />
            <UnitDescriptionModal isOpen={Boolean(selectedUnitForModal)} onClose={() => setSelectedUnitForModal(null)} unit={selectedUnitForModal} />
            <OutOfHeartsModal isOpen={remediationModal.isOpen} levelTitle={remediationModal.title} user={user} onClose={() => setRemediationModal({ isOpen: false, title: "" })} />
            {selectedNpc && npcZone && <NpcEncounterModal key={selectedNpc.id} npcPin={selectedNpc} zoneName={npcZone.zoneName} zoneAccent={npcZone.accentColor} onCompleted={(nextLevelId, rewardInfo) => { if (rewardInfo?.completedNodeId && rewardInfo?.diamondsEarned > 0) setPendingNpcReward({ token: rewardInfo.token || `npc:${rewardInfo.completedNodeId}:${rewardInfo.diamondsEarned}:${Date.now()}`, completedNodeId: rewardInfo.completedNodeId, diamondsEarned: rewardInfo.diamondsEarned }); if (nextLevelId && npcUnit?.levels.some((level) => level.id === nextLevelId)) requestAnimationFrame(() => window.dispatchEvent(new CustomEvent("duoclongo:navigate-level", { detail: { levelId: nextLevelId } }))); }} unit={npcUnit} isUnitUnlocked={npcUnitUnlocked} user={user} onClose={() => setSelectedNpc(null)} />}
        </div>
    );
}

export default Learn;
