import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, RefreshCw, SlidersHorizontal, ArrowUpDown } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import TallManText from "../../components/TallManText/TallManText.jsx";
import {
    buildFullRawDatasetJson,
    buildItemLevelResponseLogCsv,
    buildPairedLearnerSummaryCsv,
    fetchAdminCohortAnalytics,
    triggerResearchDownload,
    updateAssessmentSettings
} from "../../services/assessmentService.js";
import AdminLearnerDrawer from "./AdminLearnerDrawer.jsx";
import "./AdminAnalytics.css";

function fmtPct(val) {
    return val === null || val === undefined || Number.isNaN(Number(val)) ? "—" : `${Number(val).toFixed(1)}%`;
}

function fmtGainPct(val) {
    if (val === null || val === undefined || Number.isNaN(Number(val))) return "—";
    const num = Number(val);
    return `${num > 0 ? "+" : ""}${num.toFixed(1)}%`;
}

function fmtRt(ms) {
    if (ms === null || ms === undefined || Number.isNaN(Number(ms)) || Number(ms) <= 0) return "—";
    return `${Math.round(Number(ms))} ms`;
}

function fmtRtShift(ms) {
    if (ms === null || ms === undefined || Number.isNaN(Number(ms))) return "—";
    const num = Math.round(Number(ms));
    return `${num > 0 ? "+" : ""}${num} ms`;
}

function classifyHakeBand(g) {
    if (g === null || g === undefined) return "";
    if (g >= 0.7) return "High Gain";
    if (g >= 0.3) return "Medium Gain";
    return "Low Gain";
}

function PrePostSvgChart({ kpis, learners }) {
    const paired = learners.filter((r) => r.pre && r.post).slice(0, 40);
    const columns = [
        { key: "pre", label: "Pre-Test", stats: kpis.preStats, x: 115, cls: "analytics-svg-bar-pre" },
        { key: "post", label: "Post-Test", stats: kpis.postStats, x: 265, cls: "analytics-svg-bar-post" },
        { key: "retention", label: "1-Wk Retention", stats: kpis.retentionStats, x: 415, cls: "analytics-svg-bar-ret" }
    ];
    const plotTop = 20;
    const plotBottom = 205;
    const plotHeight = plotBottom - plotTop;
    const yForPct = (pct) => plotBottom - (Math.max(0, Math.min(100, pct)) / 100) * plotHeight;

    return (
        <svg className="analytics-svg" viewBox="0 0 560 245" role="img" aria-label="Pre-Test, Post-Test, and Retention Score Distribution" data-testid="svg-pre-post-chart">
            {[0, 25, 50, 75, 100].map((tick) => {
                const y = yForPct(tick);
                return (
                    <g key={tick}>
                        <line x1="48" y1={y} x2="532" y2={y} className="analytics-svg-grid" />
                        <text x="40" y={y + 4} textAnchor="end" className="analytics-svg-label">{tick}%</text>
                    </g>
                );
            })}
            <line x1="48" y1={plotBottom} x2="532" y2={plotBottom} className="analytics-svg-axis" />

            {/* Mean bars & min-max range whiskers */}
            {columns.map((col) => {
                const mean = col.stats?.meanPct;
                const min = col.stats?.minPct;
                const max = col.stats?.maxPct;
                return (
                    <g key={col.key}>
                        {mean !== null && (
                            <>
                                <rect
                                    x={col.x - 30}
                                    y={yForPct(mean)}
                                    width="60"
                                    height={Math.max(2, plotBottom - yForPct(mean))}
                                    rx="6"
                                    className={col.cls}
                                />
                                {min !== null && max !== null && (
                                    <g className="analytics-svg-whisker">
                                        <line x1={col.x} y1={yForPct(max)} x2={col.x} y2={yForPct(min)} />
                                        <line x1={col.x - 10} y1={yForPct(max)} x2={col.x + 10} y2={yForPct(max)} />
                                        <line x1={col.x - 10} y1={yForPct(min)} x2={col.x + 10} y2={yForPct(min)} />
                                    </g>
                                )}
                                <text x={col.x} y={Math.max(14, yForPct(mean) - 8)} textAnchor="middle" className="analytics-svg-value">
                                    {mean.toFixed(1)}%
                                </text>
                            </>
                        )}
                        <text x={col.x} y="226" textAnchor="middle" className="analytics-svg-label">
                            {col.label} (n={col.stats?.n || 0})
                        </text>
                    </g>
                );
            })}

            {/* Individual paired learner trajectories */}
            {paired.map((row) => {
                const pts = [
                    `${115},${yForPct(row.pre.percentage)}`,
                    `${265},${yForPct(row.post.percentage)}`
                ];
                if (row.retention) pts.push(`${415},${yForPct(row.retention.percentage)}`);
                return (
                    <g key={row.userId}>
                        <polyline points={pts.join(" ")} className="analytics-svg-trajectory" />
                        <circle cx="115" cy={yForPct(row.pre.percentage)} r="3.5" className="analytics-svg-dot-pre" />
                        <circle cx="265" cy={yForPct(row.post.percentage)} r="3.5" className="analytics-svg-dot-post" />
                        {row.retention && (
                            <circle cx="415" cy={yForPct(row.retention.percentage)} r="3.5" className="analytics-svg-dot-ret" />
                        )}
                    </g>
                );
            })}
        </svg>
    );
}

function ModalitySvgChart({ modalityBreakdown }) {
    const shortLabels = {
        visual_tml: "Official TML",
        partner_match: "Partner Match",
        audio_hvpt: "Sound-Alike",
        lowercase_baseline: "Lowercase"
    };
    const plotBottom = 195;
    const plotTop = 20;
    const plotHeight = plotBottom - plotTop;
    const yForPct = (pct) => plotBottom - (Math.max(0, Math.min(100, pct)) / 100) * plotHeight;
    const centers = [105, 225, 345, 465];

    return (
        <svg className="analytics-svg" viewBox="0 0 560 230" role="img" aria-label="Accuracy by Question Modality (Pre-Test vs Post-Test)" data-testid="svg-modality-zone-chart">
            {[0, 25, 50, 75, 100].map((tick) => {
                const y = yForPct(tick);
                return (
                    <g key={tick}>
                        <line x1="46" y1={y} x2="532" y2={y} className="analytics-svg-grid" />
                        <text x="38" y={y + 4} textAnchor="end" className="analytics-svg-label">{tick}%</text>
                    </g>
                );
            })}
            <line x1="46" y1={plotBottom} x2="532" y2={plotBottom} className="analytics-svg-axis" />

            {modalityBreakdown.map((mod, idx) => {
                const cx = centers[idx];
                const prePct = mod.pre?.accuracyPct;
                const postPct = mod.post?.accuracyPct;
                return (
                    <g key={mod.modality}>
                        {prePct !== null && (
                            <>
                                <rect
                                    x={cx - 32}
                                    y={yForPct(prePct)}
                                    width="26"
                                    height={Math.max(2, plotBottom - yForPct(prePct))}
                                    rx="4"
                                    className="analytics-svg-bar-pre"
                                />
                                <text x={cx - 19} y={Math.max(14, yForPct(prePct) - 6)} textAnchor="middle" className="analytics-svg-label">
                                    {Math.round(prePct)}%
                                </text>
                            </>
                        )}
                        {postPct !== null && (
                            <>
                                <rect
                                    x={cx + 4}
                                    y={yForPct(postPct)}
                                    width="26"
                                    height={Math.max(2, plotBottom - yForPct(postPct))}
                                    rx="4"
                                    className="analytics-svg-bar-post"
                                />
                                <text x={cx + 17} y={Math.max(14, yForPct(postPct) - 6)} textAnchor="middle" className="analytics-svg-value">
                                    {Math.round(postPct)}%
                                </text>
                            </>
                        )}
                        <text x={cx} y="216" textAnchor="middle" className="analytics-svg-label">
                            {shortLabels[mod.modality] || mod.label}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
}

export default function AdminAnalyticsTab({ onNotice }) {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [analytics, setAnalytics] = useState(null);
    const [settingsOpen, setSettingsOpen] = useState(false);

    // Cohort filters
    const [classFilter, setClassFilter] = useState("all");
    const [formFilter, setFormFilter] = useState("all");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");

    // Settings editor draft
    const [settingsDraft, setSettingsDraft] = useState(null);
    const [savingSettings, setSavingSettings] = useState(false);

    // Pair confusion matrix controls
    const [pairSearch, setPairSearch] = useState("");
    const [pairZoneFilter, setPairZoneFilter] = useState("all");
    const [showAllPairs, setShowAllPairs] = useState(false);

    // Learner table controls
    const [learnerSearch, setLearnerSearch] = useState("");
    const [funnelFilter, setFunnelFilter] = useState("all");
    const [sortField, setSortField] = useState("lastActive");
    const [sortDir, setSortDir] = useState("desc");
    const [selectedLearner, setSelectedLearner] = useState(null);

    const loadDashboard = useCallback(async () => {
        setLoading(true);
        try {
            const data = await fetchAdminCohortAnalytics({
                currentUser: user,
                filters: {
                    classCode: classFilter,
                    assignedForm: formFilter,
                    dateFrom,
                    dateTo
                }
            });
            setAnalytics(data);
            setSettingsDraft(data.settings);
        } catch (err) {
            onNotice?.(err?.message || "Failed to load cohort analytics.");
        } finally {
            setLoading(false);
        }
    }, [user, classFilter, formFilter, dateFrom, dateTo, onNotice]);

    useEffect(() => {
        let active = true;
        const runFetch = async () => {
            try {
                const data = await fetchAdminCohortAnalytics({
                    currentUser: user,
                    filters: {
                        classCode: classFilter,
                        assignedForm: formFilter,
                        dateFrom,
                        dateTo
                    }
                });
                if (active) {
                    setAnalytics(data);
                    setSettingsDraft(data.settings);
                }
            } catch (err) {
                if (active) onNotice?.(err?.message || "Failed to load cohort analytics.");
            } finally {
                if (active) setLoading(false);
            }
        };
        runFetch();
        const refresh = () => runFetch();
        window.addEventListener("duoclongo:assessments-updated", refresh);
        window.addEventListener("duoclongo:accounts-updated", refresh);
        return () => {
            active = false;
            window.removeEventListener("duoclongo:assessments-updated", refresh);
            window.removeEventListener("duoclongo:accounts-updated", refresh);
        };
    }, [user, classFilter, formFilter, dateFrom, dateTo, onNotice]);

    const visiblePairs = useMemo(() => {
        const list = (analytics?.pairMatrix || []).filter((pair) => {
            if (pairZoneFilter !== "all" && String(pair.zoneId) !== pairZoneFilter) return false;
            if (pairSearch.trim()) {
                const q = pairSearch.trim().toLowerCase();
                return `${pair.pairId} ${pair.tallManA} ${pair.tallManB} ${pair.topDistractor || ""}`.toLowerCase().includes(q);
            }
            return true;
        });
        return showAllPairs ? list : list.slice(0, 12);
    }, [analytics?.pairMatrix, pairSearch, pairZoneFilter, showAllPairs]);

    const visibleLearners = useMemo(() => {
        const base = (analytics?.learners || []).filter((row) => {
            if (funnelFilter === "paired" && !(row.pre && row.post)) return false;
            if (funnelFilter === "complete_3wave" && !(row.pre && row.post && row.retention)) return false;
            if (funnelFilter === "missing_post" && (!row.pre || row.post)) return false;
            if (learnerSearch.trim()) {
                const q = learnerSearch.trim().toLowerCase();
                return `${row.fullName} ${row.email} ${row.username} ${row.classCode}`.toLowerCase().includes(q);
            }
            return true;
        });

        const valFor = (row) => {
            switch (sortField) {
                case "fullName": return row.fullName.toLowerCase();
                case "prePct": return row.pre?.percentage ?? -1;
                case "postPct": return row.post?.percentage ?? -1;
                case "rawGainPct": return row.rawGainPct ?? -999;
                case "hakeGain": return row.hakeGain ?? -999;
                case "retentionPct": return row.retention?.percentage ?? -1;
                case "stagesCleared": return row.stagesCleared;
                case "totalXp": return row.totalXp;
                default: return row.updatedAt || row.lastActiveDate || "";
            }
        };

        return [...base].sort((a, b) => {
            const va = valFor(a);
            const vb = valFor(b);
            if (va === vb) return 0;
            const cmp = va > vb ? 1 : -1;
            return sortDir === "asc" ? cmp : -cmp;
        });
    }, [analytics?.learners, funnelFilter, learnerSearch, sortField, sortDir]);

    const toggleSort = (field) => {
        if (sortField === field) {
            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortField(field);
            setSortDir("desc");
        }
    };

    const handleSaveSettings = async (event) => {
        event.preventDefault();
        if (!settingsDraft || savingSettings) return;
        setSavingSettings(true);
        try {
            const result = await updateAssessmentSettings(settingsDraft);
            if (result.ok) {
                onNotice?.(result.notice || "Assessment protocol settings saved.");
                await loadDashboard();
            }
        } finally {
            setSavingSettings(false);
        }
    };

    const kpis = analytics?.kpis;
    const stamp = new Date().toISOString().slice(0, 10);

    return (
        <section className="analytics-dashboard" data-testid="admin-analytics-tab" aria-label="Research Analytics Command Center">
            {/* Command & Filter Bar */}
            <header className="analytics-command-bar">
                <div className="analytics-command-top">
                    <div className="analytics-title-group">
                        <h2>Thesis Research Analytics</h2>
                        <span className="admin-chip">
                            {analytics?.sourceMode === "live" ? "Live Supabase Cohort" : "Local Demo Cohort"}
                        </span>
                        <span className="admin-chip">
                            Form Split: A={kpis?.formDistribution?.A ?? 0} · B={kpis?.formDistribution?.B ?? 0}
                        </span>
                    </div>

                    <div className="analytics-export-group">
                        <button type="button" onClick={loadDashboard} disabled={loading}>
                            <RefreshCw size={14} aria-hidden="true" />
                            <span>Refresh</span>
                        </button>
                        <button
                            type="button"
                            data-testid="toggle-assessment-settings-btn"
                            onClick={() => setSettingsOpen((o) => !o)}
                        >
                            <SlidersHorizontal size={14} aria-hidden="true" />
                            <span>Protocol Settings</span>
                        </button>
                        <button
                            type="button"
                            className="admin-primary analytics-export-btn"
                            data-testid="export-paired-summary-csv"
                            disabled={!analytics}
                            onClick={() => {
                                const csv = buildPairedLearnerSummaryCsv(analytics);
                                triggerResearchDownload(csv, `lasa-quest-paired-learner-summary-${stamp}.csv`);
                                onNotice?.("Downloaded Paired Learner Summary (.CSV).");
                            }}
                        >
                            <Download size={14} aria-hidden="true" />
                            <span>Paired Summary (.CSV)</span>
                        </button>
                        <button
                            type="button"
                            className="admin-primary analytics-export-btn"
                            data-testid="export-item-log-csv"
                            disabled={!analytics}
                            onClick={() => {
                                const csv = buildItemLevelResponseLogCsv(analytics);
                                triggerResearchDownload(csv, `lasa-quest-item-response-log-${stamp}.csv`);
                                onNotice?.("Downloaded Item-Level Response Log (.CSV).");
                            }}
                        >
                            <Download size={14} aria-hidden="true" />
                            <span>Item-Level Log (.CSV)</span>
                        </button>
                        <button
                            type="button"
                            className="analytics-export-btn"
                            data-testid="export-full-raw-json"
                            disabled={!analytics}
                            onClick={() => {
                                const json = buildFullRawDatasetJson(analytics);
                                triggerResearchDownload(json, `lasa-quest-research-dataset-${stamp}.json`, "application/json;charset=utf-8;");
                                onNotice?.("Downloaded Full Raw Dataset (.JSON).");
                            }}
                        >
                            <Download size={14} aria-hidden="true" />
                            <span>Raw Dataset (.JSON)</span>
                        </button>
                    </div>
                </div>

                {analytics?.warning && (
                    <p className="admin-notice" role="status">{analytics.warning}</p>
                )}

                <div className="analytics-filter-grid">
                    <label>
                        Class / Cohort Code
                        <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} data-testid="analytics-filter-class">
                            <option value="all">All Cohorts</option>
                            <option value="UNASSIGNED">Unassigned</option>
                            {(analytics?.availableClassCodes || []).map((code) => (
                                <option key={code} value={code}>{code}</option>
                            ))}
                        </select>
                    </label>
                    <label>
                        Assigned Form
                        <select value={formFilter} onChange={(e) => setFormFilter(e.target.value)} data-testid="analytics-filter-form">
                            <option value="all">All Counterbalanced Forms</option>
                            <option value="A">Sequence A (Pre A → Post B)</option>
                            <option value="B">Sequence B (Pre B → Post A)</option>
                        </select>
                    </label>
                    <label>
                        Date From
                        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
                    </label>
                    <label>
                        Date To
                        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
                    </label>
                    <label>
                        Funnel View
                        <select value={funnelFilter} onChange={(e) => setFunnelFilter(e.target.value)} data-testid="analytics-filter-funnel">
                            <option value="all">All Learners</option>
                            <option value="paired">Paired Pre+Post Only</option>
                            <option value="complete_3wave">Complete 3-Wave Only</option>
                            <option value="missing_post">Missing Post-Test</option>
                        </select>
                    </label>
                </div>
            </header>

            {/* Collapsible Protocol & Wave Settings */}
            {settingsOpen && settingsDraft && (
                <form className="analytics-settings-panel" onSubmit={handleSaveSettings} data-testid="assessment-settings-form">
                    <h3>Assessment Wave &amp; Protocol Configuration</h3>
                    <div className="analytics-settings-checks">
                        <label className="workshop-toggle-row">
                            <input
                                type="checkbox"
                                className="workshop-check"
                                checked={settingsDraft.requirePretestBeforeStage1}
                                onChange={(e) => setSettingsDraft((prev) => ({ ...prev, requirePretestBeforeStage1: e.target.checked }))}
                            />
                            Require Baseline Pre-Test Before Launching Stage 1
                        </label>
                        <label className="workshop-toggle-row">
                            <input
                                type="checkbox"
                                className="workshop-check"
                                checked={settingsDraft.timedModeEnabled}
                                onChange={(e) => setSettingsDraft((prev) => ({ ...prev, timedModeEnabled: e.target.checked }))}
                            />
                            Enable Optional Assessment Countdown Timer
                        </label>
                    </div>
                    <div className="analytics-settings-grid">
                        <label>
                            Post-Test Unlock (Stages Cleared)
                            <input
                                type="number"
                                min={0}
                                max={24}
                                value={settingsDraft.postTestMilestoneStages}
                                onChange={(e) => setSettingsDraft((prev) => ({ ...prev, postTestMilestoneStages: Number(e.target.value) }))}
                            />
                        </label>
                        <label>
                            Retention Delay Window (Days)
                            <input
                                type="number"
                                min={0}
                                max={90}
                                value={settingsDraft.retentionDelayDays}
                                onChange={(e) => setSettingsDraft((prev) => ({ ...prev, retentionDelayDays: Number(e.target.value) }))}
                            />
                        </label>
                        <label>
                            Retention Form Mode
                            <select
                                value={settingsDraft.retentionFormMode}
                                onChange={(e) => setSettingsDraft((prev) => ({ ...prev, retentionFormMode: e.target.value }))}
                            >
                                <option value="C">Isomorphic Form C (Zero Item Carryover)</option>
                                <option value="baseline">Repeat Learner Pre-Test Form</option>
                            </select>
                        </label>
                        <label>
                            Timer Duration (Minutes)
                            <input
                                type="number"
                                min={5}
                                max={60}
                                disabled={!settingsDraft.timedModeEnabled}
                                value={settingsDraft.timedModeMinutes}
                                onChange={(e) => setSettingsDraft((prev) => ({ ...prev, timedModeMinutes: Number(e.target.value) }))}
                            />
                        </label>
                    </div>
                    <div className="workshop-actions">
                        <button type="submit" className="admin-primary" disabled={savingSettings}>
                            {savingSettings ? "Saving..." : "Save Protocol Settings"}
                        </button>
                    </div>
                </form>
            )}

            {/* Cohort KPI Cards */}
            {kpis && (
                <section className="analytics-kpi-grid" data-testid="admin-kpi-grid" aria-label="Cohort KPI summary">
                    <article className="analytics-kpi-card">
                        <span className="analytics-kpi-label">Cohort &amp; Thesis Funnel</span>
                        <strong className="analytics-kpi-value">{kpis.totalLearners} Learners</strong>
                        <div className="analytics-funnel-list">
                            <div className="analytics-funnel-row"><span>Pre-Test Completed</span><strong>{kpis.preCompletedCount} ({kpis.preCompletedPct}%)</strong></div>
                            <div className="analytics-funnel-row"><span>Curriculum Active</span><strong>{kpis.inProgressCount}</strong></div>
                            <div className="analytics-funnel-row"><span>Post-Test Completed</span><strong>{kpis.postCompletedCount} ({kpis.postCompletedPct}%)</strong></div>
                            <div className="analytics-funnel-row"><span>1-Wk Retention</span><strong>{kpis.retentionCompletedCount} ({kpis.retentionCompletedPct}%)</strong></div>
                        </div>
                        <span className="analytics-kpi-sub">
                            Target: {kpis.completeThreeWaveCount}/{kpis.targetCompleteSample} complete (N={kpis.targetRecruitedSample} cap · {kpis.attritionPct}% attrition)
                        </span>
                    </article>

                    <article className="analytics-kpi-card" data-testid="kpi-pre-mean">
                        <span className="analytics-kpi-label">Mean Pre-Test Score</span>
                        <strong className="analytics-kpi-value is-secondary">{fmtPct(kpis.preStats.meanPct)}</strong>
                        <span className="analytics-kpi-sub">
                            SD: {kpis.preStats.sdPct !== null ? `±${kpis.preStats.sdPct}%` : "—"} · Raw: {kpis.preStats.meanRaw !== null ? `${kpis.preStats.meanRaw}/25` : "—"}
                        </span>
                        <span className="analytics-kpi-sub">
                            Median: {fmtPct(kpis.preStats.medianPct)} · Mean RT: {fmtRt(kpis.preStats.meanRtMs)}
                        </span>
                    </article>

                    <article className="analytics-kpi-card" data-testid="kpi-post-mean">
                        <span className="analytics-kpi-label">Mean Post-Test Score</span>
                        <strong className="analytics-kpi-value">{fmtPct(kpis.postStats.meanPct)}</strong>
                        <span className="analytics-kpi-sub">
                            SD: {kpis.postStats.sdPct !== null ? `±${kpis.postStats.sdPct}%` : "—"} · Raw: {kpis.postStats.meanRaw !== null ? `${kpis.postStats.meanRaw}/25` : "—"}
                        </span>
                        <span className="analytics-kpi-sub">
                            Median: {fmtPct(kpis.postStats.medianPct)} · Mean RT: {fmtRt(kpis.postStats.meanRtMs)}
                        </span>
                    </article>

                    <article className="analytics-kpi-card" data-testid="kpi-retention-mean">
                        <span className="analytics-kpi-label">1-Week Retention Score</span>
                        <strong className="analytics-kpi-value">{fmtPct(kpis.retentionStats.meanPct)}</strong>
                        <span className="analytics-kpi-sub">
                            SD: {kpis.retentionStats.sdPct !== null ? `±${kpis.retentionStats.sdPct}%` : "—"} · Raw: {kpis.retentionStats.meanRaw !== null ? `${kpis.retentionStats.meanRaw}/25` : "—"}
                        </span>
                        <span className="analytics-kpi-sub">
                            Median: {fmtPct(kpis.retentionStats.medianPct)} · Mean RT: {fmtRt(kpis.retentionStats.meanRtMs)}
                        </span>
                    </article>

                    <article className="analytics-kpi-card" data-testid="kpi-hake-gain">
                        <span className="analytics-kpi-label">Paired Gain &amp; Hake&apos;s g</span>
                        <strong className="analytics-kpi-value is-positive">
                            {fmtGainPct(kpis.meanRawGainPct)}
                        </strong>
                        <span className="analytics-kpi-sub">
                            Hake ⟨g⟩: {kpis.cohortHakeG !== null ? `${kpis.cohortHakeG.toFixed(3)} (${classifyHakeBand(kpis.cohortHakeG)})` : "—"} · n={kpis.pairedCount} paired
                        </span>
                        <span className="analytics-kpi-sub">
                            Indiv. Mean g: {kpis.meanIndividualHakeG !== null ? kpis.meanIndividualHakeG.toFixed(3) : "—"}
                        </span>
                    </article>

                    <article className="analytics-kpi-card" data-testid="kpi-rt-shift">
                        <span className="analytics-kpi-label">Response Latency Shift</span>
                        <strong className="analytics-kpi-value">{fmtRtShift(kpis.meanRtShiftMs)}</strong>
                        <span className="analytics-kpi-sub">
                            Pre RT {fmtRt(kpis.preStats.meanRtMs)} → Post RT {fmtRt(kpis.postStats.meanRtMs)}
                        </span>
                        <span className="analytics-kpi-sub">
                            Negative shift reflects faster automaticity
                        </span>
                    </article>

                    <article className="analytics-kpi-card">
                        <span className="analytics-kpi-label">Engagement &amp; SRS Telemetry</span>
                        <strong className="analytics-kpi-value">{kpis.engagement.meanStagesCleared}/24 Stages</strong>
                        <span className="analytics-kpi-sub">
                            Mean XP: {kpis.engagement.meanXp} · Drills: {kpis.engagement.meanPracticeDrills} · SRS: {kpis.engagement.meanSrsReviews}
                        </span>
                        <span className="analytics-kpi-sub">
                            Streak: {kpis.engagement.meanStreak}d · Curriculum Acc: {fmtPct(kpis.engagement.overallCurriculumAccuracyPct)}
                        </span>
                    </article>

                    <article className="analytics-kpi-card">
                        <span className="analytics-kpi-label">Form Reliability &amp; Diagnostics</span>
                        <strong className="analytics-kpi-value">
                            {kpis.kr20ByForm.A !== null || kpis.kr20ByForm.B !== null
                                ? `α=${kpis.kr20ByForm.A ?? kpis.kr20ByForm.B}`
                                : `n=${kpis.pairedDiagnostics.n}`}
                        </strong>
                        <span className="analytics-kpi-sub">
                            KR-20 A: {kpis.kr20ByForm.A ?? "—"} · B: {kpis.kr20ByForm.B ?? "—"} · C: {kpis.kr20ByForm.C ?? "—"}
                        </span>
                        <span className="analytics-kpi-sub">
                            Paired t: {kpis.pairedDiagnostics.tStat ?? "—"} · d_z: {kpis.pairedDiagnostics.cohensDz ?? "—"} · W+: {kpis.pairedDiagnostics.wilcoxonWPlus ?? "—"}
                        </span>
                    </article>
                </section>
            )}

            {/* SVG Charts */}
            {analytics && (
                <section className="analytics-charts-grid" data-testid="admin-visualizations" aria-label="Cohort charts">
                    <article className="analytics-chart-card">
                        <div className="analytics-chart-header">
                            <div>
                                <h3>Pre-Test vs. Post-Test Score Distribution &amp; Gain</h3>
                                <p className="analytics-chart-sub">Mean bars, min–max whiskers, and paired learner trajectories.</p>
                            </div>
                            <div className="analytics-legend">
                                <span className="analytics-legend-item"><span className="analytics-legend-dot is-pre" />Pre</span>
                                <span className="analytics-legend-item"><span className="analytics-legend-dot is-post" />Post</span>
                                <span className="analytics-legend-item"><span className="analytics-legend-dot is-ret" />Retention</span>
                            </div>
                        </div>
                        <PrePostSvgChart kpis={analytics.kpis} learners={analytics.learners} />
                    </article>

                    <article className="analytics-chart-card">
                        <div className="analytics-chart-header">
                            <div>
                                <h3>Accuracy by Modality &amp; Pharmacy Zone</h3>
                                <p className="analytics-chart-sub">Orthographic/acoustic skill breakdown and Zone 1–4 mastery rates.</p>
                            </div>
                            <div className="analytics-legend">
                                <span className="analytics-legend-item"><span className="analytics-legend-dot is-pre" />Pre-Test</span>
                                <span className="analytics-legend-item"><span className="analytics-legend-dot is-post" />Post-Test</span>
                            </div>
                        </div>
                        <ModalitySvgChart modalityBreakdown={analytics.modalityBreakdown} />
                        <div className="analytics-zone-bars">
                            {analytics.zoneBreakdown.map((z) => (
                                <div key={z.zoneId} className="analytics-zone-mini">
                                    <span>{z.zoneLabel}</span>
                                    <strong>Pre {fmtPct(z.pre.accuracyPct)} → Post {fmtPct(z.post.accuracyPct)}</strong>
                                    <span>Map mastery: {z.curriculumCompletionPct}%</span>
                                </div>
                            ))}
                        </div>
                    </article>
                </section>
            )}

            {/* 50-Pair Confused LASA Matrix */}
            {analytics && (
                <section className="analytics-section-card" data-testid="admin-confusion-matrix" aria-label="Top confused LASA medication pairs">
                    <div className="analytics-section-head">
                        <div>
                            <h3>Top Confused LASA Medication Pairs (All 50 Canonical Pairs)</h3>
                            <p className="analytics-chart-sub">
                                Ranked from highest Pre-Test / overall error rate to lowest, showing exact distractor confusion frequency.
                            </p>
                        </div>
                        <div className="analytics-table-controls">
                            <input
                                type="search"
                                placeholder="Search drug or pair ID..."
                                value={pairSearch}
                                onChange={(e) => setPairSearch(e.target.value)}
                            />
                            <select value={pairZoneFilter} onChange={(e) => setPairZoneFilter(e.target.value)}>
                                <option value="all">All 4 Zones</option>
                                <option value="1">Zone 1: Storage</option>
                                <option value="2">Zone 2: Shelving</option>
                                <option value="3">Zone 3: Prescription Counter</option>
                                <option value="4">Zone 4: Counseling Booth</option>
                            </select>
                            <button type="button" onClick={() => setShowAllPairs((s) => !s)}>
                                {showAllPairs ? "Show Top 12" : `Show All (${analytics.pairMatrix.length})`}
                            </button>
                        </div>
                    </div>

                    <div className="analytics-table-scroll">
                        <table className="analytics-table">
                            <thead>
                                <tr>
                                    <th>Pair</th>
                                    <th>Zone</th>
                                    <th>Pre Error %</th>
                                    <th>Curriculum Error %</th>
                                    <th>Post Error %</th>
                                    <th>Top Confused Distractor</th>
                                    <th>Mean RT</th>
                                </tr>
                            </thead>
                            <tbody>
                                {visiblePairs.map((pair) => (
                                    <tr key={pair.pairId}>
                                        <td>
                                            <TallManText name={pair.tallManA} /> ↔ <TallManText name={pair.tallManB} />
                                        </td>
                                        <td>Zone {pair.zoneId}</td>
                                        <td>{pair.preErrorPct !== null ? `${pair.preErrorPct}% (n=${pair.preN})` : "—"}</td>
                                        <td>{pair.curriculumErrorPct !== null ? `${pair.curriculumErrorPct}% (n=${pair.curriculumN})` : "—"}</td>
                                        <td>{pair.postErrorPct !== null ? `${pair.postErrorPct}% (n=${pair.postN})` : "—"}</td>
                                        <td>{pair.topDistractor ? `${pair.topDistractor} (${pair.topDistractorCount}×)` : "—"}</td>
                                        <td>{fmtRt(pair.meanRtMs)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {/* Searchable, Sortable Individual Learner Master Table */}
            {analytics && (
                <section className="analytics-section-card" data-testid="admin-learner-table" aria-label="Individual learner assessment table">
                    <div className="analytics-section-head">
                        <div>
                            <h3>Individual Learner Assessment Roster ({visibleLearners.length})</h3>
                            <p className="analytics-chart-sub">Click any learner row to inspect their complete timeline, SRS weak pairs, and item-level responses.</p>
                        </div>
                        <div className="analytics-table-controls">
                            <input
                                type="search"
                                placeholder="Search learner name, email, or class..."
                                value={learnerSearch}
                                onChange={(e) => setLearnerSearch(e.target.value)}
                                data-testid="learner-table-search"
                            />
                        </div>
                    </div>

                    <div className="analytics-table-scroll">
                        <table className="analytics-table">
                            <thead>
                                <tr>
                                    <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("fullName")}>Learner <ArrowUpDown size={12} /></button></th>
                                    <th>Email</th>
                                    <th>DOB / Age</th>
                                    <th>Cohort</th>
                                    <th>Form</th>
                                    <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("prePct")}>Pre % <ArrowUpDown size={12} /></button></th>
                                    <th>Pre RT</th>
                                    <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("postPct")}>Post % <ArrowUpDown size={12} /></button></th>
                                    <th>Post RT</th>
                                    <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("rawGainPct")}>Δ% <ArrowUpDown size={12} /></button></th>
                                    <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("hakeGain")}>Hake g <ArrowUpDown size={12} /></button></th>
                                    <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("retentionPct")}>Ret. % <ArrowUpDown size={12} /></button></th>
                                    <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("stagesCleared")}>Stages <ArrowUpDown size={12} /></button></th>
                                    <th>Drills</th>
                                    <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("totalXp")}>XP <ArrowUpDown size={12} /></button></th>
                                    <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("lastActive")}>Last Active <ArrowUpDown size={12} /></button></th>
                                </tr>
                            </thead>
                            <tbody>
                                {visibleLearners.map((row) => (
                                    <tr
                                        key={row.userId}
                                        className="analytics-learner-row"
                                        data-testid={`learner-row-${row.userId}`}
                                        onClick={() => setSelectedLearner(row)}
                                    >
                                        <td><strong>{row.fullName}</strong></td>
                                        <td>{row.email || "—"}</td>
                                        <td>{row.birthday ? `${row.birthday}${row.age !== null ? ` (${row.age})` : ""}` : "—"}</td>
                                        <td>{row.classCode}</td>
                                        <td>{row.assignedForm}</td>
                                        <td>{fmtPct(row.pre?.percentage)}</td>
                                        <td>{fmtRt(row.pre?.mean_rt_ms)}</td>
                                        <td>{fmtPct(row.post?.percentage)}</td>
                                        <td>{fmtRt(row.post?.mean_rt_ms)}</td>
                                        <td>
                                            {row.rawGainPct !== null ? (
                                                <span className={`analytics-gain-chip ${row.rawGainPct >= 0 ? "is-positive" : "is-negative"}`}>
                                                    {fmtGainPct(row.rawGainPct)}
                                                </span>
                                            ) : "—"}
                                        </td>
                                        <td>{row.hakeGain !== null ? row.hakeGain.toFixed(3) : "—"}</td>
                                        <td>{fmtPct(row.retention?.percentage)}</td>
                                        <td>{row.stagesCleared}/24</td>
                                        <td>{row.practiceDrills}</td>
                                        <td>{row.totalXp}</td>
                                        <td>{row.lastActiveDate || "—"}</td>
                                    </tr>
                                ))}
                                {!visibleLearners.length && (
                                    <tr>
                                        <td colSpan={16}>No learner records match the active filters.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            <AdminLearnerDrawer
                learner={selectedLearner}
                onClose={() => setSelectedLearner(null)}
            />
        </section>
    );
}
