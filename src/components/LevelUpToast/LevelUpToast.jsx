import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Sparkles, X } from "lucide-react";
import { getCurrentUser } from "../../services/userService.js";
import { detectLevelUp } from "../../services/levelingService.js";
import "./LevelUpToast.css";

export default function LevelUpToast({ user = null }) {
    const previous = useRef(null);
    const [notice, setNotice] = useState(null);
    useEffect(() => {
        if (user) previous.current = { id: user.id, xp: user.xp || 0 };
    }, [user]);
    useEffect(() => {
        // This initializes only a ref, including across StrictMode’s setup/cleanup probe.
        getCurrentUser().then((profile) => { if (!previous.current && profile) previous.current = { id: profile.id, xp: profile.xp || 0 }; }).catch(() => {});
        const update = (event) => {
            const next = event.detail?.user;
            if (!next) { previous.current = null; setNotice(null); return; }
            if (previous.current?.id === next.id) {
                const result = detectLevelUp(previous.current.xp, next.xp);
                if (result.leveledUp) setNotice({ ...result, accountId: next.id });
                else if (next.xp < previous.current.xp) setNotice(null);
            } else setNotice(null);
            previous.current = { id: next.id, xp: next.xp || 0 };
        };
        window.addEventListener("duoclongo:user-updated", update);
        return () => window.removeEventListener("duoclongo:user-updated", update);
    }, []);
    useEffect(() => {
        if (!notice) return;
        const timer = setTimeout(() => setNotice(null), 6000);
        return () => clearTimeout(timer);
    }, [notice]);
    if (!notice || (user && notice.accountId !== user.id)) return null;
    return <aside className="level-up-toast" role="status" aria-live="polite"><Sparkles size={24} /><div><strong>LEVEL UP! Lv. {notice.newLevel}</strong><p>{notice.newTitle}</p>
        {notice.unlockedMilestones.length > 0 && <p>Unlocked: {notice.unlockedMilestones.map((item) => item.name).join(" · ")}</p>}
        <Link to="/shop" onClick={() => setNotice(null)}>View Wardrobe →</Link></div><button type="button" aria-label="Close level-up celebration" onClick={() => setNotice(null)}><X size={18} /></button></aside>;
}
