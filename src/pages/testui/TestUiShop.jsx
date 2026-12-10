import { useEffect, useState } from "react";
import Shop from "../Shop/Shop.jsx";
import { getCurrentUser } from "../../services/userService.js";
import { AnimatedIcon } from "../../components/testui/AnimatedIcons.jsx";

/**
 * 1:1 /testUI Apothecary Shop Sandbox.
 * Displays the bold animated Shop crest & crisp Midnight Galaxy surface system
 * while preserving 100% of live Shop purchases, rarity horizontal shelves, and live theme previews.
 */
export default function TestUiShop() {
    const [user, setUser] = useState(null);

    useEffect(() => {
        let mounted = true;
        getCurrentUser().then((u) => { if (mounted) setUser(u); }).catch(() => {});
        const onUpdate = (e) => { if (mounted && e.detail?.user) setUser(e.detail.user); };
        window.addEventListener("duoclongo:user-updated", onUpdate);
        return () => {
            mounted = false;
            window.removeEventListener("duoclongo:user-updated", onUpdate);
        };
    }, []);

    return (
        <div>
            <section className="testui-page-hero testui-stagger-item" style={{ "--stagger-i": 0 }}>
                <div className="testui-page-hero-left">
                    <AnimatedIcon name="shop" size={70} />
                    <div>
                        <span className="testui-page-eyebrow">APOTHECARY STOREFRONT · 1:1 LIVE DATA</span>
                        <h1 className="testui-page-title">LASA-Quest Shop</h1>
                        <p className="testui-page-subtitle">
                            Browse power-ups, rarity-grouped Site Themes, Pilly Outfits, and Avatar Frames with live preview.
                        </p>
                    </div>
                </div>
                <div className="testui-page-hero-stats">
                    <div className="testui-metric-tile">
                        <strong>{(user?.diamonds ?? 0).toLocaleString()}</strong>
                        <span>Diamonds</span>
                    </div>
                    <div className="testui-metric-tile">
                        <strong>{user?.hearts ?? 5}/5</strong>
                        <span>Hearts</span>
                    </div>
                </div>
            </section>

            <Shop />
        </div>
    );
}
