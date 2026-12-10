import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { ArrowRight, Check, Eye, Film, Loader2, Music, Pin, Sparkles, Crown, Volume2, X } from "lucide-react";
import AppIcon from "../../components/icons/AppIcon.jsx";
import AnimatedMedallion from "../../components/icons/AnimatedMedallion.jsx";
import HubHero from "../../components/HubHero/HubHero.jsx";
import HorizontalShelf from "../../components/HorizontalShelf/HorizontalShelf.jsx";
import ThemeAmbientLayer from "../../components/ThemeAmbientLayer/ThemeAmbientLayer.jsx";
import UserAvatar from "../../components/UserAvatar/UserAvatar.jsx";
import { getClinicalPropAsset } from "../../config/propAssets.js";
import { getPillyCostumeAsset } from "../../config/pillyAssets.js";
import { getThemePerks } from "../../config/themeMediaConfig.js";
import { getLevelProgress } from "../../services/levelingService.js";
import { getShowcasedBadges, getUserBadges } from "../../services/badgeService.js";
import { preloadThemeSfx, playThemePreviewSample, stopAllThemeSfx } from "../../services/audioService.js";
import { syncLegendaryBgmForTheme, stopLegendaryBgm } from "../../services/bgmService.js";
import { playEquipWhooshSound, playNavTapSound } from "../../utils/uiSfx.js";
import useTransientFeedback from "../../hooks/useTransientFeedback.js";
import {
    applyThemeToDocument,
    equipAvatar,
    equipEmblem,
    equipPillyCostume,
    equipProfileBorder,
    equipTheme,
    getActiveEquippedTheme,
    getCurrentUser,
    isShopUnlocked,
    togglePinnedBadge
} from "../../services/userService.js";
import {
    getAvatarShopCatalog,
    getEmblemShopCatalog,
    getPillyCostumeShopCatalog,
    getProfileBorderShopCatalog,
    getThemeShopCatalog
} from "../../services/shopService.js";
import "./Inventory.css";

const RARITY_ACCENTS = { common: "#58cc02", rare: "#38bdf8", epic: "#a855f7", legendary: "#ffc700" };

const INVENTORY_TABS = [
    { id: "all", label: "All Owned" },
    { id: "costumes", label: "Pilly Outfits" },
    { id: "frames", label: "Avatar Frames" },
    { id: "themes", label: "Themes" },
    { id: "avatars", label: "Avatars" },
    { id: "badges", label: "Titles & Badges" }
];

function Inventory() {
    const [user, setUser] = useState(null);
    const [activeCategory, setActiveCategory] = useState("all");
    const [actionKey, setActionKey] = useState(null);
    const [previewThemeId, setPreviewThemeId] = useState(null);
    const [soundTesting, setSoundTesting] = useState(false);
    const [toast, setToast] = useState(null);
    const [justEquippedKey, pulseEquip] = useTransientFeedback(750);

    const previewThemeIdRef = useRef(null);
    const soundResetTimerRef = useRef(null);
    const equippedThemeRef = useRef(getActiveEquippedTheme());

    useEffect(() => {
        let isMounted = true;
        getCurrentUser()
            .then((current) => {
                if (!isMounted || !current) return;
                equippedThemeRef.current = current.equipped_theme || null;
                setUser(current);
            })
            .catch((err) => console.error("Failed to load Inventory user:", err));

        const handleUserUpdate = (event) => {
            if (event.detail?.user) {
                equippedThemeRef.current = event.detail.user.equipped_theme || null;
                setUser(event.detail.user);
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

    const ownedThemes = useMemo(
        () => getThemeShopCatalog(user).filter((item) => item.isOwned || item.isDefault),
        [user]
    );
    const ownedThemeRarityShelves = useMemo(() => ([
        {
            id: "common",
            label: "Common",
            accentColor: RARITY_ACCENTS.common,
            themes: ownedThemes.filter((t) => t.rarity?.id === "common" || t.id === "default")
        },
        {
            id: "rare",
            label: "Rare",
            accentColor: RARITY_ACCENTS.rare,
            themes: ownedThemes.filter((t) => t.rarity?.id === "rare")
        },
        {
            id: "epic",
            label: "Epic",
            accentColor: RARITY_ACCENTS.epic,
            themes: ownedThemes.filter((t) => t.rarity?.id === "epic")
        },
        {
            id: "legendary",
            label: "Legendary",
            accentColor: RARITY_ACCENTS.legendary,
            themes: ownedThemes.filter((t) => t.rarity?.id === "legendary")
        }
    ]).filter((shelf) => shelf.themes.length > 0), [ownedThemes]);
    const ownedCostumes = useMemo(
        () => getPillyCostumeShopCatalog(user).filter((item) => item.isOwned),
        [user]
    );
    const ownedBorders = useMemo(
        () => getProfileBorderShopCatalog(user).filter((item) => item.isOwned),
        [user]
    );
    const ownedAvatars = useMemo(
        () => getAvatarShopCatalog(user).filter((item) => item.isOwned),
        [user]
    );
    const ownedEmblems = useMemo(
        () => getEmblemShopCatalog(user).filter((item) => item.isOwned),
        [user]
    );

    const badgeSummary = useMemo(() => getUserBadges(user), [user]);
    const badgeShowcase = useMemo(() => getShowcasedBadges(user, badgeSummary), [user, badgeSummary]);
    const leveling = useMemo(() => getLevelProgress(user?.xp), [user?.xp]);
    const unlockedBadges = useMemo(
        () => badgeSummary.badges.filter((badge) => badge.isUnlocked),
        [badgeSummary.badges]
    );

    const activePreviewTheme = previewThemeId
        ? ownedThemes.find((t) => t.id === previewThemeId) || null
        : null;
    const activeThemeItem = ownedThemes.find((t) => t.isEquipped) || ownedThemes[0];
    const shopUnlocked = isShopUnlocked(user);
    const isBusy = actionKey !== null;

    const totalOwnedCount = ownedCostumes.length + 1 + ownedBorders.length + ownedThemes.length + ownedAvatars.length + ownedEmblems.length;

    const categoryCounts = {
        all: totalOwnedCount + unlockedBadges.length,
        costumes: ownedCostumes.length + 1,
        frames: ownedBorders.length,
        themes: ownedThemes.length,
        avatars: ownedAvatars.length,
        badges: ownedEmblems.length + unlockedBadges.length
    };

    const handleEquipTheme = async (themeId) => {
        if (isBusy) return;
        setActionKey(`theme:${themeId}`);
        setToast(null);
        try {
            await equipTheme(themeId);
            equippedThemeRef.current = themeId === "default" ? null : themeId;
            if (previewThemeIdRef.current) {
                previewThemeIdRef.current = null;
                setPreviewThemeId(null);
            }
            playEquipWhooshSound();
            pulseEquip(`theme:${themeId}`);
            const themeName = themeId === "default"
                ? "Classic LASA-Quest"
                : (ownedThemes.find((t) => t.id === themeId)?.name || "Theme");
            setToast({
                type: "success",
                message: themeId === "default"
                    ? "Reverted to Classic LASA-Quest theme."
                    : `Equipped "${themeName}" theme!`
            });
        } catch (err) {
            setToast({ type: "error", message: err.message || "Could not equip theme." });
        } finally {
            setActionKey(null);
        }
    };

    const handleCosmeticToggle = async (category, item, mode) => {
        if (isBusy) return;
        setActionKey(`${category}:${item.id}`);
        setToast(null);
        try {
            const equipFn = {
                avatar: equipAvatar,
                emblem: equipEmblem,
                pilly_costume: equipPillyCostume,
                border: equipProfileBorder
            }[category];
            const targetId = mode === "unequip"
                ? (category === "avatar" ? "default_male" : null)
                : item.id;
            await equipFn(targetId);
            playEquipWhooshSound();
            pulseEquip(`${category}:${item.id}`);
            setToast({
                type: "success",
                message: mode === "unequip" ? `${item.name} unequipped.` : `Equipped ${item.name}!`
            });
        } catch (err) {
            setToast({ type: "error", message: err.message || "Could not update cosmetic." });
        } finally {
            setActionKey(null);
        }
    };

    const activeInventoryThemeId = previewThemeId || user?.equipped_theme || "default";
    const displayName = user?.display_name || "Learner";

    return (
        <div className={`inventory-container${activePreviewTheme ? " has-theme-preview" : ""}`} data-testid="inventory-page">
            <ThemeAmbientLayer themeId={activeInventoryThemeId} variant="shop" />

            <HubHero
                zoneKey="storage"
                eyebrow="LOCKER &amp; WARDROBE"
                title="My Inventory"
                subtitle="Equip, unequip, and preview your owned Pilly outfits, avatar frames, site themes, avatars, titles, and badges."
                iconName="inventory"
                pillyExpression="proud"
            >
                <div className="inventory-hero-summary" data-testid="inventory-live-preview">
                    <div className={`inventory-preview-stage ${justEquippedKey ? "is-just-equipped" : ""}`}>
                        <UserAvatar
                            avatarId={user?.equipped_avatar || user?.avatar}
                            borderId={user?.equipped_border}
                            emblemId={user?.equipped_emblem}
                            displayName={displayName}
                            size={64}
                        />
                        <img
                            src={getPillyCostumeAsset(user?.equipped_pilly_costume)}
                            alt="Equipped Pilly outfit"
                            className="inventory-preview-pilly"
                            width={52}
                            height={52}
                        />
                    </div>
                    <div className="inventory-preview-meta">
                        <span className="inventory-preview-rank">Lv. {leveling.level} · {leveling.title}</span>
                        <strong className="inventory-preview-theme">{activeThemeItem?.name || "Classic LASA-Quest"}</strong>
                        <span className="inventory-preview-count">{totalOwnedCount} cosmetics · {unlockedBadges.length} badges</span>
                    </div>
                    {shopUnlocked ? (
                        <Link to="/shop" className="duo-button duo-button-primary inventory-shop-cta">
                            <AppIcon name="shop" size={16} />
                            <span>Visit Shop</span>
                            <ArrowRight size={15} />
                        </Link>
                    ) : (
                        <span className="inventory-shop-locked-pill" title="Complete Stage 1 and earn your first Diamond to unlock the Shop">
                            <AppIcon name="lock" size={14} />
                            <span>Shop unlocks after Stage 1 + 1st Diamond</span>
                        </span>
                    )}
                </div>
            </HubHero>

            <div className="inventory-filter-bar">
                <div
                    className="inventory-category-tabs"
                    role="tablist"
                    aria-label="Inventory categories"
                    onKeyDown={(event) => {
                        const index = INVENTORY_TABS.findIndex((tab) => tab.id === activeCategory);
                        const next = event.key === "ArrowRight"
                            ? (index + 1) % INVENTORY_TABS.length
                            : event.key === "ArrowLeft"
                                ? (index + INVENTORY_TABS.length - 1) % INVENTORY_TABS.length
                                : event.key === "Home"
                                    ? 0
                                    : event.key === "End"
                                        ? INVENTORY_TABS.length - 1
                                        : null;
                        if (next === null) return;
                        event.preventDefault();
                        event.currentTarget.querySelectorAll('[role="tab"]')[next]?.focus();
                        playNavTapSound();
                        setActiveCategory(INVENTORY_TABS[next].id);
                    }}
                >
                    {INVENTORY_TABS.map((tab) => (
                        <button
                            key={tab.id}
                            id={`inventory-tab-${tab.id}`}
                            type="button"
                            role="tab"
                            aria-selected={activeCategory === tab.id}
                            aria-controls="inventory-catalog"
                            tabIndex={activeCategory === tab.id ? 0 : -1}
                            className={`inventory-category-pill ${activeCategory === tab.id ? "active" : ""}`}
                            onClick={() => { playNavTapSound(); setActiveCategory(tab.id); }}
                        >
                            <span>{tab.label}</span>
                            <span className="inventory-category-count">{categoryCounts[tab.id] ?? 0}</span>
                        </button>
                    ))}
                </div>
            </div>

            {toast && (
                <div className={`inventory-toast ${toast.type === "success" ? "is-success" : "is-error"}`} role="status">
                    <AppIcon name={toast.type === "success" ? "check-seal" : "alert-seal"} size={18} />
                    <span>{toast.message}</span>
                    <button type="button" className="inventory-toast-close" onClick={() => setToast(null)} aria-label="Dismiss message">
                        <X size={15} />
                    </button>
                </div>
            )}

            <div id="inventory-catalog" className="inventory-sections" role="tabpanel" aria-labelledby={`inventory-tab-${activeCategory}`}>
                {/* 1. Pilly Outfits */}
                {(activeCategory === "all" || activeCategory === "costumes") && (
                    <section className="inventory-section" aria-label="Pilly Outfits">
                        <HorizontalShelf
                            title="Pilly Outfits"
                            headingAs="h2"
                            countLabel={`${ownedCostumes.length + 1} owned`}
                            cardSize="cosmetic"
                            testId="inventory-costumes-shelf"
                        >
                            <article key="classic" className={`inventory-item-card ${justEquippedKey === "pilly_costume:classic" ? "is-just-equipped" : ""} ${!user?.equipped_pilly_costume ? "is-equipped" : ""}`}>
                                <span className={`inventory-status-badge ${!user?.equipped_pilly_costume ? "is-equipped" : ""}`}>
                                    {!user?.equipped_pilly_costume ? "EQUIPPED" : "OWNED"}
                                </span>
                                <span className="inventory-rarity-tag rarity-common">common</span>
                                <div className="inventory-costume-stage">
                                    <img src={getClinicalPropAsset("shop_pedestal")} alt="" aria-hidden="true" className="inventory-pedestal-img" />
                                    <img className="inventory-costume-img" src={getPillyCostumeAsset(null)} alt="Classic Pilly" />
                                </div>
                                <h3>Classic Pilly (Expressions)</h3>
                                <p>Original expressive guide portraits.</p>
                                <button
                                    type="button"
                                    className={`duo-button ${!user?.equipped_pilly_costume ? "duo-button-secondary" : "duo-button-primary"}`}
                                    disabled={isBusy || !user?.equipped_pilly_costume}
                                    onClick={() => handleCosmeticToggle("pilly_costume", { id: "classic", name: "Classic Pilly" }, "unequip")}
                                >
                                    {!user?.equipped_pilly_costume ? <><Check size={14} /><span>EQUIPPED</span></> : "EQUIP"}
                                </button>
                            </article>

                            {ownedCostumes.map((item) => {
                                const acting = actionKey === `pilly_costume:${item.id}`;
                                const mode = item.isEquipped ? "unequip" : "equip";
                                return (
                                    <article
                                        key={item.id}
                                        className={`inventory-item-card ${justEquippedKey === `pilly_costume:${item.id}` ? "is-just-equipped" : ""} ${item.isEquipped ? "is-equipped" : ""}`}
                                    >
                                        <span className={`inventory-status-badge ${item.isEquipped ? "is-equipped" : ""}`}>
                                            {item.isEquipped ? "EQUIPPED" : "OWNED"}
                                        </span>
                                        <span className={`inventory-rarity-tag rarity-${item.rarity || "common"}`}>{item.rarity || "common"}</span>
                                        <div className="inventory-costume-stage">
                                            <img src={getClinicalPropAsset("shop_pedestal")} alt="" aria-hidden="true" className="inventory-pedestal-img" />
                                            <img className="inventory-costume-img" src={getPillyCostumeAsset(item.id)} alt={item.name} />
                                        </div>
                                        <h3>{item.name}</h3>
                                        <p>{item.description}</p>
                                        <button
                                            type="button"
                                            className={`duo-button ${item.isEquipped ? "duo-button-secondary" : "duo-button-primary"}`}
                                            disabled={isBusy}
                                            onClick={() => handleCosmeticToggle("pilly_costume", item, mode)}
                                        >
                                            {acting ? <><Loader2 size={14} className="spin-icon" /><span>Saving…</span></> : item.isEquipped ? "UNEQUIP" : "EQUIP"}
                                        </button>
                                    </article>
                                );
                            })}
                        </HorizontalShelf>
                    </section>
                )}

                {/* 2. Avatar Frames */}
                {(activeCategory === "all" || activeCategory === "frames") && (
                    <section className="inventory-section" aria-label="Avatar Frames">
                        <HorizontalShelf
                            title="Avatar Frames"
                            headingAs="h2"
                            countLabel={`${ownedBorders.length} owned`}
                            cardSize="cosmetic"
                            testId="inventory-frames-shelf"
                        >
                            {ownedBorders.map((item) => {
                                const acting = actionKey === `border:${item.id}`;
                                const isDefaultFrame = item.id === "border_none";
                                const isEquipped = item.isEquipped || (isDefaultFrame && !user?.equipped_border);
                                const mode = isEquipped ? "unequip" : "equip";
                                return (
                                    <article
                                        key={item.id}
                                        className={`inventory-item-card ${justEquippedKey === `border:${item.id}` ? "is-just-equipped" : ""} ${isEquipped ? "is-equipped" : ""}`}
                                    >
                                        <span className={`inventory-status-badge ${isEquipped ? "is-equipped" : ""}`}>
                                            {isEquipped ? "EQUIPPED" : "OWNED"}
                                        </span>
                                        <span className={`inventory-rarity-tag rarity-${item.rarity || "common"}`}>{item.rarity || "common"}</span>
                                        <UserAvatar avatarId={user?.equipped_avatar} borderId={item.id} size={64} />
                                        <h3>{item.name}</h3>
                                        <p>{item.description}</p>
                                        <button
                                            type="button"
                                            className={`duo-button ${isEquipped ? "duo-button-secondary" : "duo-button-primary"}`}
                                            disabled={isBusy || (isEquipped && isDefaultFrame)}
                                            onClick={() => handleCosmeticToggle("border", item, mode)}
                                        >
                                            {acting ? <><Loader2 size={14} className="spin-icon" /><span>Saving…</span></> : isEquipped ? (isDefaultFrame ? <><Check size={14} /><span>EQUIPPED</span></> : "UNEQUIP") : "EQUIP"}
                                        </button>
                                    </article>
                                );
                            })}
                        </HorizontalShelf>
                    </section>
                )}

                {/* 3. Site Themes (Assorted by Rarity Sections) */}
                {(activeCategory === "all" || activeCategory === "themes") && (
                    <section className="inventory-section" aria-label="Themes">
                        <div className="inventory-section-header">
                            <h2 className="inventory-section-title">Site Themes</h2>
                            <span className="inventory-section-count">{ownedThemes.length} owned</span>
                        </div>
                        <div className="inventory-rarity-shelves" data-testid="inventory-theme-rarity-shelves">
                            {ownedThemeRarityShelves.map((shelf) => (
                                <HorizontalShelf
                                    key={shelf.id}
                                    title={shelf.label}
                                    countLabel={`${shelf.themes.length} ${shelf.themes.length === 1 ? "theme" : "themes"}`}
                                    accentColor={shelf.accentColor}
                                    showAccentDot
                                    cardSize="theme"
                                    testId={`inventory-theme-row-${shelf.id}`}
                                >
                                    {shelf.themes.map((theme) => {
                                        const isPreviewing = previewThemeId === theme.id;
                                        const isActingThis = actionKey === `theme:${theme.id}`;
                                        const perks = getThemePerks(theme);
                                        return (
                                            <article
                                                key={theme.id}
                                                className={`inventory-theme-card ${justEquippedKey === `theme:${theme.id}` ? "is-just-equipped" : ""} ${theme.isEquipped ? "is-equipped" : ""} ${isPreviewing ? "is-previewing" : ""}`}
                                                style={{
                                                    "--preview-page": theme.previewColors.bgPage,
                                                    "--preview-surface": theme.previewColors.bgSurface,
                                                    "--preview-primary": theme.previewColors.primary,
                                                    "--preview-secondary": theme.previewColors.secondary,
                                                    "--preview-text": theme.previewColors.text,
                                                    "--preview-border": theme.previewColors.border || theme.previewColors.bgSurface
                                                }}
                                            >
                                                <div className="inventory-theme-preview-box">
                                                    <div className="theme-mini-ui" aria-hidden="true">
                                                        <div className="theme-mini-header"><AppIcon name="learn" size={12} /><span>PHARMACY</span></div>
                                                        <div className="theme-mini-progress"><i /></div>
                                                        <div className="theme-mini-pills"><i /><i /></div>
                                                    </div>
                                                    <div className="inventory-theme-badges">
                                                        <span className={`inventory-rarity-tag rarity-${theme.rarity?.id || "common"}`}>
                                                            {theme.isDefault ? "DEFAULT" : theme.rarity?.label}
                                                        </span>
                                                        <span className={`inventory-status-badge ${theme.isEquipped ? "is-equipped" : ""}`}>
                                                            {theme.isEquipped ? "EQUIPPED" : "OWNED"}
                                                        </span>
                                                    </div>
                                                </div>

                                                <h4>{theme.name}</h4>
                                                <div className="inventory-theme-swatches" aria-hidden="true">
                                                    <span style={{ backgroundColor: theme.previewColors.bgPage }} />
                                                    <span style={{ backgroundColor: theme.previewColors.bgSurface }} />
                                                    <span style={{ backgroundColor: theme.previewColors.primary }} />
                                                    <span style={{ backgroundColor: theme.previewColors.secondary }} />
                                                    <span style={{ backgroundColor: theme.previewColors.text }} />
                                                </div>
                                                <p>{theme.tagline || theme.description}</p>

                                                {perks.length > 0 && (
                                                    <div className="inventory-theme-perks">
                                                        {perks.map((perk) => (
                                                            <span key={perk.id} className="inventory-perk-pill">
                                                                {perk.id === "ambient" ? <Sparkles size={11} /> : perk.id === "loading" ? <Film size={11} /> : perk.id === "pilly" ? <Crown size={11} /> : <Music size={11} />}
                                                                <span>{perk.label}</span>
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}

                                                <div className="inventory-theme-actions">
                                                    <button
                                                        type="button"
                                                        className={`inventory-preview-btn${isPreviewing ? " is-previewing" : ""}`}
                                                        aria-pressed={isPreviewing}
                                                        onClick={() => {
                                                            playNavTapSound();
                                                            setPreviewThemeId((current) => (current === theme.id ? null : theme.id));
                                                        }}
                                                    >
                                                        <Eye size={14} />
                                                        <span>{isPreviewing ? "Previewing" : "Preview"}</span>
                                                    </button>

                                                    {theme.isEquipped ? (
                                                        !theme.isDefault ? (
                                                            <button
                                                                type="button"
                                                                className="duo-button duo-button-secondary"
                                                                disabled={isBusy}
                                                                onClick={() => handleEquipTheme("default")}
                                                            >
                                                                {isActingThis ? <Loader2 size={14} className="spin-icon" /> : "UNEQUIP"}
                                                            </button>
                                                        ) : (
                                                            <button type="button" className="duo-button duo-button-secondary" disabled>
                                                                <Check size={14} />
                                                                <span>EQUIPPED</span>
                                                            </button>
                                                        )
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            className="duo-button duo-button-primary"
                                                            disabled={isBusy}
                                                            onClick={() => handleEquipTheme(theme.id)}
                                                        >
                                                            {isActingThis ? <Loader2 size={14} className="spin-icon" /> : "EQUIP"}
                                                        </button>
                                                    )}
                                                </div>
                                            </article>
                                        );
                                    })}
                                </HorizontalShelf>
                            ))}
                        </div>
                    </section>
                )}

                {/* 4. Avatars */}
                {(activeCategory === "all" || activeCategory === "avatars") && (
                    <section className="inventory-section" aria-label="Avatars">
                        <HorizontalShelf
                            title="Profile Avatars"
                            headingAs="h2"
                            countLabel={`${ownedAvatars.length} owned`}
                            cardSize="cosmetic"
                            testId="inventory-avatars-shelf"
                        >
                            {ownedAvatars.map((item) => {
                                const acting = actionKey === `avatar:${item.id}`;
                                const canRevert = item.id !== "default_male";
                                const mode = item.isEquipped ? "unequip" : "equip";
                                return (
                                    <article
                                        key={item.id}
                                        className={`inventory-item-card ${justEquippedKey === `avatar:${item.id}` ? "is-just-equipped" : ""} ${item.isEquipped ? "is-equipped" : ""}`}
                                    >
                                        <span className={`inventory-status-badge ${item.isEquipped ? "is-equipped" : ""}`}>
                                            {item.isEquipped ? "EQUIPPED" : "OWNED"}
                                        </span>
                                        <span className={`inventory-rarity-tag rarity-${item.rarity || "common"}`}>{item.rarity || "common"}</span>
                                        <UserAvatar avatarId={item.id} displayName={item.name} size={68} />
                                        <h3>{item.name}</h3>
                                        <p>{item.isDefault ? "Default learner avatar." : "Unlocked avatar portrait."}</p>
                                        <button
                                            type="button"
                                            className={`duo-button ${item.isEquipped ? "duo-button-secondary" : "duo-button-primary"}`}
                                            disabled={isBusy || (item.isEquipped && !canRevert)}
                                            onClick={() => handleCosmeticToggle("avatar", item, mode)}
                                        >
                                            {acting ? <><Loader2 size={14} className="spin-icon" /><span>Saving…</span></> : item.isEquipped ? (canRevert ? "UNEQUIP" : <><Check size={14} /><span>EQUIPPED</span></>) : "EQUIP"}
                                        </button>
                                    </article>
                                );
                            })}
                        </HorizontalShelf>
                    </section>
                )}

                {/* 5. Titles, Emblems & Unlocked Badges */}
                {(activeCategory === "all" || activeCategory === "badges") && (
                    <section className="inventory-section" aria-label="Titles and Badges">
                        <div className="inventory-section-header">
                            <h2 className="inventory-section-title">Titles &amp; Badges</h2>
                            <span className="inventory-section-count">
                                {ownedEmblems.length} emblems · {unlockedBadges.length} / {badgeSummary.totalCount} badges
                            </span>
                        </div>

                        <div className="inventory-title-banner">
                            <div>
                                <span className="inventory-title-eyebrow">ACTIVE LEARNER RANK TITLE</span>
                                <h3>Lv. {leveling.level} · {leveling.title}</h3>
                                <p>{leveling.xpIntoLevel} / {leveling.xpRequiredForNext} XP toward Lv. {leveling.level + 1}</p>
                            </div>
                            <Link to="/settings#badges" state={{ openSection: "badges" }} className="duo-button duo-button-secondary">
                                <span>View All Badges</span>
                                <ArrowRight size={15} />
                            </Link>
                        </div>

                        {ownedEmblems.length > 0 ? (
                            <HorizontalShelf
                                title="Profile Emblems"
                                countLabel={`${ownedEmblems.length} owned`}
                                cardSize="cosmetic"
                                testId="inventory-emblems-shelf"
                            >
                                {ownedEmblems.map((item) => {
                                    const acting = actionKey === `emblem:${item.id}`;
                                    const mode = item.isEquipped ? "unequip" : "equip";
                                    return (
                                        <article
                                            key={item.id}
                                            className={`inventory-item-card ${justEquippedKey === `emblem:${item.id}` ? "is-just-equipped" : ""} ${item.isEquipped ? "is-equipped" : ""}`}
                                        >
                                            <span className={`inventory-status-badge ${item.isEquipped ? "is-equipped" : ""}`}>
                                                {item.isEquipped ? "EQUIPPED" : "OWNED"}
                                            </span>
                                            <span className={`inventory-rarity-tag rarity-${item.rarity || "common"}`}>{item.rarity || "common"}</span>
                                            <UserAvatar avatarId={user?.equipped_avatar} emblemId={item.id} displayName={item.name} size={64} />
                                            <h4>{item.name}</h4>
                                            <p>Profile Emblem displayed beside your avatar.</p>
                                            <button
                                                type="button"
                                                className={`duo-button ${item.isEquipped ? "duo-button-secondary" : "duo-button-primary"}`}
                                                disabled={isBusy}
                                                onClick={() => handleCosmeticToggle("emblem", item, mode)}
                                            >
                                                {acting ? <><Loader2 size={14} className="spin-icon" /><span>Saving…</span></> : item.isEquipped ? "UNEQUIP" : "EQUIP"}
                                            </button>
                                        </article>
                                    );
                                })}
                            </HorizontalShelf>
                        ) : (
                            <p className="inventory-empty-note">
                                No profile emblems unlocked yet. Complete Stage 1 and earn Diamonds to unlock emblems in the Shop.
                            </p>
                        )}

                        {unlockedBadges.length > 0 && (
                            <HorizontalShelf
                                title="Unlocked Badges"
                                countLabel={`${unlockedBadges.length} earned · ${badgeShowcase.showcasedBadges.length}/${badgeShowcase.maxSlots} showcased`}
                                cardSize="wide"
                                testId="inventory-badges-shelf"
                            >
                                {unlockedBadges.map((badge) => {
                                    const isShowcased = badgeShowcase.effectiveIds.includes(badge.id);
                                    const isAtLimit = !isShowcased && badgeShowcase.effectiveIds.length >= badgeShowcase.maxSlots;
                                    const acting = actionKey === `badge:${badge.id}`;
                                    return (
                                        <article key={badge.id} className={`inventory-badge-card ${isShowcased ? "is-showcased" : ""}`}>
                                            <AnimatedMedallion name="global-achievements" size={38} />
                                            <div className="inventory-badge-body">
                                                <span className="inventory-badge-tier">{badge.tier.toUpperCase()}</span>
                                                <h4>{badge.title}</h4>
                                                <p>{badge.description}</p>
                                                <button
                                                    type="button"
                                                    className={`inventory-badge-pin-btn ${isShowcased ? "is-pinned" : ""}`}
                                                    aria-pressed={isShowcased}
                                                    disabled={isBusy || isAtLimit}
                                                    onClick={async () => {
                                                        playNavTapSound();
                                                        setActionKey(`badge:${badge.id}`);
                                                        try {
                                                            const res = await togglePinnedBadge(badge.id);
                                                            if (res.user) setUser(res.user);
                                                            setToast({
                                                                type: res.ok ? "success" : "error",
                                                                message: res.ok
                                                                    ? (res.pinned ? `Pinned "${badge.title}" to your profile header.` : `Removed "${badge.title}" from your profile header.`)
                                                                    : (res.error || "Could not update badge showcase.")
                                                            });
                                                        } catch (err) {
                                                            setToast({ type: "error", message: err?.message || "Could not update badge showcase." });
                                                        } finally {
                                                            setActionKey(null);
                                                        }
                                                    }}
                                                >
                                                    <Pin size={12} aria-hidden="true" />
                                                    <span>
                                                        {acting
                                                            ? "Saving..."
                                                            : isShowcased
                                                                ? "Showcased on Profile"
                                                                : isAtLimit
                                                                    ? "Max 3 Showcased"
                                                                    : "Pin to Profile"}
                                                    </span>
                                                </button>
                                            </div>
                                        </article>
                                    );
                                })}
                            </HorizontalShelf>
                        )}
                    </section>
                )}
            </div>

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

                        {activePreviewTheme.isEquipped ? (
                            <span className="shop-theme-preview-equipped-pill">
                                <Check size={14} />
                                <span>Equipped</span>
                            </span>
                        ) : (
                            <button
                                type="button"
                                className="duo-button duo-button-primary shop-theme-preview-cta"
                                disabled={isBusy}
                                onClick={() => handleEquipTheme(activePreviewTheme.id)}
                            >
                                <Check size={14} />
                                <span>Equip Theme</span>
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

export default Inventory;
