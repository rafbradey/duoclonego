import { useEffect, useState } from "react";
import { Link } from "react-router";
import "./Home.css";
import { PILLY_PORTRAITS } from "../../config/pillyAssets.js";
import Navbar from "../../components/Navbar/Navbar.jsx";
import TallManText from "../../components/TallManText/TallManText.jsx";
import { getAllLasaEntries } from "../../services/drugService.js";

const COSTUME_IMAGES = Object.entries(import.meta.glob("../../assets/pilly/costumes/*.{png,webp,jpg,jpeg,avif}", {
    eager: true,
    import: "default"
})).sort(([a], [b]) => a.localeCompare(b)).map(([, src]) => src);

function CostumeShowcase() {
    const [images, setImages] = useState([PILLY_PORTRAITS.happy]);
    const [activeIndex, setActiveIndex] = useState(0);
    const [reducedMotion, setReducedMotion] = useState(() =>
        typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );

    useEffect(() => {
        const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
        const updatePreference = (event) => setReducedMotion(event.matches);
        preference.addEventListener("change", updatePreference);
        let cancelled = false;
        const preload = async (src) => {
            const image = new Image();
            image.src = src;
            try {
                await image.decode();
                return src;
            } catch {
                return null; // Never rotate to an unavailable or undecodable asset.
            }
        };
        Promise.all([PILLY_PORTRAITS.happy, ...COSTUME_IMAGES].map(preload)).then((loaded) => {
            if (!cancelled) setImages([...new Set(loaded.filter(Boolean))]);
        });
        return () => {
            cancelled = true;
            preference.removeEventListener("change", updatePreference);
        };
    }, []);

    useEffect(() => {
        if (reducedMotion || images.length < 2) return;
        const timer = window.setInterval(() => setActiveIndex((index) => (index + 1) % images.length), 3500);
        return () => window.clearInterval(timer);
    }, [images, reducedMotion]);

    return (
        <div className="hero-mascot-wrap">
            {images.map((src, index) => (
                <img key={src} src={src} alt="LASA-Quest mascot Pilly"
                    className={`hero-costume-image${index === (reducedMotion ? 0 : activeIndex) ? " is-active" : ""}`}
                    aria-hidden={index !== (reducedMotion ? 0 : activeIndex)}
                    draggable={false} />
            ))}
        </div>
    );
}

const DEFAULT_FEATURED_PAIRS = [
    { id: "def_1", tallManName: "buPROPion", confusedTallManName: "busPIRone" },
    { id: "def_2", tallManName: "hydrALAZINE", confusedTallManName: "hydrOXYzine" },
    { id: "def_3", tallManName: "predniSONE", confusedTallManName: "prednisoLONE" },
    { id: "def_4", tallManName: "vinBLAStine", confusedTallManName: "vinCRIStine" },
    { id: "def_5", tallManName: "DOPamine", confusedTallManName: "DOBUtamine" },
    { id: "def_6", tallManName: "glipiZIDE", confusedTallManName: "glyBURIDE" }
];

function Home() {
    const [featuredPairs, setFeaturedPairs] = useState(DEFAULT_FEATURED_PAIRS);

    useEffect(() => {
        let isMounted = true;
        async function loadFeatured() {
            try {
                const entries = await getAllLasaEntries();
                const curated = Array.isArray(entries) ? entries
                    .filter((entry) => entry?.tallManName && entry?.confusedTallManName)
                    .slice(0, 12) : [];
                if (isMounted && curated.length >= 6) setFeaturedPairs(curated);
            } catch {
                // Keep the curated local pairs when the library is unavailable.
            }
        }
        loadFeatured();
        return () => { isMounted = false; };
    }, []);

    return (
        <div className="home-page">
            <Navbar />
            <main className="hero-section">
                <CostumeShowcase />
                <div className="hero-content">
                    <h1 className="hero-title">
                        Master Look-Alike &amp; Sound-Alike Medications{" "}
                        <span className="hero-title-accent">Safely.</span>
                    </h1>
                    <p className="hero-subtitle">
                        Build safer dispensing habits with Tall Man drills and real pharmacy scenarios.
                    </p>
                    <div className="hero-actions">
                        <Link to="/learn" className="duo-button duo-button-primary hero-btn">GET STARTED</Link>
                        <Link to="/login" className="duo-button duo-button-secondary hero-btn">I ALREADY HAVE AN ACCOUNT</Link>
                    </div>
                </div>
            </main>
            <footer className="lasa-marquee-footer" aria-label="Featured Look-Alike and Sound-Alike medication pairs">
                <div className="lasa-marquee-viewport">
                    <div className="lasa-marquee-track">
                        {[...featuredPairs, ...featuredPairs].map((pair, index) => (
                            <span key={`${pair.id}-${index}`} className="lasa-marquee-pair" aria-hidden={index >= featuredPairs.length}>
                                <TallManText name={pair.tallManName} />
                                <span className="lasa-marquee-sep" aria-hidden="true">↔</span>
                                <TallManText name={pair.confusedTallManName} />
                            </span>
                        ))}
                    </div>
                </div>
            </footer>
        </div>
    );
}

export default Home;
