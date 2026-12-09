import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { AlertCircle, ArrowLeft, ArrowRight, Check, Eye, EyeOff, KeyRound, Loader2, Mail, RefreshCw } from "lucide-react";
import Mascot from "../../components/Mascot/Mascot.jsx";
import AppIcon from "../../components/icons/AppIcon.jsx";
import { getPillyAsset } from "../../config/pillyAssets.js";
import { supabase, isSupabaseConfigured } from "../../services/supabaseClient.js";
import { completePasswordRecovery, sendPasswordResetEmail } from "../../services/authService.js";
import { MIN_PASSWORD_LENGTH, validatePasswordChange } from "../../services/profileValidation.js";
import { useAuth } from "../../context/AuthContext.jsx";
import "../Login/Login.css";
import "../AuthConfirm/AuthConfirm.css";
import "./ResetPassword.css";

function parseHashParams() {
    if (typeof window === "undefined" || !window.location.hash) return new URLSearchParams();
    return new URLSearchParams(window.location.hash.replace(/^#/, ""));
}

export default function ResetPassword() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { isPasswordRecovery, clearPasswordRecovery, authUser } = useAuth();

    const initialParams = useMemo(() => {
        const hashParams = parseHashParams();
        return {
            code: searchParams.get("code"),
            tokenHash: searchParams.get("token_hash"),
            type: searchParams.get("type") || hashParams.get("type") || "",
            demoParam: searchParams.get("demo") === "1",
            hasAccessToken: Boolean(hashParams.get("access_token")),
            urlError: searchParams.get("error_description")
                || hashParams.get("error_description")
                || searchParams.get("error")
                || hashParams.get("error")
        };
    }, [searchParams]);

    const [viewState, setViewState] = useState(() => {
        if (initialParams.urlError) return "error";
        if (!isSupabaseConfigured) return initialParams.demoParam ? "ready" : "error";
        if (isPasswordRecovery) return "ready";
        if (initialParams.code || initialParams.tokenHash || initialParams.hasAccessToken) return "verifying";
        return "verifying";
    });
    const [errorDetail, setErrorDetail] = useState(() => (
        initialParams.urlError
            ? initialParams.urlError.replaceAll("+", " ")
            : (!isSupabaseConfigured && !initialParams.demoParam
                ? "Open a password reset link from your email, or request a new reset link below."
                : "")
    ));

    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [submitError, setSubmitError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const [resendEmail, setResendEmail] = useState(authUser?.email || "");
    const [resending, setResending] = useState(false);
    const [resendNotice, setResendNotice] = useState("");
    const [resendError, setResendError] = useState("");

    const newPasswordRef = useRef(null);
    const confirmPasswordRef = useRef(null);

    const effectiveViewState = viewState === "verifying" && isPasswordRecovery ? "ready" : viewState;

    useEffect(() => {
        let active = true;
        if (effectiveViewState !== "verifying") return undefined;

        async function verifyRecoveryLink() {
            if (!isSupabaseConfigured || !supabase) {
                if (active) {
                    setErrorDetail("Open a valid password reset link from your email or request one below.");
                    setViewState("error");
                }
                return;
            }
            try {
                if (initialParams.code) {
                    const { error } = await supabase.auth.exchangeCodeForSession(initialParams.code);
                    if (error) throw error;
                    if (active) {
                        window.history.replaceState(null, "", "/reset-password");
                        setViewState("ready");
                    }
                    return;
                }
                if (initialParams.tokenHash && initialParams.type) {
                    const { error } = await supabase.auth.verifyOtp({
                        token_hash: initialParams.tokenHash,
                        type: initialParams.type
                    });
                    if (error) throw error;
                    if (active) {
                        window.history.replaceState(null, "", "/reset-password");
                        setViewState("ready");
                    }
                    return;
                }
                if (initialParams.hasAccessToken) {
                    await new Promise((resolve) => setTimeout(resolve, 450));
                }
                const { data, error } = await supabase.auth.getSession();
                if (error) throw error;
                if (data?.session?.user && (isPasswordRecovery || initialParams.type === "recovery" || initialParams.hasAccessToken)) {
                    if (active) {
                        window.history.replaceState(null, "", "/reset-password");
                        setViewState("ready");
                    }
                    return;
                }
                if (active) {
                    setErrorDetail("This password reset link is missing, invalid, or has expired. Request a fresh link below.");
                    setViewState("error");
                }
            } catch (err) {
                if (active) {
                    setErrorDetail(err?.message || "This password reset link is invalid or has expired.");
                    setViewState("error");
                }
            }
        }

        verifyRecoveryLink();
        return () => { active = false; };
    }, [initialParams, isPasswordRecovery, effectiveViewState]);

    const handleResetSubmit = async (event) => {
        event.preventDefault();
        setSubmitError("");
        const check = validatePasswordChange({
            newPassword,
            confirmPassword,
            requireCurrentPassword: false
        });
        if (!check.valid) {
            setFieldErrors(check.errors);
            if (check.errors.newPassword) newPasswordRef.current?.focus();
            else if (check.errors.confirmPassword) confirmPasswordRef.current?.focus();
            return;
        }
        setSubmitting(true);
        try {
            const res = await completePasswordRecovery({ newPassword, confirmPassword });
            if (!res.ok) {
                if (res.errors) setFieldErrors(res.errors);
                setSubmitError(res.error || "Could not update your password.");
                return;
            }
            clearPasswordRecovery?.();
            setFieldErrors({});
            setViewState("success");
        } finally {
            setSubmitting(false);
        }
    };

    const handleRequestLink = async (event) => {
        event.preventDefault();
        setResendNotice("");
        setResendError("");
        setResending(true);
        try {
            const res = await sendPasswordResetEmail(resendEmail);
            if (!res.ok) {
                setResendError(res.error || "Could not send password reset email.");
            } else {
                setResendNotice(
                    res.demo
                        ? (res.message || "Password reset request recorded locally (Demo Mode).")
                        : `Password reset link sent to ${resendEmail.trim()}.`
                );
            }
        } finally {
            setResending(false);
        }
    };

    const pillyPose = effectiveViewState === "success" ? "happy" : effectiveViewState === "error" ? "warning" : "neutral";

    return (
        <div className="login-page-container auth-confirm-page reset-password-page">
            <header className="login-page-header">
                <Link to="/login" className="login-back-link">
                    <ArrowLeft size={18} aria-hidden="true" />
                    <span>Sign In</span>
                </Link>
                <Link to="/" className="login-header-brand">
                    <Mascot mascotType="fill" size={50} flipped={false} animationType="none" />
                    <span className="login-brand-title">LASA-Quest</span>
                </Link>
            </header>

            <main className="login-main">
                <section className="login-card duo-card auth-confirm-card" aria-live="polite">
                    <div className="auth-confirm-hero">
                        <div className="auth-confirm-pilly-ring">
                            <img src={getPillyAsset(pillyPose)} alt="Pilly" className="auth-confirm-pilly" />
                            {effectiveViewState === "success" && (
                                <span className="auth-confirm-badge is-success" aria-hidden="true">
                                    <AppIcon name="check-seal" size={20} />
                                </span>
                            )}
                            {effectiveViewState === "error" && (
                                <span className="auth-confirm-badge is-error" aria-hidden="true">
                                    <AppIcon name="alert-seal" size={20} />
                                </span>
                            )}
                        </div>

                        {effectiveViewState === "verifying" && (
                            <>
                                <h1 className="login-title">Checking reset link…</h1>
                                <p className="login-subtitle">
                                    Verifying your password recovery link. This only takes a moment.
                                </p>
                                <div className="auth-confirm-spinner-row" role="status">
                                    <Loader2 size={22} className="login-spinner" aria-hidden="true" />
                                    <span>Validating recovery session</span>
                                </div>
                            </>
                        )}

                        {effectiveViewState === "ready" && (
                            <>
                                <span className="auth-confirm-pill">Password Recovery</span>
                                <h1 className="login-title">Set a New Password</h1>
                                <p className="login-subtitle">
                                    Choose a new password for your LASA-Quest account.
                                </p>
                            </>
                        )}

                        {effectiveViewState === "success" && (
                            <>
                                <span className="auth-confirm-pill">All Set</span>
                                <h1 className="login-title">Password Updated!</h1>
                                <p className="login-subtitle">
                                    Your new password is saved. You can continue straight into LASA-Quest.
                                </p>
                            </>
                        )}

                        {effectiveViewState === "error" && (
                            <>
                                <h1 className="login-title">Reset link expired or missing</h1>
                                <p className="login-subtitle">
                                    {errorDetail || "Request a fresh password reset link below."}
                                </p>
                            </>
                        )}
                    </div>

                    {effectiveViewState === "ready" && (
                        <form className="auth-confirm-resend-form reset-password-form" noValidate onSubmit={handleResetSubmit}>
                            <div className="reset-password-field">
                                <label className="login-label" htmlFor="reset-new-password">
                                    <KeyRound size={14} aria-hidden="true" />
                                    <span>New Password</span>
                                </label>
                                <span id="reset-new-password-hint" className="reset-password-hint">
                                    At least {MIN_PASSWORD_LENGTH} characters.
                                </span>
                                <div className="reset-password-input-wrap">
                                    <input
                                        ref={newPasswordRef}
                                        id="reset-new-password"
                                        name="newPassword"
                                        type={showNew ? "text" : "password"}
                                        className={`login-input${fieldErrors.newPassword ? " is-invalid" : ""}`}
                                        value={newPassword}
                                        onChange={(e) => {
                                            setNewPassword(e.target.value);
                                            setSubmitError("");
                                            if (fieldErrors.newPassword) setFieldErrors((p) => ({ ...p, newPassword: "" }));
                                        }}
                                        autoComplete="new-password"
                                        enterKeyHint="next"
                                        disabled={submitting}
                                        required
                                        aria-invalid={fieldErrors.newPassword ? "true" : "false"}
                                        aria-describedby={fieldErrors.newPassword ? "reset-new-password-hint reset-new-password-error" : "reset-new-password-hint"}
                                    />
                                    <button
                                        type="button"
                                        className="reset-password-eye-btn"
                                        onClick={() => setShowNew((v) => !v)}
                                        aria-pressed={showNew}
                                        aria-label={showNew ? "Hide new password" : "Show new password"}
                                        disabled={submitting}
                                    >
                                        {showNew ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                                    </button>
                                </div>
                                {fieldErrors.newPassword && (
                                    <p id="reset-new-password-error" className="reset-password-field-error">
                                        <AlertCircle size={13} aria-hidden="true" />
                                        <span>{fieldErrors.newPassword}</span>
                                    </p>
                                )}
                            </div>

                            <div className="reset-password-field">
                                <label className="login-label" htmlFor="reset-confirm-password">
                                    <KeyRound size={14} aria-hidden="true" />
                                    <span>Confirm New Password</span>
                                </label>
                                <div className="reset-password-input-wrap">
                                    <input
                                        ref={confirmPasswordRef}
                                        id="reset-confirm-password"
                                        name="confirmPassword"
                                        type={showConfirm ? "text" : "password"}
                                        className={`login-input${fieldErrors.confirmPassword ? " is-invalid" : ""}`}
                                        value={confirmPassword}
                                        onChange={(e) => {
                                            setConfirmPassword(e.target.value);
                                            setSubmitError("");
                                            if (fieldErrors.confirmPassword) setFieldErrors((p) => ({ ...p, confirmPassword: "" }));
                                        }}
                                        autoComplete="new-password"
                                        enterKeyHint="done"
                                        disabled={submitting}
                                        required
                                        aria-invalid={fieldErrors.confirmPassword ? "true" : "false"}
                                        aria-describedby={fieldErrors.confirmPassword ? "reset-confirm-password-error" : undefined}
                                    />
                                    <button
                                        type="button"
                                        className="reset-password-eye-btn"
                                        onClick={() => setShowConfirm((v) => !v)}
                                        aria-pressed={showConfirm}
                                        aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                                        disabled={submitting}
                                    >
                                        {showConfirm ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                                    </button>
                                </div>
                                {fieldErrors.confirmPassword && (
                                    <p id="reset-confirm-password-error" className="reset-password-field-error">
                                        <AlertCircle size={13} aria-hidden="true" />
                                        <span>{fieldErrors.confirmPassword}</span>
                                    </p>
                                )}
                            </div>

                            {submitError && (
                                <div className="login-alert error" role="alert">
                                    <AlertCircle size={16} aria-hidden="true" />
                                    <span>{submitError}</span>
                                </div>
                            )}

                            <div className="auth-confirm-actions">
                                <button
                                    type="submit"
                                    className="duo-button duo-button-primary auth-confirm-cta"
                                    disabled={submitting}
                                >
                                    {submitting ? <Loader2 size={16} className="login-spinner" aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
                                    <span>{submitting ? "SAVING PASSWORD..." : "SAVE NEW PASSWORD"}</span>
                                </button>
                            </div>
                        </form>
                    )}

                    {effectiveViewState === "success" && (
                        <div className="auth-confirm-actions">
                            <button
                                type="button"
                                className="duo-button duo-button-primary auth-confirm-cta"
                                onClick={() => navigate("/learn", { replace: true })}
                            >
                                <span>CONTINUE TO LASA-QUEST</span>
                                <ArrowRight size={18} aria-hidden="true" />
                            </button>
                            <Link to="/profile" className="auth-confirm-secondary-link">
                                Open Profile Settings
                            </Link>
                        </div>
                    )}

                    {effectiveViewState === "error" && (
                        <form className="auth-confirm-resend-form" onSubmit={handleRequestLink}>
                            <label className="login-label" htmlFor="reset-request-email">
                                <Mail size={14} aria-hidden="true" />
                                <span>Account Email</span>
                            </label>
                            <input
                                id="reset-request-email"
                                name="email"
                                type="email"
                                className="login-input"
                                placeholder="name@example.com"
                                autoComplete="email"
                                required
                                value={resendEmail}
                                onChange={(e) => setResendEmail(e.target.value)}
                                disabled={resending}
                            />

                            {resendNotice && (
                                <div className="login-alert success" role="status">
                                    <AppIcon name="check-seal" size={16} />
                                    <span>{resendNotice}</span>
                                </div>
                            )}
                            {resendError && (
                                <div className="login-alert error" role="alert">
                                    <AppIcon name="alert-seal" size={16} />
                                    <span>{resendError}</span>
                                </div>
                            )}

                            <div className="auth-confirm-actions">
                                <button
                                    type="submit"
                                    className="duo-button duo-button-primary auth-confirm-cta"
                                    disabled={resending}
                                >
                                    {resending ? <Loader2 size={16} className="login-spinner" aria-hidden="true" /> : <RefreshCw size={16} aria-hidden="true" />}
                                    <span>{resending ? "SENDING LINK..." : "SEND PASSWORD RESET LINK"}</span>
                                </button>
                                <Link to="/login" className="duo-button duo-button-secondary auth-confirm-cta">
                                    <span>BACK TO SIGN IN</span>
                                </Link>
                            </div>
                        </form>
                    )}

                    <p className="login-footer-info">
                        Didn&apos;t see the reset email? Check your Spam or Promotions folder for an email from LASA-Quest.
                    </p>
                </section>
            </main>
        </div>
    );
}
