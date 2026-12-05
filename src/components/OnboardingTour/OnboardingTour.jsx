import { useEffect } from "react";
import { ONBOARDING_STEPS } from "../../data/pillyScripts.js";
import ContextualGuide from "../ContextualGuide/ContextualGuide.jsx";

export default function OnboardingTour({ onStepChange, onComplete, persistOnFinish = true }) {
    useEffect(() => { window.dispatchEvent(new Event("duoclongo:onboarding-started")); }, []);
    return (
        <ContextualGuide
            guideId="learn"
            steps={ONBOARDING_STEPS}
            allowSkip
            persistOnFinish={persistOnFinish}
            onStepChange={onStepChange}
            onComplete={onComplete}
        />
    );
}
