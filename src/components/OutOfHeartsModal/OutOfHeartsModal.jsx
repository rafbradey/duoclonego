import AppIcon from "../icons/AppIcon.jsx";
import { useCallback } from "react";
import { playNavTapSound } from "../../utils/uiSfx.js";
import { Link } from "react-router";
import { ArrowLeft } from "lucide-react";
import { isShopUnlocked, SHOP_LOCK_TOOLTIP } from "../../services/userService.js";
import "./OutOfHeartsModal.css";

function OutOfHeartsModal({ isOpen = true, onClose: closeModal, levelTitle = "", user = null }) {
    const onClose = useCallback(() => { playNavTapSound(); closeModal?.(); }, [closeModal]);
    if (!isOpen) return null;
    const shopUnlocked = !user || isShopUnlocked(user);

    return (
        <div className="out-of-hearts-overlay" role="dialog" aria-modal="true" aria-labelledby="out-of-hearts-title">
            <div className="out-of-hearts-card duo-card">
                <div className="out-of-hearts-badge-wrap">
                    <AppIcon name="heart" tone="danger" className="out-of-hearts-icon" />
                    <span className="out-of-hearts-zero-pill">0</span>
                </div>

                <div className="remediation-badge-pill">
                    <AppIcon name="xp" size={12} />
                    <span>OUT OF HEARTS</span>
                </div>

                <h2 id="out-of-hearts-title" className="out-of-hearts-title heading-md">
                    {levelTitle ? `Unlock ${levelTitle}` : "Stamina Depleted (0/5 Hearts)"}
                </h2>

                <p className="out-of-hearts-desc body-text-muted">
                    You need at least <strong>1 heart</strong> to start a new map stage. Finish a quick Practice Hub drill to restore a heart for free!
                </p>

                <div className="out-of-hearts-actions">
                    <Link to="/practice?mode=mistakes" className="duo-button duo-button-primary out-of-hearts-btn">
                        <AppIcon name="xp" size={18} />
                        <span>REMEDIATE IN PRACTICE HUB (<span className="quest-reward-chip">+1 <AppIcon name="heart" size={14} tone="danger" /></span>, <span className="quest-reward-chip">+10 <AppIcon name="diamond" size={14} /></span>)</span>
                    </Link>

                    {shopUnlocked ? (
                        <Link to="/shop" className="duo-button duo-button-secondary out-of-hearts-btn">
                            <AppIcon name="shop" size={18} />
                            <span>REFILL IN SHOP (<span className="quest-reward-chip">350 <AppIcon name="diamond" size={14} /></span>)</span>
                        </Link>
                    ) : (
                        <button type="button" disabled aria-disabled="true" title={SHOP_LOCK_TOOLTIP} className="duo-button duo-button-secondary out-of-hearts-btn">
                            <AppIcon name="lock" size={16} />
                            <span>SHOP LOCKED (STAGE 1 + 1ST DIAMOND)</span>
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={onClose}
                        className="out-of-hearts-dismiss-btn"
                    >
                        <ArrowLeft size={16} />
                        <span>Replay Completed Stages (Free)</span>
                    </button>
                </div>
            </div>
        </div>
    );
}

export default OutOfHeartsModal;
