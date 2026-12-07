import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, X } from "lucide-react";
import AppIcon from "../icons/AppIcon.jsx";
import { getPillyAsset } from "../../config/pillyAssets.js";
import { playNavTapSound } from "../../utils/uiSfx.js";
import "./FirstDiamondShopNudge.css";

export const FIRST_DIAMOND_GUIDE_KEY = "lasa_seen_first_diamond_shop_guide";

// eslint-disable-next-line react-refresh/only-export-components
export function hasSeenFirstDiamondShopGuide() {
    try {
        return typeof window !== "undefined" && window.localStorage?.getItem(FIRST_DIAMOND_GUIDE_KEY) === "true";
    } catch {
        return false;
    }
}

// eslint-disable-next-line react-refresh/only-export-components
export function markFirstDiamondShopGuideSeen() {
    try {
        if (typeof window !== "undefined") {
            window.localStorage?.setItem(FIRST_DIAMOND_GUIDE_KEY, "true");
        }
    } catch { /* ignore */ }
}

export default function FirstDiamondShopNudge({ isOpen, onGoToShop, onDismiss }) {
    const [layout, setLayout] = useState(null);

    useEffect(() => {
        if (!isOpen || typeof window === "undefined") return;
        const measure = () => {
            const isMobile = window.innerWidth <= 768;
            const selector = isMobile
                ? '[data-onboarding-target="mobile-shop-nav-link"]'
                : '[data-onboarding-target="shop-nav-link"]';
            const el = document.querySelector(selector);
            const rect = el?.getBoundingClientRect();
            const hasTarget = Boolean(rect && rect.width > 0 && rect.height > 0);
            const margin = 16;
            const cardWidth = Math.min(340, window.innerWidth - margin * 2);

            const left = hasTarget
                ? (isMobile
                    ? Math.max(margin, Math.min(rect.left + rect.width / 2 - cardWidth / 2, window.innerWidth - cardWidth - margin))
                    : Math.min(window.innerWidth - cardWidth - margin, rect.right + 14))
                : Math.max(margin, window.innerWidth - cardWidth - margin);
            const top = hasTarget
                ? (isMobile
                    ? Math.max(margin, rect.top - 184)
                    : Math.max(margin, Math.min(rect.top - 16, window.innerHeight - 172)))
                : (isMobile ? Math.max(margin, window.innerHeight - 240) : 76);

            setLayout({
                targetRect: hasTarget ? {
                    left: Math.max(4, rect.left - 5),
                    top: Math.max(4, rect.top - 5),
                    width: rect.width + 10,
                    height: rect.height + 10
                } : null,
                card: { left, top, width: cardWidth }
            });
        };
        measure();
        window.addEventListener("resize", measure);
        window.addEventListener("scroll", measure, true);
        const onKey = (event) => {
            if (event.key === "Escape" && !event.defaultPrevented) {
                playNavTapSound();
                onDismiss?.();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => {
            window.removeEventListener("resize", measure);
            window.removeEventListener("scroll", measure, true);
            window.removeEventListener("keydown", onKey);
        };
    }, [isOpen, onDismiss]);

    if (!isOpen) return null;

    const cardLeft = layout?.card?.left ?? 16;
    const cardTop = layout?.card?.top ?? 76;
    const cardWidth = layout?.card?.width ?? 320;

    const content = (
        <div className="first-diamond-nudge-layer" data-first-diamond-nudge>
            {layout?.targetRect && (
                <div
                    className="first-diamond-shop-ring"
                    style={{
                        left: layout.targetRect.left,
                        top: layout.targetRect.top,
                        width: layout.targetRect.width,
                        height: layout.targetRect.height
                    }}
                    aria-hidden="true"
                />
            )}
            <aside
                className="first-diamond-nudge-card"
                role="region"
                aria-label="Shop guidance"
                style={{ left: cardLeft, top: cardTop, width: cardWidth }}
            >
                <button
                    type="button"
                    className="first-diamond-nudge-close"
                    aria-label="Got it"
                    onClick={() => { playNavTapSound(); onDismiss?.(); }}
                >
                    <X size={15} />
                </button>
                <div className="first-diamond-nudge-head">
                    <img src={getPillyAsset("excited")} alt="" aria-hidden="true" className="first-diamond-nudge-pilly" />
                    <div>
                        <span className="first-diamond-nudge-eyebrow">
                            <AppIcon name="shop" size={12} /> SHOP UNLOCKED
                        </span>
                        <p className="first-diamond-nudge-copy">
                            Stage 1 complete and your first Diamonds are in! Visit the Shop to unlock Pilly outfits, avatar frames, and themes.
                        </p>
                    </div>
                </div>
                <div className="first-diamond-nudge-actions">
                    <button
                        type="button"
                        className="first-diamond-nudge-dismiss"
                        onClick={() => { playNavTapSound(); onDismiss?.(); }}
                    >
                        Got it
                    </button>
                    <button
                        type="button"
                        className="first-diamond-nudge-cta"
                        onClick={() => { playNavTapSound(); onGoToShop?.(); }}
                    >
                        <span>Go to Shop</span>
                        <ArrowRight size={14} />
                    </button>
                </div>
            </aside>
        </div>
    );

    return typeof document !== "undefined" ? createPortal(content, document.body) : content;
}
