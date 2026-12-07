import { Link } from "react-router";

import { getPerformanceOverview } from "../../services/analyticsService.js";

export default function LearningAnalytics({ user }) {
    const analytics = getPerformanceOverview(user?.performance_stats);
    const primary = analytics.primaryVulnerability;
    const recent = analytics.recentAttempts.slice(-10);
    return (
        <section data-guide-target="profile-analytics" className="learning-analytics" aria-labelledby="learning-analytics-title">
            <h3 id="learning-analytics-title">Accuracy &amp; Practice Details</h3>
            <div className="analytics-accuracy-overview">
                <strong className="analytics-lifetime-accuracy">{analytics.accuracy === null ? "No attempts yet" : `${analytics.accuracy}%`}</strong>
                <p>{analytics.totalCorrect} / {analytics.totalAnswered} questions correct</p>
                <p className="body-text-muted">Tracks your answers across stages, reviews, and quick checks.</p>
            </div>
            {recent.length ? <div className="analytics-session-chart" role="list" aria-label="Recent session accuracy">
                {recent.map((attempt, index) => <div className="analytics-session-column" role="listitem" key={`${attempt.completedAt}:${index}`} title={`${attempt.title} · ${attempt.accuracy}% · ${new Date(attempt.completedAt).toLocaleDateString()}`}>
                    <span>{Math.round(attempt.accuracy)}%</span>
                    <div className="analytics-session-track"><div className="analytics-session-bar" style={{ height: `${Math.max(2, attempt.accuracy)}%` }} /></div>
                    <small>{attempt.isPractice ? "Review" : "Stage"} {index + 1}</small>
                </div>)}
            </div> : <p className="body-text-muted">Finish any stage or review to start your accuracy chart.</p>}

            <h3>Practice Areas</h3>
            <div className="analytics-drivers-grid">
                {analytics.drivers.map((driver) => <article key={driver.id} className={`analytics-driver ${primary?.id === driver.id ? "primary" : ""}`}>
                    <h4>{driver.label}</h4>
                    <strong>{driver.accuracy === null ? "No attempts yet" : `${driver.accuracy}% accuracy`}</strong>
                    <span>{driver.answered} attempts · {driver.errors} errors</span>
                </article>)}
            </div>
            {primary ? <div className="analytics-vulnerability-cta"><p><strong>Focus Area: {primary.label}</strong> · {Math.round(primary.errorRate * 100)}% error rate</p><Link className="profile-learn-link" to={`/lesson/practice?mode=${primary.practiceMode}`}>Practice this skill →</Link></div> : <p className="body-text-muted">No weak spots spotted yet—keep playing to uncover your patterns.</p>}
        </section>
    );
}
