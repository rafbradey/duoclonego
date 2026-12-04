import AppIcon from "../icons/AppIcon.jsx";
import { useCallback } from "react";
import { playNavTapSound } from "../../utils/uiSfx.js";
import { useState, useEffect } from "react";
import { X, Search, ExternalLink } from "lucide-react";
import { getLasaEntriesByLevel, searchLasaEntries, getSourceMetadata } from "../../services/drugService.js";
import LasaPairCard from "../LasaPairCard/LasaPairCard.jsx";
import "./GuidebookModal.css";

function GuidebookModal({ isOpen, onClose: closeModal, levelId = 1, levelTitle = "Level 1" }) {
    const onClose = useCallback(() => { playNavTapSound(); closeModal?.(); }, [closeModal]);
    const [activeTab, setActiveTab] = useState("guide"); // "guide" | "pairs"
    const [entries, setEntries] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [source, setSource] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e) => {
            if (e.key === "Escape" && !e.defaultPrevented) {
                e.preventDefault();
                onClose();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    useEffect(() => {
        if (!isOpen) return;

        let isMounted = true;
        async function loadData() {
            setLoading(true);
            try {
                const [pairs, sourceMeta] = await Promise.all([
                    getLasaEntriesByLevel(levelId),
                    getSourceMetadata()
                ]);
                if (isMounted) {
                    setEntries(pairs);
                    setSource(sourceMeta);
                    setLoading(false);
                }
            } catch (err) {
                console.error("Failed to load guidebook pairs:", err);
                if (isMounted) setLoading(false);
            }
        }
        loadData();
        return () => { isMounted = false; };
    }, [isOpen, levelId]);

    // Handle search filtering in pairs tab
    useEffect(() => {
        if (!searchQuery.trim()) {
            getLasaEntriesByLevel(levelId).then(setEntries);
            return;
        }

        let isMounted = true;
        searchLasaEntries(searchQuery).then((results) => {
            if (isMounted) setEntries(results);
        });
        return () => { isMounted = false; };
    }, [searchQuery, levelId]);

    if (!isOpen) return null;

    return (
        <div className="guidebook-backdrop" onClick={onClose} role="dialog" aria-modal="true">
            <div className="guidebook-modal" onClick={(e) => e.stopPropagation()}>
                <header className="guidebook-header">
                    <div className="guidebook-header-title">
                        <AppIcon name="guidebook" size={24} className="guidebook-header-icon" />
                        <div>
                            <h2 className="heading-md">LASA Guidebook</h2>
                            <span className="guidebook-subtitle">{levelTitle} Reference</span>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="guidebook-close-btn"
                        onClick={onClose}
                        aria-label="Close Guidebook"
                    >
                        <X size={24} />
                    </button>
                </header>

                {/* Guidebook Tabs */}
                <div className="guidebook-tabs" role="tablist">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === "guide"}
                        className={`guidebook-tab-btn ${activeTab === "guide" ? "active" : ""}`}
                        onClick={() => setActiveTab("guide")}
                    >
                        <AppIcon name="guidebook" size={16} />
                        <span>LASA Primer & Guide</span>
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === "pairs"}
                        className={`guidebook-tab-btn ${activeTab === "pairs" ? "active" : ""}`}
                        onClick={() => setActiveTab("pairs")}
                    >
                        <AppIcon name="overview" size={16} />
                        <span>Medication Pairs Reference</span>
                    </button>
                </div>

                {/* Tab 1: LASA Primer & Guide Content */}
                {activeTab === "guide" && (
                    <div className="guidebook-content guidebook-guide-tab">
                        <div className="guide-module-card">
                            <div className="guide-module-header">
                                <div className="guide-module-icon-box tallman-icon-box">
                                    <AppIcon name="guidebook" size={20} />
                                </div>
                                <div>
                                    <span className="guide-module-tag">Module A</span>
                                    <h3 className="guide-module-title">Tall Man Lettering</h3>
                                </div>
                            </div>
                            <p className="guide-module-text">
                                Tall Man lettering capitalizes the key letters that tell similar drug names apart—like <strong>predniSONE</strong> vs <strong>prednisoLONE</strong>.
                            </p>
                            <div className="guide-module-callout">
                                <span className="callout-label">Why It Works:</span>
                                <span>Bold uppercase letters break skimming habits so your eye catches the difference before dispensing.</span>
                            </div>
                        </div>

                        <div className="guide-module-card">
                            <div className="guide-module-header">
                                <div className="guide-module-icon-box lasa-icon-box">
                                    <AppIcon name="alert-seal" size={20} />
                                </div>
                                <div>
                                    <span className="guide-module-tag">Module B</span>
                                    <h3 className="guide-module-title">LASA Medication Pairs</h3>
                                </div>
                            </div>
                            <p className="guide-module-text">
                                Look-Alike, Sound-Alike (LASA) drugs share similar spelling on labels or sound nearly identical when spoken aloud.
                            </p>
                            <div className="guide-module-callout">
                                <span className="callout-label">Why It Matters:</span>
                                <span>Mixing up two similar names can hand a patient a completely different drug with serious side effects.</span>
                            </div>
                        </div>

                        <div className="guide-module-card">
                            <div className="guide-module-header">
                                <div className="guide-module-icon-box recog-icon-box">
                                    <AppIcon name="overview" size={20} />
                                </div>
                                <div>
                                    <span className="guide-module-tag">Module C</span>
                                    <h3 className="guide-module-title">Recognizing Confusable Features</h3>
                                </div>
                            </div>
                            <p className="guide-module-text">
                                Catch look-alikes fast by checking three parts of every drug name:
                            </p>
                            <ul className="guide-features-list">
                                <li>
                                    <strong>Prefixes:</strong> Watch the opening letters (<em>aceta-</em> vs <em>aceto-</em>).
                                </li>
                                <li>
                                    <strong>Endings:</strong> Compare the drug-class suffix (<em>-zolamide</em> vs <em>-hexamide</em>).
                                </li>
                                <li>
                                    <strong>Form &amp; Release Tags:</strong> Double-check tags like <em>XR</em>, <em>CR</em>, <em>ER</em>, or <em>IV</em> vs <em>IM</em>.
                                </li>
                            </ul>
                        </div>

                        <div className="guide-module-card">
                            <div className="guide-module-header">
                                <div className="guide-module-icon-box memorization-icon-box">
                                    <AppIcon name="practice" size={20} />
                                </div>
                                <div>
                                    <span className="guide-module-tag">Module D</span>
                                    <h3 className="guide-module-title">Memorization &amp; Spaced Practice</h3>
                                </div>
                            </div>
                            <p className="guide-module-text">
                                Busy pharmacy shifts make it easy to skim—quick, confident recognition keeps patients safe.
                            </p>
                            <div className="guide-module-callout">
                                <span className="callout-label">Spaced Review Habit:</span>
                                <span>Revisiting tricky pairs over time trains your eye to pause automatically whenever a look-alike appears.</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Tab 2: Medication Pairs Reference */}
                {activeTab === "pairs" && (
                    <>
                        <div className="guidebook-search-bar">
                            <Search size={18} className="guidebook-search-icon" />
                            <input
                                type="text"
                                placeholder="Search drug or confused name..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="guidebook-search-input"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery("")}
                                    className="guidebook-clear-btn"
                                >
                                    Clear
                                </button>
                            )}
                        </div>

                        <div className="guidebook-content">
                            {loading ? (
                                <div className="guidebook-loading body-text-muted">Loading reference pairs...</div>
                            ) : entries.length === 0 ? (
                                <div className="guidebook-empty body-text-muted">
                                    No medication pairs matching &quot;{searchQuery}&quot;.
                                </div>
                            ) : (
                                <div className="guidebook-pairs-grid">
                                    {entries.map((pair) => (
                                        <LasaPairCard key={pair.id} pair={pair} />
                                    ))}
                                </div>
                            )}
                        </div>
                    </>
                )}

                {source && (
                    <footer className="guidebook-footer">
                        <span className="guidebook-citation">
                            Source: {source.citation}
                        </span>
                        <a
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="guidebook-source-link"
                        >
                            <span>ISMP.org</span>
                            <ExternalLink size={14} />
                        </a>
                    </footer>
                )}
            </div>
        </div>
    );
}

export default GuidebookModal;
