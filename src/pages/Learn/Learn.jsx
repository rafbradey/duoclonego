import { useEffect, useState, useRef } from "react";
import { Link, useLocation } from "react-router";
import { BookOpen, CheckCircle, Info, Lock, Sparkles, Star, Trophy } from "lucide-react";
import { getUnits } from "../../services/unitService.js";
import { isLevelUnlocked, getUnitMasteryStatus } from "../../services/lessonService.js";
import { getCurrentUser } from "../../services/userService.js";
import GuidebookModal from "../../components/GuidebookModal/GuidebookModal.jsx";
import UnitDescriptionModal from "../../components/UnitDescriptionModal/UnitDescriptionModal.jsx";
import OutOfHeartsModal from "../../components/OutOfHeartsModal/OutOfHeartsModal.jsx";
import "./Learn.css";

function Learn() {
    const location = useLocation();
    const [units, setUnits] = useState([]);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedUnitForModal, setSelectedUnitForModal] = useState(null);
    const lastActiveLevelRef = useRef("");
    const [guidebookState, setGuidebookState] = useState({
        isOpen: false,
        levelId: 1,
        levelTitle: "Level 1"
    });
    const [remediationModal, setRemediationModal] = useState({
        isOpen: false,
        title: ""
    });

    // Smooth scroll to target level if navigated with hash (e.g. from mobile drawer /learn#level_005)
    useEffect(() => {
        if (loading || !location.hash) return;
        const targetId = location.hash.replace(/^#/, "");
        if (!targetId) return;

        const timer = setTimeout(() => {
            const el = document.getElementById(targetId);
            if (el) {
                el.scrollIntoView({ behavior: "smooth", block: "center" });
            }
        }, 120);

        return () => clearTimeout(timer);
    }, [loading, location.hash]);

    useEffect(() => {
        let isMounted = true;
        async function loadData() {
            try {
                const [unitsData, userData] = await Promise.all([
                    getUnits(),
                    getCurrentUser()
                ]);
                if (isMounted) {
                    setUnits(unitsData || []);
                    setUser(userData);
                    setLoading(false);
                }
            } catch (err) {
                console.error("Failed to load learning data:", err);
                if (isMounted) setLoading(false);
            }
        }
        loadData();

        const handleUserUpdated = (e) => {
            if (e.detail?.user) {
                setUser(e.detail.user);
            }
        };
        window.addEventListener("duoclongo:user-updated", handleUserUpdated);

        return () => {
            isMounted = false;
            window.removeEventListener("duoclongo:user-updated", handleUserUpdated);
        };
    }, []);

    // Scroll-Spy IntersectionObserver to synchronize active level with Sidebar
    useEffect(() => {
        if (loading || units.length === 0) return;

        const observer = new IntersectionObserver(
            (entries) => {
                const intersecting = entries.filter((entry) => entry.isIntersecting);
                if (intersecting.length > 0) {
                    // Pick the element closest to the center/top of viewport
                    const topEntry = intersecting.reduce((closest, curr) => {
                        return !closest || curr.boundingClientRect.top < closest.boundingClientRect.top ? curr : closest;
                    }, null);

                    if (topEntry && topEntry.target.id && topEntry.target.id !== lastActiveLevelRef.current) {
                        lastActiveLevelRef.current = topEntry.target.id;
                        window.dispatchEvent(
                            new CustomEvent("duoclongo:active-level", {
                                detail: { levelId: topEntry.target.id }
                            })
                        );
                    }
                }
            },
            {
                rootMargin: "-20% 0px -55% 0px",
                threshold: [0, 0.2, 0.5, 0.8, 1.0]
            }
        );

        const levelElements = document.querySelectorAll(".lesson-node-wrapper[id], .unit-mastery-wrapper[id]");
        levelElements.forEach((el) => observer.observe(el));

        return () => {
            levelElements.forEach((el) => observer.unobserve(el));
            observer.disconnect();
        };
    }, [loading, units]);

    const isLevelCompleted = (levelId) => {
        if (!user || !Array.isArray(user.completed_lessons)) return false;
        const cleanId = String(levelId);
        const legacyId = cleanId.replace(/^level_/, "lesson_");
        const modernId = cleanId.replace(/^lesson_/, "level_");
        return (
            user.completed_lessons.includes(cleanId) ||
            user.completed_lessons.includes(legacyId) ||
            user.completed_lessons.includes(modernId)
        );
    };

    const handleAttemptLevel = (e, targetLevel) => {
        if ((user?.hearts ?? 5) <= 0) {
            e.preventDefault();
            setRemediationModal({
                isOpen: true,
                title: targetLevel?.title || "Next Level"
            });
        }
    };

    return (
        <div className="learn-layout">
            <div className="learn-content-column">
                {loading ? (
                    <div className="learn-loading body-text-muted">Loading learning path...</div>
                ) : (
                    <div className="learn-units-container">
                        {units.map((unit, unitIdx) => {
                            const normalLevels = unit.normalLevels || (unit.levels || []).filter((l) => l.type === "level");
                            const masteryLevel = unit.masteryLevel || (unit.levels || []).find((l) => l.type === "unit_mastery");

                            const unitMastery = getUnitMasteryStatus(unit, user);
                            const prevUnitMastery = unitIdx > 0 ? getUnitMasteryStatus(units[unitIdx - 1], user) : null;
                            const isUnitUnlocked = unitIdx === 0 || Boolean(prevUnitMastery?.isUnitMastered);

                            const isNormalSequenceDone = normalLevels.length > 0 && normalLevels.every((l) => isLevelCompleted(l.id));
                            const isMasteryCompleted = masteryLevel ? isLevelCompleted(masteryLevel.id) : false;
                            const isMasteryUnlocked = masteryLevel ? isLevelUnlocked(masteryLevel, user) : isNormalSequenceDone;
                            const isMasteryActive = isMasteryUnlocked && !isMasteryCompleted;
                            const masteryUnitParam = unit.unitNumber || unit.unit_number || unit.id.replace(/^unit_00?/, "");

                            const sectionNumMatch = (unit.sectionId || "").match(/\d+/);
                            const sectionNum = sectionNumMatch ? sectionNumMatch[0] : (unitIdx < 3 ? "1" : "2");
                            const unitNum = unit.unitNumber || unit.unit_number || (unitIdx + 1);

                            return (
                                <section key={unit.id} className="unit-section" aria-labelledby={`unit-${unit.id}-title`}>
                                    {/* Compact Scan-Friendly Unit Header */}
                                    <div className="unit-banner">
                                        <div
                                            className="unit-banner-info"
                                            onClick={() => setSelectedUnitForModal(unit)}
                                            role="button"
                                            tabIndex={0}
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter" || e.key === " ") {
                                                    e.preventDefault();
                                                    setSelectedUnitForModal(unit);
                                                }
                                            }}
                                            aria-label={`View overview for Section ${sectionNum}, Unit ${unitNum}`}
                                        >
                                            <div className="unit-header-meta">
                                                <span className="unit-meta-badge">
                                                    SECTION {sectionNum} &bull; UNIT {unitNum}
                                                </span>
                                                <span
                                                    className={`unit-star-progress-pill ${unitMastery.isUnitMastered ? "mastered" : ""}`}
                                                    title={`${unitMastery.platinumLevels} of ${unitMastery.totalLevels} stages at 4-Star Platinum`}
                                                >
                                                    <Star size={12} fill="currentColor" />
                                                    <span>{unitMastery.earnedStars} / {unitMastery.maxStars} Stars · {unitMastery.platinumLevels}/{unitMastery.totalLevels} Platinum</span>
                                                </span>
                                            </div>
                                            <h2 id={`unit-${unit.id}-title`} className="unit-title">
                                                {unit.description || unit.title}
                                            </h2>
                                        </div>

                                        <div className="unit-banner-actions">
                                            <button
                                                type="button"
                                                className="unit-action-btn unit-overview-btn"
                                                onClick={() => setSelectedUnitForModal(unit)}
                                                aria-label={`View Unit ${unitNum} Overview`}
                                            >
                                                <Info size={16} />
                                                <span>OVERVIEW</span>
                                            </button>

                                            <button
                                                type="button"
                                                className="unit-action-btn unit-guidebook-btn"
                                                onClick={() => setGuidebookState({
                                                    isOpen: true,
                                                    levelId: unit.unit_number || unitNum || 1,
                                                    levelTitle: unit.description || unit.title
                                                })}
                                                aria-label="View Guidebook"
                                            >
                                                <BookOpen size={16} />
                                                <span>GUIDEBOOK</span>
                                            </button>
                                        </div>
                                    </div>

                                    <div className="unit-divider">
                                        <Sparkles size={16} className="unit-divider-icon" />
                                        <span>{unit.unit_message}</span>
                                    </div>

                                    {unitIdx > 0 && !isUnitUnlocked && prevUnitMastery && (
                                        <div className="unit-mastery-gate-banner" role="status">
                                            <Lock size={16} className="unit-gate-icon" />
                                            <span>
                                                Earn 4-Star Platinum (0 errors) in all {prevUnitMastery.totalLevels} levels of Unit {unitIdx} (<strong>{prevUnitMastery.earnedStars}/{prevUnitMastery.maxStars} Stars</strong>) to unlock this zone.
                                            </span>
                                        </div>
                                    )}

                                    <div className="lesson-tree-container">
                                        {normalLevels.map((level, idx) => {
                                            const isCompleted = isLevelCompleted(level.id);
                                            const isUnlocked = isLevelUnlocked(level, user);
                                            const isActive = isUnlocked && !isCompleted;
                                            const rawStars = user?.level_stars?.[level.id];
                                            const levelStars = rawStars !== undefined ? rawStars : 0;

                                            return (
                                                <div key={level.id} id={level.id} className="lesson-node-wrapper">
                                                    {isCompleted ? (
                                                        <Link
                                                            to={`/lesson/${level.id}`}
                                                            className="lesson-node-btn lesson-node-completed"
                                                            aria-label={`Review Level ${level.levelNumber || idx + 1}: ${level.title} (${levelStars === 4
                                                                    ? "4-Star Platinum Tier · 100% Accuracy"
                                                                    : levelStars > 0
                                                                        ? `${levelStars} of 4 Stars`
                                                                        : "0 of 4 Stars · Needs Practice"
                                                                })`}
                                                            title={`${level.learningObjective || level.title} (Completed - Click to review)`}
                                                        >
                                                            <div className="lesson-node-icon-wrapper">
                                                                <CheckCircle size={32} />
                                                            </div>
                                                        </Link>
                                                    ) : isActive ? (
                                                        <Link
                                                            to={`/lesson/${level.id}`}
                                                            onClick={(e) => handleAttemptLevel(e, level)}
                                                            className="lesson-node-btn lesson-node-active"
                                                            aria-label={`Start Level ${level.levelNumber || idx + 1}: ${level.title}`}
                                                            title={level.learningObjective || level.title}
                                                        >
                                                            <div className="lesson-node-icon-wrapper">
                                                                <Star size={32} fill="currentColor" />
                                                            </div>
                                                            <span className="lesson-node-xp">+{level.xp} XP</span>
                                                        </Link>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            className="lesson-node-btn lesson-node-locked"
                                                            disabled
                                                            aria-label={`Level ${level.levelNumber || idx + 1}: ${level.title} is locked`}
                                                            title={level.learningObjective || level.title}
                                                        >
                                                            <div className="lesson-node-icon-wrapper">
                                                                <Lock size={28} />
                                                            </div>
                                                        </button>
                                                    )}

                                                    {/* Level Details & Stars visibly placed directly BELOW the button */}
                                                    {isCompleted ? (
                                                        <Link
                                                            to={`/lesson/${level.id}`}
                                                            className="lesson-node-info lesson-node-info-clickable"
                                                            title="Click to review level"
                                                        >
                                                            <div
                                                                className={`lesson-node-stars-pill ${levelStars === 4
                                                                        ? "stars-platinum"
                                                                        : levelStars === 0
                                                                            ? "stars-zero"
                                                                            : ""
                                                                    }`}
                                                                title={
                                                                    levelStars === 4
                                                                        ? "💎 Platinum Tier · 0 Errors (Flawless Precision)"
                                                                        : levelStars === 3
                                                                            ? "3 Stars · Mastery (1 Error)"
                                                                            : levelStars === 2
                                                                                ? "2 Stars · Proficient (2 Errors)"
                                                                                : levelStars === 1
                                                                                    ? "1 Star · Competent (3 Errors)"
                                                                                    : "0 Stars (4+ Errors) · Replay with ≤3 errors to earn stars & diamond bounty"
                                                                }
                                                            >
                                                                {levelStars === 4 ? (
                                                                    <>
                                                                        <Sparkles size={11} className="node-star-platinum-sparkle" />
                                                                        {[1, 2, 3, 4].map((s) => (
                                                                            <Star
                                                                                key={s}
                                                                                size={11}
                                                                                className="node-star-icon star-platinum"
                                                                                fill="#00f0ff"
                                                                            />
                                                                        ))}
                                                                        <span className="node-star-platinum-tag">4★</span>
                                                                    </>
                                                                ) : (
                                                                    [1, 2, 3].map((s) => (
                                                                        <Star
                                                                            key={s}
                                                                            size={12}
                                                                            className={`node-star-icon ${levelStars >= s ? "star-active" : "star-inactive"}`}
                                                                            fill={levelStars >= s ? "#ffc800" : "none"}
                                                                        />
                                                                    ))
                                                                )}
                                                            </div>
                                                            <span className="lesson-node-title">{level.title}</span>
                                                        </Link>
                                                    ) : isActive ? (
                                                        <Link
                                                            to={`/lesson/${level.id}`}
                                                            onClick={(e) => handleAttemptLevel(e, level)}
                                                            className="lesson-node-info lesson-node-info-clickable"
                                                        >
                                                            <span className="lesson-node-title">{level.title}</span>
                                                        </Link>
                                                    ) : (
                                                        <div className="lesson-node-info">
                                                            <span className="lesson-node-title">{level.title}</span>
                                                        </div>
                                                    )}

                                                    <div className={`lesson-path-connector ${isCompleted ? "completed" : ""}`} />
                                                </div>
                                            );
                                        })}

                                        {/* Dedicated Unit Mastery Level (4th Level) */}
                                        {masteryLevel && (
                                            <div id={masteryLevel.id} className="unit-mastery-wrapper">
                                                <div className="unit-mastery-header-label">
                                                    <Trophy size={14} className="unit-mastery-label-icon" />
                                                    <span>UNIT MASTERY CHALLENGE</span>
                                                </div>

                                                {isMasteryCompleted ? (
                                                    <Link
                                                        to={`/unit/${masteryUnitParam}/mastery`}
                                                        className="unit-mastery-card unit-mastery-completed"
                                                        aria-label={`Review ${masteryLevel.title}`}
                                                    >
                                                        <div className="unit-mastery-icon-box">
                                                            <Trophy size={32} />
                                                        </div>
                                                        <div className="unit-mastery-info">
                                                            <div className="unit-mastery-title-row">
                                                                <span className="unit-mastery-tag">UNIT MASTERY</span>
                                                                <span className="unit-mastery-badge badge-done">&#10003; MASTERED</span>
                                                            </div>
                                                            <h3 className="unit-mastery-name">{masteryLevel.title}</h3>
                                                            <p className="unit-mastery-desc">Unit Mastered &bull; Click to replay capstone challenge</p>
                                                        </div>
                                                    </Link>
                                                ) : isMasteryActive ? (
                                                    <Link
                                                        to={`/unit/${masteryUnitParam}/mastery`}
                                                        onClick={(e) => handleAttemptLevel(e, masteryLevel)}
                                                        className="unit-mastery-card unit-mastery-active"
                                                        aria-label={`Start ${masteryLevel.title}`}
                                                    >
                                                        <div className="unit-mastery-icon-box">
                                                            <Trophy size={32} />
                                                        </div>
                                                        <div className="unit-mastery-info">
                                                            <div className="unit-mastery-title-row">
                                                                <span className="unit-mastery-tag">CAPSTONE CHALLENGE</span>
                                                                <span className="unit-mastery-badge badge-xp">+{masteryLevel.xp} XP</span>
                                                            </div>
                                                            <h3 className="unit-mastery-name">{masteryLevel.title}</h3>
                                                            <p className="unit-mastery-desc">{masteryLevel.description}</p>
                                                        </div>
                                                    </Link>
                                                ) : (
                                                    <div
                                                        className="unit-mastery-card unit-mastery-locked"
                                                        aria-label={`${masteryLevel.title} is locked`}
                                                    >
                                                        <div className="unit-mastery-icon-box">
                                                            <Lock size={28} />
                                                        </div>
                                                        <div className="unit-mastery-info">
                                                            <div className="unit-mastery-title-row">
                                                                <span className="unit-mastery-tag">LOCKED CHALLENGE</span>
                                                                <span className="unit-mastery-badge badge-locked">LOCKED</span>
                                                            </div>
                                                            <h3 className="unit-mastery-name">{masteryLevel.title}</h3>
                                                            <p className="unit-mastery-desc">Complete all {normalLevels.length} levels in this unit to unlock Unit Mastery</p>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </section>
                            );
                        })}
                    </div>
                )}
            </div>


            <GuidebookModal
                isOpen={guidebookState.isOpen}
                onClose={() => setGuidebookState((prev) => ({ ...prev, isOpen: false }))}
                levelId={guidebookState.levelId}
                levelTitle={guidebookState.levelTitle}
            />

            <UnitDescriptionModal
                isOpen={Boolean(selectedUnitForModal)}
                onClose={() => setSelectedUnitForModal(null)}
                unit={selectedUnitForModal}
            />

            <OutOfHeartsModal
                isOpen={remediationModal.isOpen}
                levelTitle={remediationModal.title}
                onClose={() => setRemediationModal({ isOpen: false, title: "" })}
            />
        </div>
    );
}

export default Learn;
