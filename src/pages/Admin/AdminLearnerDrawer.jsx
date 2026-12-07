import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { ASSESSMENT_MODALITY_LABELS } from "../../data/assessmentForms.js";
import lasaPairsData from "../../data/lasaPairs.json" with { type: "json" };

const PAIR_LOOKUP = new Map((lasaPairsData?.pairs || []).map((p) => [p.id, p]));

function formatRt(ms) {
    if (!Number.isFinite(ms) || ms <= 0) return "—";
    return `${ms} ms`;
}

export default function AdminLearnerDrawer({ learner, onClose }) {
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
            <aside className="analytics-drawer">
                <header className="analytics-drawer-head">
                    <div>
                        <span className="admin-eyebrow">LEARNER TELEMETRY PROFILE</span>
                        <h2>{learner.fullName}</h2>
                        <div className="analytics-drawer-meta">
                            {learner.email && <span className="admin-chip">{learner.email}</span>}
                            <span className="admin-chip">Class: {learner.classCode}</span>
                            <span className="admin-chip">Assigned Form {learner.assignedForm} ({learner.preForm} → {learner.postForm})</span>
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

                <section className="analytics-drawer-kpis" aria-label="Learner summary KPIs">
                    <article className="analytics-kpi-card">
                        <span className="analytics-kpi-label">Raw Gain</span>
                        <strong className="analytics-kpi-value">
                            {learner.rawGainPct !== null ? `${learner.rawGainPct >= 0 ? "+" : ""}${learner.rawGainPct}%` : "—"}
                        </strong>
                    </article>
                    <article className="analytics-kpi-card">
                        <span className="analytics-kpi-label">Hake Gain (g)</span>
                        <strong className="analytics-kpi-value">
                            {learner.hakeGain !== null ? learner.hakeGain.toFixed(3) : "—"}
                        </strong>
                    </article>
                    <article className="analytics-kpi-card">
                        <span className="analytics-kpi-label">RT Shift</span>
                        <strong className="analytics-kpi-value">
                            {learner.rtShiftMs !== null ? `${learner.rtShiftMs > 0 ? "+" : ""}${learner.rtShiftMs} ms` : "—"}
                        </strong>
                    </article>
                    <article className="analytics-kpi-card">
                        <span className="analytics-kpi-label">Curriculum</span>
                        <strong className="analytics-kpi-value">{learner.stagesCleared}/24</strong>
                        <span className="analytics-kpi-sub">{learner.practiceDrills} drills · {learner.totalXp} XP</span>
                    </article>
                </section>

                <section className="analytics-timeline-grid" aria-label="Assessment wave timeline">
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
                                        Form {wave.attempt.form_id} · Mean RT {formatRt(wave.attempt.mean_rt_ms)} · Focus blurs: {wave.attempt.focus_loss_count}
                                    </span>
                                </>
                            ) : (
                                <span className="analytics-kpi-sub">Not yet completed</span>
                            )}
                        </article>
                    ))}
                </section>

                {weakSrsPairs.length > 0 && (
                    <section className="analytics-section-card" aria-label="Weak LASA pairs in SRS">
                        <h3>Personal Weak LASA Pairs (SRS Error History)</h3>
                        <div className="analytics-weak-pairs">
                            {weakSrsPairs.map((pair) => (
                                <span key={pair.id} className="admin-chip">
                                    {pair.label} · {pair.mistakes} err / {pair.successes} ok
                                </span>
                            ))}
                        </div>
                    </section>
                )}

                <section className="analytics-section-card" aria-label="Item-by-item telemetry log">
                    <div className="analytics-section-head">
                        <h3>Item-Level Response Telemetry</h3>
                        <div className="workshop-segmented" role="tablist" aria-label="Assessment wave selector">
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
                                        <th>Modality</th>
                                        <th>Selected</th>
                                        <th>Correct Answer</th>
                                        <th>Result</th>
                                        <th>RT</th>
                                        <th>Audio</th>
                                        <th>Blur</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {activeAttempt.item_responses.map((item, idx) => (
                                        <tr key={item.item_id || idx}>
                                            <td>{idx + 1}</td>
                                            <td>{item.pair_id} (Z{item.zone_id})</td>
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
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="analytics-kpi-sub">No itemized responses recorded for this wave yet.</p>
                    )}
                </section>
            </aside>
        </div>
    );
}
