import VNDialogueBox from "../VNDialogue/VNDialogueBox.jsx";
import { getPillyAsset } from "../../config/pillyAssets.js";

export default function PillyDialogueBox({ lines = [], ...props }) {
    return <VNDialogueBox {...props} lines={lines.map((line) => ({ ...line, speakerName: "Pilly", speakerRole: "Pharmacy Mentor", portraitSrc: getPillyAsset(line.expression), portraitAlt: `Pilly · ${line.expression || "default"} expression` }))} />;
}
