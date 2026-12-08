import { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { ASSESSMENT_MODALITY_LABELS } from "../../data/assessmentForms.js";
import lasaPairsData from "../../data/lasaPairs.json" with { type: "json" };

const PAIR_LOOKUP = new Map((lasaPairsData?.pairs || []).map((p) => [p.id, p]));

function formatRt(ms) {
    if (!Number.isFinite(ms) || ms <= 0) return "—";
    return `${ms} ms`;
}

export default function AdminLearnerDrawer({ learner, showLegacyAssessments = false, onClose }) {
    const drawerRef = useRef(null);
    useEffect(() => {
        if (!learner) return undefined;
        const previousFocus = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        drawerRef.current?.querySelector("button")?.focus();
        const onKeyDown = (event) => {
            if (event.key === "Escape") onClose?.();
            if (event.key !== "Tab") return;
            const controls = [...drawerRef.current.querySelectorAll("button:not(:disabled), [href], input, select, [tabindex='0']")];
            const first = controls[0], last = controls.at(-1);
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        };
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", onKeyDown);
            previousFocus?.focus();
        };
    }, [learner, onClose]);
    const [waveTab, setWaveTab] = useState(() => {
        if (learner?.post) return "post";
        if (learner?.pre) return "pre";
        if (learner?.retention) return "retention";
        return "pre";
    });

    const activeAttempt = useMemo(() => {
        if (!learner) return null;
        return learner[waveTab] || learner.pre || learner.post || learner.retention || null;
    }, [learner, waveTab]);

    const weakSrsPairs = useMemo(() => {
        const records = Object.values(learner?.srsRecords || {});
        return records
            .filter((rec) => (rec?.mistakeCount || 0) > 0)
            .sort((a, b) => (b.mistakeCount || 0) - (a.mistakeCount || 0))
            .slice(0, 8)
            .map((rec) => {
                const pair = PAIR_LOOKUP.get(rec.lasaId);
                return {
                    id: rec.lasaId,
                    label: pair ? `${pair.drugA.tallManName} ↔ ${pair.drugB.tallManName}` : rec.lasaId,
                    mistakes: rec.mistakeCount || 0,
                    successes: rec.successCount || 0,
                    stage: rec.stage || 0
                };
            });
    }, [learner]);

    if (!learner) return null;

    return (
        <div
            className="analytics-drawer-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={`Learner telemetry for ${learner.fullName}`}
            data-testid="admin-learner-drawer"
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose?.();
            }}
        >
            <aside className="analytics-drawer" ref={drawerRef}>
                <header className="analytics-drawer-head">
                    <div>
                        <span className="admin-eyebrow">LEARNER TELEMETRY PROFILE</span>
                        <h2>{learner.fullName}</h2>
                        <div className="analytics-drawer-meta">
                            {learner.isLocalSample && (
                                <span className="analytics-sample-badge" data-testid="drawer-local-sample-badge">LOCAL SAMPLE</span>
                            )}
                            {learner.email && <span className="admin-chip">{learner.email}</span>}
                            <span className="admin-chip">Class: {learner.classCode}</span>
                            {showLegacyAssessments && (
                                <span className="admin-chip">Assigned Form {learner.assignedForm} ({learner.preForm} → {learner.postForm})</span>
                            )}
                            {learner.birthday && (
                                <span className="admin-chip">
                                    DOB {learner.birthday}{learner.age !== null ? ` (${learner.age} yrs)` : ""}
                                </span>
                            )}
                        </div>
                    </div>
                    <button type="button" onClick={onClose} aria-label="Close learner telemetry drawer">
                        <X size={16} />
                    </button>
                </header>

                <section className="analytics-drawer-kpis" aria-label="Learner gameplay summary KPIs">
                    <article className="analytics-kpi-card">
                        <span className="analytics-kpi-label">Stages &amp; Stars</span>
                        <strong className="analytics-kpi-value">{learner.stagesCleared}/24</strong>
                        <span className="analytics-kpi-sub">{learner.totalStars ?? 0}/96 stars · {learner.zonesMastered ?? 0}/4 zones mastered</span>
                    </article>
                    <article className="analytics-kpi-card">
                        <span className="analytics-kpi-label">Curriculum Accuracy</span>
                        <strong className="analytics-kpi-value">
                            {learner.curriculumAccuracyPct !== null && learner.curriculumAccuracyPct !== undefined ? `${Number(learner.curriculumAccuracyPct).toFixed(1)}%` : "—"}
                        </strong>
                        <span className="analytics-kpi-sub">{learner.curriculumCorrect}/{learner.curriculumAnswered} answers</span>
                    </article>
                    <article className="analytics-kpi-card">
                        <span className="analytics-kpi-label">Practice &amp; SRS</span>
                        <strong className="analytics-kpi-value">{learner.practiceDrills} Drills</strong>
                        <span className="analytics-kpi-sub">{learner.srsReviews} SRS reviews · {learner.srsMistakes ?? 0} mistakes</span>
                    </article>
                    <article className="analytics-kpi-card">
                        <span className="analytics-kpi-label">XP &amp; Streak</span>
                        <strong className="analytics-kpi-value">{learner.totalXp} XP</strong>
                        <span className="analytics-kpi-sub">{learner.streak}d streak · Last active {learner.lastActiveDate || "—"}</span>
                    </article>
                </section>

                <section className="analytics-section-card" aria-label="Weak LASA pairs in SRS">
                    <h3>Personal Weak LASA Pairs (SRS Error History)</h3>
                    {weakSrsPairs.length > 0 ? (
                        <div className="analytics-weak-pairs">
                            {weakSrsPairs.map((pair) => (
                                <span key={pair.id} className="admin-chip">
                                    {pair.label} · {pair.mistakes} err / {pair.successes} ok
                                </span>
                            ))}
                        </div>
                    ) : (
                        <p className="analytics-kpi-sub">No LASA pair mistakes recorded in SRS yet.</p>
                    )}
                </section>

                {showLegacyAssessments && (
                    <>
                        <section className="analytics-section-card" aria-label="Deprecated legacy in-app assessment summary">
                            <span className="analytics-deprecated-badge">DEPRECATED — Legacy In-App Assessment Data</span>
                            <div className="analytics-timeline-grid">
                                {[
                                    { key: "pre", label: "Wave 1 · Pre-Test", attempt: learner.pre },
                                    { key: "post", label: "Wave 2 · Post-Test", attempt: learner.post },
                                    { key: "retention", label: "Wave 3 · Retention", attempt: learner.retention }
                                ].map((wave) => (
                                    <article key={wave.key} className="analytics-timeline-step">
                                        <span className="analytics-kpi-label">{wave.label}</span>
                                        {wave.attempt ? (
                                            <>
                                                <strong>{wave.attempt.score}/{wave.attempt.max_score} ({wave.attempt.percentage}%)</strong>
                                                <span className="analytics-kpi-sub">
                                                    Trained {wave.attempt.trained_pct ?? "—"}% · Transfer {wave.attempt.transfer_pct ?? "—"}%
                                                </span>
                                                <span className="analytics-kpi-sub">
                                                    Form {wave.attempt.form_id} · Mean RT {formatRt(wave.attempt.mean_rt_ms)} · Focus blurs: {wave.attempt.focus_loss_count}
                                                </span>
                                            </>
                                        ) : (
                                            <span className="analytics-kpi-sub">Not yet completed</span>
                                        )}
                                    </article>
                                ))}
                            </div>
                        </section>

                        <section className="analytics-section-card" aria-label="Item-by-item telemetry log">
                            <div className="analytics-section-head">
                                <h3>Legacy Item-Level Response Telemetry</h3>
                                <div className="workshop-segmented" role="group" aria-label="Assessment wave selector">
                                    {["pre", "post", "retention"].map((w) => (
                                        <button
                                            key={w}
                                            type="button"
                                            aria-pressed={waveTab === w}
                                            disabled={!learner[w]}
                                            onClick={() => setWaveTab(w)}
                                        >
                                            {w === "pre" ? "Pre-Test" : w === "post" ? "Post-Test" : "Retention"}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {activeAttempt && Array.isArray(activeAttempt.item_responses) && activeAttempt.item_responses.length > 0 ? (
                                <div className="analytics-table-scroll">
                                    <table className="analytics-table">
                                        <thead>
                                            <tr>
                                                <th>#</th>
                                                <th>Pair</th>
                                                <th>Scope</th>
                                                <th>Modality</th>
                                                <th>Selected</th>
                                                <th>Correct Answer</th>
                                                <th>Result</th>
                                                <th>RT</th>
                                                <th>Audio</th>
                                                <th>Blur</th>
                                                <th>Source</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {activeAttempt.item_responses.map((item, idx) => {
                                                const isXfer = item.item_category === "transfer" || Boolean(item.is_transfer) || String(item.pair_id || "").startsWith("transfer_");
                                                return (
                                                    <tr key={item.item_id || idx}>
                                                        <td>{idx + 1}</td>
                                                        <td>{item.pair_id} {item.zone_id ? `(Z${item.zone_id})` : "(Transfer)"}</td>
                                                        <td>
                                                            <span className={`analytics-scope-chip ${isXfer ? "is-transfer" : "is-trained"}`}>
                                                                {isXfer ? "Transfer" : "Trained"}
                                                            </span>
                                                        </td>
                                                        <td>{ASSESSMENT_MODALITY_LABELS[item.modality] || item.modality}</td>
                                                        <td>{item.selected_answer}</td>
                                                        <td>{item.correct_answer}</td>
                                                        <td>
                                                            <span className={`analytics-gain-chip ${item.is_correct ? "is-positive" : "is-negative"}`}>
                                                                {item.is_correct ? "Correct" : "Incorrect"}
                                                            </span>
                                                        </td>
                                                        <td>{formatRt(item.response_time_ms)}</td>
                                                        <td>{item.audio_replays_count || 0}×</td>
                                                        <td>{item.tab_blur_count || 0}</td>
                                                        <td>{learner.isLocalSample ? <span className="analytics-sample-badge">LOCAL SAMPLE</span> : "Recorded"}</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <p className="analytics-kpi-sub">No itemized legacy responses recorded for this wave.</p>
                            )}
                        </section>
                    </>
                )}
            </aside>
        </div>
    );
}
