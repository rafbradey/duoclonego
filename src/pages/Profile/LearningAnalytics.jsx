import { Link } from "react-router";
import { Lock } from "lucide-react";
import { getPerformanceOverview } from "../../services/analyticsService.js";
import { allUnits } from "../../data/levels/index.js";
import { PHARMACY_ZONES } from "../../data/pharmacyZones.js";
import { getUnitMasteryStatus, isLevelUnlocked } from "../../services/lessonService.js";

export default function LearningAnalytics({ user }) {
    const analytics = getPerformanceOverview(user?.performance_stats);
    const primary = analytics.primaryVulnerability;
    const recent = analytics.recentAttempts.slice(-10);
    return (
        <section data-guide-target="profile-analytics" className="profile-section-block duo-card learning-analytics" aria-labelledby="learning-analytics-title">
            <h2 id="learning-analytics-title" className="heading-md">Learning Analytics &amp; Stage Mastery</h2>
            <div className="analytics-accuracy-overview">
                <h3>Longitudinal Accuracy</h3>
                <strong className="analytics-lifetime-accuracy">{analytics.accuracy === null ? "No attempts yet" : `${analytics.accuracy}%`}</strong>
                <p>{analytics.totalCorrect} / {analytics.totalAnswered} questions correct</p>
                <p className="body-text-muted">Includes curriculum, practice, and NPC answers recorded since analytics was enabled.</p>
            </div>
            {recent.length ? <div className="analytics-session-chart" role="list" aria-label="Recent session accuracy">
                {recent.map((attempt, index) => <div className="analytics-session-column" role="listitem" key={`${attempt.completedAt}:${index}`} title={`${attempt.title} · ${attempt.accuracy}% · ${new Date(attempt.completedAt).toLocaleDateString()}`}>
                    <span>{Math.round(attempt.accuracy)}%</span>
                    <div className="analytics-session-track"><div className="analytics-session-bar" style={{ height: `${Math.max(2, attempt.accuracy)}%` }} /></div>
                    <small>{attempt.isPractice ? "Practice" : "Stage"} {index + 1}</small>
                </div>)}
            </div> : <p className="body-text-muted">Complete a lesson or practice session to start your accuracy history.</p>}

            <h3>Error Vulnerability Patterns</h3>
            <div className="analytics-drivers-grid">
                {analytics.drivers.map((driver) => <article key={driver.id} className={`analytics-driver ${primary?.id === driver.id ? "primary" : ""}`}>
                    <h4>{driver.label}</h4>
                    <strong>{driver.accuracy === null ? "No attempts yet" : `${driver.accuracy}% accuracy`}</strong>
                    <span>{driver.answered} attempts · {driver.errors} errors</span>
                </article>)}
            </div>
            {primary ? <div className="analytics-vulnerability-cta"><p><strong>Primary Vulnerability: {primary.label}</strong> · {Math.round(primary.errorRate * 100)}% error rate</p><Link className="profile-learn-link" to={`/lesson/practice?mode=${primary.practiceMode}`}>Practice this skill →</Link></div> : <p className="body-text-muted">No error pattern identified yet. Keep practicing to build your learning history.</p>}

            <h3>24-Stage Star Ratings Matrix</h3>
            <div data-guide-target="profile-stage-matrix" className="analytics-zone-matrix">
                {PHARMACY_ZONES.map((zone, index) => {
                    const unit = allUnits.find((entry) => entry.id === zone.unitId);
                    const mastery = getUnitMasteryStatus(unit, user);
                    const zoneUnlocked = index === 0 || getUnitMasteryStatus(allUnits[index - 1], user).isUnitMastered;
                    return <section key={zone.unitId} className="analytics-matrix-zone" aria-label={zone.zoneName}>
                        <div className="analytics-matrix-heading"><h4>{zone.zoneName}</h4><span>{mastery.earnedStars} / {mastery.maxStars} Stars</span></div>
                        <div className="analytics-stage-grid">
                            {unit.levels.map((level, stageIndex) => {
                                const raw = Number(user?.level_stars?.[level.id]);
                                const stars = Number.isFinite(raw) ? Math.min(4, Math.max(0, raw)) : 0;
                                const attempted = (user?.completed_lessons || []).some((id) => id.replace(/^lesson_/, "level_") === level.id) || stars > 0;
                                const unlocked = zoneUnlocked && isLevelUnlocked(level, user);
                                const rating = stars === 4 ? "4★ Platinum" : attempted ? `${stars}★` : unlocked ? "Unattempted" : "Locked";
                                return <Link to={`/learn#${level.id}`} data-stage-id={level.id} key={level.id} title={`${level.title} · ${rating}`} className={`analytics-stage-tile ${stars === 4 ? "platinum" : stars > 0 ? "gold" : ""}`} aria-label={`${zone.zoneName}, ${stageIndex === 5 ? "Mastery" : `Stage ${stageIndex + 1}`}: ${level.title}, ${rating}`}>
                                    <strong>{stageIndex === 5 ? "M" : stageIndex + 1}</strong><span>{!attempted && !unlocked && <Lock size={10} />}{rating}</span>
                                </Link>;
                            })}
                        </div>
                    </section>;
                })}
            </div>
        </section>
    );
}
