import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router";
import { useAuth } from "../../context/AuthContext.jsx";

export default function AdminRoute() {
    const { user, isLoading } = useAuth();
    const [snapshot, setSnapshot] = useState(null);
    useEffect(() => {
        const update = event => setSnapshot({ owner: user?.id, user: event.detail?.user });
        window.addEventListener("duoclongo:user-updated", update);
        return () => window.removeEventListener("duoclongo:user-updated", update);
    }, [user?.id]);
    const liveUser = snapshot && snapshot.owner === user?.id ? snapshot.user : user;
    if (isLoading) return <p role="status" style={{ textAlign: "center", padding: "2rem" }}>Checking clearance...</p>;
    return liveUser?.role === "admin" ? <Outlet /> : <Navigate to="/learn" replace />;
}
