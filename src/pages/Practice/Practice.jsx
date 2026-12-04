import AppIcon from "../../components/icons/AppIcon.jsx";
import { playNavTapSound } from "../../utils/uiSfx.js";
import { getClinicalPropAsset } from "../../config/propAssets.js";
import ContextualGuide from "../../components/ContextualGuide/ContextualGuide.jsx";
import { CONTEXTUAL_GUIDES } from "../../data/pillyScripts.js";
import { shouldShowGuide } from "../../services/pillyService.js";
import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";
import { useState, useEffect } from "react";
import { Link } from "react-router";
import { RotateCcw, ArrowRight, Search, X } from "lucide-react";
import HubHero from "../../components/HubHero/HubHero.jsx";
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
            <HubHero zoneKey="shelving" eyebrow="CLINICAL TRAINING LAB" title="Practice Hub" subtitle="Sharpen your recall with spaced reviews, mistake drills, and audio checks—no hearts lost." iconName="practice" pillyExpression="thinking" accentColor="#488bd6">
                <span className="hub-kpi-chip">Due Today <strong>{dueCount}</strong></span>
                <span className="hub-kpi-chip">Mistakes <strong>{mistakesCount}</strong></span>
                <span className="hub-kpi-chip">Mastered <strong>{masteredCount}</strong></span>
                <span className="hub-kpi-chip">Reviews Finished <strong>{practiceCompletedCount}</strong></span>
            </HubHero>

            {/* Stamina Recovery Banner when hearts === 0 */}
            {(user?.hearts ?? 5) === 0 && (
                <section className="practice-remediation-alert-banner" aria-label="Stamina Recovery Notice">
                    <div className="remediation-alert-icon-box">
                        <RotateCcw size={26} />
                    </div>
                    <div className="remediation-alert-content">
                        <h3 className="remediation-alert-title">Stamina Depleted (0/5 Hearts) — Remediation Unlocks Progression</h3>
                        <p className="remediation-alert-desc">
                            Finish any drill below to restore <strong>+1 Heart</strong> (unlimited). Your first 5 reviews each day also award <strong>+10 Diamonds!</strong>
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
                                    <img src={getClinicalPropAsset("memory_vial")} alt="" className="practice-prop-icon" />
                                </div>
                                <span className={`practice-mode-badge ${dueCount > 0 ? "badge-due" : "badge-clean"}`}>
                                    {dueCount > 0 ? `${dueCount} Due Today` : "Up to Date"}
                                </span>
                            </div>
                            <div className="practice-mode-info">
                                <h3 className="practice-mode-title">Daily Spaced Review</h3>
                                <p className="practice-mode-desc">
                                    {dueCount > 0
                                        ? `${dueCount} drug pair${dueCount === 1 ? " is" : "s are"} ready for review today—refresh them now to lock them into memory.`
                                        : "You’re all caught up! Check back later as your memory schedule brings pairs back."}
                                </p>
                            </div>
                        </div>

                        <Link
                            to="/lesson/practice?mode=due"
                            onClick={() => playNavTapSound()} className="duo-button duo-button-primary practice-mode-action-btn"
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
                                    <img src={getClinicalPropAsset("quarantine_tray")} alt="" className="practice-prop-icon" />
                                </div>
                                <span className={`practice-mode-badge ${mistakesCount === 0 ? "badge-clean" : "badge-mistake"}`}>
                                    {mistakesCount > 0 ? `${mistakesCount} Flagged` : "Queue Clean"}
                                </span>
                            </div>
                            <div className="practice-mode-info">
                                <h3 className="practice-mode-title">Targeted Mistakes Review</h3>
                                <p className="practice-mode-desc">
                                    {mistakesCount > 0
                                        ? `${mistakesCount} missed pair${mistakesCount === 1 ? " is" : "s are"} queued up—clear them now and restore a heart.`
                                        : "Your mistake tray is spotless! Any tricky pairs you miss on the map will show up here."}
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
                                    <AppIcon name="xp" size={24} />
                                </div>
                                <span className="practice-mode-badge">5 Questions · Balanced XP</span>
                            </div>
                            <div className="practice-mode-info">
                                <h3 className="practice-mode-title">Quick Practice</h3>
                                <p className="practice-mode-desc">
                                    A fast 5-question mix from your unlocked zones to keep your eye sharp.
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
                                    <AppIcon name="audio-wave" size={24} />
                                </div>
                                <span className="practice-mode-badge badge-audio">Audio • Read-Back</span>
                            </div>
                            <div className="practice-mode-info">
                                <h3 className="practice-mode-title">Sound-Alike Audio Practice</h3>
                                <p className="practice-mode-desc">
                                    Train your ear on spoken drug names and phone orders so sound-alikes never slip past.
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
                        <AppIcon name="guidebook" size={20} className="text-accent" />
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
                                onClick={() => { playNavTapSound(); setSelectedLevel(lvl); }}
                            >
                                {lvl === "all" ? "All Levels" : `Level ${lvl}`}
                            </button>
                        ))}
                    </div>
                </div>

                <div data-guide-target="practice-reference-search" className="practice-reference-search" role="search" aria-label="Search medication pairs">
                    <Search size={18} aria-hidden="true" />
                    <input type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} aria-label="Search LASA pairs by medication or keyword" placeholder="Medication, therapeutic keyword, or citation…" />
                    {searchQuery && <button type="button" onClick={() => { playNavTapSound(); setSearchQuery(""); }} aria-label="Clear search"><X size={18} /></button>}
                </div>
                <p className="practice-search-count" role="status">Showing {filteredPairs.length} of {lasaPairs.length} pairs{selectedLevel !== "all" ? ` · Level ${selectedLevel}` : ""}</p>
                {filteredPairs.length === 0 && <div className="practice-search-empty"><p>No LASA pairs match '{searchQuery}'.</p><button type="button" className="duo-button duo-button-secondary" onClick={() => { playNavTapSound(); setSearchQuery(""); setSelectedLevel("all"); }}>Clear Search</button></div>}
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
