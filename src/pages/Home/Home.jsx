import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Check, ChevronDown, ChevronLeft, ChevronRight, CirclePlay, Flame, Globe, Heart, RotateCcw, Search, Smartphone } from "lucide-react";
import { PILLY_PORTRAITS } from "../../config/pillyAssets.js";
import { PHARMACY_ZONES } from "../../data/pharmacyZones.js";
import { getZoneBackdropAsset } from "../../config/zoneAssets.js";
import TallManText from "../../components/TallManText/TallManText.jsx";
import CosmicBackdrop from "../../components/CosmicBackdrop/CosmicBackdrop.jsx";
import { useAuth, AUTH_STATUS } from "../../context/AuthContext.jsx";
import { IS_DEMO_MODE } from "../../services/supabaseClient.js";
import "./Home.css";

const FEATURES = [
    { icon: Search, tone: "ink", title: "Spot, Compare, Select", copy: "Each quest trains your eye on look-alike and sound-alike drug names using Tall Man Lettering." },
    { icon: Check, tone: "mint", title: "In-Quest Feedback", copy: "Compare the highlighted letters and review feedback after training answers. Take another look at the details that make each name different." },
    { icon: Flame, tone: "gold", title: "Streak Count", copy: "Keep a daily rhythm. Your streak tracks how many days in a row you return to practice." },
    { icon: Heart, tone: "heart", title: "Hearts", copy: "Incorrect answers in core Stages cost a Heart. Revisit tricky names and restore Hearts through practice." }
];

function Brand() {
    return <Link to="/" className="landing-brand" aria-label="LASA-Quest home"><img src={PILLY_PORTRAITS.neutral} alt="" width="30" height="30" /><span>LASA QUEST</span></Link>;
}

function GetStarted() {
    return <Link to="/learn" className="duo-button duo-button-primary landing-button landing-tactile cosmic-tactile">Get started</Link>;
}

function scrollToSection(event, sectionId, focusId = sectionId) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    const section = document.getElementById(sectionId);
    if (!section) return false;
    event.preventDefault();
    document.getElementById(focusId)?.focus({ preventScroll: true });
    section.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    return true;
}

function HeroArtwork() {
    const stageRef = useRef(null);
    const frame = useRef(null);
    useEffect(() => () => window.cancelAnimationFrame(frame.current), []);
    const tilt = event => {
        if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const rect = event.currentTarget.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        window.cancelAnimationFrame(frame.current);
        frame.current = window.requestAnimationFrame(() => {
            stageRef.current?.style.setProperty("--stage-x", `${-y * 5}deg`);
            stageRef.current?.style.setProperty("--stage-y", `${x * 5}deg`);
        });
    };
    const reset = () => {
        window.cancelAnimationFrame(frame.current);
        stageRef.current?.style.setProperty("--stage-x", "0deg");
        stageRef.current?.style.setProperty("--stage-y", "0deg");
    };
    return <div className="landing-hero-artwork" ref={stageRef} onPointerMove={tilt} onPointerLeave={reset}>
        <div className="landing-stage-depth">
            <div className="landing-orbital-glow" aria-hidden="true" />
            <svg className="landing-orbit" viewBox="0 0 420 350" aria-hidden="true"><ellipse cx="210" cy="187" rx="190" ry="98" transform="rotate(-25 210 187)" /><ellipse cx="210" cy="180" rx="160" ry="135" transform="rotate(30 210 180)" /><path d="m41 205 46-97 82-41m136 29 57 50-17 100" /><circle cx="87" cy="108" r="3" /><circle cx="305" cy="96" r="3" /><circle cx="345" cy="246" r="3" /></svg>
            <div className="landing-pilly-entrance"><img className="landing-hero-pilly" src={PILLY_PORTRAITS.happy} alt="Pilly welcomes you to the cosmic learning stage" width="270" height="270" /></div>
            <div className="landing-hologram landing-hologram-main"><span>TALL MAN LETTERING</span><strong><TallManText name="DOPamine" /></strong><strong><TallManText name="DOBUtamine" /></strong><span className="landing-hologram-line" /></div>
            <div className="landing-hologram landing-hologram-pills"><span>LOOK CLOSER</span><div><TallManText name="predniSONE" /><TallManText name="prednisoLONE" /></div></div>
            <div className="landing-hero-sparkles" aria-hidden="true">{[0, 1, 2, 3].map(index => <svg key={index} className={`landing-sparkle landing-sparkle-${index}`} viewBox="0 0 24 24"><path d="m12 1 3 8 8 3-8 3-3 8-3-8-8-3 8-3z" /></svg>)}</div>
        </div>
    </div>;
}

function Feature({ feature }) {
    const Icon = feature.icon;
    return <div data-reveal><article className={`landing-feature landing-feature-${feature.tone}`}><Icon size={25} strokeWidth={2.4} aria-hidden="true" /><div><h3>{feature.title}</h3><p>{feature.copy}</p></div></article></div>;
}

function TrainingCard({ compact = false }) {
    return <div className={`landing-training-card${compact ? " is-compact" : ""}`}>
        <div className="landing-screen-top"><span>LASA QUEST</span><Heart size={11} fill="currentColor" aria-hidden="true" /></div>
        <div className="landing-training-progress" aria-hidden="true"><span /></div>
        <span className="landing-screen-prompt">Look closely. Compare the letters.</span>
        <div className="landing-drug-options"><span><TallManText name="predniSONE" /></span><span><TallManText name="prednisoLONE" /></span></div>
        <div className="landing-screen-bottom"><span>TRAINING PREVIEW</span><span>COMPARE</span></div>
    </div>;
}

function ComparisonPreview() {
    const [selected, setSelected] = useState(null);
    return <div className="landing-live-preview" data-ambient role="group" aria-label="Interactive Tall Man Lettering comparison">
        <div className="landing-preview-top"><span>TRY A CLOSER LOOK</span><div className="landing-preview-badges"><span><Heart size={14} aria-hidden="true" /> Hearts</span><span><Flame size={14} aria-hidden="true" /> Streak</span></div></div>
        <div className="landing-live-progress" aria-hidden="true"><span style={{ transform: `scaleX(${selected ? .85 : .35})` }} /></div>
        <h3>Same beginning.<br />Different details.</h3><p>Select a name to spotlight its capital letters.</p>
        <div className="landing-live-options">{["predniSONE", "prednisoLONE"].map(name => <button type="button" className="duo-button duo-button-secondary landing-tactile cosmic-tactile" key={name} aria-pressed={selected === name} onClick={() => setSelected(name)}><TallManText name={name} /><span>{name === "predniSONE" ? "Look for SONE" : "Look for LONE"}</span></button>)}</div>
        <div className="landing-comparison-feedback" role="status" aria-live="polite">{selected ? <p key={selected}><strong>{selected === "predniSONE" ? "SONE" : "LONE"}</strong> stands out in <TallManText name={selected} />. Compare it with <strong>{selected === "predniSONE" ? "LONE" : "SONE"}</strong> in the other name.</p> : <p>The highlighted letters are a visual cue. Read the full name, then compare the difference.</p>}</div>
        <div className="landing-preview-bottom"><span>Unscored preview · no progress recorded</span><button type="button" className="duo-button duo-button-secondary landing-tactile cosmic-tactile landing-preview-reset" onClick={() => setSelected(null)} aria-label="Reset comparison"><RotateCcw size={13} /></button></div>
    </div>;
}

function AnywhereArt() {
    return <div className="landing-device-art" role="img" aria-label="A pharmacy kit and tablet with a LASA-Quest training preview">
        <div className="landing-pharmacy-kit"><span className="landing-kit-handle" /><span className="landing-kit-cross" /></div>
        <div className="landing-tablet"><TrainingCard compact /></div>
        <div className="landing-vial"><span /><span /></div>
    </div>;
}

const FAQS = [
    { question: "What are LASA medications?", answer: <><p>LASA means look-alike, sound-alike. Some medication names look similar in writing or sound similar when spoken. That similarity can contribute to selecting or dispensing the wrong medicine.</p><div className="landing-faq-pairs"><span><TallManText name="predniSONE" /> / <TallManText name="prednisoLONE" /></span><span><TallManText name="hydrOXYzine" /> / <TallManText name="hydrALAZINE" /></span></div><p>These are different medicines, not interchangeable names. Always read and verify the full medication details.</p></> },
    { question: "What is Tall Man Lettering (TML)?", answer: <><p>Tall Man Lettering uses selected capital letters within a name to draw attention to the parts that differ from a look-alike name. For example, compare <TallManText name="predniSONE" /> with <TallManText name="prednisoLONE" />.</p><p>FDA and ISMP publish recommended lettering for selected names. The cue encourages a closer look rather than a quick assumption; it does not change pronunciation or replace a full medication check. Evidence of error reduction varies across settings.</p><p className="landing-faq-sources">Read the <a href="https://www.fda.gov/drugs/medication-errors-related-cder-regulated-drug-products/fda-name-differentiation-project" target="_blank" rel="noopener noreferrer">FDA explanation</a> and <a href="https://www.ismp.org/system/files/resources/2023-01/ISMP_Tallman_Letters_012523_MS5087%20%282%29.pdf" target="_blank" rel="noopener noreferrer">FDA/ISMP lists (2023)</a>.</p></> },
    { question: "How does LASA-Quest train both visual and sound-alike recognition?", answer: <><p>Short Stages across Storage, Shelving, Prescription Counter and Counseling Booth combine written-name comparisons with bundled pronunciation audio. You can look at the spelling, listen to the names and practice telling the pair apart.</p><p>Smart Practice uses spaced-repetition due dates and your mistake history to bring relevant pairs back for another look. These activities are designed for recognition practice; they do not certify clinical competence.</p></> },
    { question: "Do I need prior pharmacy experience to start?", answer: <><p>You can begin without prior pharmacy experience. Pilly and the early Stages introduce visual comparisons before you move on to mixed challenges and optional timed practice.</p><p>Take your time, replay a pronunciation and revisit unfamiliar names. This is a learning tool, not a substitute for professional training or clinical references.</p></> },
    { question: "How do the 4 Zones and Smart Practice work?", answer: <><p>The core map has four Zones and 24 Stages. Complete the available Stages to unlock your path, earn XP and collect up to three displayed Platinum stars per Stage.</p><p>In the Practice Hub, Smart Weakness Repair helps you revisit confused pairs and pairs due for review. You can focus your practice by Zone or Stage without changing the core curriculum.</p><Link to="/practice" className="landing-link">Explore the Practice Hub <ChevronRight size={14} /></Link></> }
];

function FrequentlyAskedQuestions() {
    const [open, setOpen] = useState(null);
    const listRef = useRef(null);
    const before = useRef([]);
    const animations = useRef([]);
    useEffect(() => {
        const media = window.matchMedia("(prefers-reduced-motion: reduce)");
        const stop = () => animations.current.forEach(animation => animation.cancel());
        const change = () => { if (media.matches) stop(); };
        media.addEventListener("change", change);
        return () => { stop(); media.removeEventListener("change", change); };
    }, []);
    useLayoutEffect(() => {
        // FLIP moves following rows/footer with compositor-only transforms; height is never animated per frame.
        const positions = before.current;
        before.current = [];
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        animations.current = positions.flatMap(({ element, top }) => {
            const distance = top - element.getBoundingClientRect().top;
            return Math.abs(distance) > 1 && element.animate ? [element.animate([{ transform: `translateY(${distance}px)` }, { transform: "translateY(0)" }], { duration: 240, easing: "ease-out" })] : [];
        });
    }, [open]);
    const toggle = index => {
        const footer = listRef.current.closest(".landing-page").querySelector(".landing-footer");
        before.current = [...listRef.current.children, footer].map(element => ({ element, top: element.getBoundingClientRect().top }));
        animations.current.forEach(animation => animation.cancel());
        setOpen(value => value === index ? null : index);
    };
    return <section id="faq" className="landing-faq-band" tabIndex="-1" aria-labelledby="landing-faq-title"><div className="landing-container landing-narrow landing-faq" data-reveal>
        <div className="landing-faq-heading"><span className="landing-section-kicker">A LITTLE CLARITY BEFORE YOUR QUEST</span><h2 id="landing-faq-title">Frequently asked questions</h2><p>Get to know LASA names, Tall Man Lettering and your way around the map.</p></div>
        <div className="landing-faq-list" ref={listRef}>{FAQS.map((faq, index) => <article className="landing-faq-item" key={faq.question}><h3><button type="button" id={`faq-trigger-${index}`} className="duo-button duo-button-secondary landing-tactile cosmic-tactile landing-faq-trigger" aria-expanded={open === index} aria-controls={`faq-answer-${index}`} onClick={() => toggle(index)}><span>{faq.question}</span><ChevronDown size={18} aria-hidden="true" /></button></h3><div id={`faq-answer-${index}`} className="landing-faq-answer" role="region" aria-labelledby={`faq-trigger-${index}`} hidden={open !== index}>{faq.answer}</div></article>)}</div>
    </div></section>;
}

export default function Home() {
    const navigate = useNavigate();
    const location = useLocation();
    const { status, isDeactivated, isPasswordRecovery } = useAuth();
    const pageRef = useRef(null);
    const railRef = useRef(null);
    const scrollTimer = useRef(null);
    const [activeZone, setActiveZone] = useState(0);

    const authRedirectTarget = (() => {
        const searchParams = new URLSearchParams(location.search || "");
        const hashParams = new URLSearchParams((location.hash || "").replace(/^#/, ""));
        const callbackType = searchParams.get("type") || hashParams.get("type") || "";
        const hasAuthCallback = Boolean(
            searchParams.get("code")
            || searchParams.get("token_hash")
            || hashParams.get("access_token")
            || searchParams.get("error")
            || hashParams.get("error")
            || callbackType
        );
        if (hasAuthCallback) {
            const targetPath = callbackType === "recovery" ? "/reset-password" : "/auth/confirm";
            return `${targetPath}${location.search || ""}${location.hash || ""}`;
        }
        if (!IS_DEMO_MODE && isPasswordRecovery) return "/reset-password";
        if (!IS_DEMO_MODE && !isDeactivated && status === AUTH_STATUS.AUTHENTICATED) return "/learn";
        return null;
    })();

    useEffect(() => {
        if (authRedirectTarget) {
            navigate(authRedirectTarget, { replace: true });
        }
    }, [authRedirectTarget, navigate]);

    useEffect(() => {
        if (authRedirectTarget || !pageRef.current) return undefined;
        const media = window.matchMedia("(prefers-reduced-motion: reduce)");
        const elements = pageRef.current.querySelectorAll("[data-reveal]");
        const ambientElements = pageRef.current.querySelectorAll("[data-ambient]");
        let observer;
        let ambientObserver;
        if ("IntersectionObserver" in window) {
            ambientObserver = new IntersectionObserver(entries => entries.forEach(entry => { entry.target.dataset.inView = String(entry.isIntersecting); }));
            ambientElements.forEach(element => ambientObserver.observe(element));
        }
        const revealAll = () => elements.forEach(element => { element.dataset.visible = "true"; });
        if (media.matches || !("IntersectionObserver" in window)) revealAll();
        else {
            observer = new IntersectionObserver(entries => entries.forEach(entry => {
                if (entry.isIntersecting) { entry.target.dataset.visible = "true"; observer.unobserve(entry.target); }
            }), { threshold: 0.12 });
            elements.forEach(element => { element.dataset.pending = "true"; observer.observe(element); });
        }
        const onChange = () => { if (media.matches) { observer?.disconnect(); revealAll(); } };
        media.addEventListener("change", onChange);
        return () => { observer?.disconnect(); ambientObserver?.disconnect(); media.removeEventListener("change", onChange); window.clearTimeout(scrollTimer.current); };
    }, [authRedirectTarget]);

    if (authRedirectTarget) return null;

    const selectZone = index => {
        setActiveZone(index);
        const rail = railRef.current;
        const item = rail.children[index];
        rail.scrollTo({ left: item.offsetLeft + item.offsetWidth / 2 - rail.clientWidth / 2, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    };

    const followZoneScroll = () => {
        window.clearTimeout(scrollTimer.current);
        scrollTimer.current = window.setTimeout(() => {
            const rail = railRef.current;
            if (!rail || rail.scrollWidth <= rail.clientWidth) return;
            const center = rail.getBoundingClientRect().left + rail.clientWidth / 2;
            const distances = [...rail.children].map(item => Math.abs(item.getBoundingClientRect().left + item.offsetWidth / 2 - center));
            setActiveZone(distances.indexOf(Math.min(...distances)));
        }, 160);
    };

    const handleZoneKeys = event => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const focusedIndex = [...railRef.current.children].indexOf(event.target);
        const current = focusedIndex < 0 ? activeZone : focusedIndex;
        const next = event.key === "Home" ? 0 : event.key === "End" ? PHARMACY_ZONES.length - 1 : (current + (event.key === "ArrowRight" ? 1 : -1) + PHARMACY_ZONES.length) % PHARMACY_ZONES.length;
        railRef.current.children[next].focus({ preventScroll: true });
        selectZone(next);
    };

    return <div className="home-page landing-page" data-theme="default" ref={pageRef}>
        <a className="landing-skip" href="#main">Skip to content</a>
        <header className="landing-brand-band landing-hero-band cosmic-surface" data-theme="midnight_galaxy" data-ambient>
            <CosmicBackdrop />
            <div className="landing-container landing-nav"><Brand /><nav aria-label="Main navigation"><span>Language: English</span><Link to="/login" className="duo-button duo-button-secondary landing-login landing-tactile cosmic-tactile">Login</Link></nav></div>
            <div className="landing-container landing-hero"><HeroArtwork /><div className="landing-hero-copy"><span className="landing-hero-kicker">YOUR NEXT QUEST AWAITS</span><h1>Your next learning quest starts here.</h1><p className="landing-hero-subtext">Practice distinguishing look-alike, sound-alike (LASA) medication names through interactive Tall Man Lettering challenges, audio comparisons, and spaced review.</p><GetStarted /></div></div>
        </header>
        <main id="main" data-theme="midnight_galaxy">
            <section id="zones" className="landing-zone-strip" data-theme="midnight_galaxy" tabIndex="-1" aria-labelledby="landing-zone-title">
                <div className="landing-container landing-zone-heading"><h2 id="landing-zone-title">Choose your Zone</h2><span>Four places to practice. One learning journey.</span></div>
                <div className="landing-container landing-carousel"><button type="button" className="duo-button duo-button-secondary landing-tactile cosmic-tactile" aria-label="Previous Zone" aria-controls="landing-zone-rail" onClick={() => selectZone((activeZone + PHARMACY_ZONES.length - 1) % PHARMACY_ZONES.length)}><ChevronLeft size={19} /></button><div id="landing-zone-rail" ref={railRef} className="landing-zone-rail" role="group" aria-label="Zone selector" onScroll={followZoneScroll} onKeyDown={handleZoneKeys}>{PHARMACY_ZONES.map((zone, index) => <button type="button" key={zone.zoneKey} className="duo-button duo-button-secondary landing-zone landing-tactile cosmic-tactile" aria-pressed={activeZone === index} onClick={() => selectZone(index)}><img className="landing-zone-art" src={getZoneBackdropAsset(zone.zoneKey)} alt="" width="480" height="270" loading="eager" /><span className="landing-zone-copy"><span>ZONE {index + 1}:</span><strong>{zone.zoneName}</strong></span><span className="landing-zone-check" aria-hidden="true"><Check size={12} strokeWidth={3} /></span></button>)}</div><button type="button" className="duo-button duo-button-secondary landing-tactile cosmic-tactile" aria-label="Next Zone" aria-controls="landing-zone-rail" onClick={() => selectZone((activeZone + 1) % PHARMACY_ZONES.length)}><ChevronRight size={19} /></button></div>
                <span className="landing-visually-hidden" role="status">Zone {activeZone + 1} of {PHARMACY_ZONES.length}: {PHARMACY_ZONES[activeZone].zoneName}</span>
            </section>
            <section id="how-it-works" className="landing-cosmic-band" tabIndex="-1"><div className="landing-container landing-narrow landing-two-column landing-mascot" data-reveal><div className="landing-guide-art" data-ambient><img src={PILLY_PORTRAITS.happy} alt="Pilly, your learning companion" width="210" height="210" loading="lazy" /><span className="landing-guide-sparkle landing-guide-sparkle-one" aria-hidden="true">✦</span><span className="landing-guide-sparkle landing-guide-sparkle-two" aria-hidden="true">✦</span></div><div><span className="landing-section-kicker">YOUR GUIDE TO THE SMALL DETAILS</span><h2>A focused way to practice LASA medication recognition.</h2><p>Meet Pilly and explore bite-sized Tall Man Lettering challenges. Spot the differences between look-alike and sound-alike names, one focused quest at a time.</p><a className="duo-button duo-button-secondary landing-tactile cosmic-tactile landing-demo-link" href="#gamification" onClick={event => scrollToSection(event, "gamification", "landing-play-title")}><CirclePlay size={16} /> See how we do it</a></div></div></section>
            <section id="gamification" className="landing-twilight-band" tabIndex="-1"><div className="landing-container landing-gamification" data-reveal><span className="landing-section-kicker">A SMALL PREVIEW OF YOUR NEXT QUEST</span><h2 id="landing-play-title" tabIndex="-1">Gamification poured into every quest.</h2><div className="landing-feature-grid"><div className="landing-feature-column">{FEATURES.slice(0, 2).map(feature => <Feature key={feature.title} feature={feature} />)}</div><ComparisonPreview /><div className="landing-feature-column">{FEATURES.slice(2).map(feature => <Feature key={feature.title} feature={feature} />)}</div></div></div></section>
            <section id="anywhere" className="landing-cosmic-band"><div className="landing-container landing-narrow landing-two-column landing-anywhere" data-reveal><div><h2>Practice across your devices.</h2><p>Take a closer look at medication names on desktop, tablet or mobile. Short browser-based sessions fit around your day, wherever you choose to practice.</p><div className="landing-platforms"><Link to="/learn" className="duo-button duo-button-secondary landing-tactile cosmic-tactile"><Globe size={15} /> Web App</Link><Link to="/learn" className="duo-button duo-button-secondary landing-tactile cosmic-tactile" aria-label="Open LASA-Quest in your iOS browser"><Smartphone size={15} /> iOS</Link><Link to="/learn" className="duo-button duo-button-secondary landing-tactile cosmic-tactile" aria-label="Open LASA-Quest in your Android browser"><Smartphone size={15} /> Android</Link></div><small>iOS &amp; Android via your browser. No app download needed.</small></div><AnywhereArt /></div></section>
            <FrequentlyAskedQuestions />
        </main>
        <footer className="landing-footer landing-brand-band" data-theme="midnight_galaxy">
            <section className="landing-container landing-conversion"><h2>Build sharper LASA name recognition with <span>LASA-Quest.</span></h2><GetStarted /></section>
            <nav className="landing-container landing-footer-grid" aria-label="Footer navigation"><div><h3>Explore</h3><a href="#how-it-works" onClick={event => scrollToSection(event, "how-it-works")}>Meet Pilly</a><a href="#gamification" onClick={event => scrollToSection(event, "gamification")}>How It Works</a><a href="#faq" onClick={event => scrollToSection(event, "faq")}>LASA &amp; TML Q&amp;A</a></div><div><h3>Learning Zones</h3>{PHARMACY_ZONES.map((zone, index) => <a key={zone.zoneKey} href="#zones" onClick={event => { if (scrollToSection(event, "zones")) selectZone(index); }}>Zone {index + 1}: {zone.zoneName}</a>)}</div><div><h3>Web App</h3><Link to="/learn">Start Learning</Link><Link to="/practice">Smart Practice</Link><Link to="/login">Log In</Link></div></nav>
            <div className="landing-container landing-footer-bottom"><span>© {new Date().getFullYear()} LASA-Quest</span><p>Educational Tall Man Lettering (TML) training tool · Not a substitute for clinical judgment or official dispensing references.</p></div>
        </footer>
    </div>;
}
