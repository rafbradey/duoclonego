import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router";
import { Archive, Download, Eye, EyeOff, FlaskConical, RefreshCw, SlidersHorizontal, Trash2, ArrowUpDown } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { isLegacyAssessmentAdminDefaultOpen } from "../../config/featureFlags.js";
import TallManText from "../../components/TallManText/TallManText.jsx";
import {
    buildFullRawDatasetJson,
    buildItemLevelResponseLogCsv,
    buildLearnerActivitySummaryCsv,
    buildPairConfusionMatrixCsv,
    buildPairedLearnerSummaryCsv,
    fetchAdminCohortAnalytics,
    triggerResearchDownload,
    updateAssessmentSettings
} from "../../services/assessmentService.js";
import {
    purgeLocalSampleCohort,
    seedLocalSampleCohort,
    setIncludeLocalSamplePreference
} from "../../utils/localSampleCohort.js";
import AdminLearnerDrawer from "./AdminLearnerDrawer.jsx";
import "./AdminAnalytics.css";

function fmtPct(val) {
    return val === null || val === undefined || !Number.isFinite(Number(val)) ? "—" : `${Number(val).toFixed(1)}%`;
}

function fmtGainPct(val) {
    if (val === null || val === undefined || !Number.isFinite(Number(val))) return "—";
    const num = Number(val);
    return `${num > 0 ? "+" : ""}${num.toFixed(1)} pp`;
}

function fmtRt(ms) {
    if (ms === null || ms === undefined || !Number.isFinite(Number(ms)) || Number(ms) <= 0) return "—";
    return `${Math.round(Number(ms))} ms`;
}

function fmtRtShift(ms) {
    if (ms === null || ms === undefined || !Number.isFinite(Number(ms))) return "—";
    const num = Math.round(Number(ms));
    return `${num > 0 ? "+" : ""}${num} ms`;
}

function PrePostSvgChart({ kpis, learners }) {
    const paired = learners.filter((r) => r.pre && r.post).slice(0, 40);
    const columns = [
        { key: "pre", label: "Pre-Test", stats: kpis.preStats, x: 115, cls: "analytics-svg-bar-pre" },
        { key: "post", label: "Post-Test", stats: kpis.postStats, x: 265, cls: "analytics-svg-bar-post" },
        { key: "retention", label: "Retention", stats: kpis.retentionStats, x: 415, cls: "analytics-svg-bar-ret" }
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
    const location = useLocation();
    const [loading, setLoading] = useState(true);
    const [analytics, setAnalytics] = useState(null);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [showLegacyAssessments, setShowLegacyAssessments] = useState(() => isLegacyAssessmentAdminDefaultOpen(location.search));

    // Cohort filters
    const [classFilter, setClassFilter] = useState("all");
    const [formFilter, setFormFilter] = useState("all");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [activityFilter, setActivityFilter] = useState("all");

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
    const [includeSampleOverride, setIncludeSampleOverride] = useState(null);

    const loadDashboard = useCallback(async (overrideSample = includeSampleOverride) => {
        setLoading(true);
        try {
            const data = await fetchAdminCohortAnalytics({
                currentUser: user,
                filters: {
                    classCode: classFilter,
                    assignedForm: formFilter,
                    dateFrom,
                    dateTo
                },
                includeLocalSample: overrideSample
            });
            setAnalytics(data);
            setSettingsDraft(data.settings);
        } catch (err) {
            onNotice?.(err?.message || "Failed to load cohort analytics.");
        } finally {
            setLoading(false);
        }
    }, [user, classFilter, formFilter, dateFrom, dateTo, includeSampleOverride, onNotice]);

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
                    },
                    includeLocalSample: includeSampleOverride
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
    }, [user, classFilter, formFilter, dateFrom, dateTo, includeSampleOverride, onNotice]);

    const visiblePairs = useMemo(() => {
        const list = (analytics?.pairMatrix || []).filter((pair) => {
            if (!showLegacyAssessments && pair.zoneId === null) return false;
            if (pairZoneFilter !== "all" && String(pair.zoneId) !== pairZoneFilter) return false;
            if (pairSearch.trim()) {
                const q = pairSearch.trim().toLowerCase();
                return `${pair.pairId} ${pair.tallManA} ${pair.tallManB} ${pair.topDistractor || ""}`.toLowerCase().includes(q);
            }
            return true;
        });
        const sorted = showLegacyAssessments
            ? list
            : [...list].sort((a, b) => {
                const errDiff = (b.curriculumErrorPct ?? -1) - (a.curriculumErrorPct ?? -1);
                if (errDiff !== 0) return errDiff;
                const nDiff = (b.curriculumN ?? 0) - (a.curriculumN ?? 0);
                if (nDiff !== 0) return nDiff;
                return (a.zoneId ?? 99) - (b.zoneId ?? 99);
            });
        return showAllPairs ? sorted : sorted.slice(0, 12);
    }, [analytics?.pairMatrix, pairSearch, pairZoneFilter, showAllPairs, showLegacyAssessments]);

    const totalEligiblePairs = useMemo(() => {
        return (analytics?.pairMatrix || []).filter((pair) => showLegacyAssessments || pair.zoneId !== null).length;
    }, [analytics?.pairMatrix, showLegacyAssessments]);

    const visibleLearners = useMemo(() => {
        const base = (analytics?.learners || []).filter((row) => {
            if (activityFilter === "active_stages" && row.stagesCleared <= 0) return false;
            if (activityFilter === "has_practice" && row.practiceDrills <= 0) return false;
            if (activityFilter === "not_started" && row.stagesCleared > 0) return false;
            if (showLegacyAssessments) {
                if (funnelFilter === "paired" && !(row.pre && row.post)) return false;
                if (funnelFilter === "complete_3wave" && !(row.pre && row.post && row.retention)) return false;
                if (funnelFilter === "missing_post" && (!row.pre || row.post)) return false;
            }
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
                case "totalStars": return row.totalStars ?? 0;
                case "curriculumAccuracyPct": return row.curriculumAccuracyPct ?? -1;
                case "practiceDrills": return row.practiceDrills;
                case "srsReviews": return row.srsReviews;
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
    }, [analytics?.learners, activityFilter, funnelFilter, learnerSearch, sortField, sortDir, showLegacyAssessments]);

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
    const zoneNames = ["Zone 1: Storage", "Zone 2: Shelving", "Zone 3: Prescription Counter", "Zone 4: Counseling Booth"];

    return (
        <section className="analytics-dashboard" data-testid="admin-analytics-tab" aria-label="Learner Activity & Research Analytics Command Center">
            {/* Command & Filter Bar */}
            <header className="analytics-command-bar">
                <div className="analytics-command-top">
                    <div className="analytics-title-group">
                        <h2>Learner Activity &amp; Research Analytics</h2>
                        <span className="admin-chip">
                            {analytics?.sourceMode === "live" ? "Live Supabase Cohort" : "Local Demo Cohort"}
                        </span>
                        <span className="admin-chip">
                            {kpis?.totalLearners ?? 0} Learners · {kpis?.engagement?.activeLearnersCount ?? 0} Active
                        </span>
                        {analytics?.localSampleMeta?.includeSample && <span className="analytics-sample-badge">VIEW INCLUDES LOCAL SAMPLE</span>}
                    </div>

                    <div className="analytics-export-group">
                        <button type="button" onClick={() => loadDashboard()} disabled={loading}>
                            <RefreshCw size={14} aria-hidden="true" />
                            <span>Refresh</span>
                        </button>
                        <button
                            type="button"
                            className="admin-primary analytics-export-btn"
                            data-testid="export-activity-summary-csv"
                            disabled={!analytics}
                            onClick={() => {
                                const csv = buildLearnerActivitySummaryCsv(analytics);
                                triggerResearchDownload(csv, `lasa-quest-learner-activity-${stamp}.csv`);
                                onNotice?.("Downloaded Learner Activity Summary (.CSV) for SPSS/Excel joining.");
                            }}
                        >
                            <Download size={14} aria-hidden="true" />
                            <span>Learner Activity (.CSV)</span>
                        </button>
                        <button
                            type="button"
                            className="admin-primary analytics-export-btn"
                            data-testid="export-confusion-matrix-csv"
                            disabled={!analytics}
                            onClick={() => {
                                const csv = buildPairConfusionMatrixCsv(analytics, { includeLegacy: showLegacyAssessments });
                                triggerResearchDownload(csv, `lasa-quest-confusion-matrix-${stamp}.csv`);
                                onNotice?.("Downloaded LASA Pair Confusion Matrix (.CSV).");
                            }}
                        >
                            <Download size={14} aria-hidden="true" />
                            <span>Confusion Matrix (.CSV)</span>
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

                <div className="analytics-filter-grid is-activity-grid">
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
                        Activity Status
                        <select value={activityFilter} onChange={(e) => setActivityFilter(e.target.value)} data-testid="analytics-filter-activity">
                            <option value="all">All Learners</option>
                            <option value="active_stages">Active (1+ Stages Cleared)</option>
                            <option value="has_practice">Has Practice Drills</option>
                            <option value="not_started">0 Stages Cleared</option>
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
                </div>
            </header>

            {/* Active Gameplay & Learning Telemetry KPI Grid (Works cleanly even with 0 legacy in-app assessments) */}
            {kpis && (
                <section className="analytics-kpi-grid" data-testid="admin-activity-kpi-grid" aria-label="Active gameplay and learning telemetry">
                    <article className="analytics-kpi-card" data-testid="kpi-active-learners">
                        <span className="analytics-kpi-label">Tracked Learners</span>
                        <strong className="analytics-kpi-value">{kpis.totalLearners} Learners</strong>
                        <span className="analytics-kpi-sub">
                            {kpis.engagement.activeLearnersCount} active in curriculum · {kpis.engagement.practiceActiveCount} with Practice drills
                        </span>
                        <span className="analytics-kpi-sub">
                            Export matches Paper / Google Docs scores by Email, Full Name &amp; Class Code.
                        </span>
                    </article>

                    <article className="analytics-kpi-card" data-testid="kpi-stage-progress">
                        <span className="analytics-kpi-label">Stage &amp; Star Progress</span>
                        <strong className="analytics-kpi-value">{kpis.engagement.meanStagesCleared} / 24 Stages</strong>
                        <span className="analytics-kpi-sub">
                            Total Stages Cleared: {kpis.engagement.totalStagesCleared} · Mean Stars: {kpis.engagement.meanStars}/96
                        </span>
                        <span className="analytics-kpi-sub">
                            Mean XP: {kpis.engagement.meanXp} · Mean Streak: {kpis.engagement.meanStreak}d
                        </span>
                    </article>

                    <article className="analytics-kpi-card" data-testid="kpi-curriculum-accuracy">
                        <span className="analytics-kpi-label">Curriculum Accuracy</span>
                        <strong className="analytics-kpi-value is-positive">{fmtPct(kpis.engagement.overallCurriculumAccuracyPct)}</strong>
                        <span className="analytics-kpi-sub">
                            {kpis.engagement.totalCurriculumCorrect} correct / {kpis.engagement.totalCurriculumAnswered} answered
                        </span>
                        <span className="analytics-kpi-sub">
                            Captured across all Stages, Unit Mastery &amp; Practice drills.
                        </span>
                    </article>

                    <article className="analytics-kpi-card" data-testid="kpi-practice-srs">
                        <span className="analytics-kpi-label">Practice &amp; SRS Telemetry</span>
                        <strong className="analytics-kpi-value is-secondary">{kpis.engagement.meanPracticeDrills} Drills / Learner</strong>
                        <span className="analytics-kpi-sub">
                            Total SRS Reviews: {kpis.engagement.totalSrsReviews} ({kpis.engagement.meanSrsReviews} avg)
                        </span>
                        <span className="analytics-kpi-sub">
                            Recorded LASA Confusions (Mistakes): {kpis.engagement.totalSrsMistakes}
                        </span>
                    </article>
                </section>
            )}

            {/* Zone 1-4 Curriculum Completion Overview */}
            {analytics?.zoneBreakdown && (
                <section className="analytics-section-card" data-testid="admin-zone-progress" aria-label="Zone 1 to 4 curriculum completion">
                    <div className="analytics-section-head">
                        <div>
                            <h3>Pharmacy Zone Curriculum Progress (Zones 1–4)</h3>
                            <p className="analytics-chart-sub">Average Stage completion percentage across the 4 core pharmacy zones (24 Stages total).</p>
                        </div>
                    </div>
                    <div className="analytics-zone-bars">
                        {analytics.zoneBreakdown.map((z, idx) => (
                            <div key={z.zoneId} className="analytics-zone-mini">
                                <span>{zoneNames[idx] || z.zoneLabel}</span>
                                <strong>{z.curriculumCompletionPct}% Stages Cleared</strong>
                                <div className="analytics-zone-track" aria-hidden="true">
                                    <span style={{ width: `${Math.min(100, Math.max(0, Number(z.curriculumCompletionPct) || 0))}%` }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* 50-Pair Confused LASA Matrix */}
            {analytics && (
                <section className="analytics-section-card" data-testid="admin-confusion-matrix" aria-label="Top confused LASA medication pairs">
                    <div className="analytics-section-head">
                        <div>
                            <h3>{showLegacyAssessments ? "Top Confused LASA Medication Pairs (Curriculum & Legacy In-App)" : "LASA Medication Pair Confusion Matrix (50 Core Pairs)"}</h3>
                            <p className="analytics-chart-sub">
                                {showLegacyAssessments
                                    ? "Includes both live curriculum SRS errors and legacy in-app Pre/Post assessment distractor logs."
                                    : "Ranked by highest in-app curriculum & SRS error rate across all active learners."}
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
                                <option value="all">{showLegacyAssessments ? "All Zones & Held-Out" : "All 4 Core Zones"}</option>
                                <option value="1">Zone 1: Storage</option>
                                <option value="2">Zone 2: Shelving</option>
                                <option value="3">Zone 3: Prescription Counter</option>
                                <option value="4">Zone 4: Counseling Booth</option>
                            </select>
                            <button type="button" onClick={() => setShowAllPairs((s) => !s)}>
                                {showAllPairs ? "Show Top 12" : `Show All (${totalEligiblePairs})`}
                            </button>
                        </div>
                    </div>

                    <div className="analytics-table-scroll">
                        <table className="analytics-table">
                            <thead>
                                <tr>
                                    <th>Pair</th>
                                    <th>Zone</th>
                                    <th>Curriculum Error %</th>
                                    <th>SRS Mistakes</th>
                                    <th>SRS Successes</th>
                                    {showLegacyAssessments && <th>Legacy Pre Err %</th>}
                                    {showLegacyAssessments && <th>Legacy Post Err %</th>}
                                    {showLegacyAssessments && <th>Top Confused Distractor</th>}
                                    {showLegacyAssessments && <th>Legacy Mean RT</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {visiblePairs.map((pair) => (
                                    <tr key={pair.pairId}>
                                        <td>
                                            <TallManText name={pair.tallManA} /> ↔ <TallManText name={pair.tallManB} />
                                        </td>
                                        <td>{pair.zoneId ? `Zone ${pair.zoneId}` : "Held-Out Transfer"}</td>
                                        <td>{pair.curriculumErrorPct !== null ? `${pair.curriculumErrorPct}% (n=${pair.curriculumN})` : "—"}</td>
                                        <td>{pair.curriculumErrors ?? 0}</td>
                                        <td>{pair.curriculumSuccesses ?? 0}</td>
                                        {showLegacyAssessments && <td>{pair.preErrorPct !== null ? `${pair.preErrorPct}% (n=${pair.preN})` : "—"}</td>}
                                        {showLegacyAssessments && <td>{pair.postErrorPct !== null ? `${pair.postErrorPct}% (n=${pair.postN})` : "—"}</td>}
                                        {showLegacyAssessments && <td>{pair.topDistractor ? `${pair.topDistractor} (${pair.topDistractorCount}×)` : "—"}</td>}
                                        {showLegacyAssessments && <td>{fmtRt(pair.meanRtMs)}</td>}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {/* Searchable, Sortable Individual Learner Master Table */}
            {analytics && (
                <section className="analytics-section-card" data-testid="admin-learner-table" aria-label="Individual learner activity roster">
                    <div className="analytics-section-head">
                        <div>
                            <h3>Individual Learner Activity Roster ({visibleLearners.length})</h3>
                            <p className="analytics-chart-sub">Click any learner row to inspect their gameplay milestones, SRS weak pairs, and telemetry history.</p>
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
                                    <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("stagesCleared")}>Stages <ArrowUpDown size={12} /></button></th>
                                    <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("totalStars")}>Stars <ArrowUpDown size={12} /></button></th>
                                    <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("curriculumAccuracyPct")}>Accuracy <ArrowUpDown size={12} /></button></th>
                                    <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("practiceDrills")}>Drills <ArrowUpDown size={12} /></button></th>
                                    <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("srsReviews")}>SRS <ArrowUpDown size={12} /></button></th>
                                    <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("totalXp")}>XP <ArrowUpDown size={12} /></button></th>
                                    {showLegacyAssessments && <th>Form</th>}
                                    {showLegacyAssessments && <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("prePct")}>Legacy Pre % <ArrowUpDown size={12} /></button></th>}
                                    {showLegacyAssessments && <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("postPct")}>Legacy Post % <ArrowUpDown size={12} /></button></th>}
                                    {showLegacyAssessments && <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("rawGainPct")}>Δpp <ArrowUpDown size={12} /></button></th>}
                                    {showLegacyAssessments && <th><button type="button" className="analytics-sort-btn" onClick={() => toggleSort("retentionPct")}>Ret. % <ArrowUpDown size={12} /></button></th>}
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
                                        <td>
                                            <button type="button" onClick={() => setSelectedLearner(row)}>{row.fullName}</button>
                                            {row.isLocalSample && (
                                                <span className="analytics-sample-badge" data-testid="local-sample-badge">LOCAL SAMPLE</span>
                                            )}
                                        </td>
                                        <td>{row.email || "—"}</td>
                                        <td>{row.birthday ? `${row.birthday}${row.age !== null ? ` (${row.age})` : ""}` : "—"}</td>
                                        <td>{row.classCode}</td>
                                        <td>{row.stagesCleared}/24</td>
                                        <td>{row.totalStars ?? 0}/96</td>
                                        <td>{fmtPct(row.curriculumAccuracyPct)}</td>
                                        <td>{row.practiceDrills}</td>
                                        <td>{row.srsReviews}</td>
                                        <td>{row.totalXp}</td>
                                        {showLegacyAssessments && <td>{row.assignedForm}</td>}
                                        {showLegacyAssessments && <td>{fmtPct(row.pre?.percentage)}</td>}
                                        {showLegacyAssessments && <td>{fmtPct(row.post?.percentage)}</td>}
                                        {showLegacyAssessments && (
                                            <td>
                                                {row.rawGainPct !== null ? (
                                                    <span className={`analytics-gain-chip ${row.rawGainPct >= 0 ? "is-positive" : "is-negative"}`}>
                                                        {fmtGainPct(row.rawGainPct)}
                                                    </span>
                                                ) : "—"}
                                            </td>
                                        )}
                                        {showLegacyAssessments && <td>{fmtPct(row.retention?.percentage)}</td>}
                                        <td>{row.lastActiveDate || "—"}</td>
                                    </tr>
                                ))}
                                {!visibleLearners.length && (
                                    <tr>
                                        <td colSpan={showLegacyAssessments ? 16 : 11}>No learner records match the active filters.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {/* Deprecated Legacy In-App Assessment Section (Hidden by default in deployed/production builds) */}
            <section
                className="analytics-legacy-shell"
                data-testid="legacy-assessment-section"
                aria-label="Deprecated legacy in-app assessment data"
            >
                <div className="analytics-legacy-banner">
                    <div className="analytics-legacy-copy">
                        <span className="analytics-deprecated-badge" data-testid="legacy-assessment-deprecated-badge">
                            <Archive size={13} aria-hidden="true" />
                            <span>DEPRECATED — Assessments Moved to Paper / Google Docs</span>
                        </span>
                        <p className="analytics-chart-sub">
                            Formal study instruments (25-item Pre-Test, 25-item Immediate Post-Test, 25-item 1-Week Follow-Up Test, and 16-item PSSUQ) are administered externally via Paper / Google Docs. Legacy in-app assessment panels remain archived here for historical/sample review only.
                        </p>
                    </div>
                    <button
                        type="button"
                        className="analytics-legacy-toggle-btn"
                        data-testid="toggle-legacy-assessments-btn"
                        aria-expanded={showLegacyAssessments}
                        onClick={() => setShowLegacyAssessments((open) => !open)}
                    >
                        {showLegacyAssessments ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
                        <span>{showLegacyAssessments ? "Hide Legacy In-App Assessment Data" : "Show Legacy In-App Assessment Data"}</span>
                    </button>
                </div>

                {showLegacyAssessments && (
                    <div className="analytics-legacy-body" data-testid="legacy-assessment-content">
                        <div className="analytics-legacy-controls-bar">
                            <div className="analytics-title-group">
                                <h3>Legacy In-App Assessment Analytics (Archived v3 Engine)</h3>
                                <span className="admin-chip">
                                    Form Split: A={kpis?.formDistribution?.A ?? 0} · B={kpis?.formDistribution?.B ?? 0}
                                </span>
                            </div>
                            <div className="analytics-export-group">
                                <button
                                    type="button"
                                    data-testid="toggle-assessment-settings-btn"
                                    onClick={() => setSettingsOpen((o) => !o)}
                                >
                                    <SlidersHorizontal size={14} aria-hidden="true" />
                                    <span>Legacy Protocol Settings</span>
                                </button>
                                <button
                                    type="button"
                                    className="analytics-export-btn"
                                    data-testid="export-paired-summary-csv"
                                    disabled={!analytics}
                                    onClick={() => {
                                        const csv = buildPairedLearnerSummaryCsv(analytics);
                                        triggerResearchDownload(csv, `lasa-quest-legacy-paired-summary-${stamp}.csv`);
                                        onNotice?.("Downloaded Legacy Paired Assessment Summary (.CSV).");
                                    }}
                                >
                                    <Download size={14} aria-hidden="true" />
                                    <span>Legacy Paired Summary (.CSV)</span>
                                </button>
                                <button
                                    type="button"
                                    className="analytics-export-btn"
                                    data-testid="export-item-log-csv"
                                    disabled={!analytics}
                                    onClick={() => {
                                        const csv = buildItemLevelResponseLogCsv(analytics);
                                        triggerResearchDownload(csv, `lasa-quest-legacy-item-log-${stamp}.csv`);
                                        onNotice?.("Downloaded Legacy Item-Level Response Log (.CSV).");
                                    }}
                                >
                                    <Download size={14} aria-hidden="true" />
                                    <span>Legacy Item-Level Log (.CSV)</span>
                                </button>
                            </div>
                        </div>

                        {analytics?.excludedHistoricalAttemptCount > 0 && (
                            <p className="admin-notice" role="status">{analytics.excludedHistoricalAttemptCount} historical attempts are preserved and excluded from the archived v3 protocol.</p>
                        )}

                        <div className="analytics-filter-grid is-legacy-filter-grid">
                            <label>
                                Assigned Form (Legacy)
                                <select value={formFilter} onChange={(e) => setFormFilter(e.target.value)} data-testid="analytics-filter-form">
                                    <option value="all">All Counterbalanced Forms</option>
                                    <option value="A">Sequence A (Pre A → Post B)</option>
                                    <option value="B">Sequence B (Pre B → Post A)</option>
                                </select>
                            </label>
                            <label>
                                Legacy Funnel View
                                <select value={funnelFilter} onChange={(e) => setFunnelFilter(e.target.value)} data-testid="analytics-filter-funnel">
                                    <option value="all">All Learners</option>
                                    <option value="paired">Paired Pre+Post Only</option>
                                    <option value="complete_3wave">Complete 3-Wave Only</option>
                                    <option value="missing_post">Missing Post-Test</option>
                                </select>
                            </label>
                        </div>

                        {/* Local-Only Synthetic Sample Cohort Toolbar (localStorage ONLY — zero Supabase writes) */}
                        <div className="analytics-sample-toolbar" data-testid="local-sample-toolbar" role="region" aria-label="Local sample cohort controls">
                            <div className="analytics-sample-info">
                                <span className="analytics-sample-pill">
                                    <FlaskConical size={13} aria-hidden="true" />
                                    <span>Local Sample Data (Demo Only)</span>
                                </span>
                                <span className="analytics-kpi-sub">
                                    {analytics?.localSampleMeta?.hasSample
                                        ? `${analytics.localSampleMeta.sampleLearnerCount} synthetic learners (${analytics.localSampleMeta.sampleAttemptCount} wave logs) stored strictly in localStorage — zero Supabase writes.`
                                        : "Seed 20 realistic synthetic learners locally in localStorage to preview legacy charts, confusion matrix & CSV exports without touching Supabase."}
                                </span>
                            </div>
                            <div className="analytics-sample-actions">
                                <button
                                    type="button"
                                    className="admin-primary"
                                    data-testid="seed-local-sample-btn"
                                    onClick={() => {
                                        try {
                                            const dataset = seedLocalSampleCohort({ seed: Date.now() });
                                            setIncludeSampleOverride(true);
                                            onNotice?.(`Seeded ${dataset.profiles.length} local sample learners in localStorage (0 Supabase writes).`);
                                        } catch (error) { onNotice?.(error.message); }
                                    }}
                                >
                                    {analytics?.localSampleMeta?.hasSample ? "Regenerate Sample" : "Seed Local Sample Cohort"}
                                </button>
                                {analytics?.localSampleMeta?.hasSample && (
                                    <>
                                        <label className="workshop-toggle-row analytics-sample-toggle">
                                            <input
                                                type="checkbox"
                                                className="workshop-check"
                                                data-testid="include-local-sample-toggle"
                                                checked={Boolean(analytics.localSampleMeta.includeSample)}
                                                onChange={(e) => {
                                                    const checked = e.target.checked;
                                                    setIncludeLocalSamplePreference(checked);
                                                    setIncludeSampleOverride(checked);
                                                    loadDashboard(checked);
                                                }}
                                            />
                                            <span>Include Local Sample in View</span>
                                        </label>
                                        <button
                                            type="button"
                                            className="analytics-purge-btn"
                                            data-testid="purge-local-sample-btn"
                                            onClick={() => {
                                                const result = purgeLocalSampleCohort();
                                                if (!result.ok) { onNotice?.(result.error); return; }
                                                setIncludeSampleOverride(false);
                                                setSelectedLearner((prev) => (prev?.isLocalSample ? null : prev));
                                                onNotice?.("Purged local sample cohort from localStorage.");
                                            }}
                                        >
                                            <Trash2 size={14} aria-hidden="true" />
                                            <span>Purge Local Sample Data</span>
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Collapsible Legacy Protocol & Wave Settings */}
                        {settingsOpen && settingsDraft && (
                            <form className="analytics-settings-panel" onSubmit={handleSaveSettings} data-testid="assessment-settings-form">
                                <h3>Legacy Study Settings &amp; Wave Protocol Configuration</h3>
                                <div className="analytics-settings-grid">
                                    <label>
                                        Pre-Test Gate Mode (Archived)
                                        <select
                                            data-testid="setting-pretest-gate-mode"
                                            value={settingsDraft.preTestGateMode || (settingsDraft.requirePretestBeforeStage1 ? "required" : "recommended")}
                                            onChange={(e) => {
                                                const mode = e.target.value === "required" ? "required" : "recommended";
                                                setSettingsDraft((prev) => ({
                                                    ...prev,
                                                    preTestGateMode: mode,
                                                    requirePretestBeforeStage1: mode === "required"
                                                }));
                                            }}
                                        >
                                            <option value="recommended">Recommended</option>
                                            <option value="required">Required</option>
                                        </select>
                                    </label>
                                    <label>
                                        Post-Test Unlock Threshold: Stages Required
                                        <input
                                            type="number"
                                            data-testid="setting-posttest-threshold"
                                            min={0}
                                            max={24}
                                            value={settingsDraft.postTestStageThreshold ?? 12}
                                            onChange={(e) => {
                                                const val = Number(e.target.value);
                                                setSettingsDraft((prev) => ({
                                                    ...prev,
                                                    postTestStageThreshold: val
                                                }));
                                            }}
                                        />
                                    </label>
                                    <label>
                                        Follow-Up Retention Window
                                        <input data-testid="setting-retention-window" value="48 Hours (2 Days)" readOnly aria-readonly="true" />
                                    </label>
                                </div>
                                <div className="workshop-actions">
                                    <button type="submit" className="admin-primary" disabled={savingSettings} data-testid="save-study-settings-btn">
                                        {savingSettings ? "Saving..." : "Save Legacy Settings"}
                                    </button>
                                </div>
                            </form>
                        )}

                        {/* Legacy In-App Assessment KPI Cards */}
                        {kpis && (
                            <section className="analytics-kpi-grid" data-testid="admin-kpi-grid" aria-label="Legacy in-app assessment KPI summary">
                                <article className="analytics-kpi-card">
                                    <span className="analytics-kpi-label">Legacy Assessment Funnel</span>
                                    <strong className="analytics-kpi-value">{kpis.pairedCount} Paired</strong>
                                    <div className="analytics-funnel-list">
                                        <div className="analytics-funnel-row"><span>Pre-Test Completed</span><strong>{kpis.preCompletedCount} ({kpis.preCompletedPct}%)</strong></div>
                                        <div className="analytics-funnel-row"><span>In Progress</span><strong>{kpis.inProgressCount}</strong></div>
                                        <div className="analytics-funnel-row"><span>Post-Test Completed</span><strong>{kpis.postCompletedCount} ({kpis.postCompletedPct}%)</strong></div>
                                        <div className="analytics-funnel-row"><span>Retention</span><strong>{kpis.retentionCompletedCount} ({kpis.retentionCompletedPct}%)</strong></div>
                                    </div>
                                </article>

                                <article className="analytics-kpi-card" data-testid="kpi-pre-mean">
                                    <span className="analytics-kpi-label">Legacy Pre-Test Mean</span>
                                    <strong className="analytics-kpi-value is-secondary">{fmtPct(kpis.preStats.meanPct)}</strong>
                                    <span className="analytics-kpi-sub">
                                        SD: {kpis.preStats.sdPct !== null ? `±${kpis.preStats.sdPct}%` : "—"} · Raw: {kpis.preStats.meanRaw !== null ? `${kpis.preStats.meanRaw}/${kpis.maxScore || 12}` : "—"}
                                    </span>
                                    <span className="analytics-kpi-sub">
                                        Median: {fmtPct(kpis.preStats.medianPct)} · Mean RT: {fmtRt(kpis.preStats.meanRtMs)}
                                    </span>
                                </article>

                                <article className="analytics-kpi-card" data-testid="kpi-post-mean">
                                    <span className="analytics-kpi-label">Legacy Post-Test Mean</span>
                                    <strong className="analytics-kpi-value">{fmtPct(kpis.postStats.meanPct)}</strong>
                                    <span className="analytics-kpi-sub">
                                        SD: {kpis.postStats.sdPct !== null ? `±${kpis.postStats.sdPct}%` : "—"} · Raw: {kpis.postStats.meanRaw !== null ? `${kpis.postStats.meanRaw}/${kpis.maxScore || 12}` : "—"}
                                    </span>
                                    <span className="analytics-kpi-sub">
                                        Median: {fmtPct(kpis.postStats.medianPct)} · Mean RT: {fmtRt(kpis.postStats.meanRtMs)}
                                    </span>
                                </article>

                                <article className="analytics-kpi-card" data-testid="kpi-retention-mean">
                                    <span className="analytics-kpi-label">Legacy Retention Mean</span>
                                    <strong className="analytics-kpi-value">{fmtPct(kpis.retentionStats.meanPct)}</strong>
                                    <span className="analytics-kpi-sub">
                                        SD: {kpis.retentionStats.sdPct !== null ? `±${kpis.retentionStats.sdPct}%` : "—"} · Raw: {kpis.retentionStats.meanRaw !== null ? `${kpis.retentionStats.meanRaw}/${kpis.maxScore || 12}` : "—"}
                                    </span>
                                    <span className="analytics-kpi-sub">
                                        Median: {fmtPct(kpis.retentionStats.medianPct)} · Mean RT: {fmtRt(kpis.retentionStats.meanRtMs)}
                                    </span>
                                </article>

                                <article className="analytics-kpi-card" data-testid="kpi-hake-gain">
                                    <span className="analytics-kpi-label">Legacy Paired Gain &amp; Hake&apos;s g</span>
                                    <strong className="analytics-kpi-value is-positive">
                                        {fmtGainPct(kpis.meanRawGainPct)}
                                    </strong>
                                    <span className="analytics-kpi-sub">
                                        Hake ⟨g⟩: {kpis.cohortHakeG !== null ? kpis.cohortHakeG.toFixed(3) : "—"} · n={kpis.pairedCount} paired
                                    </span>
                                    <span className="analytics-kpi-sub">
                                        Indiv. Mean g: {kpis.meanIndividualHakeG !== null ? kpis.meanIndividualHakeG.toFixed(3) : "—"}
                                    </span>
                                </article>

                                <article className="analytics-kpi-card" data-testid="kpi-rt-shift">
                                    <span className="analytics-kpi-label">Legacy Latency Shift</span>
                                    <strong className="analytics-kpi-value">{fmtRtShift(kpis.meanRtShiftMs)}</strong>
                                    <span className="analytics-kpi-sub">
                                        Pre RT {fmtRt(kpis.preStats.meanRtMs)} → Post RT {fmtRt(kpis.postStats.meanRtMs)}
                                    </span>
                                    <span className="analytics-kpi-sub">
                                        Negative shift means faster responses.
                                    </span>
                                </article>
                            </section>
                        )}

                        {/* Legacy Trained Curriculum vs. Held-Out Novel Transfer Subscale Comparison */}
                        {analytics?.kpis?.subscaleComparison && (
                            <section className="analytics-section-card" data-testid="trained-vs-transfer-panel" aria-label="Trained curriculum vs held-out novel transfer comparison">
                                <div className="analytics-section-head">
                                    <div>
                                        <h3>Trained Curriculum (8 Items) vs. Held-Out Novel Transfer (4 Items)</h3>
                                        <p className="analytics-chart-sub">
                                            Archived v3 in-app probe subscale breakdown.
                                        </p>
                                    </div>
                                    <div className="analytics-legend">
                                        <span className="analytics-legend-item"><span className="analytics-legend-dot is-post" />Trained Gain</span>
                                        <span className="analytics-legend-item"><span className="analytics-legend-dot is-ret" />Held-Out Transfer Gain</span>
                                    </div>
                                </div>
                                <div className="analytics-subscale-grid">
                                    {[
                                        {
                                            key: "trained",
                                            title: "Trained Mastery Subscale (8 Items · Zones 1–2)",
                                            stats: analytics.kpis.subscaleComparison.trained,
                                            tone: "is-trained"
                                        },
                                        {
                                            key: "transfer",
                                            title: "Held-Out Novel Transfer Subscale (4 Items · Gameplay-Held-Out Pairs)",
                                            stats: analytics.kpis.subscaleComparison.transfer,
                                            tone: "is-transfer"
                                        }
                                    ].map((block) => (
                                        <article key={block.key} className={`analytics-subscale-card ${block.tone}`}>
                                            <span className="analytics-kpi-label">{block.title}</span>
                                            <div className="analytics-subscale-metrics">
                                                <div>
                                                    <span>Pre-Test</span>
                                                    <strong>{fmtPct(block.stats.preMeanPct)}</strong>
                                                </div>
                                                <div>
                                                    <span>Post-Test</span>
                                                    <strong>{fmtPct(block.stats.postMeanPct)}</strong>
                                                </div>
                                                <div>
                                                    <span>Retention</span>
                                                    <strong>{fmtPct(block.stats.retentionMeanPct)}</strong>
                                                </div>
                                                <div>
                                                    <span>Gain / Hake ⟨g⟩</span>
                                                    <strong>
                                                        {fmtGainPct(block.stats.rawGainPct)} · {block.stats.cohortHakeG !== null ? `g=${block.stats.cohortHakeG.toFixed(3)}` : "—"}
                                                    </strong>
                                                </div>
                                            </div>
                                            <svg className="analytics-svg" viewBox="0 0 320 105" role="img" aria-label={`${block.title}: Pre ${fmtPct(block.stats.preMeanPct)}, Post ${fmtPct(block.stats.postMeanPct)}, Retention ${fmtPct(block.stats.retentionMeanPct)}`}>
                                                {[
                                                    ["Pre", block.stats.preMeanPct, "analytics-svg-bar-pre"],
                                                    ["Post", block.stats.postMeanPct, "analytics-svg-bar-post"],
                                                    ["Retention", block.stats.retentionMeanPct, "analytics-svg-bar-ret"]
                                                ].map(([label, value, cls], i) => <g key={label}>
                                                    <text x="0" y={20 + i * 32} className="analytics-svg-label">{label}</text>
                                                    <rect x="65" y={8 + i * 32} width={(value ?? 0) * 1.8} height="18" rx="3" className={cls} />
                                                    <text x="255" y={20 + i * 32} className="analytics-svg-value">{fmtPct(value)}</text>
                                                </g>)}
                                            </svg>
                                        </article>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Legacy SVG Charts */}
                        {analytics && (
                            <section className="analytics-charts-grid" data-testid="admin-visualizations" aria-label="Legacy cohort charts">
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
                    </div>
                )}
            </section>

            <AdminLearnerDrawer
                key={selectedLearner?.userId || "closed"}
                learner={selectedLearner}
                showLegacyAssessments={showLegacyAssessments}
                onClose={() => setSelectedLearner(null)}
            />
        </section>
    );
}
