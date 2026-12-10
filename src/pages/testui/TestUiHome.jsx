import { useState } from "react";
import { Link } from "react-router";
import { ArrowRight, ChevronDown, ChevronRight, RotateCcw } from "lucide-react";
import { PILLY_PORTRAITS } from "../../config/pillyAssets.js";
import { PHARMACY_ZONES } from "../../data/pharmacyZones.js";
import { getZoneBackdropAsset } from "../../config/zoneAssets.js";
import TallManText from "../../components/TallManText/TallManText.jsx";
import { AnimatedIcon } from "../../components/testui/AnimatedIcons.jsx";
import AnimatedPilly from "../../components/testui/AnimatedPilly.jsx";
import TestUiSandboxPill from "../../components/testui/TestUiSandboxPill.jsx";
import "../../styles/testUI.css";

const FEATURE_PILLARS = [
    {
        icon: "pairs-reference",
        title: "Spot, Compare, Select",
        copy: "Each Stage trains your eye on look-alike and sound-alike drug names using Tall Man Lettering."
    },
    {
        icon: "weakness-repair",
        title: "Targeted Feedback",
        copy: "Compare the highlighted letters after training answers and revisit tricky pairs with Smart Weakness Repair."
    },
    {
        icon: "daily-quests",
        title: "Daily Rhythm & Streaks",
        copy: "Keep a steady study rhythm with quick 5-question daily reviews and claimable progression quests."
    },
    {
        icon: "ear-training",
        title: "Visual & Audio Recognition",
        copy: "Pair written Tall Man contrasts with bundled pronunciation recordings across rotating voices."
    }
];

const FAQS = [
    {
        question: "What are LASA medications?",
        answer: (
            <>
                <p>LASA means look-alike, sound-alike. Some medication names look similar in writing or sound similar when spoken, which can contribute to selecting or dispensing the wrong medicine.</p>
                <p>Examples include <TallManText name="predniSONE" /> / <TallManText name="prednisoLONE" /> and <TallManText name="hydrOXYzine" /> / <TallManText name="hydrALAZINE" />. Always read and verify the full medication details.</p>
            </>
        )
    },
    {
        question: "What is Tall Man Lettering (TML)?",
        answer: (
            <>
                <p>Tall Man Lettering uses selected capital letters within a name to draw attention to the parts that differ from a look-alike name—such as <TallManText name="predniSONE" /> vs. <TallManText name="prednisoLONE" />.</p>
                <p>FDA and ISMP publish recommended lettering for selected names. The cue encourages a closer look rather than a quick assumption; evidence of error reduction varies across settings.</p>
            </>
        )
    },
    {
        question: "How does LASA-Quest train both visual and sound-alike recognition?",
        answer: (
            <>
                <p>Short Stages across Storage, Shelving, Prescription Counter, and Counseling Booth combine written-name comparisons with bundled pronunciation audio.</p>
                <p>Smart Practice uses spaced-repetition due dates and your mistake history to bring relevant pairs back for another look. These activities are designed for recognition practice and do not certify clinical competence.</p>
            </>
        )
    },
    {
        question: "Do I need prior pharmacy experience to start?",
        answer: (
            <>
                <p>You can begin without prior pharmacy experience. Early Stages introduce visual comparisons before you move on to mixed challenges and optional timed drills.</p>
                <p>This is an educational learning tool, not a substitute for professional training or clinical references.</p>
            </>
        )
    },
    {
        question: "How do the 4 Zones and Smart Practice work?",
        answer: (
            <>
                <p>The core map has four Zones and 24 Stages. Complete Stages to unlock your path, earn XP, and collect up to three displayed Platinum stars per Stage.</p>
                <p>In the Practice Hub, Smart Weakness Repair helps you revisit confused pairs and pairs due for review without altering core curriculum progress.</p>
            </>
        )
    }
];

export default function TestUiHome() {
    const [selectedDrug, setSelectedDrug] = useState(null);
    const [activeZone, setActiveZone] = useState(0);
    const [openFaq, setOpenFaq] = useState(null);

    return (
        <div className="testui-root" data-theme="testui_midnight">
            <header className="testui-home-header">
                <div className="testui-home-nav">
                    <Link to="/testUI" className="testui-brand-mark">
                        <img src={PILLY_PORTRAITS.neutral} alt="" width="34" height="34" />
                        <span>LASA QUEST</span>
                    </Link>
                    <div className="testui-home-actions">
                        <Link to="/testUI/login" className="testui-btn testui-btn-secondary testui-btn-sm">
                            Log in
                        </Link>
                        <Link to="/learn" className="testui-btn testui-btn-primary testui-btn-sm">
                            Get started
                        </Link>
                    </div>
                </div>
            </header>

            <main>
                {/* Hero Section */}
                <section className="testui-section" aria-labelledby="testui-hero-heading">
                    <div className="testui-hero-grid">
                        <div className="testui-stagger-item" style={{ "--stagger-i": 0 }}>
                            <span className="testui-hero-kicker">
                                4 Pharmacy Zones · 50 FDA/ISMP LASA Pairs
                            </span>
                            <h1 id="testui-hero-heading" className="testui-hero-h1">
                                A focused way to practice LASA medication recognition.
                            </h1>
                            <p className="testui-hero-copy">
                                Practice telling look-alike and sound-alike drug names apart through short visual Tall Man Lettering drills, bundled pronunciation audio, and spaced repetition across four structured Zones.
                            </p>
                            <div className="testui-hero-cta-row">
                                <Link to="/learn" className="testui-btn testui-btn-primary">
                                    <span>Get started</span>
                                    <ArrowRight size={17} aria-hidden="true" />
                                </Link>
                                <Link to="/testUI/practice" className="testui-btn testui-btn-secondary">
                                    <span>Explore Practice Sandbox</span>
                                </Link>
                            </div>
                        </div>

                        <div className="testui-card testui-hero-stage-card testui-stagger-item" style={{ "--stagger-i": 1 }}>
                            <AnimatedPilly
                                mood="happy"
                                size={220}
                                caption="Tap me to wave — let's sharpen your eye!"
                            />
                            <div className="testui-tml-callout-row">
                                <div className="testui-tml-pill">
                                    <small>Tall Man Contrast</small>
                                    <TallManText name="DOPamine" />
                                </div>
                                <div className="testui-tml-pill">
                                    <small>Look-Alike Pair</small>
                                    <TallManText name="DOBUtamine" />
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Interactive Tall Man Lettering Comparison */}
                <section className="testui-section" aria-label="Interactive Tall Man Lettering comparison">
                    <div className="testui-card testui-compare-card">
                        <div>
                            <span className="testui-page-eyebrow">TRY A CLOSER LOOK</span>
                            <h2 className="testui-page-title">Same beginning. Different details.</h2>
                            <p className="testui-page-subtitle">
                                Select either medication name below to spotlight its official Tall Man capital letters. This unscored preview records no progress.
                            </p>
                            <div style={{ marginTop: "1rem" }}>
                                <button
                                    type="button"
                                    className="testui-btn testui-btn-secondary testui-btn-sm"
                                    onClick={() => setSelectedDrug(null)}
                                >
                                    <RotateCcw size={14} aria-hidden="true" />
                                    <span>Reset selection</span>
                                </button>
                            </div>
                        </div>

                        <div>
                            <div className="testui-compare-buttons">
                                {["predniSONE", "prednisoLONE"].map((drug) => (
                                    <button
                                        key={drug}
                                        type="button"
                                        className="testui-compare-choice"
                                        aria-pressed={selectedDrug === drug}
                                        onClick={() => setSelectedDrug(drug)}
                                    >
                                        <TallManText name={drug} />
                                        <span>{drug === "predniSONE" ? "Look for SONE" : "Look for LONE"}</span>
                                    </button>
                                ))}
                            </div>
                            <div className="testui-compare-feedback" role="status" aria-live="polite">
                                {selectedDrug ? (
                                    <>
                                        <strong>{selectedDrug === "predniSONE" ? "SONE" : "LONE"}</strong> stands out in <TallManText name={selectedDrug} />. Compare it side-by-side with <strong>{selectedDrug === "predniSONE" ? "LONE" : "SONE"}</strong> in the look-alike partner.
                                    </>
                                ) : (
                                    "Highlighted capital letters act as a visual cue. Read the full name carefully, then compare the distinguishing suffix."
                                )}
                            </div>
                        </div>
                    </div>
                </section>

                {/* 4 Pharmacy Zones */}
                <section id="zones" className="testui-section" aria-labelledby="testui-zones-heading">
                    <div className="testui-section-head">
                        <span className="testui-page-eyebrow">FOUR STRUCTURED ZONES</span>
                        <h2 id="testui-zones-heading">Explore the Pharmacy Path</h2>
                    </div>
                    <div className="testui-zones-grid">
                        {PHARMACY_ZONES.map((zone, idx) => (
                            <button
                                key={zone.id}
                                type="button"
                                className={`testui-card is-interactive testui-zone-card testui-stagger-item${activeZone === idx ? " is-selected" : ""}`}
                                style={{ "--stagger-i": idx }}
                                aria-pressed={activeZone === idx}
                                onClick={() => setActiveZone(idx)}
                            >
                                <img
                                    src={getZoneBackdropAsset(zone.id, "desktop")}
                                    alt={zone.name}
                                    className="testui-zone-thumb"
                                    loading="lazy"
                                />
                                <div className="testui-zone-body">
                                    <span className="testui-zone-num">Zone {idx + 1}</span>
                                    <strong>{zone.name}</strong>
                                    <p>{zone.tagline || zone.subtitle || "Focused LASA pair recognition stages."}</p>
                                </div>
                            </button>
                        ))}
                    </div>
                </section>

                {/* 4 Animated Feature Pillars */}
                <section id="how-it-works" className="testui-section" aria-labelledby="testui-features-heading">
                    <div className="testui-section-head">
                        <span className="testui-page-eyebrow">HOW IT WORKS</span>
                        <h2 id="testui-features-heading">Built for clear, repeatable practice</h2>
                    </div>
                    <div className="testui-features-grid">
                        {FEATURE_PILLARS.map((item, idx) => (
                            <article
                                key={item.title}
                                className="testui-card is-interactive testui-feature-card testui-stagger-item"
                                style={{ "--stagger-i": idx }}
                            >
                                <AnimatedIcon name={item.icon} size={60} />
                                <div>
                                    <h3>{item.title}</h3>
                                    <p>{item.copy}</p>
                                </div>
                            </article>
                        ))}
                    </div>
                </section>

                {/* Grounded FAQ */}
                <section id="faq" className="testui-section" aria-labelledby="testui-faq-heading">
                    <div className="testui-section-head">
                        <span className="testui-page-eyebrow">LASA &amp; TML Q&amp;A</span>
                        <h2 id="testui-faq-heading">Frequently asked questions</h2>
                    </div>
                    <div className="testui-faq-list">
                        {FAQS.map((faq, idx) => (
                            <article key={faq.question} className="testui-card testui-faq-card">
                                <button
                                    type="button"
                                    className="testui-faq-trigger"
                                    aria-expanded={openFaq === idx}
                                    onClick={() => setOpenFaq((prev) => (prev === idx ? null : idx))}
                                >
                                    <span>{faq.question}</span>
                                    <ChevronDown size={18} aria-hidden="true" />
                                </button>
                                {openFaq === idx && (
                                    <div className="testui-faq-answer">
                                        {faq.answer}
                                    </div>
                                )}
                            </article>
                        ))}
                    </div>
                </section>

                {/* Bottom Conversion Card */}
                <section className="testui-section">
                    <div className="testui-card-elevated testui-page-hero" style={{ marginBottom: 0 }}>
                        <div className="testui-page-hero-left">
                            <AnimatedIcon name="progression-quests" size={64} />
                            <div>
                                <span className="testui-page-eyebrow">PRACTICE ACROSS YOUR DEVICES</span>
                                <h2 className="testui-page-title">Build sharper LASA name recognition with LASA-Quest.</h2>
                            </div>
                        </div>
                        <Link to="/learn" className="testui-btn testui-btn-primary">
                            <span>Start practicing</span>
                            <ChevronRight size={17} aria-hidden="true" />
                        </Link>
                    </div>
                </section>
            </main>

            <footer className="testui-home-footer">
                <div className="testui-footer-grid">
                    <div className="testui-footer-col">
                        <h3>Explore</h3>
                        <ul>
                            <li><a href="#how-it-works">How It Works</a></li>
                            <li><a href="#zones">Learning Zones</a></li>
                            <li><a href="#faq">LASA &amp; TML Q&amp;A</a></li>
                        </ul>
                    </div>
                    <div className="testui-footer-col">
                        <h3>Learning Zones</h3>
                        <ul>
                            {PHARMACY_ZONES.map((zone, i) => (
                                <li key={zone.id}><a href="#zones" onClick={() => setActiveZone(i)}>Zone {i + 1}: {zone.name}</a></li>
                            ))}
                        </ul>
                    </div>
                    <div className="testui-footer-col">
                        <h3>Web App</h3>
                        <ul>
                            <li><Link to="/learn">Pharmacy Map (/learn)</Link></li>
                            <li><Link to="/testUI/practice">Practice Hub (/testUI/practice)</Link></li>
                            <li><Link to="/testUI/login">Sign In (/testUI/login)</Link></li>
                        </ul>
                    </div>
                </div>
                <div className="testui-footer-bottom">
                    <span>Educational recognition training tool — not a substitute for clinical references or professional verification.</span>
                    <span>© {new Date().getFullYear()} LASA-Quest</span>
                </div>
            </footer>

            <TestUiSandboxPill />
        </div>
    );
}
