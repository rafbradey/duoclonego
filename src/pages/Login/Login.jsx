import { IS_DEMO_MODE } from "../../services/supabaseClient.js";
import { sendPasswordResetEmail } from "../../services/authService.js";
import AppIcon from "../../components/icons/AppIcon.jsx";
import { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router";
import { LogIn, UserPlus, Check, Loader2, ArrowLeft } from "lucide-react";
import Mascot from "../../components/Mascot/Mascot.jsx";
import { useAuth, AUTH_STATUS } from "../../context/AuthContext.jsx";
import "./Login.css";

export default function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    const { status, isDeactivated, signIn, signUp } = useAuth();

    const [mode, setMode] = useState("signin"); // "signin" | "signup"
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [username, setUsername] = useState("");
    const [displayName, setDisplayName] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    // Target route to return to after successful authentication
    const destination = location.state?.from?.pathname || "/learn";

    // If already authenticated, redirect to destination
    useEffect(() => {
        if (!IS_DEMO_MODE && !isDeactivated && status === AUTH_STATUS.AUTHENTICATED) {
            navigate(destination, { replace: true });
        }
    }, [status, isDeactivated, navigate, destination]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMessage("");
        setSuccessMessage("");
        setIsLoading(true);

        try {
            if (mode === "signup") {
                await signUp({
                    email: email.trim(),
                    password: password,
                    username: username.trim() || undefined,
                    displayName: displayName.trim() || undefined
                });
            } else {
                await signIn({
                    email: email.trim(),
                    password: password
                });
            }

            setSuccessMessage("Welcome! Taking you to learning...");
            setTimeout(() => {
                navigate(destination, { replace: true });
            }, 300);
        } catch (err) {
            setErrorMessage(err?.message || "Could not sign in. Please check your credentials and try again.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="login-page-container">
            <header className="login-page-header">
                <Link to="/" className="login-back-link">
                    <ArrowLeft size={18} />
                    <span>Back</span>
                </Link>
                <Link to="/" className="login-header-brand">
                    <Mascot mascotType="fill" size={50} flipped={false} animationType="none" />
                    <span className="login-brand-title">LASA-Quest</span>
                </Link>
            </header>

            <main className="login-main">
                <div className="login-card duo-card">
                    <div className="login-card-header">
                        <div className="login-mascot-container">
                            <Mascot
                                mascotType="default"
                                size={200}
                                animationType={isLoading ? "pulse" : "bounce"}
                            />
                        </div>
                        <h1 className="login-title heading-md">
                            {mode === "signin" ? "Sign in to LASA-Quest" : "Create your account"}
                        </h1>
                        <p className="login-subtitle body-text-muted">
                            {mode === "signin"
                                ? "Keep your progress, XP, and learning streak saved."
                                : "Save your progress and keep your learning streak going."}
                        </p>
                    </div>

                    <div className="login-tabs" role="tablist">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={mode === "signin"}
                            className={`login-tab-btn ${mode === "signin" ? "active" : ""}`}
                            onClick={() => {
                                setMode("signin");
                                setErrorMessage("");
                                setSuccessMessage("");
                            }}
                        >
                            <LogIn size={16} />
                            <span>SIGN IN</span>
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={mode === "signup"}
                            className={`login-tab-btn ${mode === "signup" ? "active" : ""}`}
                            onClick={() => {
                                setMode("signup");
                                setErrorMessage("");
                                setSuccessMessage("");
                            }}
                        >
                            <UserPlus size={16} />
                            <span>CREATE ACCOUNT</span>
                        </button>
                    </div>

                    {errorMessage && (
                        <div className="login-alert error" role="alert">
                            <AppIcon name="alert-seal" size={18} />
                            <span>{errorMessage}</span>
                        </div>
                    )}

                    {successMessage && (
                        <div className="login-alert success" role="status">
                            <Check size={18} />
                            <span>{successMessage}</span>
                        </div>
                    )}

                    <form className="login-form" onSubmit={handleSubmit}>
                        {mode === "signup" && (
                            <>
                                <div className="login-form-group">
                                    <label className="login-label" htmlFor="login-username">
                                        Username
                                    </label>
                                    <input
                                        id="login-username"
                                        type="text"
                                        className="login-input"
                                        placeholder="Username"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        disabled={isLoading}
                                        autoComplete="username"
                                    />
                                </div>

                                <div className="login-form-group">
                                    <label className="login-label" htmlFor="login-display-name">
                                        Name or Title
                                    </label>
                                    <input
                                        id="login-display-name"
                                        type="text"
                                        className="login-input"
                                        placeholder="e.g. Alex, PharmD"
                                        value={displayName}
                                        onChange={(e) => setDisplayName(e.target.value)}
                                        disabled={isLoading}
                                        autoComplete="name"
                                    />
                                </div>
                            </>
                        )}

                        <div className="login-form-group">
                            <label className="login-label" htmlFor="login-email">
                                Email Address
                            </label>
                            <input
                                id="login-email"
                                type="email"
                                className="login-input"
                                placeholder="name@example.com"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                disabled={isLoading}
                                autoComplete="email"
                            />
                        </div>

                        <div className="login-form-group">
                            <label className="login-label" htmlFor="login-password">
                                Password
                            </label>
                            <input
                                id="login-password"
                                type="password"
                                className="login-input"
                                placeholder="At least 6 characters"
                                required
                                minLength={6}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                disabled={isLoading}
                                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                            />
                        </div>

                        <button
                            type="submit"
                            className="duo-button duo-button-primary login-submit-btn"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 size={18} className="login-spinner" />
                                    <span>{mode === "signin" ? "SIGNING IN..." : "CREATING ACCOUNT..."}</span>
                                </>
                            ) : (
                                <>
                                    {mode === "signin" ? <LogIn size={18} /> : <UserPlus size={18} />}
                                    <span>{mode === "signin" ? "SIGN IN" : "CREATE ACCOUNT"}</span>
                                </>
                            )}
                        </button>
                    </form>
                    {mode === "signin" && <button type="button" className="login-forgot-button" disabled={isLoading} onClick={async () => { setErrorMessage(""); setSuccessMessage(""); setIsLoading(true); try { const r = await sendPasswordResetEmail(email); if (!r.ok) throw new Error(r.error); setSuccessMessage(r.demo ? r.message || "Demo Mode: password reset recorded locally; no email is sent." : `Password reset instructions sent to ${email.trim()}.`); } catch (err) { setErrorMessage(err.message); } finally { setIsLoading(false); } }}>Forgot password?</button>}

                    {IS_DEMO_MODE && <div style={{ marginTop: "1rem" }}>
                        <button
                            type="button"
                            className="duo-button duo-button-secondary"
                            style={{ width: "100%", padding: "12px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
                            onClick={() => navigate(destination, { replace: true })}
                        >
                            <AppIcon name="xp" size={18} />
                            <span>LAUNCH DEMO (NO LOGIN NEEDED)</span>
                        </button>
                    </div>}

                    <div className="login-footer-info">
                        <span>Instant access for presentation and clinical demonstration.</span>
                    </div>
                </div>
            </main>
        </div>
    );
}
