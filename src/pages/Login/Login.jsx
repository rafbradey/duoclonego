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

    const destination = location.state?.from?.pathname || "/learn";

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
                const result = await signUp({
                    email: email.trim(),
                    password,
                    username: username.trim() || undefined,
                    displayName: displayName.trim() || undefined
                });
                if (result?.needsConfirmation) {
                    navigate(`/auth/confirm?state=pending&email=${encodeURIComponent(email.trim())}`, { replace: true });
                    return;
                }
            } else {
                await signIn({
                    email: email.trim(),
                    password
                });
            }

            setSuccessMessage("Welcome! Taking you to the pharmacy map...");
            setTimeout(() => {
                navigate(destination, { replace: true });
            }, 300);
        } catch (err) {
            setErrorMessage(err?.message || "Could not sign in. Please check your credentials and try again.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleForgotPassword = async () => {
        setErrorMessage("");
        setSuccessMessage("");
        setIsLoading(true);
        try {
            const result = await sendPasswordResetEmail(email);
            if (!result.ok) throw new Error(result.error);
            setSuccessMessage(
                result.demo
                    ? result.message || "Password reset recorded locally."
                    : `Password reset instructions sent to ${email.trim()}.`
            );
        } catch (err) {
            setErrorMessage(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="login-page-container">
            <header className="login-page-header">
                <Link to="/" className="login-back-link">
                    <ArrowLeft size={16} aria-hidden="true" />
                    <span>Back to Home</span>
                </Link>
                <Link to="/" className="login-header-brand" aria-label="LASA-Quest Home">
                    <span className="login-header-emblem">
                        <Mascot mascotType="happy" size={30} flipped={false} animationType="none" />
                    </span>
                    <span className="login-brand-title">LASA-Quest</span>
                </Link>
            </header>

            <main className="login-main">
                <section className="login-shell" aria-label={mode === "signin" ? "Sign in" : "Create account"}>
                    <div className="login-form-panel">
                        <div className="login-card-header">
                            <span className="login-pilly" aria-hidden="true">
                                <Mascot
                                    mascotType={mode === "signin" ? "happy" : "neutral"}
                                    size={80}
                                    animationType={isLoading ? "pulse" : "float"}
                                />
                            </span>
                            <div className="login-header-copy">
                                <h1 className="login-title">
                                    {mode === "signin" ? "Log in" : "Create your profile"}
                                </h1>
                                <p className="login-subtitle">
                                    {mode === "signin"
                                        ? "Sign in to continue your rotation."
                                        : "Save your progress and XP streak."}
                                </p>
                            </div>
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
                                <LogIn size={15} aria-hidden="true" />
                                <span>Sign In</span>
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
                                <UserPlus size={15} aria-hidden="true" />
                                <span>Create Account</span>
                            </button>
                        </div>

                        {errorMessage && (
                            <div className="login-alert error" role="alert">
                                <AppIcon name="alert-seal" size={16} />
                                <span>{errorMessage}</span>
                            </div>
                        )}

                        {successMessage && (
                            <div className="login-alert success" role="status">
                                <Check size={16} />
                                <span>{successMessage}</span>
                            </div>
                        )}

                        <form className="login-form" onSubmit={handleSubmit}>
                            {mode === "signup" && (
                                <div className="login-field-row">
                                    <div className="login-form-group">
                                        <label className="login-label" htmlFor="login-username">
                                            Username
                                        </label>
                                        <input
                                            id="login-username"
                                            type="text"
                                            className="login-input"
                                            placeholder="alex_rx"
                                            value={username}
                                            onChange={(e) => setUsername(e.target.value)}
                                            disabled={isLoading}
                                            autoComplete="username"
                                        />
                                    </div>

                                    <div className="login-form-group">
                                        <label className="login-label" htmlFor="login-display-name">
                                            Display Name
                                        </label>
                                        <input
                                            id="login-display-name"
                                            type="text"
                                            className="login-input"
                                            placeholder="Alex, PharmD"
                                            value={displayName}
                                            onChange={(e) => setDisplayName(e.target.value)}
                                            disabled={isLoading}
                                            autoComplete="name"
                                        />
                                    </div>
                                </div>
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
                                        <Loader2 size={17} className="login-spinner" />
                                        <span>{mode === "signin" ? "SIGNING IN..." : "CREATING ACCOUNT..."}</span>
                                    </>
                                ) : (
                                    <>
                                        {mode === "signin" ? <LogIn size={17} /> : <UserPlus size={17} />}
                                        <span>{mode === "signin" ? "SIGN IN" : "CREATE ACCOUNT"}</span>
                                    </>
                                )}
                            </button>
                        </form>

                        {mode === "signin" && (
                            <button
                                type="button"
                                className="login-forgot-button"
                                disabled={isLoading}
                                onClick={handleForgotPassword}
                            >
                                Forgot password?
                            </button>
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
}

