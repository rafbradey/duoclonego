import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router";
import { useAuth } from "../../context/AuthContext.jsx";
import { getCurrentUser } from "../../services/userService.js";
import { getAllQuests } from "../../services/questService.js";
import { getShowcasedBadges, getUserBadges } from "../../services/badgeService.js";
import { useLocalToday } from "../../hooks/useLocalToday.js";
import { playNavTapSound } from "../../utils/uiSfx.js";
import StreakCalendarCard from "./StreakCalendarCard.jsx";
import TestUiSwitcherPill from "./TestUiSwitcherPill.jsx";
import "../../styles/testUI.css";

/**
 * Native LASA-Quest /testUI Layout Wrapper.
 * - For /testUI/practice & /testUI/quests: renders INSIDE the real AppLayout
 *   (inheriting the exact Sidebar, floating Top HUD, Mobile Top Bar, Mobile Bottom Nav,
 *   and active equipped Site Theme — zero jump from /learn!).
 * - For /testUI/streak & /testUI/review-interstitial: renders full-screen while still
 *   respecting the user's active equipped Site Theme.
 */
export default function TestUiDuoLayout({ immersive = false }) {
    const location = useLocation();
    const today = useLocalToday();
    const { user: authUser } = useAuth();
    const [snapshot, setSnapshot] = useState(null);
    const liveUser = snapshot && snapshot.ownerId === authUser?.id ? snapshot.user : authUser;

    useEffect(() => {
        let mounted = true;
        getCurrentUser()
            .then((u) => { if (mounted && u) setSnapshot({ ownerId: authUser?.id, user: u }); })
            .catch(() => {});
        const onUpdate = (e) => {
            if (mounted && e.detail?.user) setSnapshot({ ownerId: authUser?.id, user: e.detail.user });
        };
        window.addEventListener("duoclongo:user-updated", onUpdate);
        return () => {
            mounted = false;
            window.removeEventListener("duoclongo:user-updated", onUpdate);
        };
    }, [authUser?.id]);

    const isQuestsView = location.pathname.startsWith("/testUI/quests") || location.pathname.startsWith("/testUI/achievements");
    const questTiers = getAllQuests(liveUser, today);
    const dailyQuests = (questTiers?.daily || []).slice(0, 2);
    const badgeData = getUserBadges(liveUser);
    const showcase = getShowcasedBadges(liveUser, badgeData);
    const streakCount = liveUser?.streak ?? 0;

    if (immersive) {
        return (
            <div className="lasa-testui-immersive-root">
                <Outlet context={{ user: liveUser }} />
                <TestUiSwitcherPill />
            </div>
        );
    }

    return (
        <div className="lasa-testui-page-shell" data-testui-route={location.pathname}>
            <div className="lasa-testui-grid">
                <div className="lasa-testui-main-col">
                    <Outlet context={{ user: liveUser }} />
                </div>

                {/* Desktop Companion Rail (Non-redundant, seamlessly shared across Practice & Quests) */}
                <aside className="lasa-testui-rail" aria-label={isQuestsView ? "Streak and Badge Progress" : "Streak and Daily Quests"}>
                    <section className="lasa-rail-card" aria-label="Weekly Streak Calendar">
                        <div className="lasa-rail-card-head">
                            <h2>Streak Calendar</h2>
                            <Link to="/testUI/streak" className="lasa-rail-link" onClick={() => playNavTapSound()}>
                                Ignite Demo
                            </Link>
                        </div>
                        <StreakCalendarCard
                            user={liveUser}
                            daysCount={5}
                            todayLit={streakCount > 0}
                            compact
                            caption={streakCount > 0
                                ? `${streakCount}-day streak active. Practice daily to keep it lit.`
                                : "Finish a quick review today to light your streak."}
                        />
                    </section>

                    {isQuestsView ? (
                        <>
                            <section className="lasa-rail-card" aria-label="LASA Mastery Badges Summary">
                                <div className="lasa-rail-card-head">
                                    <h2>Mastery Badges</h2>
                                    <Link to="/settings#profile" className="lasa-rail-link" onClick={() => playNavTapSound()}>
                                        Showcase
                                    </Link>
                                </div>
                                <div className="lasa-rail-badge-summary">
                                    <div className="lasa-rail-quest-meta">
                                        <strong>Unlocked</strong>
                                        <span>{badgeData.unlockedCount} / {badgeData.totalCount}</span>
                                    </div>
                                    <div
                                        className="lasa-flat-progress"
                                        role="progressbar"
                                        aria-label="Unlocked badges progress"
                                        aria-valuenow={badgeData.unlockedCount}
                                        aria-valuemin={0}
                                        aria-valuemax={badgeData.totalCount}
                                    >
                                        <span style={{ width: `${badgeData.totalCount > 0 ? Math.round((badgeData.unlockedCount / badgeData.totalCount) * 100) : 0}%` }} />
                                    </div>
                                    <p className="lasa-rail-note">
                                        {showcase.effectiveIds.length > 0
                                            ? `${showcase.effectiveIds.length} of ${showcase.maxSlots} badges pinned to your profile.`
                                            : "Unlock milestones to pin up to 3 badges on your profile."}
                                    </p>
                                </div>
                            </section>

                            <section className="lasa-rail-card" aria-label="Quick Practice Jump">
                                <div className="lasa-rail-card-head">
                                    <h2>Need a Quick Drill?</h2>
                                    <Link to="/testUI/practice" className="lasa-rail-link" onClick={() => playNavTapSound()}>
                                        Practice
                                    </Link>
                                </div>
                                <p className="lasa-rail-note">
                                    Run a 1-minute Daily Review or Smart Repair drill to complete today&apos;s Practice quest.
                                </p>
                            </section>
                        </>
                    ) : (
                        <>
                            <section className="lasa-rail-card" aria-label="Daily Quests">
                                <div className="lasa-rail-card-head">
                                    <h2>Daily Quests</h2>
                                    <Link to="/testUI/quests" className="lasa-rail-link" onClick={() => playNavTapSound()}>
                                        View All
                                    </Link>
                                </div>
                                <div className="lasa-rail-quests">
                                    {dailyQuests.map((q) => {
                                        const pct = q.target > 0 ? Math.min(100, Math.round((q.current / q.target) * 100)) : 0;
                                        return (
                                            <div key={q.id} className="lasa-rail-quest-item">
                                                <div className="lasa-rail-quest-meta">
                                                    <strong>{q.title}</strong>
                                                    <span>{q.current}/{q.target}</span>
                                                </div>
                                                <div className="lasa-flat-progress" role="progressbar" aria-valuenow={q.current} aria-valuemin={0} aria-valuemax={q.target}>
                                                    <span style={{ width: `${pct}%` }} />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </section>

                            <section className="lasa-rail-card lasa-rail-peek-card" aria-label="Review Transition Preview">
                                <div className="lasa-rail-card-head">
                                    <h2>Review Transition</h2>
                                    <Link to="/testUI/review-interstitial" className="lasa-rail-link" onClick={() => playNavTapSound()}>
                                        Preview
                                    </Link>
                                </div>
                                <p className="lasa-rail-note">
                                    Inspect the calm Pilly mistake-review interstitial before replaying missed pairs.
                                </p>
                            </section>
                        </>
                    )}
                </aside>
            </div>

            <TestUiSwitcherPill />
        </div>
    );
}
