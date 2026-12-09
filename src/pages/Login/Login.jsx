import { IS_DEMO_MODE } from "../../services/supabaseClient.js";
import { sendPasswordResetEmail, signInWithGoogle } from "../../services/authService.js";
import { getLocalTodayDate } from "../../services/streakService.js";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, Link } from "react-router";
import { LogIn, UserPlus, Check, Loader2, Eye, EyeOff, AlertCircle, Sparkles, Headphones, RotateCcw } from "lucide-react";
import { PILLY_PORTRAITS } from "../../config/pillyAssets.js";
import CosmicBackdrop from "../../components/CosmicBackdrop/CosmicBackdrop.jsx";
import TallManText from "../../components/TallManText/TallManText.jsx";
import { useAuth, AUTH_STATUS } from "../../context/AuthContext.jsx";
import "./Login.css";
import "./AuthGalaxy.css";

function AuthField({ id, label, error, action, ...inputProps }) {
    return <div className="login-form-group">
        <label className="login-label" htmlFor={id}>{label}</label>
        <div className={`auth-input-wrap${action ? " has-action" : ""}`}><input id={id} className="login-input" aria-invalid={error ? "true" : undefined} aria-describedby={error ? `${id}-error` : undefined} {...inputProps} />{action}</div>
        {error && <p className="auth-field-error" id={`${id}-error`}>{error}</p>}
    </div>;
}

function Companion({ signingUp }) {
    const companionRef = useRef(null);
    useEffect(() => {
        if (!("IntersectionObserver" in window)) return undefined;
        const observer = new IntersectionObserver(([entry]) => { if (companionRef.current) companionRef.current.dataset.inView = String(entry.isIntersecting); });
        observer.observe(companionRef.current);
        return () => observer.disconnect();
    }, []);
    return <aside className="auth-companion" ref={companionRef} aria-label="Your practice companion">
        <div className="auth-companion-stage"><div className="auth-companion-halo" aria-hidden="true" /><img className="auth-companion-pilly" src={PILLY_PORTRAITS.happy} alt="Pilly welcomes you back to your learning journey" width="250" height="250" />
            <span className="auth-sparkle auth-sparkle-one" aria-hidden="true">✦</span><span className="auth-sparkle auth-sparkle-two" aria-hidden="true">✦</span><span className="auth-sparkle auth-sparkle-three" aria-hidden="true">✦</span>
            <div className="auth-tml-card"><span>A CLOSER LOOK AT THE LETTERS</span><TallManText name="hydrOXYzine" /><TallManText name="hydrALAZINE" /></div>
        </div>
        <div className="auth-companion-copy"><span className="auth-eyebrow">{signingUp ? "YOUR FIRST QUEST AWAITS" : "ONE STAGE AT A TIME"}</span><h2>A little practice.<br />A closer look.</h2>
            <ul><li><Sparkles size={16} aria-hidden="true" /> 4 interactive pharmacy Zones</li><li><Headphones size={16} aria-hidden="true" /> Visual &amp; sound-alike TML practice</li><li><RotateCcw size={16} aria-hidden="true" /> Spaced review for tricky pairs</li></ul>
        </div>
    </aside>;
}

export default function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    const { status, isDeactivated, isPasswordRecovery, signIn, signUp } = useAuth();
    const mode = location.pathname === "/signup" ? "signup" : "signin";
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [username, setUsername] = useState("");
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [birthday, setBirthday] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const maxBirthday = getLocalTodayDate();
    const requestedDestination = location.state?.from?.pathname || "/learn";
    const destination = requestedDestination.startsWith("/assessment") ? "/learn" : requestedDestination;
    const togglePath = mode === "signin" ? "/signup" : "/login";
    const clearFeedback = event => {
        if (isLoading) { event.preventDefault(); return; }
        setErrorMessage(""); setSuccessMessage(""); setFieldErrors({}); setShowPassword(false);
    };
    const updateField = (setter, name) => event => {
        setter(event.target.value);
        setFieldErrors(previous => ({ ...previous, [name]: "" }));
    };
    const handleInvalid = event => {
        const field = event.target;
        setFieldErrors(previous => ({ ...previous, [field.name]: field.validationMessage }));
    };
    useEffect(() => {
        if (!IS_DEMO_MODE && isPasswordRecovery) {
            navigate("/reset-password", { replace: true });
            return;
        }
        if (!IS_DEMO_MODE && !isDeactivated && status === AUTH_STATUS.AUTHENTICATED) {
            navigate(destination, { replace: true });
        }
    }, [status, isDeactivated, isPasswordRecovery, navigate, destination]);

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

    return <div className={`login-page-container auth-galaxy cosmic-surface${mode === "signup" ? " is-signup" : ""}`} data-theme="midnight_galaxy">
        <CosmicBackdrop />
        <header className="login-page-header"><Link to="/" className="login-header-brand" aria-label="LASA-Quest home"><img src={PILLY_PORTRAITS.neutral} alt="" width="30" height="30" /><span className="login-brand-title">LASA QUEST</span></Link><Link to={togglePath} state={location.state} onClick={clearFeedback} aria-disabled={isLoading || undefined} className="duo-button duo-button-secondary cosmic-tactile auth-mode-toggle">{mode === "signin" ? "Create an account" : "Log in"}</Link></header>
        <main className="login-main"><div className="auth-layout"><Companion signingUp={mode === "signup"} />
            <section className="login-shell" aria-labelledby="auth-title"><div className="login-form-panel">
                <div className="login-card-header"><span className="auth-eyebrow">{mode === "signin" ? "WELCOME BACK" : "MAKE ROOM FOR PRACTICE"}</span><h1 id="auth-title" className="login-title">{mode === "signin" ? "Log in" : "Create your account"}</h1><p className="login-subtitle">{mode === "signin" ? "Return to your Zones, Stages and practice." : "Keep your practice progress in one place."}</p></div>
                {errorMessage && <div className="login-alert error" role="alert"><AlertCircle size={18} aria-hidden="true" /><span>{errorMessage}</span></div>}
                {successMessage && <div className="login-alert success" role="status"><Check size={18} aria-hidden="true" /><span>{successMessage}</span></div>}
                <form className="login-form" onSubmit={handleSubmit} onInvalid={handleInvalid} aria-busy={isLoading}>
                    {mode === "signup" && <><div className="login-field-row">
                        <AuthField id="login-first-name" label="First name" name="firstName" type="text" placeholder="Alex" required value={firstName} onChange={updateField(setFirstName, "firstName")} disabled={isLoading} autoComplete="given-name" error={fieldErrors.firstName} />
                        <AuthField id="login-last-name" label="Last name" name="lastName" type="text" placeholder="Rivera" required value={lastName} onChange={updateField(setLastName, "lastName")} disabled={isLoading} autoComplete="family-name" error={fieldErrors.lastName} />
                    </div><div className="login-field-row">
                        <AuthField id="login-username" label="Username (optional)" name="username" type="text" placeholder="alex_rx" value={username} onChange={updateField(setUsername, "username")} disabled={isLoading} autoComplete="username" autoCorrect="off" autoCapitalize="none" spellCheck={false} error={fieldErrors.username} />
                        <AuthField id="login-birthday" label="Birthday" name="birthday" type="date" required max={maxBirthday} value={birthday} onChange={updateField(setBirthday, "birthday")} disabled={isLoading} autoComplete="bday" error={fieldErrors.birthday} />
                    </div></>}
                    <AuthField id="login-email" label="Email address" name="email" type="email" placeholder="name@example.com" required value={email} onChange={updateField(setEmail, "email")} disabled={isLoading} autoComplete="email" spellCheck={false} error={fieldErrors.email} />
                    <AuthField id="login-password" label="Password" name="password" type={showPassword ? "text" : "password"} placeholder="At least 6 characters" required minLength={6} value={password} onChange={updateField(setPassword, "password")} disabled={isLoading} autoComplete={mode === "signin" ? "current-password" : "new-password"} error={fieldErrors.password} action={<button type="button" className="auth-password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} aria-controls="login-password" disabled={isLoading} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>} />
                    <button type="submit" className="duo-button duo-button-primary cosmic-tactile login-submit-btn" disabled={isLoading}>{isLoading ? <><Loader2 size={17} className="login-spinner" aria-hidden="true" /><span>{mode === "signin" ? "Signing in…" : "Creating account…"}</span></> : <>{mode === "signin" ? <LogIn size={17} aria-hidden="true" /> : <UserPlus size={17} aria-hidden="true" />}<span>{mode === "signin" ? "Log in" : "Create account"}</span></>}</button>
                </form>
                <div className="login-oauth-divider" aria-hidden="true"><span>or</span></div>
                <button type="button" className="duo-button duo-button-secondary cosmic-tactile login-google-btn" disabled={isLoading} onClick={handleGoogleSignIn}><GlobeGoogle /><span>Continue with Google</span></button>
                {mode === "signin" && <button type="button" className="login-forgot-button" disabled={isLoading} onClick={handleForgotPassword}>Forgot password?</button>}
                <p className="auth-switch-copy">{mode === "signin" ? "New to LASA-Quest?" : "Already have an account?"} <Link to={togglePath} state={location.state} onClick={clearFeedback} aria-disabled={isLoading || undefined}>{mode === "signin" ? "Create an account" : "Log in"}</Link></p>
            </div></section>
        </div></main>
    </div>;
}

function GlobeGoogle() {
    return <svg className="login-google-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
        <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09z" />
        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>;
}
