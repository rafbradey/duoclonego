import { getPillyAsset } from "../../config/pillyAssets.js";
import "./Mascot.css";

function Mascot({
                    size = 300,
                    flipped = false,
                    mascotType = "default",
                    animationType = "bounce",
                    className = "",
                    style = {},
                }) {

    const mascotSrc = getPillyAsset(mascotType);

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
