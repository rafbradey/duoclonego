import emblemClassPortal from "../../assets/ui/emblem-class-portal.png";
import { FEATURE_FLAGS } from "../../config/featureFlags.js";
import emblemWorkshopCrest from "../../assets/ui/emblem-workshop-crest.png";
import { getPillyAsset } from "../../config/pillyAssets.js";
import AppIcon from "../icons/AppIcon.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { resetActiveZone, getActiveZoneSnapshot } from "../../services/zoneRouteService.js";
import { isSfxMuted, playNavTapSound, playQuestClaimSound } from "../../utils/uiSfx.js";
import { isBgmMuted } from "../../services/bgmService.js";
import AudioMixerControls from "../AudioMixer/AudioMixerControls.jsx";
import { launchMiniConfetti } from "../../utils/celebrationEffects.js";
import {
    triggerDiamondFly,
    getDiamondBurstCount,
    triggerXpFly,
    getXpBurstCount,
    DIAMOND_FLY_EVENT,
    XP_FLY_EVENT,
    REWARD_FLY_ARRIVE_EVENT
} from "../../utils/diamondFly.js";
import useTransientFeedback from "../../hooks/useTransientFeedback.js";
import { getLevelProgress } from "../../services/levelingService.js";
import LevelUpToast from "../LevelUpToast/LevelUpToast.jsx";
import { useLocalToday } from "../../hooks/useLocalToday.js";
import { useState, useEffect, useMemo, useRef } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router";
import { X, ArrowRight, Compass } from "lucide-react";
import Sidebar from "../Sidebar/Sidebar.jsx";
import MobileNav from "../MobileNav/MobileNav.jsx";
import FirstDiamondShopNudge, {
    hasSeenFirstDiamondShopGuide,
    markFirstDiamondShopGuideSeen
} from "../ShopNudge/FirstDiamondShopNudge.jsx";
import StreakStatusOverlay from "../Streak/StreakStatusOverlay.jsx";
import {
    getCurrentUser,
    claimQuestReward,
    isShopUnlocked,
    SHOP_LOCK_TOOLTIP,
    peekPendingStreakEvent,
    clearPendingStreakEvent
} from "../../services/userService.js";
import {
    getOffsetLocalDate,
    hasRecordedActivityOnDate,
    isDateFrozen
} from "../../services/streakService.js";
import { getAllQuests, getHudActiveQuests } from "../../services/questService.js";
import "./AppLayout.css";

function AppLayout() {
    const zoneAuth = useAuth();
    const zoneOwner = zoneAuth.authUser === undefined ? zoneAuth.user?.id ?? null : zoneAuth.authUser?.id ?? null;
    const previousZoneOwner = useRef(undefined);
    useEffect(() => {
        if (zoneAuth.isLoading || zoneAuth.status === "initializing") return;
        if ((previousZoneOwner.current !== undefined && previousZoneOwner.current !== zoneOwner)
            || (getActiveZoneSnapshot().ownerId != null && getActiveZoneSnapshot().ownerId !== zoneOwner)) resetActiveZone(zoneOwner);
        previousZoneOwner.current = zoneOwner;
    }, [zoneOwner, zoneAuth.isLoading, zoneAuth.status]);

    const [sfxMuted, setSfxMutedState] = useState(isSfxMuted);
    const [bgmMuted, setBgmMutedState] = useState(isBgmMuted);
    const [isAudioMixerOpen, setIsAudioMixerOpen] = useState(false);
    const audioMixerPopoverRef = useRef(null);
    const audioMixerDesktopTriggerRef = useRef(null);
    const audioMixerMobileTriggerRef = useRef(null);
    const [recentlyClaimedKey, pulseClaimed] = useTransientFeedback(1400);
    const lastClaimRectRef = useRef(null);
    useEffect(() => {
        const sync = () => {
            setSfxMutedState(isSfxMuted());
            setBgmMutedState(isBgmMuted());
        };
        window.addEventListener("duoclongo:sfx-mute-changed", sync);
        window.addEventListener("duoclongo:audio-mixer-changed", sync);
        window.addEventListener("storage", sync);
        return () => {
            window.removeEventListener("duoclongo:sfx-mute-changed", sync);
            window.removeEventListener("duoclongo:audio-mixer-changed", sync);
            window.removeEventListener("storage", sync);
        };
    }, []);
    const allAudioMuted = sfxMuted && bgmMuted;
    const toggleAudioMixer = () => {
        playNavTapSound();
        setIsDesktopQuestsOpen(false);
        setIsMobileQuestsOpen(false);
        setIsAudioMixerOpen((open) => !open);
    };
    const sfxToggle = (mobile) => (
        <button
            ref={mobile ? audioMixerMobileTriggerRef : audioMixerDesktopTriggerRef}
            type="button"
            data-testid={mobile ? "mobile-audio-mixer-btn" : "desktop-audio-mixer-btn"}
            className={`${mobile ? "mobile-sfx-toggle-btn" : "desktop-hud-sfx-btn"}${isAudioMixerOpen ? " active" : ""}`}
            aria-expanded={isAudioMixerOpen}
            aria-controls="hud-audio-mixer-popover"
            aria-label="Audio and sound mixer"
            title={allAudioMuted ? "Audio Muted — Open Audio Mixer" : "Audio Mixer (Music & SFX)"}
            onClick={toggleAudioMixer}
        >
            {allAudioMuted || sfxMuted ? <AppIcon name="sound-off" size={mobile ? 17 : 15} /> : <AppIcon name="sound-on" size={mobile ? 17 : 15} />}
        </button>
    );
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [isMobileQuestsOpen, setIsMobileQuestsOpen] = useState(false);
    const [isDesktopQuestsOpen, setIsDesktopQuestsOpen] = useState(false);
    const desktopDrawerRef = useRef(null);
    const desktopQuestsTriggerRef = useRef(null);
    const mobileQuestsPopoverRef = useRef(null);
    const mobileQuestsTriggerRef = useRef(null);
    const mainViewportRef = useRef(null);
    const [isHudScrolledHidden, setIsHudScrolledHidden] = useState(false);
    const [hudRewardReveal, setHudRewardReveal] = useState(false);
    const [railGeom, setRailGeom] = useState(null);
    const hudRevealTimerRef = useRef(0);
    const [claimingKey, setClaimingKey] = useState(null);
    const [user, setUser] = useState(null);
    const [pendingStreakEvent, setPendingStreakEvent] = useState(null);
    const [showFirstDiamondNudge, setShowFirstDiamondNudge] = useState(false);
    const prevShopStateRef = useRef({ userId: null, unlocked: null });
    const [displayedDiamonds, setDisplayedDiamonds] = useState(null);
    const [displayedXp, setDisplayedXp] = useState(null);
    const [diamondRolling, setDiamondRolling] = useState(false);
    const [xpRolling, setXpRolling] = useState(false);
    const [levelUpPulsing, setLevelUpPulsing] = useState(false);
    const [suppressXpBarTransition, setSuppressXpBarTransition] = useState(false);

    const hudAnimRef = useRef({
        userId: null,
        diamond: { current: null, target: null, rafId: 0, waitTimer: 0 },
        xp: { current: null, target: null, rafId: 0, waitTimer: 0 }
    });
    const prevDisplayedLevelRef = useRef(null);
    const levelPulseTimerRef = useRef(0);
    const today = useLocalToday();
    const isStreakLitToday = hasRecordedActivityOnDate(user, today);
    const isStreakFrozenPending = !isStreakLitToday && (user?.streak ?? 0) > 0 && isDateFrozen(user, getOffsetLocalDate(-1));
    const streakHudStateClass = isStreakLitToday ? " is-lit" : isStreakFrozenPending ? " is-frozen" : " is-unlit";
    const streakHudTooltip = isStreakLitToday
        ? `${user?.streak ?? 0}-day streak lit today!`
        : isStreakFrozenPending
        ? `${user?.streak ?? 0}-day streak protected by Freeze — complete 1 drill today to relight`
        : (user?.streak ?? 0) > 0
        ? `${user?.streak ?? 0}-day streak — complete a stage or drill today to keep it lit`
        : "0-day streak — finish a stage or drill to ignite your streak";

    useEffect(() => {
        const userId = user?.id;
        if (!userId) return undefined;
        const queued = peekPendingStreakEvent(userId);
        if (queued) {
            queueMicrotask(() => setPendingStreakEvent(queued));
        }
        const onStreakEvent = (event) => {
            const detail = event?.detail;
            if (!detail) return;
            if (!detail.userId || detail.userId === userId) {
                setPendingStreakEvent(detail);
            }
        };
        window.addEventListener("duoclongo:streak-event", onStreakEvent);
        return () => window.removeEventListener("duoclongo:streak-event", onStreakEvent);
    }, [user?.id]);

    const handleDismissStreakStatus = () => {
        clearPendingStreakEvent(user?.id);
        setPendingStreakEvent(null);
    };

    const effectiveXp = displayedXp ?? user?.xp ?? 0;
    const effectiveDiamonds = displayedDiamonds ?? user?.diamonds ?? 0;
    const leveling = getLevelProgress(Math.round(effectiveXp));
    const location = useLocation();
    const navigate = useNavigate();
    const openMapTool = (tool) => {
        playNavTapSound(); setIsDrawerOpen(false);
        if (location.pathname === "/learn") window.dispatchEvent(new CustomEvent("duoclongo:map-tool", { detail: { tool } }));
        else navigate("/learn", { state: { openMapTool: tool } });
    };
    const isLearnMap = location.pathname === "/learn";
    const isAdminRoute = location.pathname === "/admin" || location.pathname.startsWith("/admin/");
    const isHudAutoHideRoute = location.pathname.startsWith("/inventory") || location.pathname.startsWith("/shop");
    const isHudCompactOnScrollRoute = ["/practice", "/quests", "/settings", "/profile"].includes(location.pathname);

    const [prevPath, setPrevPath] = useState(location.pathname);
    if (prevPath !== location.pathname) {
        setPrevPath(location.pathname);
        if (isHudScrolledHidden) setIsHudScrolledHidden(false);
        if (isAudioMixerOpen) setIsAudioMixerOpen(false);
        if (isDesktopQuestsOpen) setIsDesktopQuestsOpen(false);
        if (isDrawerOpen) {
            setIsDrawerOpen(false);
        }
        if (isMobileQuestsOpen) {
            setIsMobileQuestsOpen(false);
        }
    }

    useEffect(() => {
        const closeOverlays = () => { setIsDrawerOpen(false); setIsMobileQuestsOpen(false); setIsDesktopQuestsOpen(false); setIsAudioMixerOpen(false); };
        window.addEventListener("duoclongo:onboarding-started", closeOverlays);
        return () => window.removeEventListener("duoclongo:onboarding-started", closeOverlays);
    }, []);

    useEffect(() => {
        window.dispatchEvent(new CustomEvent("duoclongo:layout-overlay", { detail: { open: isDrawerOpen || isMobileQuestsOpen || isDesktopQuestsOpen || isAudioMixerOpen } }));
    }, [isDrawerOpen, isMobileQuestsOpen, isDesktopQuestsOpen, isAudioMixerOpen]);

    // Close drawer / mobile quests / audio mixer popovers on Escape key
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "Escape") {
                if (isDrawerOpen || isMobileQuestsOpen || isDesktopQuestsOpen || isAudioMixerOpen) playNavTapSound();
                if (isDesktopQuestsOpen) setIsDesktopQuestsOpen(false);
                if (isDrawerOpen) setIsDrawerOpen(false);
                if (isMobileQuestsOpen) setIsMobileQuestsOpen(false);
                if (isAudioMixerOpen) setIsAudioMixerOpen(false);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isDrawerOpen, isMobileQuestsOpen, isDesktopQuestsOpen, isAudioMixerOpen]);

    useEffect(() => {
        if (!isDrawerOpen) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = previousOverflow; };
    }, [isDrawerOpen]);

    // Close Active Quests & Audio Mixer popovers on outside click / touch
    useEffect(() => {
        if (!isDesktopQuestsOpen && !isMobileQuestsOpen && !isAudioMixerOpen) return;
        const handleOutsidePointer = (event) => {
            const target = event.target;
            if (
                isDesktopQuestsOpen &&
                !desktopDrawerRef.current?.contains(target) &&
                !desktopQuestsTriggerRef.current?.contains(target)
            ) {
                setIsDesktopQuestsOpen(false);
            }
            if (
                isMobileQuestsOpen &&
                !mobileQuestsPopoverRef.current?.contains(target) &&
                !mobileQuestsTriggerRef.current?.contains(target)
            ) {
                setIsMobileQuestsOpen(false);
            }
            if (
                isAudioMixerOpen &&
                !audioMixerPopoverRef.current?.contains(target) &&
                !audioMixerDesktopTriggerRef.current?.contains(target) &&
                !audioMixerMobileTriggerRef.current?.contains(target)
            ) {
                setIsAudioMixerOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutsidePointer);
        document.addEventListener("touchstart", handleOutsidePointer, { passive: true });
        return () => {
            document.removeEventListener("mousedown", handleOutsidePointer);
            document.removeEventListener("touchstart", handleOutsidePointer);
        };
    }, [isDesktopQuestsOpen, isMobileQuestsOpen, isAudioMixerOpen]);

    useEffect(() => {
        const media = window.matchMedia?.("(min-width: 769px)");
        const syncViewportQuests = (event) => {
            if (event.matches) setIsMobileQuestsOpen(false);
            else setIsDesktopQuestsOpen(false);
        };
        media?.addEventListener("change", syncViewportQuests);
        return () => media?.removeEventListener("change", syncViewportQuests);
    }, []);

    // Smoothly hide (/inventory, /shop) or shrink-to-rail (/practice, /quests) floating Top HUD past 48px scroll
    useEffect(() => {
        if (!isHudAutoHideRoute && !isHudCompactOnScrollRoute) {
            queueMicrotask(() => setIsHudScrolledHidden(false));
            return undefined;
        }
        let rafId = 0;
        const evaluateScroll = () => {
            rafId = 0;
            const winY = window.scrollY || document.documentElement?.scrollTop || 0;
            const mainY = mainViewportRef.current?.scrollTop || 0;
            const scrollTop = Math.max(winY, mainY);
            setIsHudScrolledHidden(scrollTop > 48);
        };
        const onScroll = () => {
            if (!rafId) rafId = requestAnimationFrame(evaluateScroll);
        };
        evaluateScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        const mainEl = mainViewportRef.current;
        mainEl?.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            if (rafId) cancelAnimationFrame(rafId);
            window.removeEventListener("scroll", onScroll);
            mainEl?.removeEventListener("scroll", onScroll);
        };
    }, [isHudAutoHideRoute, isHudCompactOnScrollRoute, location.pathname]);

    // Sync exact pixel bounds of the right companion rail so shrinking HUD aligns 0px flush on any screen/scrollbar
    useEffect(() => {
        if (!isHudCompactOnScrollRoute) {
            queueMicrotask(() => setRailGeom(null));
            return undefined;
        }
        let rafId = 0;
        const syncRail = () => {
            rafId = 0;
            const railEl = mainViewportRef.current?.querySelector(".lasa-hub-rail");
            if (!railEl) return;
            const rect = railEl.getBoundingClientRect();
            if (rect.width < 120) {
                setRailGeom(null);
                return;
            }
            const rightOffset = Math.max(12, Math.round(document.documentElement.clientWidth - rect.right));
            const width = Math.round(rect.width);
            setRailGeom((prev) => (prev && prev.right === rightOffset && prev.width === width ? prev : { right: rightOffset, width }));
        };
        const scheduleSync = () => {
            if (!rafId) rafId = requestAnimationFrame(syncRail);
        };
        scheduleSync();
        const t1 = window.setTimeout(scheduleSync, 120);
        window.addEventListener("resize", scheduleSync);
        let ro = null;
        if (typeof ResizeObserver !== "undefined" && mainViewportRef.current) {
            ro = new ResizeObserver(scheduleSync);
            ro.observe(mainViewportRef.current);
        }
        return () => {
            window.clearTimeout(t1);
            if (rafId) cancelAnimationFrame(rafId);
            window.removeEventListener("resize", scheduleSync);
            ro?.disconnect();
        };
    }, [isHudCompactOnScrollRoute, location.pathname]);

    // Temporarily reveal the Top HUD whenever a fly-to-HUD Diamond/XP reward animation fires
    useEffect(() => {
        const revealForReward = () => {
            setHudRewardReveal(true);
            window.clearTimeout(hudRevealTimerRef.current);
            hudRevealTimerRef.current = window.setTimeout(() => {
                setHudRewardReveal(false);
            }, 1850);
        };
        window.addEventListener(DIAMOND_FLY_EVENT, revealForReward);
        window.addEventListener(XP_FLY_EVENT, revealForReward);
        return () => {
            window.removeEventListener(DIAMOND_FLY_EVENT, revealForReward);
            window.removeEventListener(XP_FLY_EVENT, revealForReward);
            window.clearTimeout(hudRevealTimerRef.current);
        };
    }, []);

    // Load and listen to user updates for mobile header stats & Shop unlock transition nudge
    useEffect(() => {
        let isMounted = true;
        const getLockedStateKey = (userId) => `lasa_shop_was_locked_${userId || "guest"}`;
        const applyUserSnapshot = (nextUser) => {
            if (!isMounted || !nextUser) return;
            const shopNowUnlocked = isShopUnlocked(nextUser);
            const prev = prevShopStateRef.current;
            const lockedKey = getLockedStateKey(nextUser.id);
            let sawLockedInSession = false;
            try {
                if (!shopNowUnlocked) {
                    window.sessionStorage?.setItem(lockedKey, "true");
                }
                sawLockedInSession = window.sessionStorage?.getItem(lockedKey) === "true";
            } catch { /* ignore */ }
            if (
                shopNowUnlocked &&
                !hasSeenFirstDiamondShopGuide() &&
                ((prev.userId === nextUser.id && prev.unlocked === false) || sawLockedInSession)
            ) {
                setShowFirstDiamondNudge(true);
            }
            prevShopStateRef.current = { userId: nextUser.id, unlocked: shopNowUnlocked };
            setUser(nextUser);
        };

        async function loadUser() {
            try {
                const data = await getCurrentUser();
                if (isMounted && data) {
                    applyUserSnapshot(data);
                }
            } catch (err) {
                console.error("Failed to load user in AppLayout:", err);
            }
        }
        loadUser();

        const handleUserUpdated = (e) => {
            if (e.detail?.user) {
                applyUserSnapshot(e.detail.user);
            }
        };
        window.addEventListener("duoclongo:user-updated", handleUserUpdated);
        return () => {
            isMounted = false;
            window.removeEventListener("duoclongo:user-updated", handleUserUpdated);
        };
    }, []);

    // Synchronized smooth count-up for HUD Diamonds & XP (triggered on particle arrival or fallback)
    useEffect(() => {
        if (!user) return undefined;
        const anim = hudAnimRef.current;
        const nextDiamonds = Number(user.diamonds ?? 0);
        const nextXp = Number(user.xp ?? 0);
        const reducedMotion = Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

        const startCountUp = (kind) => {
            const slot = anim[kind];
            window.clearTimeout(slot.waitTimer);
            slot.waitTimer = 0;
            cancelAnimationFrame(slot.rafId);

            const fromVal = slot.current ?? slot.target ?? 0;
            const toVal = slot.target ?? fromVal;
            if (fromVal === toVal) return;

            if (reducedMotion || toVal < fromVal) {
                slot.current = toVal;
                if (kind === "diamond") {
                    setDisplayedDiamonds(toVal);
                    setDiamondRolling(false);
                } else {
                    setDisplayedXp(toVal);
                    setXpRolling(false);
                }
                return;
            }

            if (kind === "diamond") setDiamondRolling(true);
            else setXpRolling(true);

            const durationMs = 550;
            const startedAt = performance.now();
            const step = (now) => {
                const rawT = Math.min(1, (now - startedAt) / durationMs);
                const eased = 1 - Math.pow(1 - rawT, 3); // easeOutCubic
                const val = rawT >= 1 ? toVal : Math.round(fromVal + (toVal - fromVal) * eased);
                slot.current = val;
                if (kind === "diamond") setDisplayedDiamonds(val);
                else setDisplayedXp(val);

                if (rawT < 1) {
                    slot.rafId = requestAnimationFrame(step);
                } else {
                    slot.rafId = 0;
                    if (kind === "diamond") setDiamondRolling(false);
                    else setXpRolling(false);
                }
            };
            slot.rafId = requestAnimationFrame(step);
        };

        const isNewAccount = anim.userId !== user.id;
        if (isNewAccount) {
            anim.userId = user.id;
            for (const kind of ["diamond", "xp"]) {
                window.clearTimeout(anim[kind].waitTimer);
                cancelAnimationFrame(anim[kind].rafId);
                anim[kind].waitTimer = 0;
                anim[kind].rafId = 0;
            }
            anim.diamond.current = nextDiamonds;
            anim.diamond.target = nextDiamonds;
            anim.xp.current = nextXp;
            anim.xp.target = nextXp;
            queueMicrotask(() => {
                setDisplayedDiamonds(nextDiamonds);
                setDisplayedXp(nextXp);
                setDiamondRolling(false);
                setXpRolling(false);
            });
        } else {
            if (nextDiamonds !== anim.diamond.target) {
                anim.diamond.target = nextDiamonds;
                if (nextDiamonds < (anim.diamond.current ?? nextDiamonds) || reducedMotion) {
                    startCountUp("diamond");
                } else {
                    window.clearTimeout(anim.diamond.waitTimer);
                    // Wait for first flying diamond particle to reach the HUD, with safe fallback
                    anim.diamond.waitTimer = window.setTimeout(() => startCountUp("diamond"), 560);
                }
            }
            if (nextXp !== anim.xp.target) {
                anim.xp.target = nextXp;
                if (nextXp < (anim.xp.current ?? nextXp) || reducedMotion) {
                    startCountUp("xp");
                } else {
                    window.clearTimeout(anim.xp.waitTimer);
                    anim.xp.waitTimer = window.setTimeout(() => startCountUp("xp"), 560);
                }
            }
        }

        const handleArrival = (event) => {
            const kind = event.detail?.kind === "xp" ? "xp" : "diamond";
            const slot = anim[kind];
            if (slot.target !== null && slot.current !== null && slot.target > slot.current) {
                startCountUp(kind);
            }
        };

        window.addEventListener(REWARD_FLY_ARRIVE_EVENT, handleArrival);
        return () => {
            window.removeEventListener(REWARD_FLY_ARRIVE_EVENT, handleArrival);
        };
    }, [user]);

    useEffect(() => {
        const anim = hudAnimRef.current;
        return () => {
            window.clearTimeout(anim.diamond.waitTimer);
            window.clearTimeout(anim.xp.waitTimer);
            window.clearTimeout(levelPulseTimerRef.current);
            cancelAnimationFrame(anim.diamond.rafId);
            cancelAnimationFrame(anim.xp.rafId);
        };
    }, []);

    // Handle smooth XP bar rollover & Lv. badge pulse when crossing a level boundary
    useEffect(() => {
        const prevLevel = prevDisplayedLevelRef.current;
        if (prevLevel !== null && leveling.level > prevLevel) {
            queueMicrotask(() => {
                setSuppressXpBarTransition(true);
                setLevelUpPulsing(true);
            });
            const frame = requestAnimationFrame(() => setSuppressXpBarTransition(false));
            window.clearTimeout(levelPulseTimerRef.current);
            levelPulseTimerRef.current = window.setTimeout(() => setLevelUpPulsing(false), 680);
            prevDisplayedLevelRef.current = leveling.level;
            return () => cancelAnimationFrame(frame);
        }
        prevDisplayedLevelRef.current = leveling.level;
        return undefined;
    }, [leveling.level]);

    const mobileQuestSummary = useMemo(() => getAllQuests(user, today), [user, today]);
    const mobileActiveQuests = useMemo(() => {
        const active = getHudActiveQuests(user, 5, today);
        const recent = mobileQuestSummary.all.find((quest) => quest.rewardKey === recentlyClaimedKey);
        return recent && !active.some((quest) => quest.rewardKey === recent.rewardKey) ? [recent, ...active].slice(0, 5) : active;
    }, [user, today, recentlyClaimedKey, mobileQuestSummary]);

    const activeUnclaimedCount = mobileQuestSummary.all.filter((quest) => !quest.isClaimed).length;
    const shopLocked = Boolean(user && !isShopUnlocked(user));
    const hudHidden = isHudAutoHideRoute && isHudScrolledHidden && !hudRewardReveal && !isDesktopQuestsOpen && !isMobileQuestsOpen && !isAudioMixerOpen && !isDrawerOpen;
    const hudCompact = isHudCompactOnScrollRoute && isHudScrolledHidden && !hudRewardReveal && !isDesktopQuestsOpen && !isAudioMixerOpen;

    useEffect(() => {
        if (typeof document !== "undefined") {
            document.documentElement.dataset.hudHidden = hudHidden ? "true" : "false";
        }
        if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("duoclongo:hud-scroll-state", { detail: { hidden: hudHidden } }));
        }
    }, [hudHidden]);

    const handleMobileQuestClaim = async (quest) => {
        if (claimingKey || !quest?.canClaim) return;
        const origin = lastClaimRectRef.current;
        setClaimingKey(quest.rewardKey);
        try {
            const result = await claimQuestReward({
                rewardKey: quest.rewardKey,
                sourceType: quest.sourceType,
                xpReward: quest.xpReward,
                diamondsReward: quest.diamondsReward,
                questTitle: quest.title
            });
            if (result.success !== false) {
                playQuestClaimSound();
                launchMiniConfetti(origin, { count: 30 });
                if (quest.diamondsReward > 0) {
                    triggerDiamondFly({ fromRect: origin, count: getDiamondBurstCount(quest.diamondsReward), diamonds: quest.diamondsReward });
                }
                if (quest.xpReward > 0) {
                    triggerXpFly({ fromRect: origin, count: getXpBurstCount(quest.xpReward), xp: quest.xpReward });
                }
                pulseClaimed(quest.rewardKey);
            }
        } catch (err) {
            console.error("Could not claim quest reward:", err);
        } finally {
            setClaimingKey(null);
        }
    };

    return (
        <div className={`app-layout-root ${isLearnMap ? "learn-map-shell" : ""} ${isAdminRoute ? "admin-shell" : ""}`}>
            {pendingStreakEvent && !isAdminRoute && (
                <StreakStatusOverlay
                    event={pendingStreakEvent}
                    user={user}
                    onContinue={handleDismissStreakStatus}
                />
            )}
            <LevelUpToast user={user} />
            {/* Desktop Sidebar Column */}
            <div className="app-sidebar-column">
                <Sidebar />
            </div>

            {/* Mobile Header HUD (visible only on <= 768px) */}
            <header className={`app-mobile-header${hudHidden ? " is-scrolled-hidden" : ""}`} aria-label="Mobile HUD Header">
                {isAdminRoute ? (
                    <div className="mobile-admin-bar">
                        <Link to="/admin" className="mobile-brand-link" aria-label="Admin Workshop">
                            <img src={emblemWorkshopCrest} alt="" aria-hidden="true" className="mobile-admin-crest" />
                            <span className="mobile-brand-title">Admin Workshop</span>
                        </Link>
                        <Link to="/learn" className="mobile-admin-exit-pill" onClick={() => playNavTapSound()}>
                            <span>Map</span>
                            <ArrowRight size={14} />
                        </Link>
                    </div>
                ) : (
                    <div data-onboarding-target="mobile-hud-stats" className="mobile-header-stats">
                        <Link
                            to="/settings#profile"
                            state={{ openSection: "profile" }}
                            data-hud-xp
                            data-testid="mobile-rank-xp-capsule"
                            className={`mobile-level-pill${xpRolling ? " hud-counter-rolling" : ""}${levelUpPulsing ? " hud-level-up-pulse" : ""}`}
                            title={`Lv. ${leveling.level} · ${leveling.title} — ${leveling.xpIntoLevel}/${leveling.xpRequiredForNext} XP`}
                        >
                            <span className="mobile-level-top">
                                <span className="mobile-level-rank">
                                    <span className="mobile-level-crest" aria-hidden="true">
                                        <AppIcon name="badge" size={11} />
                                    </span>
                                    <strong className="mobile-level-num">Lv. {leveling.level}</strong>
                                </span>
                                <span className="mobile-level-xp-text">{leveling.xpIntoLevel}/{leveling.xpRequiredForNext}</span>
                            </span>
                            <span
                                className="mobile-xp-track"
                                role="progressbar"
                                aria-label="Player level XP"
                                aria-valuemin={0}
                                aria-valuemax={leveling.xpRequiredForNext}
                                aria-valuenow={leveling.xpIntoLevel}
                            >
                                <span
                                    className={`mobile-xp-fill${suppressXpBarTransition ? " is-instant" : ""}`}
                                    style={{ width: `${leveling.progressPct}%` }}
                                />
                            </span>
                        </Link>

                        <div className="mobile-stat-capsules" data-testid="mobile-unified-stat-pill">
                            <div className={`mobile-stat-item streak${streakHudStateClass}`} title={streakHudTooltip}>
                                <AppIcon name="streak" size={14} className="mobile-stat-icon-streak" />
                                <span className="mobile-stat-value">{user?.streak ?? 0}</span>
                            </div>
                            <span className="mobile-stat-divider" aria-hidden="true" />
                            <Link
                                to={shopLocked ? "#" : "/shop"}
                                onClick={(e) => { if (shopLocked) e.preventDefault(); }}
                                aria-disabled={shopLocked || undefined}
                                className={`mobile-stat-item hearts${shopLocked ? " is-shop-locked" : ""}${(user?.hearts ?? 5) <= 1 ? " is-low-hearts" : ""}`}
                                title={shopLocked ? SHOP_LOCK_TOOLTIP : "Hearts Remaining — Tap to Visit Shop"}
                            >
                                <AppIcon name="heart" size={14} className="mobile-stat-icon-heart" />
                                <span className="mobile-stat-value">{user?.hearts ?? 5}/5</span>
                            </Link>
                            <span className="mobile-stat-divider" aria-hidden="true" />
                            <Link
                                to={shopLocked ? "#" : "/shop"}
                                onClick={(e) => { if (shopLocked) e.preventDefault(); }}
                                aria-disabled={shopLocked || undefined}
                                data-hud-diamonds
                                className={`mobile-stat-item diamonds${shopLocked ? " is-shop-locked" : ""}${diamondRolling ? " hud-counter-rolling" : ""}`}
                                title={shopLocked ? SHOP_LOCK_TOOLTIP : "Diamonds Available — Tap to Visit Shop"}
                            >
                                <AppIcon name="diamond" size={14} className="mobile-stat-icon-diamond" />
                                <span className="mobile-stat-value">{effectiveDiamonds.toLocaleString()}</span>
                            </Link>
                        </div>

                        <div className="mobile-hud-actions">
                            {sfxToggle(true)}
                            <button
                                ref={mobileQuestsTriggerRef}
                                type="button"
                                className={`mobile-quests-toggle-btn ${isMobileQuestsOpen ? "active" : ""}`}
                                onClick={() => {
                                    playNavTapSound();
                                    setIsAudioMixerOpen(false);
                                    setIsMobileQuestsOpen((prev) => !prev);
                                }}
                                aria-label="Toggle Active Quests HUD"
                                aria-expanded={isMobileQuestsOpen}
                                aria-controls="mobile-quests-popover"
                                title="Active Quests"
                            >
                                <AppIcon name="quests" size={16} />
                                {mobileQuestSummary.claimableCount > 0 && (
                                    <span className="mobile-quests-badge-count" aria-label={`${mobileQuestSummary.claimableCount} rewards ready`}>
                                        {mobileQuestSummary.claimableCount}
                                    </span>
                                )}
                            </button>
                        </div>
                    </div>
                )}
            </header>

            {/* Mobile Floating Map Tools Trigger (visible cleanly on /learn only) */}
            {!isAdminRoute && isLearnMap && (
                <button
                    type="button"
                    data-testid="mobile-map-tools-trigger"
                    className={`mobile-floating-map-tools-btn${isDrawerOpen ? " active" : ""}`}
                    onClick={() => {
                        playNavTapSound();
                        setIsMobileQuestsOpen(false);
                        setIsAudioMixerOpen(false);
                        setIsDrawerOpen(true);
                    }}
                    aria-label="Open Map Tools"
                    aria-expanded={isDrawerOpen}
                    title="Map Tools (Briefing, Zone Info, Field Guide)"
                >
                    <Compass size={17} aria-hidden="true" />
                    <span>Tools</span>
                </button>
            )}

            {/* Collapsible Mobile Active Quests Popover */}
            {!isAdminRoute && isMobileQuestsOpen && (
                <div ref={mobileQuestsPopoverRef} id="mobile-quests-popover" className="mobile-quests-popover" role="region" aria-label="Active Quests HUD">
                    <div className="mobile-quests-popover-header">
                        <div className="mobile-quests-popover-title">
                            <AppIcon name="quests" size={15} />
                            <span>Active Quests</span>
                        </div>
                        <button
                            type="button"
                            className="mobile-quests-close-btn"
                            onClick={() => { playNavTapSound(); setIsMobileQuestsOpen(false); }}
                            aria-label="Close Active Quests"
                        >
                            <X size={16} />
                        </button>
                    </div>

                    <div className="mobile-quests-popover-list">
                        {mobileActiveQuests.map((quest) => (
                            <div key={quest.id} className={`mobile-hud-quest-row ${recentlyClaimedKey === quest.rewardKey ? "is-just-claimed" : ""} ${quest.canClaim ? "claimable" : ""}`}>
                                <div className="mobile-hud-quest-info">
                                    <div className="mobile-hud-quest-top">
                                        <span className="mobile-hud-quest-title">{quest.title}</span>
                                        <span className="hud-quest-rewards-group">
                                            <span className="mobile-hud-quest-reward quest-reward-chip">+{quest.diamondsReward}<AppIcon name="diamond" size={13} /></span>
                                            {quest.xpReward > 0 && (
                                                <span className="hud-quest-xp-chip" data-testid="hud-quest-xp-pill">+{quest.xpReward} XP</span>
                                            )}
                                        </span>
                                    </div>
                                    <div className="mobile-hud-quest-progress">
                                        <div className="mobile-hud-quest-track">
                                            <div
                                                className="mobile-hud-quest-fill"
                                                style={{ width: `${quest.percentage}%` }}
                                            />
                                        </div>
                                        <span className="mobile-hud-quest-count">{quest.current}/{quest.target}</span>
                                    </div>
                                </div>
                                {quest.isClaimed ? (
                                    <AppIcon name="check-seal" size={16} className="mobile-hud-quest-done" />
                                ) : quest.canClaim ? (
                                    <button
                                        type="button"
                                        className="mobile-hud-claim-btn"
                                        disabled={Boolean(claimingKey)}
                                        onClick={(event) => { lastClaimRectRef.current = event.currentTarget.getBoundingClientRect(); handleMobileQuestClaim(quest); }}
                                    >
                                        {claimingKey === quest.rewardKey ? "..." : "Claim"}
                                    </button>
                                ) : null}
                            </div>
                        ))}
                    </div>

                    <Link
                        to="/quests"
                        className="mobile-quests-popover-footer"
                        onClick={() => { playNavTapSound(); setIsMobileQuestsOpen(false); }}
                    >
                        <span>Open Full Quest Board</span>
                        <ArrowRight size={14} />
                    </Link>
                </div>
            )}

            {/* Mobile Navigation Drawer Overlay */}
            {isDrawerOpen && (
                <div className="mobile-drawer-overlay">
                    <div
                        className="mobile-drawer-backdrop"
                        onClick={() => { playNavTapSound(); setIsDrawerOpen(false); }}
                        role="presentation"
                        aria-hidden="true"
                    />

                    <div
                        className="mobile-drawer-panel"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Map tools and navigation"
                    >
                        <div className="mobile-drawer-top">
                            <Link
                                to="/learn"
                                className="mobile-drawer-brand"
                                onClick={() => { playNavTapSound(); setIsDrawerOpen(false); }}
                            >
                                <img src={getPillyAsset("happy", user?.equipped_pilly_costume)} alt="Pilly" className="mobile-drawer-pilly" />
                                <span className="mobile-drawer-intern"><strong className="mobile-drawer-title">LASA-Quest</strong><small>{user?.role === "admin" ? "Admin Mode" : `Lv. ${leveling.level} · ${leveling.title}`}</small></span>
                            </Link>

                            <button
                                type="button"
                                className="mobile-drawer-close-btn"
                                onClick={() => { playNavTapSound(); setIsDrawerOpen(false); }}
                                aria-label="Close navigation menu"
                            >
                                <X size={24} />
                            </button>
                        </div>

                        <div className="mobile-drawer-body">
                            <section className="mobile-drawer-tools" aria-labelledby="mobile-map-tools-label">
                                <h2 id="mobile-map-tools-label" className="mobile-drawer-section-label">MAP &amp; STUDY TOOLS</h2>
                                {[["briefing", "Briefing", "briefing"], ["overview", "Zone Info", "overview"], ["guidebook", "Field Guide", "guidebook"], ...(FEATURE_FLAGS.classZones ? [["class-code", "Class Code", null]] : [])].map(([tool, label, icon]) => (
                                    <button key={tool} type="button" className="mobile-map-tool-btn" onClick={() => openMapTool(tool)}>
                                        {icon ? <AppIcon name={icon} size={18} /> : <img src={emblemClassPortal} alt="" aria-hidden="true" className="mobile-drawer-emblem" />}
                                        <span>{label}</span>
                                        {tool === "class-code" && <span className="beta-feature-pill">BETA</span>}
                                    </button>
                                ))}
                                <Link to="/inventory" className="mobile-map-tool-btn" onClick={() => { playNavTapSound(); setIsDrawerOpen(false); }}>
                                    <AppIcon name="inventory" size={18} />
                                    <span>Inventory</span>
                                </Link>
                            </section>
                        </div>
                    </div>
                </div>
            )}

            {/* Main Application Content */}
            <main ref={mainViewportRef} className={`app-main-viewport ${isLearnMap ? "is-learn-map" : ""}`}>
                {!isAdminRoute && <header
                    className={`desktop-learn-hud-bar${hudHidden ? " is-scrolled-hidden" : ""}${hudCompact ? " is-scrolled-compact" : ""}${isHudCompactOnScrollRoute ? " is-rail-aligned-route" : ""}`}
                    style={railGeom ? { "--hud-rail-right": `${railGeom.right}px`, "--hud-rail-width": `${railGeom.width}px` } : undefined}
                >
                    {user?.role === "admin" && <Link className="admin-mode-badge" to="/admin">ADMIN MODE</Link>}
                    <div className="desktop-learn-map-label"><AppIcon name="learn" size={16} /><span>PHARMACY LEARNING MAP</span></div>
                    <div className="desktop-hud-cluster" data-onboarding-target="hud-stats-bar">
                        <Link
                            to="/settings#profile"
                            state={{ openSection: "profile" }}
                            data-hud-xp
                            data-testid="desktop-rank-xp-capsule"
                            className={`desktop-hud-level-pill${xpRolling ? " hud-counter-rolling" : ""}${levelUpPulsing ? " hud-level-up-pulse" : ""}`}
                            title={`Lv. ${leveling.level} · ${leveling.title} — ${leveling.xpIntoLevel} / ${leveling.xpRequiredForNext} XP`}
                        >
                            <span className="desktop-hud-level-top">
                                <span className="desktop-hud-level-rank">
                                    <span className="desktop-hud-level-crest" aria-hidden="true">
                                        <AppIcon name="badge" size={12} />
                                    </span>
                                    <strong>Lv. {leveling.level}</strong>
                                </span>
                                <span className="hud-xp-copy">{leveling.xpIntoLevel}/{leveling.xpRequiredForNext} XP</span>
                            </span>
                            <span className="hud-xp-track" role="progressbar" aria-label="Player level XP" aria-valuemin={0} aria-valuemax={leveling.xpRequiredForNext} aria-valuenow={leveling.xpIntoLevel}>
                                <span className={suppressXpBarTransition ? "is-instant" : ""} style={{ width: `${leveling.progressPct}%` }} />
                            </span>
                        </Link>
                        <span className={`desktop-hud-pill streak${streakHudStateClass}`} title={streakHudTooltip}><AppIcon name="streak" size={15} />{user?.streak ?? 0}</span>
                        <Link
                            to={shopLocked ? "#" : "/shop"}
                            onClick={(e) => { if (shopLocked) e.preventDefault(); }}
                            aria-disabled={shopLocked || undefined}
                            className={`desktop-hud-pill hearts${shopLocked ? " is-shop-locked" : ""}`}
                            title={shopLocked ? SHOP_LOCK_TOOLTIP : "Hearts Remaining"}
                        ><AppIcon name="heart" size={15} />{user?.hearts ?? 5}/5</Link>
                        <Link
                            to={shopLocked ? "#" : "/shop"}
                            onClick={(e) => { if (shopLocked) e.preventDefault(); }}
                            aria-disabled={shopLocked || undefined}
                            data-hud-diamonds
                            className={`desktop-hud-pill diamonds${shopLocked ? " is-shop-locked" : ""}${diamondRolling ? " hud-counter-rolling" : ""}`}
                            title={shopLocked ? SHOP_LOCK_TOOLTIP : "Diamonds Available"}
                        ><AppIcon name="diamond" size={15} />{effectiveDiamonds}</Link>
                        {sfxToggle(false)}
                        <button ref={desktopQuestsTriggerRef} type="button" className={`desktop-quests-trigger ${mobileQuestSummary.claimableCount > 0 ? "ready" : ""} ${isDesktopQuestsOpen ? "active" : ""}`} aria-expanded={isDesktopQuestsOpen} aria-controls="desktop-quests-drawer" onClick={() => { playNavTapSound(); setIsDesktopQuestsOpen((open) => !open); }}><AppIcon name="quests" size={15} /><span>Quests</span><span className="desktop-quest-count">{mobileQuestSummary.claimableCount > 0 ? `${mobileQuestSummary.claimableCount} ready` : activeUnclaimedCount}</span></button>
                    </div>
                    {isDesktopQuestsOpen && (
                        <section ref={desktopDrawerRef} id="desktop-quests-drawer" className="desktop-quests-drawer" role="dialog" aria-modal="true" aria-label="Active Quests" tabIndex={-1}>
                            <header><h2><AppIcon name="quests" size={16} /> Active Quests</h2><button type="button" onClick={() => { playNavTapSound(); setIsDesktopQuestsOpen(false); }} aria-label="Close Active Quests"><X size={18} /></button></header>
                            <div className="desktop-drawer-quests">{mobileActiveQuests.map((quest) => <article key={quest.id} className={`desktop-drawer-quest ${recentlyClaimedKey === quest.rewardKey ? "is-just-claimed" : ""} ${quest.canClaim ? "claimable" : ""}`}>
                                <div>
                                    <strong>{quest.title}</strong>
                                    <span className="hud-quest-rewards-group">
                                        <span className="quest-reward-chip">+{quest.diamondsReward}<AppIcon name="diamond" size={13} /></span>
                                        {quest.xpReward > 0 && (
                                            <span className="hud-quest-xp-chip" data-testid="hud-quest-xp-pill">+{quest.xpReward} XP</span>
                                        )}
                                    </span>
                                </div>
                                <div className="desktop-quest-progress" role="progressbar" aria-label={quest.title} aria-valuenow={quest.current} aria-valuemin={0} aria-valuemax={quest.target}><span style={{ width: `${quest.percentage}%` }} /></div>
                                <div><small>{quest.current}/{quest.target}</small>{quest.isClaimed ? <AppIcon name="check-seal" size={16} className="desktop-hud-quest-done" /> : quest.canClaim && <button type="button" disabled={Boolean(claimingKey)} onClick={(event) => { lastClaimRectRef.current = event.currentTarget.getBoundingClientRect(); handleMobileQuestClaim(quest); }}>{claimingKey === quest.rewardKey ? "Claiming…" : "Claim"}</button>}</div>
                            </article>)}</div>
                            <Link to="/quests" className="desktop-quests-footer" onClick={() => { playNavTapSound(); setIsDesktopQuestsOpen(false); }}>Open Full Quest Board <ArrowRight size={15} /></Link>
                        </section>
                    )}
                </header>}
                <div key={location.pathname} className="ui-route-enter"><Outlet /></div>
            </main>

            {/* Floating Audio Mixer Popover (Desktop & Mobile) */}
            {!isAdminRoute && isAudioMixerOpen && (
                <section
                    ref={audioMixerPopoverRef}
                    id="hud-audio-mixer-popover"
                    data-testid="hud-audio-mixer-popover"
                    className="hud-audio-mixer-popover"
                    role="dialog"
                    aria-label="Audio and Sound Mixer"
                >
                    <header className="hud-audio-mixer-header">
                        <h2>Audio Mixer</h2>
                        <button
                            type="button"
                            className="hud-audio-mixer-close"
                            onClick={() => { playNavTapSound(); setIsAudioMixerOpen(false); }}
                            aria-label="Close Audio Mixer"
                        >
                            <X size={16} />
                        </button>
                    </header>
                    <AudioMixerControls variant="popover" />
                </section>
            )}

            {/* Mobile Bottom Navigation Bar */}
            <MobileNav />
            <FirstDiamondShopNudge
                isOpen={showFirstDiamondNudge && !isAdminRoute && location.pathname !== "/shop"}
                onDismiss={() => {
                    markFirstDiamondShopGuideSeen();
                    try { window.sessionStorage?.removeItem(`lasa_shop_was_locked_${user?.id || "guest"}`); } catch { /* ignore */ }
                    setShowFirstDiamondNudge(false);
                }}
                onGoToShop={() => {
                    markFirstDiamondShopGuideSeen();
                    try { window.sessionStorage?.removeItem(`lasa_shop_was_locked_${user?.id || "guest"}`); } catch { /* ignore */ }
                    setShowFirstDiamondNudge(false);
                    navigate("/shop");
                }}
            />
        </div>
    );
}

export default AppLayout;
