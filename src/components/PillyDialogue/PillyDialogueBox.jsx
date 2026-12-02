import useEquippedPillyCostume from "../../hooks/useEquippedPillyCostume.js";
import VNDialogueBox from "../VNDialogue/VNDialogueBox.jsx";
import { getPillyAsset } from "../../config/pillyAssets.js";

export default function PillyDialogueBox({ lines = [], ...props }) {
    const costumeId = useEquippedPillyCostume();
    return <VNDialogueBox {...props} lines={lines.map((line) => ({ ...line, speakerName: "Pilly", speakerRole: "Pharmacy Mentor", portraitSrc: getPillyAsset(line.expression, costumeId), portraitAlt: `Pilly · ${line.expression || "default"} expression` }))} />;
}
