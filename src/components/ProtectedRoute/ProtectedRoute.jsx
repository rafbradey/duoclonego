import { useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext.jsx";
import { isSupabaseConfigured } from "../../services/supabaseClient.js";
import "./ProtectedRoute.css";

export default function ProtectedRoute() {
    const { isLoading, isAuthenticated, isDeactivated, signOut } = useAuth();
    const location = useLocation(), navigate = useNavigate();
    const [error, setError] = useState("");
    if (isLoading) return <main className="account-access-screen" role="status">Checking session...</main>;
    if (isDeactivated) return <main className="account-access-screen"><section className="account-access-card" role="alert"><h1>Account Deactivated</h1><p>Your account is currently paused by an Admin. Contact an administrator to reactivate access.</p>{error && <p>{error}</p>}<button className="duo-button duo-button-primary" onClick={async () => { try { await signOut(); navigate("/login", { replace: true }); } catch (err) { setError(err.message); } }}>Return to Sign In</button></section></main>;
    if (isSupabaseConfigured && !isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
    return <Outlet />;
}
