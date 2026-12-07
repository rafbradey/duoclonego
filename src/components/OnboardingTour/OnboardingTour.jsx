import { useEffect } from "react";
import { ONBOARDING_STEPS } from "../../data/pillyScripts.js";
import ContextualGuide from "../ContextualGuide/ContextualGuide.jsx";

export default function OnboardingTour({ onStepChange, onComplete, persistOnFinish = true, allowSkip = false }) {
    useEffect(() => { window.dispatchEvent(new Event("duoclongo:onboarding-started")); }, []);
    return (
        <ContextualGuide
            guideId="learn"
            steps={ONBOARDING_STEPS}
            allowSkip={allowSkip}
            persistOnFinish={persistOnFinish}
            onStepChange={onStepChange}
            onComplete={onComplete}
        />
    );
}
