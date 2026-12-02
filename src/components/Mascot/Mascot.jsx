import useEquippedPillyCostume from "../../hooks/useEquippedPillyCostume.js";
import { getPillyAsset } from "../../config/pillyAssets.js";
import "./Mascot.css";

function Mascot({
                    costumeId,
                    size = 300,
                    flipped = false,
                    mascotType = "default",
                    animationType = "bounce",
                    className = "",
                    style = {},
                }) {

    const equippedCostume = useEquippedPillyCostume();
    const mascotSrc = getPillyAsset(mascotType, costumeId === undefined ? equippedCostume : costumeId);

    const animationClass =
        animationType === "none" ? "" : `mascot-${animationType}`;

    return (
        <div
            className={`mascot-wrapper ${animationClass} ${className}`}
            style={{ width: `${size}px`, maxWidth: "100%", ...style }}
        >
            <img
                src={mascotSrc}
                alt="LASA-Quest mascot Pilly"
                className={`mascot-image ${flipped ? "mascot-flipped" : ""}`}
            />
        </div>
    );
}

export default Mascot;
