import ContextualGuide from "../../components/ContextualGuide/ContextualGuide.jsx";
import { CONTEXTUAL_GUIDES } from "../../data/pillyScripts.js";
import { shouldShowGuide } from "../../services/pillyService.js";
import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";
import { useState, useEffect } from "react";
import { Link } from "react-router";
import {
    Dumbbell,
    RotateCcw,
    Sparkles,
    ShieldCheck,
    Award,
    BookOpen,
    ArrowRight,
    Calendar,
    Search,
    X,
    Volume2
} from "lucide-react";
import Mascot from "../../components/Mascot/Mascot.jsx";
import LasaPairCard from "../../components/LasaPairCard/LasaPairCard.jsx";
import { getCurrentUser, getDueSrsPairs, getMasteredPairsCount } from "../../services/userService.js";
import { getAllLasaEntries, getLevels, filterLasaEntries } from "../../services/drugService.js";
import energyIcon from "../../assets/ui/icon-energy.png";
import "./Practice.css";

function Practice() {
    const guideModalOpen = useGuideModalOpen();
    const [user, setUser] = useState(null);
    const [lasaPairs, setLasaPairs] = useState([]);
    const [selectedLevel, setSelectedLevel] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [levels, setLevels] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;
        async function loadHubData() {
            setLoading(true);
            try {
                const [userData, entries, levelData] = await Promise.all([
                    getCurrentUser(),
                    getAllLasaEntries(),
                    getLevels()
                ]);
                if (isMounted) {
                    setUser(userData);
                    setLasaPairs(entries || []);
                    setLevels(levelData || []);
                    setLoading(false);
                }
            } catch (err) {
                console.error("Failed to load practice hub data:", err);
                if (isMounted) setLoading(false);
            }
        }
        const handleUpdate = (event) => { if (isMounted) setUser(event.detail?.user || null); };
        window.addEventListener("duoclongo:user-updated", handleUpdate);
        loadHubData();
        return () => { isMounted = false; window.removeEventListener("duoclongo:user-updated", handleUpdate); };
    }, []);

    const duePairs = getDueSrsPairs(user);
    const dueLasaIds = new Set(duePairs.map((p) => p.lasaId));
    const dueCount = duePairs.length;
    const masteredCount = getMasteredPairsCount(user);
    const mistakesCount = user?.mistakes_queue?.length || 0;
    const practiceCompletedCount = user?.practice_sessions_completed || 0;

    const filteredPairs = filterLasaEntries(lasaPairs, searchQuery, selectedLevel);

    if (loading) {
        return (
            <div className="practice-hub-container">
                <div className="body-text-muted" style={{ padding: "3rem 0", textAlign: "center" }}>
                    Loading Practice Hub...
                </div>
            </div>
        );
    }

    return (
        <div className="practice-hub-container">
            {shouldShowGuide({ user, guideId: "practice_hub", modalOpen: guideModalOpen, loading }) && <ContextualGuide key={user.id} guideId="practice_hub" steps={CONTEXTUAL_GUIDES.practice_hub} />}
            {/* Header Section */}
            <header className="practice-header">
                <div className="practice-title-group">
                    <div className="practice-badge-title">
                        <Dumbbell size={28} className="practice-badge-icon" />
                        <h1 className="heading-lg">Practice Hub</h1>
                    </div>
                    <p className="body-text-muted">
                        Strengthen clinical recognition of high-risk Look-Alike, Sound-Alike medications through active retrieval practice and spaced repetition without losing hearts.
                    </p>
                </div>

                <div className="practice-header-mascot">
                    <Mascot mascotType="normal" size={190} animationType="bounce" />
                </div>
            </header>

            {/* Stamina Recovery Banner when hearts === 0 */}
            {(user?.hearts ?? 5) === 0 && (
                <section className="practice-remediation-alert-banner" aria-label="Stamina Recovery Notice">
                    <div className="remediation-alert-icon-box">
                        <RotateCcw size={26} />
                    </div>
                    <div className="remediation-alert-content">
                        <h3 className="remediation-alert-title">Stamina Depleted (0/5 Hearts) — Remediation Unlocks Progression</h3>
                        <p className="remediation-alert-desc">
                            Complete any review session below to restore <strong>+1 Heart</strong> and earn a <strong>+10 Diamond stipend</strong>. Correct past errors in Look-Alike &amp; Sound-Alike pairs to resume advancing on the Quest map!
                        </p>
                    </div>
                    <Link
                        to={mistakesCount > 0 ? "/lesson/practice?mode=mistakes" : "/lesson/practice?mode=quick"}
                        className="duo-button duo-button-primary remediation-alert-action-btn"
                    >
                        <span>START REMEDIATION</span>
                        <ArrowRight size={16} />
                    </Link>
                </section>
            )}

            {/* Top Stat Overview Bar */}
            <section className="practice-stats-bar" aria-label="Practice Hub Statistics">
                <div className="practice-stat-card">
                    <div className="practice-stat-icon-wrapper xp">
                        <Award size={24} />
                    </div>
                    <div className="practice-stat-info">
                        <span className="practice-stat-value">{practiceCompletedCount}</span>
                        <span className="practice-stat-label">Reviews Finished</span>
                    </div>
                </div>

                <div className={`practice-stat-card ${dueCount > 0 ? "stat-highlight-due" : ""}`}>
                    <div className="practice-stat-icon-wrapper due">
                        <Calendar size={24} />
                    </div>
                    <div className="practice-stat-info">
                        <span className="practice-stat-value">{dueCount}</span>
                        <span className="practice-stat-label">Due for Review</span>
                    </div>
                </div>

                <div className="practice-stat-card">
                    <div className="practice-stat-icon-wrapper mistakes">
                        <RotateCcw size={24} />
                    </div>
                    <div className="practice-stat-info">
                        <span className="practice-stat-value">{mistakesCount}</span>
                        <span className="practice-stat-label">Mistakes in Queue</span>
                    </div>
                </div>

                <div className="practice-stat-card">
                    <div className="practice-stat-icon-wrapper mastered">
                        <ShieldCheck size={24} />
                    </div>
                    <div className="practice-stat-info">
                        <span className="practice-stat-value">{masteredCount}</span>
                        <span className="practice-stat-label">Mastered Pairs</span>
                    </div>
                </div>
            </section>

            {/* Practice Modes Section */}
            <section data-guide-target="practice-modes" className="practice-modes-section">
                <h2 className="practice-section-heading">
                    <img src={energyIcon} alt="Review Energy" className="practice-energy-heading-icon" />
                    <span>Choose Review Mode</span>
                </h2>

                <div className="practice-modes-grid">
                    {/* Daily Spaced Review Mode Card */}
                    <div className={`practice-mode-card due-mode duo-card ${dueCount > 0 ? "mode-recommended" : ""}`}>
                        <div className="practice-card-top">
                            <div className="practice-card-header-row">
                                <div className="practice-mode-icon-pill">
                                    <Calendar size={24} />
                                </div>
                                <span className={`practice-mode-badge ${dueCount > 0 ? "badge-due" : "badge-clean"}`}>
                                    {dueCount > 0 ? `${dueCount} Due Today` : "Up to Date"}
                                </span>
                            </div>
                            <div className="practice-mode-info">
                                <h3 className="practice-mode-title">Daily Spaced Review</h3>
                                <p className="practice-mode-desc">
                                    {dueCount > 0
                                        ? `You have ${dueCount} LASA pair${dueCount === 1 ? "" : "s"} scheduled for spaced review today. Review them at optimal cognitive intervals to seal long-term memory.`
                                        : "All of your encountered LASA pairs are up to date! Great job keeping your spaced retrieval schedule current."}
                                </p>
                            </div>
                        </div>

                        <Link
                            to="/lesson/practice?mode=due"
                            className="duo-button duo-button-primary practice-mode-action-btn"
                        >
                            <span>START DAILY REVIEW</span>
                            <ArrowRight size={18} />
                        </Link>
                    </div>

                    {/* Targeted Mistakes Review Mode Card */}
                    <div className={`practice-mode-card mistakes-mode duo-card ${(user?.hearts ?? 5) === 0 ? "mode-remediation-highlight" : ""}`}>
                        <div className="practice-card-top">
                            <div className="practice-card-header-row">
                                <div className="practice-mode-icon-pill">
                                    <RotateCcw size={24} />
                                </div>
                                <span className={`practice-mode-badge ${mistakesCount === 0 ? "badge-clean" : "badge-mistake"}`}>
                                    {mistakesCount > 0 ? `${mistakesCount} Flagged` : "Queue Clean"}
                                </span>
                            </div>
                            <div className="practice-mode-info">
                                <h3 className="practice-mode-title">Targeted Mistakes Review</h3>
                                <p className="practice-mode-desc">
                                    {mistakesCount > 0
                                        ? `You have ${mistakesCount} flagged question${mistakesCount === 1 ? "" : "s"} waiting for redemption. Review them now to clear them from your mistake queue and restore hearts.`
                                        : "Your mistake queue is currently clear! Any questions you miss during standard curriculum lessons will automatically be prioritized here."}
                                </p>
                            </div>
                        </div>

                        <Link
                            to={mistakesCount > 0 ? "/lesson/practice?mode=mistakes" : "/lesson/practice?mode=quick"}
                            className={`duo-button ${(user?.hearts ?? 5) === 0 ? "duo-button-primary" : "duo-button-secondary"} practice-mode-action-btn`}
                        >
                            <span>{mistakesCount > 0 ? "REVIEW MISTAKES" : "PRACTICE ANYWAY"}</span>
                            <ArrowRight size={18} />
                        </Link>
                    </div>

                    {/* Quick Practice Mode Card */}
                    <div className="practice-mode-card quick-mode duo-card">
                        <div className="practice-card-top">
                            <div className="practice-card-header-row">
                                <div className="practice-mode-icon-pill">
                                    <Sparkles size={24} />
                                </div>
                                <span className="practice-mode-badge">+10 XP · 5 Questions</span>
                            </div>
                            <div className="practice-mode-info">
                                <h3 className="practice-mode-title">Quick Practice</h3>
                                <p className="practice-mode-desc">
                                    Randomized retrieval questions drawn across your unlocked curriculum levels. Fast, bite-sized recall exercises designed to build rapid recognition.
                                </p>
                            </div>
                        </div>

                        <Link
                            to="/lesson/practice?mode=quick"
                            className="duo-button duo-button-secondary practice-mode-action-btn"
                        >
                            <span>START QUICK PRACTICE</span>
                            <ArrowRight size={18} />
                        </Link>
                    </div>

                    {/* Sound-Alike Audio Practice Card */}
                    <div className="practice-mode-card audio-mode duo-card">
                        <div className="practice-card-top">
                            <div className="practice-card-header-row">
                                <div className="practice-mode-icon-pill audio-pill">
                                    <Volume2 size={24} />
                                </div>
                                <span className="practice-mode-badge badge-audio">Audio • Read-Back</span>
                            </div>
                            <div className="practice-mode-info">
                                <h3 className="practice-mode-title">Sound-Alike Audio Practice</h3>
                                <p className="practice-mode-desc">
                                    Train your ear to catch subtle phonetic differences. Listen to spoken medication names and simulated oral telephone prescription orders.
                                </p>
                            </div>
                        </div>

                        <Link
                            to="/lesson/practice?mode=audio"
                            className="duo-button duo-button-secondary practice-mode-action-btn"
                        >
                            <span>PRACTICE BY EAR</span>
                            <ArrowRight size={18} />
                        </Link>
                    </div>
                </div>
            </section>

            {/* LASA Pair Flashcards Reference Browser */}
            <section className="practice-reference-section">
                <div className="practice-ref-header-row">
                    <h2 className="practice-section-heading">
                        <BookOpen size={20} className="text-accent" />
                        <span>Confusable Medication Pairs Reference</span>
                    </h2>

                    <div className="practice-ref-filter-tabs" role="tablist" aria-label="Level filters">
                        {["all", ...levels.map((level) => String(level.id))].map((lvl) => (
                            <button
                                key={lvl}
                                type="button"
                                role="tab"
                                aria-selected={selectedLevel === lvl}
                                className={`practice-ref-tab ${selectedLevel === lvl ? "active" : ""}`}
                                onClick={() => setSelectedLevel(lvl)}
                            >
                                {lvl === "all" ? "All Levels" : `Level ${lvl}`}
                            </button>
                        ))}
                    </div>
                </div>

                <div data-guide-target="practice-reference-search" className="practice-reference-search" role="search" aria-label="Search medication pairs">
                    <Search size={18} aria-hidden="true" />
                    <input type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} aria-label="Search LASA pairs by medication or keyword" placeholder="Medication, therapeutic keyword, or citation…" />
                    {searchQuery && <button type="button" onClick={() => setSearchQuery("")} aria-label="Clear search"><X size={18} /></button>}
                </div>
                <p className="practice-search-count" role="status">Showing {filteredPairs.length} of {lasaPairs.length} pairs{selectedLevel !== "all" ? ` · Level ${selectedLevel}` : ""}</p>
                {filteredPairs.length === 0 && <div className="practice-search-empty"><p>No LASA pairs match '{searchQuery}'.</p><button type="button" className="duo-button duo-button-secondary" onClick={() => { setSearchQuery(""); setSelectedLevel("all"); }}>Clear Search</button></div>}
                <div className="practice-pairs-grid">
                    {filteredPairs.map((pair) => {
                        const normalizedId = String(pair.id).replace("-", "_");
                        const srsRecord = user?.srs_records?.[normalizedId] || user?.srs_records?.[pair.id] || null;
                        const isDue = srsRecord ? dueLasaIds.has(srsRecord.lasaId) : false;
                        return (
                            <LasaPairCard key={pair.id} pair={pair} srsRecord={srsRecord} isDue={isDue} />
                        );
                    })}
                </div>
            </section>
        </div>
    );
}

export default Practice;