import AppIcon from "../../components/icons/AppIcon.jsx";
import { playNavTapSound, playPurchaseSound, playEquipWhooshSound } from "../../utils/uiSfx.js";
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
import { useEffect, useState, useRef } from "react";
import { Link } from "react-router";
import { X, Loader2, ArrowRight, Eye, Check } from "lucide-react";
import { getCurrentUser, equipTheme, equipAvatar, equipEmblem, equipPillyCostume, equipProfileBorder } from "../../services/userService.js";
import { getShopCatalog, purchaseShopItem, getThemeShopCatalog, purchaseTheme, getAvatarShopCatalog, getEmblemShopCatalog, purchaseAvatar, purchaseEmblem, getPillyCostumeShopCatalog, getProfileBorderShopCatalog, purchasePillyCostume, purchaseProfileBorder } from "../../services/shopService.js";
import "./Shop.css";

function Shop() {
    const [justPurchasedKey, pulsePurchase] = useTransientFeedback(800);
    const [justEquippedKey, pulseEquip] = useTransientFeedback(700);
    const lastActionRectRef = useRef(null);
    const feedbackClass = (key) => `${justPurchasedKey === key ? "is-just-purchased" : ""} ${justEquippedKey === key ? "is-just-equipped" : ""}`;
    const purchaseFeedback = (key, rect) => { playPurchaseSound(); launchMiniConfetti(rect, { count: 24, colors: ["#ffd166", "#58ccff", "#2dab69"] }); pulsePurchase(key); };
    const equipFeedback = (key) => { playEquipWhooshSound(); pulseEquip(key); };
    const guideModalOpen = useGuideModalOpen();
    const [user, setUser] = useState(null);
    const [purchasingId, setPurchasingId] = useState(null);
    const [actionThemeId, setActionThemeId] = useState(null);
    const [themeRarityFilter, setThemeRarityFilter] = useState("all");
    const [toast, setToast] = useState(null);
    const [cosmeticAction, setCosmeticAction] = useState(null);

    useEffect(() => {
        let isMounted = true;

        async function loadUser() {
            try {
                const currentUser = await getCurrentUser();
                if (isMounted) {
                    setUser(currentUser);
                }
            } catch (err) {
                console.error("Failed to load user for Shop:", err);
            }
        }

        loadUser();

        const handleUserUpdate = (e) => {
            if (e.detail?.user) {
                setUser(e.detail.user);
            }
        };

        window.addEventListener("duoclongo:user-updated", handleUserUpdate);

        return () => {
            isMounted = false;
            window.removeEventListener("duoclongo:user-updated", handleUserUpdate);
        };
    }, []);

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

    const handleEquipTheme = async (themeId) => {
        if (actionThemeId || purchasingId || cosmeticAction) return;

        setActionThemeId(themeId);
        setToast(null);

        try {
            await equipTheme(themeId);
            equipFeedback(`theme:${themeId}`);
            const themeName = themeId === "default"
                ? "Classic LASA-Quest"
                : (themesCatalog.find((t) => t.id === themeId)?.name || "Theme");

            setToast({
                type: "success",
                message: themeId === "default"
                    ? "Reset to Classic LASA-Quest theme."
                    : `Equipped "${themeName}" theme!`
            });
        } catch (err) {
            setToast({
                type: "error",
                message: err.message || "Failed to equip theme."
            });
        } finally {
            setActionThemeId(null);
        }
    };

    const handlePurchaseTheme = async (theme) => {
        const rect = lastActionRectRef.current;
        if (actionThemeId || purchasingId || cosmeticAction) return;

        setActionThemeId(theme.id);
        setToast(null);

        try {
            const result = await purchaseTheme(theme.id);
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

    const handleCosmeticAction = async (category, item, action) => {
        const rect = lastActionRectRef.current;
        if (purchasingId || actionThemeId || cosmeticAction) return;
        setCosmeticAction(`${category}:${item.id}`);
        setToast(null);
        try {
            let result;
            if (action === "buy") result = await ({ avatar: purchaseAvatar, emblem: purchaseEmblem, pilly_costume: purchasePillyCostume, border: purchaseProfileBorder }[category])(item.id);
            else result = await ({ avatar: equipAvatar, emblem: equipEmblem, pilly_costume: equipPillyCostume, border: equipProfileBorder }[category])(action === "unequip" ? category === "avatar" ? "default_male" : null : item.id);
            if (result.success !== false) { if (action === "buy") purchaseFeedback(`${category}:${item.id}`, rect); else equipFeedback(`${category}:${item.id}`); }
            setToast({ type: "success", message: result.message || (action === "unequip" ? "Customization removed." : `Equipped ${item.name}!`) });
        } catch (error) {
            setToast({ type: "error", message: error.message || "Could not update your customization." });
        } finally {
            setCosmeticAction(null);
        }
    };

    const catalog = getShopCatalog(user);
    const themesCatalog = getThemeShopCatalog(user);
    const gemBalance = user?.diamonds ?? 0;

    const filteredThemes = themeRarityFilter === "all"
        ? themesCatalog
        : themesCatalog.filter(
            (t) => t.rarity.id === themeRarityFilter || (t.id === "default" && themeRarityFilter === "common")
        );

    const rarityFilters = [
        { id: "all", label: "All Themes", count: themesCatalog.length },
        { id: "common", label: "Common", count: themesCatalog.filter((t) => t.rarity.id === "common" || t.id === "default").length },
        { id: "rare", label: "Rare", count: themesCatalog.filter((t) => t.rarity.id === "rare").length },
        { id: "epic", label: "Epic", count: themesCatalog.filter((t) => t.rarity.id === "epic").length },
        { id: "legendary", label: "Legendary", count: themesCatalog.filter((t) => t.rarity.id === "legendary").length }
    ];

    return (
        <div className="shop-container" onClickCapture={(event) => { const button = event.target.closest("button"); if (button) lastActionRectRef.current = button.getBoundingClientRect(); }}>
            {shouldShowGuide({ user, guideId: "shop", modalOpen: guideModalOpen }) && <ContextualGuide key={user.id} guideId="shop" steps={CONTEXTUAL_GUIDES.shop} />}
            {/* Header with Title and Gem Balance */}
            <HubHero zoneKey="storage" eyebrow="APOTHECARY SUPPLY" title="Pharmacy Item Shop" subtitle="Spend Diamonds on Heart Refills, Streak Freezes, Pilly outfits, themes, and frames." iconName="shop" pillyExpression="neutral" accentColor="#2dab69">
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
                </div>
            </HubHero>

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
            <section data-guide-target="shop-powerups" className="shop-section">
                <h2 className="shop-section-title">Power-Ups & Boosts</h2>

                <div className="shop-items-list">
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
                </div>
            </section>

            {/* SECTION 2: Customizations → Site Themes */}
            <section data-guide-target="shop-customizations" className="shop-section shop-themes-section">
                <div className="shop-section-header-row">
                    <div className="shop-section-header-left">
                        <div className="shop-section-title-wrap">
                            <AppIcon name="theme-palette" size={22} className="shop-section-icon" />
                            <h2 className="shop-section-title">Customizations • Site Themes</h2>
                        </div>
                        <p className="body-text-muted">
                            Give your pharmacy workspace a fresh color palette and vibe.
                        </p>
                    </div>

                    <Link to="/theme-preview" className="shop-themes-lab-link" title="Open Theme Preview Lab">
                        <AppIcon name="xp" size={15} />
                        <span>Theme Test Lab</span>
                        <ArrowRight size={14} />
                    </Link>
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

                {/* Themes Grid */}
                <div className="shop-themes-grid">
                    {filteredThemes.map((theme) => {
                        const isActingThis = actionThemeId === theme.id;
                        const isBusy = actionThemeId !== null || purchasingId !== null || cosmeticAction !== null;

                        return (
                            <div
                                key={theme.id}
                                className={`shop-theme-card ${feedbackClass(`theme:${theme.id}`)} ${theme.isEquipped ? "theme-card-active" : ""}`}
                            >
                                <div className="theme-card-header">
                                    <div className="theme-card-title-group">
                                        <h3 className="theme-card-name">{theme.name}</h3>
                                        <span className="theme-card-tagline">{theme.tagline}</span>
                                    </div>
                                    <div className="theme-card-badges">
                                        <span className={`theme-card-rarity ${theme.rarity.badgeClass}`}>
                                            {theme.rarity.label}
                                        </span>
                                        {theme.isEquipped && (
                                            <span className="theme-card-equipped-badge">
                                                <Check size={12} />
                                                <span>EQUIPPED</span>
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Palette preview chips */}
                                <div className="theme-card-swatches" title="Theme Color Palette Preview">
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
                                    <span className="theme-swatches-label">Palette Preview</span>
                                </div>

                                <p className="theme-card-desc">{theme.description}</p>

                                <div className="theme-card-footer">
                                    <div className="theme-card-cost-wrap">
                                        {theme.isDefault ? (
                                            <span className="theme-cost-free">Default</span>
                                        ) : theme.isOwned ? (
                                            <span className="theme-cost-owned">Owned</span>
                                        ) : (
                                            <div className="shop-gem-cost theme-gem-cost">
                                                <AppIcon name="diamond" size={15} className="shop-gem-cost-icon" aria-label="Gems" />
                                                <span>{theme.cost.toLocaleString()}</span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="theme-card-actions">
                                        <Link
                                            to={`/theme-preview?theme=${theme.id}`}
                                            className="shop-theme-preview-btn"
                                            title={`Preview ${theme.name} in Test Lab`}
                                        >
                                            <Eye size={14} />
                                            <span>Preview</span>
                                        </Link>

                                        {theme.isEquipped ? (
                                            !theme.isDefault ? (
                                                <button
                                                    type="button"
                                                    className="duo-button shop-theme-unequip-btn"
                                                    disabled={isBusy}
                                                    onClick={() => handleEquipTheme("default")}
                                                    title="Revert to Classic LASA-Quest"
                                                >
                                                    {isActingThis ? <Loader2 size={14} className="spin-icon" /> : "UNEQUIP"}
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    className="duo-button shop-theme-equipped-btn"
                                                    disabled
                                                >
                                                    <Check size={14} />
                                                    <span>ACTIVE</span>
                                                </button>
                                            )
                                        ) : theme.isOwned ? (
                                            <button
                                                type="button"
                                                className="duo-button duo-button-secondary shop-theme-equip-btn"
                                                disabled={isBusy}
                                                onClick={() => handleEquipTheme(theme.id)}
                                                title={`Equip ${theme.name}`}
                                            >
                                                {isActingThis ? <Loader2 size={14} className="spin-icon" /> : "EQUIP"}
                                            </button>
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
                                                            <AppIcon name="diamond" size={15} className="shop-gem-cost-icon" />
                                                            <span>{theme.cost}</span>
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
                </div>
                {[{ category: "pilly_costume", title: "Pilly Costumes", items: getPillyCostumeShopCatalog(user) }, { category: "border", title: "Animated Profile Borders", items: getProfileBorderShopCatalog(user) }].map(({ category, title, items }) => <section key={category} className="shop-wardrobe-section" aria-label={title}>
                    <h3>{title}</h3><div className="shop-cosmetics-grid">
                        {category === "pilly_costume" && <article className={`shop-cosmetic-card ${feedbackClass("pilly_costume:classic")} ${!user?.equipped_pilly_costume ? "equipped" : ""}`}><div className="shop-costume-stage"><img src={getClinicalPropAsset("shop_pedestal")} alt="" aria-hidden="true" className="shop-pedestal-img" /><img className="shop-costume-preview" src={getPillyCostumeAsset(null)} alt="Classic Pilly" /></div><h3>Classic Pilly (Expressions)</h3><p>Original expressive mentor portraits.</p><button type="button" className="duo-button duo-button-secondary" disabled={!user || Boolean(purchasingId || actionThemeId || cosmeticAction) || !user.equipped_pilly_costume} onClick={() => handleCosmeticAction(category, { id: "classic", name: "Classic Pilly" }, "unequip")}>{!user?.equipped_pilly_costume ? "Equipped" : "Equip"}</button></article>}
                        {items.map((item) => <article key={item.id} className={`shop-cosmetic-card ${feedbackClass(`${category}:${item.id}`)} ${item.isEquipped ? "equipped" : ""}`}>
                            {category === "pilly_costume" ? <div className="shop-costume-stage"><img src={getClinicalPropAsset("shop_pedestal")} alt="" aria-hidden="true" className="shop-pedestal-img" /><img className="shop-costume-preview" src={getPillyCostumeAsset(item.id)} alt={item.name} /></div> : <UserAvatar avatarId={user?.equipped_avatar} borderId={item.id} size={56} />}
                            <span className={`shop-cosmetic-rarity ${item.rarity}`}>{item.rarity}</span><h3>{item.name}</h3><p>{item.description}</p>
                            <span className="shop-level-gate">{item.milestoneOnly ? `Lv. ${item.minLevel} Milestone Exclusive` : item.minLevel > 1 ? `Requires Lv. ${item.minLevel}` : "Free default"}</span>
                            <span>{item.isOwned ? "Owned" : item.milestoneOnly ? "Earn through leveling" : <span className="quest-reward-chip">{item.cost}<AppIcon name="diamond" size={13} /></span>}</span>
                            <button type="button" className="duo-button duo-button-secondary" disabled={!user || Boolean(purchasingId || actionThemeId || cosmeticAction) || item.isEquipped || (!item.isOwned && !item.canBuy)} title={item.lockReason || item.name} onClick={() => handleCosmeticAction(category, item, item.isOwned ? "equip" : "buy")}>{cosmeticAction === `${category}:${item.id}` ? "Saving…" : item.isEquipped ? "Equipped" : item.isOwned ? "Equip" : item.lockReason || "Buy"}</button>
                        </article>)}
                    </div></section>)}
            </section>

            {[{ category: "avatar", title: "Profile Avatars", items: getAvatarShopCatalog(user) }, { category: "emblem", title: "Profile Emblems", items: getEmblemShopCatalog(user) }].map(({ category, title, items }) => (
                <section key={category} className="shop-section" aria-label={title}>
                    <h2 className="shop-section-title">Customizations • {title}</h2>
                    <div className="shop-cosmetics-grid">
                        {items.map((item) => {
                            const busy = Boolean(purchasingId || actionThemeId || cosmeticAction || !user);
                            const acting = cosmeticAction === `${category}:${item.id}`;
                            const action = item.isEquipped ? "unequip" : item.isOwned ? "equip" : "buy";
                            const canRevert = category === "emblem" || item.id !== "default_male";
                            return <article key={item.id} className={`shop-cosmetic-card ${feedbackClass(`${category}:${item.id}`)} ${item.isEquipped ? "equipped" : ""}`}>
                                <UserAvatar avatarId={category === "avatar" ? item.id : user?.equipped_avatar} emblemId={category === "emblem" ? item.id : null} displayName={item.name} size={70} />
                                <span className={`shop-cosmetic-rarity ${item.rarity}`}>{item.rarity}</span>
                                <h3>{item.name}</h3>
                                <span>{item.isDefault ? "Free default" : item.isOwned ? "Owned" : <span className="quest-reward-chip">{item.cost}<AppIcon name="diamond" size={13} /></span>}</span>
                                <button type="button" className="duo-button duo-button-secondary" disabled={busy || (action === "buy" && !item.canBuy) || (item.isEquipped && !canRevert)} onClick={() => handleCosmeticAction(category, item, action)} title={action === "buy" && !item.canBuy ? `Need ${item.missingGems} more diamonds` : item.name}>
                                    {acting ? <><Loader2 size={15} className="spin-icon" /> Saving…</> : item.isEquipped ? canRevert ? "Unequip" : "Equipped" : item.isOwned ? "Equip" : "Buy"}
                                </button>
                            </article>;
                        })}
                    </div>
                </section>
            ))}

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
        </div>
    );
}

export default Shop;