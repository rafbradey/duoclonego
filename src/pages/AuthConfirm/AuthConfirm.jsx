import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { ArrowLeft, ArrowRight, Loader2, Mail, RefreshCw } from "lucide-react";
import Mascot from "../../components/Mascot/Mascot.jsx";
import AppIcon from "../../components/icons/AppIcon.jsx";
import { getPillyAsset } from "../../config/pillyAssets.js";
import { supabase, isSupabaseConfigured } from "../../services/supabaseClient.js";
import { resendConfirmationEmail } from "../../services/authService.js";
import { useAuth, AUTH_STATUS } from "../../context/AuthContext.jsx";
import "../Login/Login.css";
import "./AuthConfirm.css";

function parseHashParams() {
    if (typeof window === "undefined" || !window.location.hash) return new URLSearchParams();
    return new URLSearchParams(window.location.hash.replace(/^#/, ""));
}

function readPendingOAuth() {
    if (typeof window === "undefined") return null;
    try {
        const raw = window.sessionStorage?.getItem("lasa_oauth_pending");
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return null;
        if (Date.now() - Number(parsed.ts || 0) > 10 * 60 * 1000) {
            window.sessionStorage?.removeItem("lasa_oauth_pending");
            return null;
        }
        return parsed;
    } catch {
        return null;
    }
}

function clearPendingOAuth() {
    if (typeof window === "undefined") return;
    try {
        window.sessionStorage?.removeItem("lasa_oauth_pending");
    } catch {
        // Ignore storage restrictions
    }
}

export default function AuthConfirm() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { status: authStatus, authUser } = useAuth();

    const initialParams = useMemo(() => {
        const hashParams = parseHashParams();
        const pendingOAuth = readPendingOAuth();
        const nextParam = searchParams.get("next") || pendingOAuth?.next || "/learn";
        const safeNext = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/learn";
        return {
            stateParam: searchParams.get("state"),
            verifiedParam: searchParams.get("verified"),
            providerParam: searchParams.get("provider") || pendingOAuth?.provider || "",
            safeNext,
            emailParam: searchParams.get("email") || "",
            code: searchParams.get("code"),
            tokenHash: searchParams.get("token_hash"),
            type: searchParams.get("type") || hashParams.get("type"),
            hasAccessToken: Boolean(hashParams.get("access_token")),
            urlError: searchParams.get("error_description") || hashParams.get("error_description") || searchParams.get("error") || hashParams.get("error")
        };
    }, [searchParams]);

    const [viewState, setViewState] = useState(() => {
        if (initialParams.urlError) return "error";
        if (initialParams.verifiedParam === "1") return "confirmed";
        if (initialParams.stateParam === "pending" && !initialParams.code && !initialParams.tokenHash && !initialParams.hasAccessToken) return "pending";
        return "verifying";
    });
    const [errorDetail, setErrorDetail] = useState(() => initialParams.urlError ? initialParams.urlError.replaceAll("+", " ") : "");
    const [verifiedEmail, setVerifiedEmail] = useState(initialParams.emailParam);
    const [resendEmail, setResendEmail] = useState(initialParams.emailParam);
    const [resending, setResending] = useState(false);
    const [resendNotice, setResendNotice] = useState("");
    const [resendError, setResendError] = useState("");
    const [hasLiveSession, setHasLiveSession] = useState(false);
    const [redirectSeconds, setRedirectSeconds] = useState(3);

    useEffect(() => {
        let active = true;
        if (viewState !== "verifying") return undefined;

        async function verifyCallback() {
            if (!isSupabaseConfigured || !supabase) {
                if (active) {
                    setHasLiveSession(true);
                    setViewState("confirmed");
                }
                return;
            }

            const finalizeLiveSession = async (sessionUser, sessionObj) => {
                if (sessionUser?.id) {
                    const { data: profile } = await supabase
                        .from("profiles")
                        .select("is_active")
                        .eq("id", sessionUser.id)
                        .maybeSingle();
                    if (profile && profile.is_active === false) {
                        await supabase.auth.signOut();
                        if (active) {
                            setErrorDetail("This account has been deactivated by an Admin. Contact an administrator to reactivate it.");
                            setViewState("error");
                        }
                        return;
                    }
                }
                if (!active) return;
                clearPendingOAuth();
                const isExplicitEmailConfirm = ["signup", "email", "email_change", "invite"].includes(String(initialParams.type || "").toLowerCase());
                const isOAuthUser = !isExplicitEmailConfirm && (
                    initialParams.providerParam === "google"
                    || (sessionUser?.app_metadata?.provider && sessionUser.app_metadata.provider !== "email")
                );
                if (isOAuthUser && sessionObj) {
                    navigate(initialParams.safeNext, { replace: true });
                    return;
                }
                setVerifiedEmail(sessionUser?.email || initialParams.emailParam);
                setHasLiveSession(Boolean(sessionObj));
                setViewState("confirmed");
                window.history.replaceState(null, "", "/auth/confirm?verified=1");
            };

            try {
                if (initialParams.code) {
                    const { data, error } = await supabase.auth.exchangeCodeForSession(initialParams.code);
                    if (error) throw error;
                    await finalizeLiveSession(data?.user, data?.session);
                    return;
                }

                if (initialParams.tokenHash && initialParams.type) {
                    const { data, error } = await supabase.auth.verifyOtp({
                        token_hash: initialParams.tokenHash,
                        type: initialParams.type
                    });
                    if (error) throw error;
                    await finalizeLiveSession(data?.user, data?.session);
                    return;
                }

                const { data, error } = await supabase.auth.getSession();
                if (error) throw error;
                if (data?.session?.user) {
                    await finalizeLiveSession(data.session.user, data.session);
                    return;
                }

                if (initialParams.hasAccessToken) {
                    // Allow Supabase detectSessionInUrl a brief moment to settle
                    await new Promise((resolve) => setTimeout(resolve, 450));
                    const retry = await supabase.auth.getSession();
                    if (retry.data?.session?.user && active) {
                        await finalizeLiveSession(retry.data.session.user, retry.data.session);
                        return;
                    }
                }

                if (active) {
                    setErrorDetail("This confirmation link is invalid or has already been used. Try signing in or request a fresh link below.");
                    setViewState("error");
                }
            } catch (err) {
                if (active) {
                    setErrorDetail(err?.message || "We could not verify this confirmation link. It may have expired.");
                    setViewState("error");
                }
            }
        }

        verifyCallback();
        return () => { active = false; };
    }, [initialParams, viewState, navigate]);

    const resolvedSessionReady = hasLiveSession || authStatus === AUTH_STATUS.AUTHENTICATED;
    const displayEmail = verifiedEmail || authUser?.email || resendEmail;

    useEffect(() => {
        if (viewState !== "confirmed" || !resolvedSessionReady) return undefined;
        const interval = window.setInterval(() => {
            setRedirectSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
        }, 1000);
        const timer = window.setTimeout(() => {
            navigate("/learn", { replace: true });
        }, 3000);
        return () => {
            window.clearInterval(interval);
            window.clearTimeout(timer);
        };
    }, [viewState, resolvedSessionReady, navigate]);

    const handleResend = async (e) => {
        e?.preventDefault?.();
        setResendNotice("");
        setResendError("");
        setResending(true);
        try {
            const result = await resendConfirmationEmail(resendEmail);
            if (!result.ok) setResendError(result.error || "Could not resend confirmation email.");
            else setResendNotice(result.message || `Confirmation email resent to ${resendEmail.trim()}.`);
        } finally {
            setResending(false);
        }
    };

    const pillyPose = viewState === "confirmed" ? "happy" : viewState === "error" ? "warning" : "neutral";

    return (
        <div className="login-page-container auth-confirm-page">
            <header className="login-page-header">
                <Link to="/login" className="login-back-link">
                    <ArrowLeft size={18} />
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
                            {viewState === "confirmed" && (
                                <span className="auth-confirm-badge is-success" aria-hidden="true">
                                    <AppIcon name="check-seal" size={20} />
                                </span>
                            )}
                            {viewState === "error" && (
                                <span className="auth-confirm-badge is-error" aria-hidden="true">
                                    <AppIcon name="alert-seal" size={20} />
                                </span>
                            )}
                        </div>

                        {viewState === "verifying" && (
                            <>
                                <h1 className="login-title">
                                    {initialParams.providerParam === "google" ? "Signing in with Google…" : "Confirming your email…"}
                                </h1>
                                <p className="login-subtitle">
                                    {initialParams.providerParam === "google"
                                        ? "Connecting your Google account to LASA-Quest. This only takes a moment."
                                        : "Verifying your LASA-Quest account link. This only takes a moment."}
                                </p>
                                <div className="auth-confirm-spinner-row" role="status">
                                    <Loader2 size={22} className="login-spinner" />
                                    <span>{initialParams.providerParam === "google" ? "Completing Google sign-in" : "Checking verification token"}</span>
                                </div>
                            </>
                        )}

                        {viewState === "confirmed" && (
                            <>
                                <span className="auth-confirm-pill">Account Verified</span>
                                <h1 className="login-title">Email Confirmed!</h1>
                                <p className="login-subtitle">
                                    {displayEmail
                                        ? `${displayEmail} is verified and ready for your pharmacy safety rotation.`
                                        : "Your LASA-Quest account is verified and ready for your pharmacy safety rotation."}
                                </p>
                            </>
                        )}

                        {viewState === "pending" && (
                            <>
                                <span className="auth-confirm-pill">One Last Step</span>
                                <h1 className="login-title">Check your inbox</h1>
                                <p className="login-subtitle">
                                    We sent a confirmation link to <strong>{displayEmail || "your email address"}</strong>.
                                    Open it to activate your account and unlock the pharmacy map.
                                </p>
                            </>
                        )}

                        {viewState === "error" && (
                            <>
                                <h1 className="login-title">Link expired or already used</h1>
                                <p className="login-subtitle">{errorDetail || "Request a new confirmation link or try signing in directly."}</p>
                            </>
                        )}
                    </div>

                    {viewState === "confirmed" && (
                        <div className="auth-confirm-actions">
                            <button
                                type="button"
                                className="duo-button duo-button-primary auth-confirm-cta"
                                onClick={() => navigate(resolvedSessionReady ? "/learn" : "/login", { replace: true })}
                            >
                                <span>{resolvedSessionReady ? "ENTER PHARMACY MAP" : "CONTINUE TO SIGN IN"}</span>
                                <ArrowRight size={18} />
                            </button>
                            {resolvedSessionReady && (
                                <p className="login-subtitle" role="status">
                                    Redirecting you to your learning map in {redirectSeconds}s…
                                </p>
                            )}
                            {!resolvedSessionReady && (
                                <Link to="/learn" className="auth-confirm-secondary-link">
                                    Go to Learning Map
                                </Link>
                            )}
                        </div>
                    )}

                    {(viewState === "pending" || viewState === "error") && (
                        <form className="auth-confirm-resend-form" onSubmit={handleResend}>
                            <label className="login-label" htmlFor="confirm-resend-email">
                                <Mail size={14} aria-hidden="true" />
                                <span>Email Address</span>
                            </label>
                            <input
                                id="confirm-resend-email"
                                type="email"
                                className="login-input"
                                placeholder="name@example.com"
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
                                    {resending ? <Loader2 size={16} className="login-spinner" /> : <RefreshCw size={16} />}
                                    <span>{resending ? "SENDING LINK..." : "RESEND CONFIRMATION EMAIL"}</span>
                                </button>
                                <Link to="/login" className="duo-button duo-button-secondary auth-confirm-cta">
                                    <span>BACK TO SIGN IN</span>
                                </Link>
                            </div>
                        </form>
                    )}

                    <p className="login-footer-info">
                        Didn&apos;t see the message? Check your Spam or Promotions folder for an email from LASA-Quest (noreply@mail.lasa.quest).
                    </p>
                </section>
            </main>
        </div>
    );
}
