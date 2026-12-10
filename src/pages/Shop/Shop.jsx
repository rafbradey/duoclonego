import AppIcon from "../../components/icons/AppIcon.jsx";
import { playNavTapSound, playPurchaseSound } from "../../utils/uiSfx.js";
import { launchMiniConfetti } from "../../utils/celebrationEffects.js";
import useTransientFeedback from "../../hooks/useTransientFeedback.js";
import { getClinicalPropAsset } from "../../config/propAssets.js";
import { getPillyCostumeAsset } from "../../config/pillyAssets.js";
import HubHero from "../../components/HubHero/HubHero.jsx";
import ContextualGuide from "../../components/ContextualGuide/ContextualGuide.jsx";
import { CONTEXTUAL_GUIDES } from "../../data/pillyScripts.js";
import { shouldShowGuide } from "../../services/pillyService.js";
import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";
import UserAvatar from "../../components/UserAvatar/UserAvatar.jsx";
import ThemeAmbientLayer from "../../components/ThemeAmbientLayer/ThemeAmbientLayer.jsx";
import HorizontalShelf from "../../components/HorizontalShelf/HorizontalShelf.jsx";
import { getThemePerks } from "../../config/themeMediaConfig.js";
import { preloadThemeSfx, playThemePreviewSample, stopAllThemeSfx } from "../../services/audioService.js";
import { syncLegendaryBgmForTheme, stopLegendaryBgm } from "../../services/bgmService.js";
import { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { X, Loader2, Eye, Check, Volume2, Sparkles, Film, Music, Crown, Wrench, ArrowRight } from "lucide-react";
import { getCurrentUser, updateUserProgress, applyThemeToDocument, getActiveEquippedTheme, hasCompletedStage1, getEarnedDiamondsCount, isShopUnlocked, SHOP_LOCK_TOOLTIP } from "../../services/userService.js";
import { getShopCatalog, purchaseShopItem, getThemeShopCatalog, purchaseTheme, getAvatarShopCatalog, getEmblemShopCatalog, purchaseAvatar, purchaseEmblem, getPillyCostumeShopCatalog, getProfileBorderShopCatalog, purchasePillyCostume, purchaseProfileBorder } from "../../services/shopService.js";
import "./Shop.css";

const RARITY_ACCENTS = { common: "#58cc02", rare: "#38bdf8", epic: "#a855f7", legendary: "#ffc700" };
const IS_LOCAL_DEV = Boolean(
    import.meta.env.DEV &&
    typeof window !== "undefined" &&
    /^(localhost|127\.0\.0\.1|\[::1\]|.*\.local)$/i.test(window.location?.hostname || "")
);
const DEV_DIAMOND_GRANT = 5000;

function Shop() {
    const [justPurchasedKey, pulsePurchase] = useTransientFeedback(800);
    const lastActionRectRef = useRef(null);
    const feedbackClass = (key) => (justPurchasedKey === key ? "is-just-purchased" : "");
    const purchaseFeedback = (key, rect) => { playPurchaseSound(); launchMiniConfetti(rect, { count: 24 }); pulsePurchase(key); };
    const guideModalOpen = useGuideModalOpen();
    const [user, setUser] = useState(null);
    const [purchasingId, setPurchasingId] = useState(null);
    const [actionThemeId, setActionThemeId] = useState(null);
    const [previewThemeId, setPreviewThemeId] = useState(null);
    const [themeRarityFilter, setThemeRarityFilter] = useState("all");
    const [activeCategory, setActiveCategory] = useState("all");
    const [toast, setToast] = useState(null);
    const [cosmeticAction, setCosmeticAction] = useState(null);
    const [soundTesting, setSoundTesting] = useState(false);
    const previewThemeIdRef = useRef(null);
    const soundResetTimerRef = useRef(null);
    const equippedThemeRef = useRef(getActiveEquippedTheme());
    const filterSentinel = useRef(null);
    const filterBar = useRef(null);
    const [filterStuck, setFilterStuck] = useState(false);

    const shopLocked = Boolean(user && !isShopUnlocked(user));

    useEffect(() => {
        if (shopLocked) return undefined;
        const media = window.matchMedia("(max-width: 768px)");
        let observer;
        const observe = () => {
            observer?.disconnect();
            if (!filterSentinel.current) return;
            const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
            const top = media.matches ? Math.round(rem * 0.65) : Math.round(rem * 0.85);
            observer = new IntersectionObserver(([entry]) => setFilterStuck(!entry.isIntersecting && entry.boundingClientRect.top <= top), { rootMargin: `-${top}px 0px 0px 0px`, threshold: 0 });
            observer.observe(filterSentinel.current);
        };
        observe();
        media.addEventListener("change", observe);
        return () => {
            observer?.disconnect();
            media.removeEventListener("change", observe);
        };
    }, [shopLocked]);

    useEffect(() => {
        let isMounted = true;

        async function loadUser() {
            try {
                const currentUser = await getCurrentUser();
                if (isMounted) {
                    equippedThemeRef.current = currentUser?.equipped_theme || null;
                    setUser(currentUser);
                }
            } catch (err) {
                console.error("Failed to load user for Shop:", err);
            }
        }

        loadUser();

        const handleUserUpdate = (e) => {
            if (e.detail?.user) {
                equippedThemeRef.current = e.detail.user.equipped_theme || null;
                setUser(e.detail.user);
                if (previewThemeIdRef.current) {
                    queueMicrotask(() => {
                        if (previewThemeIdRef.current) {
                            applyThemeToDocument(previewThemeIdRef.current);
                        }
                    });
                }
            }
        };

        window.addEventListener("duoclongo:user-updated", handleUserUpdate);

        return () => {
            isMounted = false;
            window.removeEventListener("duoclongo:user-updated", handleUserUpdate);
        };
    }, []);

    useEffect(() => {
        previewThemeIdRef.current = previewThemeId;
        const targetTheme = previewThemeId || equippedThemeRef.current || getActiveEquippedTheme();
        if (previewThemeId) {
            applyThemeToDocument(previewThemeId);
            preloadThemeSfx(previewThemeId);
            syncLegendaryBgmForTheme(previewThemeId, { active: true });
        } else {
            applyThemeToDocument(targetTheme);
            if (targetTheme) {
                preloadThemeSfx(targetTheme);
                syncLegendaryBgmForTheme(targetTheme, { active: true });
            } else {
                stopLegendaryBgm();
            }
        }
    }, [previewThemeId, user?.equipped_theme]);

    useEffect(() => () => {
        if (soundResetTimerRef.current) clearTimeout(soundResetTimerRef.current);
        stopAllThemeSfx();
        stopLegendaryBgm();
        if (previewThemeIdRef.current) {
            previewThemeIdRef.current = null;
            applyThemeToDocument(getActiveEquippedTheme());
        }
    }, []);

    useEffect(() => {
        if (!previewThemeId) return;
        const onKeyDown = (event) => {
            if (event.key === "Escape" && !event.defaultPrevented) {
                event.preventDefault();
                playNavTapSound();
                setPreviewThemeId(null);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [previewThemeId]);

    const handlePurchaseItem = async (item) => {
        const rect = lastActionRectRef.current;
        if (purchasingId || actionThemeId || cosmeticAction) return;

        setPurchasingId(item.id);
        setToast(null);

        try {
            const result = await purchaseShopItem(item.id);
            if (result.success !== false) purchaseFeedback(item.id, rect);
            setToast({
                type: "success",
                message: result.message
            });
        } catch (err) {
            setToast({
                type: "error",
                message: err.message || "Failed to complete purchase. Please try again."
            });
        } finally {
            setPurchasingId(null);
        }
    };

    const handlePurchaseTheme = async (theme) => {
        const rect = lastActionRectRef.current;
        if (actionThemeId || purchasingId || cosmeticAction) return;

        setActionThemeId(theme.id);
        setToast(null);

        try {
            const result = await purchaseTheme(theme.id);
            equippedThemeRef.current = theme.id;
            if (previewThemeIdRef.current) {
                previewThemeIdRef.current = null;
                setPreviewThemeId(null);
            }
            if (result.success !== false) purchaseFeedback(`theme:${theme.id}`, rect);
            setToast({
                type: "success",
                message: result.message
            });
        } catch (err) {
            setToast({
                type: "error",
                message: err.message || "Failed to complete theme purchase."
            });
        } finally {
            setActionThemeId(null);
        }
    };

    const handleCosmeticBuy = async (category, item) => {
        const rect = lastActionRectRef.current;
        if (purchasingId || actionThemeId || cosmeticAction) return;
        setCosmeticAction(`${category}:${item.id}`);
        setToast(null);
        try {
            const result = await ({ avatar: purchaseAvatar, emblem: purchaseEmblem, pilly_costume: purchasePillyCostume, border: purchaseProfileBorder }[category])(item.id);
            if (result.success !== false) {
                purchaseFeedback(`${category}:${item.id}`, rect);
            }
            setToast({ type: "success", message: result.message || `Unlocked ${item.name}! Manage anytime in Inventory.` });
        } catch (error) {
            setToast({ type: "error", message: error.message || "Could not unlock this customization." });
        } finally {
            setCosmeticAction(null);
        }
    };

    const catalog = getShopCatalog(user);
    const themesCatalog = getThemeShopCatalog(user);
    const activePreviewTheme = previewThemeId ? themesCatalog.find((t) => t.id === previewThemeId) || null : null;
    const isAnyActionBusy = actionThemeId !== null || purchasingId !== null || cosmeticAction !== null;
    const gemBalance = user?.diamonds ?? 0;
    const costumesCatalog = getPillyCostumeShopCatalog(user);
    const bordersCatalog = getProfileBorderShopCatalog(user);
    const avatarsCatalog = getAvatarShopCatalog(user);
    const emblemsCatalog = getEmblemShopCatalog(user);
    const framesCount = bordersCatalog.length + avatarsCatalog.length + emblemsCatalog.length;
    const categories = [
        { id: "all", label: "All", count: catalog.length + themesCatalog.length + costumesCatalog.length + 1 + framesCount },
        { id: "powerups", label: "Power-Ups", count: catalog.length },
        { id: "themes", label: "Themes", count: themesCatalog.length },
        { id: "costumes", label: "Pilly Costumes", count: costumesCatalog.length + 1 },
        { id: "frames", label: "Avatar Frames", count: framesCount }
    ];
    const showThemes = activeCategory === "all" || activeCategory === "themes";

    const rarityShelves = [
        {
            id: "common",
            label: "Common",
            accentColor: RARITY_ACCENTS.common,
            themes: themesCatalog.filter((t) => t.rarity.id === "common" || t.id === "default")
        },
        {
            id: "rare",
            label: "Rare",
            accentColor: RARITY_ACCENTS.rare,
            themes: themesCatalog.filter((t) => t.rarity.id === "rare")
        },
        {
            id: "epic",
            label: "Epic",
            accentColor: RARITY_ACCENTS.epic,
            themes: themesCatalog.filter((t) => t.rarity.id === "epic")
        },
        {
            id: "legendary",
            label: "Legendary",
            accentColor: RARITY_ACCENTS.legendary,
            themes: themesCatalog.filter((t) => t.rarity.id === "legendary")
        }
    ];

    const visibleRarityShelves = themeRarityFilter === "all"
        ? rarityShelves
        : rarityShelves.filter((shelf) => shelf.id === themeRarityFilter);

    const rarityFilters = [
        { id: "all", label: "All Themes", count: themesCatalog.length },
        ...rarityShelves.map((shelf) => ({ id: shelf.id, label: shelf.label, count: shelf.themes.length }))
    ];

    const handleDevGrantDiamonds = async () => {
        if (!import.meta.env.DEV || !IS_LOCAL_DEV || isAnyActionBusy) return;
        const rect = lastActionRectRef.current;
        setPurchasingId("dev_diamonds");
        setToast(null);
        try {
            const updated = await updateUserProgress({ diamondsToAdd: DEV_DIAMOND_GRANT });
            if (updated) setUser(updated);
            purchaseFeedback("dev_diamonds", rect);
            setToast({
                type: "success",
                message: `DEV: Added +${DEV_DIAMOND_GRANT.toLocaleString()} Diamonds locally!`
            });
        } catch (err) {
            setToast({
                type: "error",
                message: err.message || "Failed to grant local dev diamonds."
            });
        } finally {
            setPurchasingId(null);
        }
    };

    const activeShopThemeId = previewThemeId || user?.equipped_theme || "default";

    if (shopLocked) {
        const stage1Done = hasCompletedStage1(user);
        const earnedDiamonds = getEarnedDiamondsCount(user);
        return (
            <div className="shop-container">
                <ThemeAmbientLayer themeId={activeShopThemeId} variant="shop" />
                <HubHero zoneKey="storage" eyebrow="APOTHECARY SUPPLY" title="Pharmacy Item Shop" subtitle={SHOP_LOCK_TOOLTIP} iconName="shop" pillyExpression="guide" accentColor="#2dab69" />
                <section className="shop-locked-gate duo-card" data-testid="shop-locked-gate" aria-labelledby="shop-locked-title">
                    <div className="shop-locked-icon-badge">
                        <AppIcon name="lock" size={28} />
                    </div>
                    <h2 id="shop-locked-title" className="shop-locked-title">Shop Locked Until You Complete Stage 1</h2>
                    <p className="shop-locked-desc">
                        {SHOP_LOCK_TOOLTIP}. Any owned starter cosmetics are ready anytime inside My Inventory.
                    </p>
                    <ul className="shop-locked-checklist">
                        <li className={stage1Done ? "is-complete" : ""}>
                            <AppIcon name={stage1Done ? "check-seal" : "lock"} size={16} />
                            <span>Complete Stage 1 in Zone 1: Storage</span>
                        </li>
                        <li className={earnedDiamonds > 0 ? "is-complete" : ""}>
                            <AppIcon name={earnedDiamonds > 0 ? "check-seal" : "diamond"} size={16} />
                            <span>Earn at least 1 Diamond through gameplay ({earnedDiamonds} earned so far)</span>
                        </li>
                    </ul>
                    <div className="shop-locked-actions">
                        <Link to="/learn" className="duo-button duo-button-primary">
                            <span>Continue on Map</span>
                            <ArrowRight size={16} />
                        </Link>
                        <Link to="/inventory" className="duo-button duo-button-secondary">
                            <AppIcon name="inventory" size={16} />
                            <span>Open My Inventory</span>
                        </Link>
                    </div>
                </section>
            </div>
        );
    }

    return (
        <div className={`shop-container${activePreviewTheme ? " has-theme-preview" : ""}`} onClickCapture={(event) => { const button = event.target.closest("button"); if (button) lastActionRectRef.current = button.getBoundingClientRect(); }}>
            <ThemeAmbientLayer themeId={activeShopThemeId} variant="shop" />
            {shouldShowGuide({ user, guideId: "shop", modalOpen: guideModalOpen }) && <ContextualGuide key={user.id} guideId="shop" steps={CONTEXTUAL_GUIDES.shop} />}
            {/* Header with Title and Gem Balance */}
            <HubHero zoneKey="storage" eyebrow="APOTHECARY SUPPLY" title="Pharmacy Item Shop" subtitle="Unlock new Heart Refills, Streak Freezes, Pilly outfits, themes, avatars, and emblems — equip them anytime in My Inventory." iconName="shop" pillyExpression="neutral" accentColor="#2dab69">
                <div data-guide-target="shop-balances" className="shop-balances-group">
                    <div className="shop-balance-badge shop-hearts-badge" title="Your Remaining Hearts">
                        <AppIcon name="heart" size={18} tone="danger" className="shop-balance-icon" aria-label="Hearts" />
                        <div className="shop-balance-info">
                            <span className="shop-balance-num shop-hearts-num">{user?.hearts ?? 5} / 5</span>
                            <span className="shop-balance-label">Hearts Left</span>
                        </div>
                    </div>

                    <div className={`shop-balance-badge ${justPurchasedKey ? "is-just-purchased" : ""}`} title="Your Current Gem Balance">
                        <AppIcon name="diamond" size={18} className="shop-balance-icon" aria-label="Diamonds" />
                        <div className="shop-balance-info">
                            <span className="shop-balance-num">{gemBalance.toLocaleString()}</span>
                            <span className="shop-balance-label">Gems Available</span>
                        </div>
                    </div>

                    <Link to="/inventory" className="duo-button duo-button-secondary shop-open-inventory-btn">
                        <AppIcon name="inventory" size={16} />
                        <span>My Inventory</span>
                    </Link>

                    {import.meta.env.DEV && IS_LOCAL_DEV && (
                        <button
                            type="button"
                            data-testid="shop-dev-grant-diamonds"
                            className="shop-dev-diamonds-btn"
                            disabled={isAnyActionBusy}
                            onClick={handleDevGrantDiamonds}
                            title="Local dev only: add 5,000 Diamonds"
                        >
                            <Wrench size={14} />
                            <span>+{DEV_DIAMOND_GRANT.toLocaleString()}</span>
                            <AppIcon name="diamond" size={14} />
                            <span className="shop-dev-tag">DEV</span>
                        </button>
                    )}
                </div>
            </HubHero>

            <div ref={filterSentinel} className="shop-filter-sentinel" aria-hidden="true" />
            <div ref={filterBar} className={`shop-storefront-bar${filterStuck ? " is-stuck" : ""}`}>
                <div className="shop-category-tabs" role="tablist" aria-label="Store categories" onKeyDown={(event) => {
                    const index = categories.findIndex((category) => category.id === activeCategory);
                    const next = event.key === "ArrowRight" ? (index + 1) % categories.length : event.key === "ArrowLeft" ? (index - 1 + categories.length) % categories.length : event.key === "Home" ? 0 : event.key === "End" ? categories.length - 1 : null;
                    if (next === null) return;
                    event.preventDefault();
                    event.currentTarget.querySelectorAll('[role="tab"]')[next]?.focus();
                    playNavTapSound(); setActiveCategory(categories[next].id);
                }}>
                    {categories.map((category) => <button key={category.id} id={`shop-tab-${category.id}`} type="button" role="tab" aria-selected={activeCategory === category.id} aria-controls="shop-storefront-catalog" tabIndex={activeCategory === category.id ? 0 : -1} className={`shop-category-pill ${activeCategory === category.id ? "active" : ""}`} onClick={() => { playNavTapSound(); setActiveCategory(category.id); }}><span>{category.label}</span><span className="shop-category-count">{category.count}</span></button>)}
                </div>

                <div
                    className={`shop-sticky-balances${filterStuck ? " is-visible" : ""}`}
                    data-testid="shop-sticky-balances"
                    aria-hidden={!filterStuck}
                >
                    <span className="shop-sticky-stat is-hearts" title="Hearts Remaining">
                        <AppIcon name="heart" size={14} tone="danger" />
                        <span>{user?.hearts ?? 5}/5</span>
                    </span>
                    <span className="shop-sticky-divider" aria-hidden="true" />
                    <span className={`shop-sticky-stat is-gems${justPurchasedKey ? " is-just-purchased" : ""}`} title="Gems Available">
                        <AppIcon name="diamond" size={14} />
                        <span>{gemBalance.toLocaleString()}</span>
                    </span>
                </div>
            </div>

            {/* Purchase Feedback Toast */}
            {toast && (
                <div className={`shop-toast ${toast.type === "success" ? "shop-toast-success" : "shop-toast-error"}`} role="status">
                    {toast.type === "success" ? (
                        <AppIcon name="check-seal" size={20} className="shop-toast-icon" />
                    ) : (
                        <AppIcon name="alert-seal" size={20} className="shop-toast-icon" />
                    )}
                    <span>{toast.message}</span>
                    <button
                        type="button"
                        className="shop-toast-close"
                        onClick={() => setToast(null)}
                        aria-label="Dismiss message"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            {/* SECTION 1: Power-Ups & Boosts */}
            <div id="shop-storefront-catalog" className="shop-storefront-catalog" role="tabpanel" aria-labelledby={`shop-tab-${activeCategory}`}>
            <section data-guide-target="shop-powerups" className="shop-section" hidden={activeCategory !== "all" && activeCategory !== "powerups"}>
                <HorizontalShelf
                    title="Power-Ups & Boosts"
                    headingAs="h2"
                    countLabel={`${catalog.length} ${catalog.length === 1 ? "item" : "items"}`}
                    cardSize="wide"
                    testId="shop-powerups-shelf"
                >
                    {catalog.map((item) => {
                        const isPurchasingThis = purchasingId === item.id;
                        const isBusy = purchasingId !== null || actionThemeId !== null || cosmeticAction !== null;

                        let metaText = "";
                        if (item.id === "heart_refill") {
                            metaText = `Current: ${user?.hearts ?? 5} / 5 hearts`;
                        } else if (item.id === "streak_freeze") {
                            metaText = `Equipped: ${user?.streak_freeze_count ?? 0} / 2 max`;
                        }

                        let buttonContent;
                        if (isPurchasingThis) {
                            buttonContent = (
                                <>
                                    <Loader2 size={16} className="spin-icon" />
                                    <span>BUYING...</span>
                                </>
                            );
                        } else if (!item.canBuy) {
                            if (item.disabledReason === "Hearts are full") {
                                buttonContent = <span>FULL</span>;
                            } else if (item.disabledReason?.includes("Equipped")) {
                                buttonContent = <span>EQUIPPED</span>;
                            } else {
                                buttonContent = (
                                    <span className="shop-gem-cost">
                                        <AppIcon name="diamond" size={15} className="shop-gem-cost-icon" />
                                        <span>{item.cost}</span>
                                    </span>
                                );
                            }
                        } else {
                            buttonContent = (
                                <>
                                    <span>BUY</span>
                                    <span className="shop-gem-cost">
                                        <AppIcon name="diamond" size={15} className="shop-gem-cost-icon" />
                                        <span>{item.cost}</span>
                                    </span>
                                </>
                            );
                        }

                        return (
                            <div key={item.id} className={`shop-item-card ${feedbackClass(item.id)}`}>
                                <div className="shop-item-card-left">
                                    <div className="shop-item-icon-wrapper">
                                        <AppIcon name={item.iconName || "xp"} size={36} tone={item.iconTone || "inherit"} className="shop-item-icon" aria-label={item.name} />
                                    </div>

                                    <div className="shop-item-details">
                                        <div className="shop-item-header">
                                            <h3 className="shop-item-title">{item.name}</h3>
                                            {item.badge && <span className="shop-item-badge">{item.badge}</span>}
                                        </div>

                                        <p className="shop-item-desc">{item.description}</p>
                                        {metaText && <span className="shop-item-meta">{metaText}</span>}
                                    </div>
                                </div>

                                <div className="shop-item-action">
                                    <button
                                        type="button"
                                        className={`duo-button ${item.canBuy ? "duo-button-primary" : "shop-buy-btn-disabled"} shop-buy-btn`}
                                        disabled={!item.canBuy || isBusy}
                                        onClick={() => handlePurchaseItem(item)}
                                        title={item.disabledReason || `Purchase ${item.name} for ${item.cost} gems`}
                                    >
                                        {buttonContent}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </HorizontalShelf>
            </section>

            {/* SECTION 2: Customizations → Site Themes */}
            <section data-guide-target="shop-customizations" className="shop-section shop-themes-section" hidden={activeCategory === "powerups"}>
                <div className="shop-theme-shelf" hidden={!showThemes}>
                <div className="shop-section-header-row">
                    <div className="shop-section-header-left">
                        <div className="shop-section-title-wrap">
                            <AppIcon name="theme-palette" size={22} className="shop-section-icon" />
                            <h2 className="shop-section-title">Customizations • Site Themes</h2>
                        </div>
                        <p className="body-text-muted">
                            Give your pharmacy workspace a fresh color palette and preview any theme live right here.
                        </p>
                    </div>
                </div>

                {/* Filter pills */}
                <div className="shop-theme-filters">
                    {rarityFilters.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            className={`shop-theme-filter-pill ${themeRarityFilter === tab.id ? "active" : ""}`}
                            onClick={() => { playNavTapSound(); setThemeRarityFilter(tab.id); }}
                        >
                            <span>{tab.label}</span>
                            <span className="shop-theme-filter-count">{tab.count}</span>
                        </button>
                    ))}
                </div>

                {/* Horizontal Scrollable Rarity Shelves */}
                <div className="shop-rarity-shelves" data-testid="shop-theme-rarity-shelves">
                    {visibleRarityShelves.map((shelf) => (
                        <HorizontalShelf
                            key={shelf.id}
                            title={shelf.label}
                            countLabel={`${shelf.themes.length} ${shelf.themes.length === 1 ? "theme" : "themes"}`}
                            accentColor={shelf.accentColor}
                            showAccentDot
                            cardSize="theme"
                            testId={`shop-theme-row-${shelf.id}`}
                        >
                            {shelf.themes.map((theme) => {
                                const isActingThis = actionThemeId === theme.id;
                                const isBusy = isAnyActionBusy;
                                const isPreviewing = previewThemeId === theme.id;

                                return (
                                    <div
                                        key={theme.id}
                                        className={`shop-theme-card ${feedbackClass(`theme:${theme.id}`)} ${theme.isEquipped ? "theme-card-active" : ""} ${isPreviewing ? "theme-card-previewing" : ""}`}
                                        style={{ "--rarity-accent": theme.rarity?.color || RARITY_ACCENTS[theme.rarity?.id] || "#58cc02", "--preview-page": theme.previewColors.bgPage, "--preview-surface": theme.previewColors.bgSurface, "--preview-primary": theme.previewColors.primary, "--preview-secondary": theme.previewColors.secondary, "--preview-text": theme.previewColors.text, "--preview-border": theme.previewColors.border || theme.previewColors.bgSurface }}
                                    >
                                        <div className="theme-mini-preview">
                                            <div className="theme-mini-ui" aria-hidden="true"><div className="theme-mini-header"><AppIcon name="learn" size={12} /><span>PHARMACY</span></div><div className="theme-mini-progress"><i /></div><div className="theme-mini-pills"><i /><i /></div></div>
                                            <div className="theme-card-badges">
                                                <span className={`theme-card-rarity ${theme.rarity.badgeClass}`}>
                                                    {theme.isDefault ? "DEFAULT" : theme.rarity.label}
                                                </span>
                                                {theme.isEquipped && (
                                                    <span className="theme-card-equipped-badge">
                                                        <Check size={12} />
                                                        <span>EQUIPPED</span>
                                                    </span>
                                                )}
                                                {!theme.isEquipped && theme.isOwned && <span className="theme-card-owned-badge">OWNED</span>}
                                            </div>
                                        </div>
                                        <h4 className="theme-card-name">{theme.name}</h4>

                                        {/* Palette preview chips */}
                                        <div className="theme-card-swatches" title="Theme Color Palette Preview">
                                            <div className="theme-swatch-dots">
                                                <span
                                                    className="theme-swatch-chip"
                                                    style={{ backgroundColor: theme.previewColors.bgPage }}
                                                    title="Page Background"
                                                />
                                                <span
                                                    className="theme-swatch-chip"
                                                    style={{ backgroundColor: theme.previewColors.bgSurface }}
                                                    title="Surface Background"
                                                />
                                                <span
                                                    className="theme-swatch-chip"
                                                    style={{ backgroundColor: theme.previewColors.primary }}
                                                    title="Primary Color"
                                                />
                                                <span
                                                    className="theme-swatch-chip"
                                                    style={{ backgroundColor: theme.previewColors.secondary }}
                                                    title="Secondary / Accent"
                                                />
                                                <span
                                                    className="theme-swatch-chip"
                                                    style={{ backgroundColor: theme.previewColors.text }}
                                                    title="Text Color"
                                                />
                                            </div>
                                            <span className="theme-swatches-label">PALETTE</span>
                                        </div>

                                        <p className="theme-card-desc">{theme.tagline || theme.description}</p>

                                        {(() => {
                                            const perks = getThemePerks(theme);
                                            if (perks.length === 0) return null;
                                            const perkIcon = (perkId) => {
                                                if (perkId === "ambient") return <Sparkles size={11} />;
                                                if (perkId === "loading") return <Film size={11} />;
                                                if (perkId === "pilly") return <Crown size={11} />;
                                                return <Music size={11} />;
                                            };
                                            return (
                                                <div className="theme-card-perks" aria-label={`${theme.name} theme perks`}>
                                                    {perks.map((perk) => (
                                                        <span key={perk.id} className={`theme-perk-pill is-${perk.id}`}>
                                                            {perkIcon(perk.id)}
                                                            <span>{perk.label}</span>
                                                        </span>
                                                    ))}
                                                </div>
                                            );
                                        })()}

                                        <div className="theme-card-footer">
                                            <div className="theme-card-actions">
                                                <button
                                                    type="button"
                                                    className={`shop-theme-preview-btn${isPreviewing ? " is-previewing" : ""}`}
                                                    aria-pressed={isPreviewing}
                                                    onClick={() => {
                                                        playNavTapSound();
                                                        setPreviewThemeId((current) => (current === theme.id ? null : theme.id));
                                                    }}
                                                    title={isPreviewing ? `Exit live preview of ${theme.name}` : `Preview ${theme.name} live`}
                                                >
                                                    <Eye size={14} />
                                                    <span>{isPreviewing ? "Previewing" : "Preview"}</span>
                                                </button>

                                                {theme.isOwned || theme.isDefault ? (
                                                    <Link
                                                        to="/inventory"
                                                        className="duo-button duo-button-secondary shop-manage-in-inventory-link"
                                                        title={`Manage ${theme.name} in My Inventory`}
                                                    >
                                                        INVENTORY →
                                                    </Link>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        className={`duo-button ${theme.canBuy ? "duo-button-primary" : "shop-buy-btn-disabled"} shop-theme-buy-btn`}
                                                        disabled={!theme.canBuy || isBusy}
                                                        onClick={() => handlePurchaseTheme(theme)}
                                                        title={!theme.canBuy ? `Need ${theme.missingGems.toLocaleString()} more gems` : `Purchase ${theme.name} for ${theme.cost} gems`}
                                                    >
                                                        {isActingThis ? (
                                                            <>
                                                                <Loader2 size={14} className="spin-icon" />
                                                                <span>BUYING...</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <span>BUY</span>
                                                                <span className="shop-gem-cost">
                                                                    <AppIcon name="diamond" size={14} />
                                                                    <span>{theme.cost.toLocaleString()}</span>
                                                                </span>
                                                            </>
                                                        )}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </HorizontalShelf>
                    ))}
                </div>
                </div>
                {[{ category: "pilly_costume", title: "Pilly Costumes", items: costumesCatalog }, { category: "border", title: "Animated Profile Borders", items: bordersCatalog }].filter(({ category }) => activeCategory === "all" || (category === "pilly_costume" ? activeCategory === "costumes" : activeCategory === "frames")).map(({ category, title, items }) => (
                    <div key={category} className="shop-wardrobe-section">
                        <HorizontalShelf
                            title={title}
                            countLabel={`${items.length + (category === "pilly_costume" ? 1 : 0)} items`}
                            cardSize="cosmetic"
                            testId={`shop-${category}-shelf`}
                        >
                            {category === "pilly_costume" && <article key="classic" className={`shop-cosmetic-card ${feedbackClass("pilly_costume:classic")} ${!user?.equipped_pilly_costume ? "equipped" : ""}`} style={{ "--rarity-accent": RARITY_ACCENTS.common }}><span className={`shop-cosmetic-status ${!user?.equipped_pilly_costume ? "is-equipped" : ""}`}>{!user?.equipped_pilly_costume ? "EQUIPPED" : "OWNED"}</span><span className="shop-cosmetic-rarity common">common</span><div className="shop-costume-stage"><img src={getClinicalPropAsset("shop_pedestal")} alt="" aria-hidden="true" className="shop-pedestal-img" /><img className="shop-costume-preview" src={getPillyCostumeAsset(null)} alt="Classic Pilly" /></div><h4>Classic Pilly (Expressions)</h4><p>Original expressive guide portraits.</p><span className="shop-level-gate">Free default</span><Link to="/inventory" className="duo-button duo-button-secondary shop-manage-in-inventory-link">IN INVENTORY →</Link></article>}
                            {items.map((item) => <article key={item.id} className={`shop-cosmetic-card ${feedbackClass(`${category}:${item.id}`)} ${item.isEquipped ? "equipped" : ""}`} style={{ "--rarity-accent": RARITY_ACCENTS[item.rarity] || "#58cc02" }}>
                                {category === "pilly_costume" ? <div className="shop-costume-stage"><img src={getClinicalPropAsset("shop_pedestal")} alt="" aria-hidden="true" className="shop-pedestal-img" /><img className="shop-costume-preview" src={getPillyCostumeAsset(item.id)} alt={item.name} /></div> : <UserAvatar avatarId={user?.equipped_avatar} borderId={item.id} size={56} />}
                                {item.isOwned && <span className={`shop-cosmetic-status ${item.isEquipped ? "is-equipped" : ""}`}>{item.isEquipped ? "EQUIPPED" : "OWNED"}</span>}<span className={`shop-cosmetic-rarity ${item.rarity}`}>{item.rarity}</span><h4>{item.name}</h4><p>{item.description}</p>
                                <span className="shop-level-gate">{item.milestoneOnly ? `Lv. ${item.minLevel} Milestone Exclusive` : item.minLevel > 1 ? `Requires Lv. ${item.minLevel}` : item.cost === 0 ? "Free default" : "Available now"}</span>
                                {item.isOwned ? <Link to="/inventory" className="duo-button duo-button-secondary shop-manage-in-inventory-link">IN INVENTORY →</Link> : <button type="button" className="duo-button duo-button-secondary" disabled={!user || Boolean(purchasingId || actionThemeId || cosmeticAction) || !item.canBuy} title={item.lockReason || item.name} onClick={() => handleCosmeticBuy(category, item)}>{cosmeticAction === `${category}:${item.id}` ? "Saving…" : item.milestoneOnly ? "Earn via Leveling" : <><span>BUY</span><AppIcon name="diamond" size={14} /><span>{item.cost.toLocaleString()}</span></>}</button>}
                            </article>)}
                        </HorizontalShelf>
                    </div>
                ))}
            </section>

            {[{ category: "avatar", title: "Profile Avatars", items: avatarsCatalog }, { category: "emblem", title: "Profile Emblems", items: emblemsCatalog }].filter(() => activeCategory === "all" || activeCategory === "frames").map(({ category, title, items }) => (
                <section key={category} className="shop-section" aria-label={title}>
                    <HorizontalShelf
                        title={`Customizations • ${title}`}
                        headingAs="h2"
                        countLabel={`${items.length} items`}
                        cardSize="cosmetic"
                        testId={`shop-${category}-shelf`}
                    >
                        {items.map((item) => {
                            const busy = Boolean(purchasingId || actionThemeId || cosmeticAction || !user);
                            const acting = cosmeticAction === `${category}:${item.id}`;
                            return <article key={item.id} className={`shop-cosmetic-card ${feedbackClass(`${category}:${item.id}`)} ${item.isEquipped ? "equipped" : ""}`} style={{ "--rarity-accent": RARITY_ACCENTS[item.rarity] || "#58cc02" }}>
                                <UserAvatar avatarId={category === "avatar" ? item.id : user?.equipped_avatar} emblemId={category === "emblem" ? item.id : null} displayName={item.name} size={70} />
                                {item.isOwned && <span className={`shop-cosmetic-status ${item.isEquipped ? "is-equipped" : ""}`}>{item.isEquipped ? "EQUIPPED" : "OWNED"}</span>}<span className={`shop-cosmetic-rarity ${item.rarity}`}>{item.rarity}</span>
                                <h3>{item.name}</h3>
                                {item.isDefault && <span className="shop-level-gate">Free default</span>}
                                {item.isOwned ? (
                                    <Link to="/inventory" className="duo-button duo-button-secondary shop-manage-in-inventory-link">
                                        IN INVENTORY →
                                    </Link>
                                ) : (
                                    <button type="button" className="duo-button duo-button-secondary" disabled={busy || !item.canBuy} onClick={() => handleCosmeticBuy(category, item)} title={!item.canBuy ? `Need ${item.missingGems} more diamonds` : item.name}>
                                        {acting ? <><Loader2 size={15} className="spin-icon" /> Saving…</> : <><span>BUY</span><AppIcon name="diamond" size={14} /><span>{item.cost.toLocaleString()}</span></>}
                                    </button>
                                )}
                            </article>;
                        })}
                    </HorizontalShelf>
                </section>
            ))}
            </div>

            {/* Educational Economy Reinforcement Banner */}
            <aside className="shop-earn-card">
                <div className="shop-earn-text">
                    <h3>Need More Gems?</h3>
                    <p>
                        Earn Diamonds from stage stars, quests, NPC checks, and your first 5 daily Practice drills (+10 each).
                    </p>
                </div>
                <Link to="/learn" className="duo-button duo-button-primary shop-earn-cta">
                    <AppIcon name="guidebook" size={18} />
                    <span>START LEARNING</span>
                </Link>
            </aside>

            {activePreviewTheme && typeof document !== "undefined" && createPortal(
                <aside
                    className="shop-theme-preview-bar"
                    role="region"
                    aria-label={`Live theme preview: ${activePreviewTheme.name}`}
                    data-theme-preview-bar={activePreviewTheme.id}
                >
                    <div className="shop-theme-preview-meta">
                        <div className="shop-theme-preview-swatches" aria-hidden="true">
                            <span className="shop-preview-swatch" style={{ backgroundColor: activePreviewTheme.previewColors.bgPage }} />
                            <span className="shop-preview-swatch" style={{ backgroundColor: activePreviewTheme.previewColors.bgSurface }} />
                            <span className="shop-preview-swatch" style={{ backgroundColor: activePreviewTheme.previewColors.primary }} />
                            <span className="shop-preview-swatch" style={{ backgroundColor: activePreviewTheme.previewColors.secondary }} />
                            <span className="shop-preview-swatch" style={{ backgroundColor: activePreviewTheme.previewColors.text }} />
                        </div>
                        <div className="shop-theme-preview-copy">
                            <span className="shop-theme-preview-eyebrow">
                                <Eye size={12} />
                                <span>LIVE PREVIEW</span>
                            </span>
                            <strong className="shop-theme-preview-title">
                                Previewing: {activePreviewTheme.name}
                            </strong>
                        </div>
                    </div>

                    <div className="shop-theme-preview-actions">
                        <button
                            type="button"
                            data-testid="shop-test-theme-sound"
                            className={`shop-theme-preview-sound${soundTesting ? " is-playing" : ""}`}
                            onClick={async () => {
                                if (soundResetTimerRef.current) clearTimeout(soundResetTimerRef.current);
                                setSoundTesting(true);
                                const res = await playThemePreviewSample(activePreviewTheme.id, { cueName: "victory" });
                                soundResetTimerRef.current = setTimeout(() => setSoundTesting(false), Math.min(2600, Math.max(900, res?.durationMs || 1800)));
                            }}
                        >
                            <Volume2 size={14} />
                            <span>{soundTesting ? "Playing…" : "Test Theme Sound"}</span>
                        </button>

                        {activePreviewTheme.isOwned || activePreviewTheme.isDefault ? (
                            <Link
                                to="/inventory"
                                className="duo-button duo-button-primary shop-theme-preview-cta"
                            >
                                <Check size={14} />
                                <span>{activePreviewTheme.isEquipped ? "Equipped · Inventory" : "Manage in Inventory"}</span>
                            </Link>
                        ) : (
                            <button
                                type="button"
                                className={`duo-button ${activePreviewTheme.canBuy ? "duo-button-primary" : "shop-buy-btn-disabled"} shop-theme-preview-cta`}
                                disabled={!activePreviewTheme.canBuy || isAnyActionBusy}
                                onClick={() => handlePurchaseTheme(activePreviewTheme)}
                                title={!activePreviewTheme.canBuy ? `Need ${activePreviewTheme.missingGems.toLocaleString()} more gems` : `Unlock ${activePreviewTheme.name} for ${activePreviewTheme.cost.toLocaleString()} diamonds`}
                            >
                                {actionThemeId === activePreviewTheme.id ? (
                                    <>
                                        <Loader2 size={14} className="spin-icon" />
                                        <span>Unlocking...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Unlock for</span>
                                        <AppIcon name="diamond" size={14} />
                                        <span>{activePreviewTheme.cost.toLocaleString()}</span>
                                    </>
                                )}
                            </button>
                        )}

                        <button
                            type="button"
                            className="shop-theme-preview-exit"
                            onClick={() => {
                                playNavTapSound();
                                setPreviewThemeId(null);
                            }}
                        >
                            <X size={14} />
                            <span>Exit Preview</span>
                        </button>
                    </div>
                </aside>,
                document.body
            )}
        </div>
    );
}

export default Shop;
