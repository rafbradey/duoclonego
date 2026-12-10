import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { AlertCircle, ArrowRight, Check, Eye, EyeOff, Loader2, LogIn, UserPlus } from "lucide-react";
import { PILLY_PORTRAITS } from "../../config/pillyAssets.js";
import { IS_DEMO_MODE } from "../../services/supabaseClient.js";
import { sendPasswordResetEmail, signInWithGoogle } from "../../services/authService.js";
import { getLocalTodayDate } from "../../services/streakService.js";
import { useAuth, AUTH_STATUS } from "../../context/AuthContext.jsx";
import { AnimatedIcon } from "../../components/testui/AnimatedIcons.jsx";
import AnimatedPilly from "../../components/testui/AnimatedPilly.jsx";
import TestUiSandboxPill from "../../components/testui/TestUiSandboxPill.jsx";
import "../../styles/testUI.css";

export default function TestUiLogin({ initialMode }) {
    const navigate = useNavigate();
    const location = useLocation();
    const { status, user, signIn, signUp } = useAuth();
    const mode = initialMode || (location.pathname.endsWith("/signup") ? "signup" : "signin");

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [username, setUsername] = useState("");
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [birthday, setBirthday] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const maxBirthday = getLocalTodayDate();
    const togglePath = mode === "signin" ? "/testUI/signup" : "/testUI/login";
    const isAlreadyAuthenticated = !IS_DEMO_MODE && status === AUTH_STATUS.AUTHENTICATED;

    const handleSubmit = async (event) => {
        event.preventDefault();
        setErrorMessage("");
        setSuccessMessage("");
        setIsLoading(true);
        try {
            if (mode === "signup") {
                const res = await signUp({
                    email: email.trim(),
                    password,
                    username: username.trim() || undefined,
                    firstName: firstName.trim() || undefined,
                    lastName: lastName.trim() || undefined,
                    birthday: birthday || undefined
                });
                if (res?.error) throw res.error;
                if (res?.needsConfirmation) {
                    navigate(`/auth/confirm?state=pending&email=${encodeURIComponent(email.trim())}`, { replace: true });
                    return;
                }
            } else {
                const res = await signIn({ email: email.trim(), password });
                if (res?.error) throw res.error;
            }
            setSuccessMessage("Signed in! Taking you to the Practice Sandbox...");
            setTimeout(() => navigate("/testUI/practice", { replace: true }), 450);
        } catch (err) {
            setErrorMessage(err?.message || "Could not sign in. Please check your credentials and try again.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogle = async () => {
        setErrorMessage("");
        setSuccessMessage("");
        setIsLoading(true);
        try {
            const res = await signInWithGoogle({ redirectPath: "/testUI/practice" });
            if (!res.ok) throw res.error || new Error("Could not start Google sign-in.");
        } catch (err) {
            setErrorMessage(err?.message || "Could not start Google sign-in.");
            setIsLoading(false);
        }
    };

    const handleForgot = async () => {
        setErrorMessage("");
        setSuccessMessage("");
        setIsLoading(true);
        try {
            const res = await sendPasswordResetEmail(email);
            if (!res.ok) throw new Error(res.error);
            setSuccessMessage(
                res.demo
                    ? res.message || "Password reset recorded locally."
                    : `Password reset instructions sent to ${email.trim()}.`
            );
        } catch (err) {
            setErrorMessage(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="testui-root" data-theme="testui_midnight">
            <header className="testui-home-header">
                <div className="testui-home-nav">
                    <Link to="/testUI" className="testui-brand-mark">
                        <img src={PILLY_PORTRAITS.neutral} alt="" width="34" height="34" />
                        <span>LASA QUEST</span>
                    </Link>
                    <div className="testui-home-actions">
                        <Link
                            to={togglePath}
                            className="testui-btn testui-btn-secondary testui-btn-sm"
                            onClick={() => { setErrorMessage(""); setSuccessMessage(""); }}
                        >
                            {mode === "signin" ? "Create an account" : "Log in"}
                        </Link>
                    </div>
                </div>
            </header>

            <main className="testui-auth-main">
                {/* Left Companion Stage */}
                <aside className="testui-card testui-auth-companion testui-stagger-item" style={{ "--stagger-i": 0 }}>
                    <AnimatedPilly
                        mood={mode === "signup" ? "happy" : "neutral"}
                        size={200}
                        celebrating={Boolean(successMessage)}
                        caption={mode === "signup" ? "Welcome aboard! Let's build your streak." : "Welcome back! Ready for a quick review?"}
                    />
                    <div>
                        <span className="testui-page-eyebrow">
                            {mode === "signup" ? "YOUR FIRST QUEST AWAITS" : "ONE STAGE AT A TIME"}
                        </span>
                        <h2>A little practice.<br />A closer look.</h2>
                    </div>
                    <ul className="testui-auth-bullets">
                        <li>
                            <AnimatedIcon name="progression-quests" size={40} />
                            <span>4 structured pharmacy Zones &amp; 24 Stages</span>
                        </li>
                        <li>
                            <AnimatedIcon name="ear-training" size={40} />
                            <span>Visual Tall Man &amp; sound-alike audio drills</span>
                        </li>
                        <li>
                            <AnimatedIcon name="weakness-repair" size={40} />
                            <span>Spaced review that adapts to missed pairs</span>
                        </li>
                    </ul>
                </aside>

                {/* Right Crisp Auth Form Card */}
                <section className="testui-card testui-auth-card testui-stagger-item" style={{ "--stagger-i": 1 }}>
                    <div>
                        <span className="testui-page-eyebrow">
                            {mode === "signup" ? "CREATE ACCOUNT" : "SIGN IN"}
                        </span>
                        <h1>{mode === "signup" ? "Start your LASA-Quest profile" : "Log in to LASA-Quest"}</h1>
                        <p className="testui-auth-subtitle">
                            {mode === "signup"
                                ? "Save your Stage progress, spaced review schedule, and badges."
                                : "Pick up right where you left off across all your devices."}
                        </p>
                    </div>

                    {isAlreadyAuthenticated && (
                        <div className="testui-auth-alert is-success" role="status">
                            <Check size={16} aria-hidden="true" />
                            <span>
                                Signed in as <strong>{user?.email || user?.display_name || "Learner"}</strong> (previewing /testUI auth).
                            </span>
                            <Link to="/testUI/practice" className="testui-btn testui-btn-primary testui-btn-sm" style={{ marginLeft: "auto" }}>
                                <span>Continue</span>
                                <ArrowRight size={14} aria-hidden="true" />
                            </Link>
                        </div>
                    )}

                    {errorMessage && (
                        <div className="testui-auth-alert is-error" role="alert">
                            <AlertCircle size={16} aria-hidden="true" />
                            <span>{errorMessage}</span>
                        </div>
                    )}

                    {successMessage && (
                        <div className="testui-auth-alert is-success" role="status">
                            <Check size={16} aria-hidden="true" />
                            <span>{successMessage}</span>
                        </div>
                    )}

                    <form className="testui-auth-form" onSubmit={handleSubmit}>
                        {mode === "signup" && (
                            <>
                                <div className="testui-auth-row-2">
                                    <div className="testui-field">
                                        <label htmlFor="testui-first-name">First Name</label>
                                        <input
                                            id="testui-first-name"
                                            className="testui-input"
                                            type="text"
                                            autoComplete="given-name"
                                            value={firstName}
                                            onChange={(e) => setFirstName(e.target.value)}
                                            placeholder="Optional"
                                        />
                                    </div>
                                    <div className="testui-field">
                                        <label htmlFor="testui-last-name">Last Name</label>
                                        <input
                                            id="testui-last-name"
                                            className="testui-input"
                                            type="text"
                                            autoComplete="family-name"
                                            value={lastName}
                                            onChange={(e) => setLastName(e.target.value)}
                                            placeholder="Optional"
                                        />
                                    </div>
                                </div>
                                <div className="testui-auth-row-2">
                                    <div className="testui-field">
                                        <label htmlFor="testui-username">Username</label>
                                        <input
                                            id="testui-username"
                                            className="testui-input"
                                            type="text"
                                            autoComplete="username"
                                            value={username}
                                            onChange={(e) => setUsername(e.target.value)}
                                            placeholder="e.g. alex_rx"
                                        />
                                    </div>
                                    <div className="testui-field">
                                        <label htmlFor="testui-birthday">Birthdate</label>
                                        <input
                                            id="testui-birthday"
                                            className="testui-input"
                                            type="date"
                                            max={maxBirthday}
                                            value={birthday}
                                            onChange={(e) => setBirthday(e.target.value)}
                                        />
                                    </div>
                                </div>
                            </>
                        )}

                        <div className="testui-field">
                            <label htmlFor="testui-email">Email</label>
                            <input
                                id="testui-email"
                                className="testui-input"
                                type="email"
                                autoComplete="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                            />
                        </div>

                        <div className="testui-field">
                            <label htmlFor="testui-password">Password</label>
                            <div className="testui-input-wrap">
                                <input
                                    id="testui-password"
                                    className="testui-input"
                                    type={showPassword ? "text" : "password"}
                                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                                    required
                                    minLength={6}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder={mode === "signup" ? "At least 6 characters" : "Enter your password"}
                                    style={{ paddingRight: "2.8rem" }}
                                />
                                <button
                                    type="button"
                                    className="testui-input-eye"
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    onClick={() => setShowPassword((prev) => !prev)}
                                >
                                    {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                                </button>
                            </div>
                        </div>

                        <button type="submit" className="testui-btn testui-btn-primary" disabled={isLoading}>
                            {isLoading ? (
                                <Loader2 size={17} className="spin-icon" aria-hidden="true" />
                            ) : mode === "signup" ? (
                                <UserPlus size={17} aria-hidden="true" />
                            ) : (
                                <LogIn size={17} aria-hidden="true" />
                            )}
                            <span>{mode === "signup" ? "Create Account" : "Log In"}</span>
                        </button>
                    </form>

                    {mode === "signin" && (
                        <button
                            type="button"
                            className="testui-btn testui-btn-secondary testui-btn-sm"
                            disabled={isLoading || !email.trim()}
                            onClick={handleForgot}
                        >
                            Send Password Reset Email
                        </button>
                    )}

                    <div className="testui-auth-divider"><span>or</span></div>

                    <button
                        type="button"
                        className="testui-btn testui-btn-secondary"
                        disabled={isLoading}
                        onClick={handleGoogle}
                    >
                        <span>Continue with Google</span>
                    </button>
                </section>
            </main>

            <TestUiSandboxPill />
        </div>
    );
}
