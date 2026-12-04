import useEquippedPillyCostume from "../../hooks/useEquippedPillyCostume.js";
import VNDialogueBox from "../VNDialogue/VNDialogueBox.jsx";
import { getPillyAsset } from "../../config/pillyAssets.js";

export default function PillyDialogueBox({ lines = [], ...props }) {
    const costumeId = useEquippedPillyCostume();
    return <VNDialogueBox {...props} lines={lines.map((line) => line.speakerName && line.speakerName !== "Pilly"
        ? { speakerRole: "Pharmacy Mentor", ...line }
        : { ...line, speakerName: "Pilly", speakerRole: line.speakerRole || "Pharmacy Mentor", portraitSrc: line.portraitSrc ?? getPillyAsset(line.expression, costumeId), portraitAlt: line.portraitAlt || `Pilly · ${line.expression || "default"} expression` })} />;
}
