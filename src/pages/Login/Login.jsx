import { IS_DEMO_MODE } from "../../services/supabaseClient.js";
import { sendPasswordResetEmail, signInWithGoogle } from "../../services/authService.js";
import { getLocalTodayDate } from "../../services/streakService.js";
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
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [birthday, setBirthday] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const maxBirthday = getLocalTodayDate();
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
                    firstName: firstName.trim() || undefined,
                    lastName: lastName.trim() || undefined,
                    birthday: birthday || undefined
                });
                if (result?.error) throw result.error;
                if (result?.needsConfirmation) {
                    navigate(`/auth/confirm?state=pending&email=${encodeURIComponent(email.trim())}`, { replace: true });
                    return;
                }
            } else {
                const result = await signIn({
                    email: email.trim(),
                    password
                });
                if (result?.error) throw result.error;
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

    const handleGoogleSignIn = async () => {
        setErrorMessage("");
        setSuccessMessage("");
        setIsLoading(true);
        try {
            const result = await signInWithGoogle({ redirectPath: destination });
            if (!result.ok) {
                throw result.error || new Error("Could not start Google sign-in.");
            }
        } catch (err) {
            setErrorMessage(err?.message || "Could not start Google sign-in.");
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
                                <>
                                    <div className="login-field-row">
                                        <div className="login-form-group">
                                            <label className="login-label" htmlFor="login-first-name">
                                                First Name
                                            </label>
                                            <input
                                                id="login-first-name"
                                                name="firstName"
                                                type="text"
                                                className="login-input"
                                                placeholder="Alex"
                                                required
                                                value={firstName}
                                                onChange={(e) => setFirstName(e.target.value)}
                                                disabled={isLoading}
                                                autoComplete="given-name"
                                            />
                                        </div>

                                        <div className="login-form-group">
                                            <label className="login-label" htmlFor="login-last-name">
                                                Last Name
                                            </label>
                                            <input
                                                id="login-last-name"
                                                name="lastName"
                                                type="text"
                                                className="login-input"
                                                placeholder="Rivera"
                                                required
                                                value={lastName}
                                                onChange={(e) => setLastName(e.target.value)}
                                                disabled={isLoading}
                                                autoComplete="family-name"
                                            />
                                        </div>
                                    </div>

                                    <div className="login-field-row">
                                        <div className="login-form-group">
                                            <label className="login-label" htmlFor="login-username">
                                                Username
                                            </label>
                                            <input
                                                id="login-username"
                                                name="username"
                                                type="text"
                                                className="login-input"
                                                placeholder="alex_rx"
                                                value={username}
                                                onChange={(e) => setUsername(e.target.value)}
                                                disabled={isLoading}
                                                autoComplete="username"
                                                autoCorrect="off"
                                                autoCapitalize="none"
                                                spellCheck={false}
                                            />
                                        </div>

                                        <div className="login-form-group">
                                            <label className="login-label" htmlFor="login-birthday">
                                                Birthday
                                            </label>
                                            <input
                                                id="login-birthday"
                                                name="birthday"
                                                type="date"
                                                className="login-input login-date-input"
                                                required
                                                max={maxBirthday}
                                                value={birthday}
                                                onChange={(e) => setBirthday(e.target.value)}
                                                disabled={isLoading}
                                                autoComplete="bday"
                                            />
                                        </div>
                                    </div>
                                </>
                            )}

                            <div className="login-form-group">
                                <label className="login-label" htmlFor="login-email">
                                    Email Address
                                </label>
                                <input
                                    id="login-email"
                                    name="email"
                                    type="email"
                                    className="login-input"
                                    placeholder="name@example.com"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    disabled={isLoading}
                                    autoComplete="email"
                                    spellCheck={false}
                                />
                            </div>

                            <div className="login-form-group">
                                <label className="login-label" htmlFor="login-password">
                                    Password
                                </label>
                                <input
                                    id="login-password"
                                    name="password"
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

                        <div className="login-oauth-divider" aria-hidden="true">
                            <span>or</span>
                        </div>
                        <button
                            type="button"
                            className="login-google-btn"
                            disabled={isLoading}
                            onClick={handleGoogleSignIn}
                        >
                            <svg className="login-google-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                                <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                                <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09z" />
                                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                            </svg>
                            <span>Continue with Google</span>
                        </button>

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

