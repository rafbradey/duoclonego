import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext.jsx";
import { isSupabaseConfigured } from "../../services/supabaseClient.js";
import {
    collectInitialAppAssets,
    hasPreloadedInitialApp,
    markInitialAppPreloaded,
    preloadImageAssets
} from "../../services/assetPreloadService.js";
import StageLoadingScreen from "../StageLoadingScreen.jsx";
import "./ProtectedRoute.css";

function isStageOwnedRoute(pathname = "") {
    return pathname.startsWith("/lesson/") || pathname.startsWith("/unit/") || pathname.startsWith("/class/") || pathname.startsWith("/assessment/");
}

export default function ProtectedRoute() {
    const { isLoading, isAuthenticated, isDeactivated, user, signOut } = useAuth();
    const location = useLocation(), navigate = useNavigate();
    const [error, setError] = useState("");

    const sessionKey = user?.id || (isAuthenticated ? "authenticated" : "");
    const skipPreloadForStage = isStageOwnedRoute(location.pathname);
    const shouldSkipPreload = typeof window === "undefined" || skipPreloadForStage || hasPreloadedInitialApp(sessionKey);

    const [readyKey, setReadyKey] = useState(() => (shouldSkipPreload ? sessionKey : ""));
    const [preloadProgress, setPreloadProgress] = useState(14);

    const needsInitialPreload = Boolean(
        typeof window !== "undefined"
        && !isLoading
        && !isDeactivated
        && isAuthenticated
        && !skipPreloadForStage
        && sessionKey
        && !hasPreloadedInitialApp(sessionKey)
        && readyKey !== sessionKey
    );

    useEffect(() => {
        if (!needsInitialPreload) return undefined;
        let active = true;
        const controller = new AbortController();
        const assets = collectInitialAppAssets(user);

        preloadImageAssets(assets, {
            minDurationMs: 600,
            timeoutMs: 4000,
            signal: controller.signal,
            onProgress: ({ percent }) => {
                if (active) setPreloadProgress(percent);
            }
        }).then(({ cancelled }) => {
            if (!active || cancelled) return;
            markInitialAppPreloaded(sessionKey);
            setReadyKey(sessionKey);
        });

        return () => {
            active = false;
            controller.abort();
        };
    }, [needsInitialPreload, sessionKey, user]);

    if (isLoading) {
        if (location.pathname.startsWith("/assessment/")) return <main role="status">Preparing assessment…</main>;
        return (
            <StageLoadingScreen
                progress={18}
                statusLabel="Loading..."
                tipSeed="auth-session"
                ariaLabel="Checking session"
            />
        );
    }
    if (isDeactivated) return <main className="account-access-screen"><section className="account-access-card" role="alert"><h1>Account Deactivated</h1><p>Your account is currently paused by an Admin. Contact an administrator to reactivate access.</p>{error && <p>{error}</p>}<button className="duo-button duo-button-primary" onClick={async () => { try { await signOut(); navigate("/login", { replace: true }); } catch (err) { setError(err.message); } }}>Return to Sign In</button></section></main>;
    if (isSupabaseConfigured && !isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
    if (needsInitialPreload) {
        return (
            <StageLoadingScreen
                progress={preloadProgress}
                statusLabel="Loading..."
                tipSeed={`initial-${sessionKey}`}
                ariaLabel="Loading application assets"
            />
        );
    }
    return <Outlet />;
}
