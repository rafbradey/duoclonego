import Profile from "../Profile/Profile.jsx";
import { AnimatedIcon } from "../../components/testui/AnimatedIcons.jsx";

/**
 * 1:1 /testUI Profile & Settings Sandbox.
 * Renders the crisp animated Settings/Profile crest and delegates all Account & Security,
 * 3-slot Badge Showcase, LASA Mastery, Audio Mixer, and Admin Workshop controls 1:1 to Profile.
 */
export default function TestUiSettings({ initialSection = "settings" }) {
    const isProfileFocus = initialSection === "profile";

    return (
        <div>
            <section className="testui-page-hero testui-stagger-item" style={{ "--stagger-i": 0 }}>
                <div className="testui-page-hero-left">
                    <AnimatedIcon name={isProfileFocus ? "profile" : "settings"} size={70} />
                    <div>
                        <span className="testui-page-eyebrow">
                            {isProfileFocus ? "LEARNER PROFILE · 1:1 LIVE DATA" : "SETTINGS HUB · 1:1 LIVE DATA"}
                        </span>
                        <h1 className="testui-page-title">
                            {isProfileFocus ? "Profile & Mastery" : "Profile & Settings"}
                        </h1>
                        <p className="testui-page-subtitle">
                            Customize your 3-slot Achievement Badge Showcase, review LASA pair progress, tune audio, and manage account security.
                        </p>
                    </div>
                </div>
            </section>

            <Profile initialSection={initialSection} />
        </div>
    );
}
