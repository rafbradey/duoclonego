import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router";
import {
    Clapperboard,
    CheckCircle2,
    Sparkles,
    Clock,
    Gem,
    Flame,
    ShieldAlert,
    Layers,
    PhoneCall,
    ArrowRight,
    Award,
    RotateCcw
} from "lucide-react";
import Mascot from "../../components/Mascot/Mascot.jsx";
import TallManText from "../../components/TallManText/TallManText.jsx";
import { getAllStoryboards, getStoryboardStats } from "../../services/storyboardService.js";
import "./Storyboard.css";

function StoryboardIcon({ name, size = 22 }) {
    switch (name) {
        case "PhoneCall": return <PhoneCall size={size} />;
        case "Layers": return <Layers size={size} />;
        case "ShieldAlert": return <ShieldAlert size={size} />;
        case "Flame": return <Flame size={size} />;
        default: return <Sparkles size={size} />;
    }
}

function Storyboard() {
    const [storyboards, setStoryboards] = useState([]);
    const [stats, setStats] = useState(null);
    const [filter, setFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let isMounted = true;

        async function fetchStories() {
            try {
                const [storiesList, statsData] = await Promise.all([
                    getAllStoryboards(),
                    getStoryboardStats()
                ]);
                if (isMounted) {
                    setStoryboards(storiesList);
                    setStats(statsData);
                    setLoading(false);
                }
            } catch (err) {
                console.error("Failed to load storyboards:", err);
                if (isMounted) {
                    setError("Failed to load storyboards. Please try again.");
                    setLoading(false);
                }
            }
        }

        fetchStories();

        const handleUserUpdate = () => {
            fetchStories();
        };

        window.addEventListener("duoclongo:user-updated", handleUserUpdate);
        return () => {
            isMounted = false;
            window.removeEventListener("duoclongo:user-updated", handleUserUpdate);
        };
    }, []);

    const reloadData = async () => {
        setLoading(true);
        setError(null);
        try {
            const [storiesList, statsData] = await Promise.all([
                getAllStoryboards(),
                getStoryboardStats()
            ]);
            setStoryboards(storiesList);
            setStats(statsData);
        } catch (err) {
            console.error("Failed to load storyboards:", err);
            setError("Failed to load storyboards. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const filteredStoryboards = useMemo(() => {
        if (filter === "all") return storyboards;
        if (filter === "completed") return storyboards.filter((s) => s.isCompleted);
        if (filter === "uncompleted") return storyboards.filter((s) => !s.isCompleted);
        return storyboards.filter((s) => s.difficulty.toLowerCase() === filter.toLowerCase());
    }, [storyboards, filter]);

    if (loading) {
        return (
            <div className="storyboard-hub-container">
                <div className="storyboard-empty-state">
                    <p className="body-text-muted">Loading clinical storyboards...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="storyboard-hub-container">
                <div className="storyboard-empty-state">
                    <p style={{ color: "var(--color-error)", marginBottom: "1rem" }}>{error}</p>
                    <button type="button" onClick={reloadData} className="story-start-btn" style={{ maxWidth: 200, margin: "0 auto" }}>
                        <RotateCcw size={18} /> Retry
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="storyboard-hub-container">
            {/* Header Section */}
            <header className="storyboard-header">
                <div className="storyboard-title-group">
                    <div className="storyboard-badge-title">
                        <Clapperboard size={28} className="storyboard-badge-icon" />
                        <h1 className="heading-lg">Clinical Storyboards</h1>
                    </div>
                    <p className="body-text-muted">
                        Immerse yourself in real-world clinical encounters, telephone order hand-offs, and central pharmacy look-alike scenarios grounded in ISMP 2023 error reports.
                    </p>
                </div>

                <div className="storyboard-header-mascot">
                    <Mascot mascotType="fill" size={170} animationType="bounce" />
                </div>
            </header>

            {/* Performance & Rewards Statistics */}
            {stats && (
                <section className="storyboard-stats-grid" aria-label="Storyboard Statistics">
                    <div className="storyboard-stat-card">
                        <div className="stat-icon-wrapper progress-icon">
                            <Award size={24} />
                        </div>
                        <div className="stat-content">
                            <span className="stat-value">{stats.completedCount} / {stats.totalStories}</span>
                            <span className="stat-label">Stories Mastered ({stats.percentComplete}%)</span>
                        </div>
                    </div>

                    <div className="storyboard-stat-card">
                        <div className="stat-icon-wrapper xp-icon">
                            <Sparkles size={24} />
                        </div>
                        <div className="stat-content">
                            <span className="stat-value">+{stats.totalXpAvailable} XP</span>
                            <span className="stat-label">Curriculum Bonus XP</span>
                        </div>
                    </div>

                    <div className="storyboard-stat-card">
                        <div className="stat-icon-wrapper diamond-icon">
                            <Gem size={24} />
                        </div>
                        <div className="stat-content">
                            <span className="stat-value">+{stats.totalDiamondsAvailable} 💎</span>
                            <span className="stat-label">Total Diamond Bounties</span>
                        </div>
                    </div>
                </section>
            )}

            {/* Filter Tabs */}
            <nav className="storyboard-filters" aria-label="Filter Storyboards">
                <button
                    type="button"
                    className={`filter-btn ${filter === "all" ? "active" : ""}`}
                    onClick={() => setFilter("all")}
                >
                    All Stories ({storyboards.length})
                </button>
                <button
                    type="button"
                    className={`filter-btn ${filter === "beginner" ? "active" : ""}`}
                    onClick={() => setFilter("beginner")}
                >
                    Beginner
                </button>
                <button
                    type="button"
                    className={`filter-btn ${filter === "intermediate" ? "active" : ""}`}
                    onClick={() => setFilter("intermediate")}
                >
                    Intermediate
                </button>
                <button
                    type="button"
                    className={`filter-btn ${filter === "advanced" ? "active" : ""}`}
                    onClick={() => setFilter("advanced")}
                >
                    Advanced
                </button>
                <button
                    type="button"
                    className={`filter-btn ${filter === "completed" ? "active" : ""}`}
                    onClick={() => setFilter("completed")}
                >
                    Completed ({storyboards.filter((s) => s.isCompleted).length})
                </button>
            </nav>

            {/* Storyboards Grid */}
            {filteredStoryboards.length === 0 ? (
                <div className="storyboard-empty-state">
                    <p>No storyboards match the selected filter.</p>
                </div>
            ) : (
                <div className="storyboards-grid">
                    {filteredStoryboards.map((story) => (
                        <article
                            key={story.id}
                            className={`storyboard-card ${story.isCompleted ? "completed" : ""}`}
                        >
                            <div className="card-top-row">
                                <div className="card-icon-badge" aria-hidden="true">
                                    <StoryboardIcon name={story.icon} size={22} />
                                </div>
                                <div className="card-tags">
                                    <span className={`difficulty-badge ${story.difficulty.toLowerCase()}`}>
                                        {story.difficulty}
                                    </span>
                                    {story.isCompleted && (
                                        <span className="completed-pill">
                                            <CheckCircle2 size={14} /> Mastered
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="card-content">
                                <h2 className="story-title">{story.title}</h2>
                                <h3 className="story-subtitle">{story.subtitle}</h3>
                                <p className="story-summary">{story.summary}</p>

                                <div className="pair-pill-container" title="Target Confusable LASA Pair">
                                    <span className="pair-pill-label">Pair:</span>
                                    <span className="pair-drug-badge">
                                        <TallManText text={story.targetDrugA} />
                                    </span>
                                    <span className="pair-separator">vs</span>
                                    <span className="pair-drug-badge">
                                        <TallManText text={story.targetDrugB} />
                                    </span>
                                </div>
                            </div>

                            <div className="card-bottom-row">
                                <div className="card-rewards">
                                    <span className="reward-item xp">
                                        <Sparkles size={16} /> +{story.xpReward} XP
                                    </span>
                                    <span className="reward-item diamonds">
                                        <Gem size={16} /> +{story.diamondReward} 💎
                                    </span>
                                    <span className="reward-item">
                                        <Clock size={16} /> ~{story.estimatedMinutes} min
                                    </span>
                                </div>

                                <Link
                                    to={`/storyboard/${story.id}`}
                                    className={`story-start-btn ${story.isCompleted ? "review-btn" : ""}`}
                                >
                                    {story.isCompleted ? "Review Storyboard" : "Start Storyboard"}
                                    <ArrowRight size={18} />
                                </Link>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}

export default Storyboard;
