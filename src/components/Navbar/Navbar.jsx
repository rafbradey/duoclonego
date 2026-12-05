import { Link } from "react-router";
import "./Navbar.css";
import Mascot from "../Mascot/Mascot.jsx";

function Navbar() {
    return (
        <header className="navbar-header">
            <div className="navbar-container">
                <Link to="/" className="navbar-brand" aria-label="LASA-Quest Home">
                    <Mascot mascotType="happy" size={38} flipped={false} animationType="none" />
                    <span className="navbar-logo-text">LASA-Quest</span>
                </Link>
                <Link to="/login" className="navbar-signin-link">SIGN IN</Link>
            </div>
        </header>
    );
}

export default Navbar;
