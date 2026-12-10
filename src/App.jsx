import AdminRoute from "./components/AdminRoute/AdminRoute.jsx";
import AdminConsole from "./pages/Admin/AdminConsole.jsx";
import { useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router";
import { FEATURE_FLAGS, isLegacyAssessmentRouteAllowed } from "./config/featureFlags.js";
import { AuthProvider } from "./context/AuthContext.jsx";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute.jsx";
import AppLayout from "./components/Layout/AppLayout.jsx";
import Home from "./pages/Home/Home.jsx";
import Login from "./pages/Login/Login.jsx";
import AuthConfirm from "./pages/AuthConfirm/AuthConfirm.jsx";
import ResetPassword from "./pages/ResetPassword/ResetPassword.jsx";
import DiamondFlyBurst from "./components/DiamondFlyBurst/DiamondFlyBurst.jsx";
import Learn from "./pages/Learn/Learn.jsx";
import Practice from "./pages/Practice/Practice.jsx";
import Quests from "./pages/Quests/Quests.jsx";
import Inventory from "./pages/Inventory/Inventory.jsx";
import Shop from "./pages/Shop/Shop.jsx";
import Profile from "./pages/Profile/Profile.jsx";
import LessonSession from "./pages/Lesson/LessonSession.jsx";
/** @deprecated Legacy in-app assessment runner (assessments moved to external Paper / Google Docs). */
import Assessment from "./pages/Assessment/Assessment.jsx";
import TtsTestPage from "./pages/TtsTestPage/TtsTestPage.jsx";
import AudioTestPage from "./pages/AudioTestPage/AudioTestPage.jsx";
import CompletionPreview from "./pages/CompletionPreview/CompletionPreview.jsx";
import TestUiLayout from "./components/testui/TestUiLayout.jsx";
import TestUiHome from "./pages/testui/TestUiHome.jsx";
import TestUiLogin from "./pages/testui/TestUiLogin.jsx";
import TestUiPractice from "./pages/testui/TestUiPractice.jsx";
import TestUiQuests from "./pages/testui/TestUiQuests.jsx";
import TestUiShop from "./pages/testui/TestUiShop.jsx";
import TestUiSettings from "./pages/testui/TestUiSettings.jsx";
import NotFound from "./pages/NotFound/NotFound.jsx";
import { applyThemeToDocument, getActiveEquippedTheme, getCurrentUser } from "./services/userService.js";
import { getPillyAsset } from "./config/pillyAssets.js";

function App() {
    const location = useLocation();
    const isAssessment = location.pathname.startsWith("/assessment/");
    const legacyAssessmentAllowed = isLegacyAssessmentRouteAllowed(location.search);
    useEffect(() => {
        const syncFavicon = (costumeId) => {
            if (typeof document === "undefined") return;
            const href = costumeId ? getPillyAsset("default", costumeId) : "/pilly-favicon.png?v=2";
            const iconLink = document.querySelector('link[rel="icon"]');
            if (iconLink && iconLink.getAttribute("href") !== href) {
                iconLink.setAttribute("href", href);
            }
        };

        // Apply active theme & equipped Pilly icon immediately on app startup
        const activeTheme = getActiveEquippedTheme();
        applyThemeToDocument(activeTheme);
        getCurrentUser()
            .then((u) => syncFavicon(u?.equipped_pilly_costume || null))
            .catch(() => {});

        const handleUserUpdate = (e) => {
            const equipped = e.detail?.user?.equipped_theme;
            applyThemeToDocument(equipped);
            syncFavicon(e.detail?.user?.equipped_pilly_costume || null);
        };

        window.addEventListener("duoclongo:user-updated", handleUserUpdate);
        return () => window.removeEventListener("duoclongo:user-updated", handleUserUpdate);
    }, []);

    return (

        <AuthProvider>
            {!isAssessment && <DiamondFlyBurst />}
            <Routes>
                {/* Public routes & UI Test Environments */}
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Login />} />
                <Route path="/auth/confirm" element={<AuthConfirm />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/completion-preview" element={<CompletionPreview />} />
                <Route path="/test-audio" element={<AudioTestPage />} />

                {/* Isolated /testUI Experimental Sandbox (Public + Live-Auth-Aware App Routes — Excludes /learn) */}
                <Route path="/testUI" element={<TestUiHome />} />
                <Route path="/testUI/login" element={<TestUiLogin initialMode="signin" />} />
                <Route path="/testUI/signup" element={<TestUiLogin initialMode="signup" />} />
                <Route element={<TestUiLayout />}>
                    <Route path="/testUI/practice" element={<TestUiPractice />} />
                    <Route path="/testUI/quests" element={<TestUiQuests />} />
                    <Route path="/testUI/shop" element={<TestUiShop />} />
                    <Route path="/testUI/profile" element={<TestUiSettings initialSection="profile" />} />
                    <Route path="/testUI/settings" element={<TestUiSettings initialSection="settings" />} />
                </Route>

                {/* Authenticated routes guarded by ProtectedRoute */}
                <Route element={<ProtectedRoute />}>
                    {/* Focused lesson session, deprecated legacy assessments & Unit Mastery routes (no sidebar) */}
                    <Route path="/lesson/:lessonId" element={<LessonSession />} />
                    <Route path="/assessment/:type" element={legacyAssessmentAllowed ? <Assessment /> : <Navigate to="/learn" replace />} />
                    <Route path="/assessment/*" element={<Navigate to="/learn" replace />} />
                    <Route path="/class/:classCode/stage/:stageId" element={FEATURE_FLAGS.classZones ? <LessonSession /> : <Navigate to="/learn" replace />} />
                    <Route path="/class/:classCode" element={<Navigate to="/learn" replace />} />
                    <Route path="/class/*" element={<Navigate to="/learn" replace />} />
                    <Route path="/unit/:unitId/mastery" element={<LessonSession />} />

                    {/* Application routes wrapped in global AppLayout (Sidebar + MobileNav) */}
                    <Route element={<AppLayout />}>
                        <Route path="/learn" element={<Learn />} />
                        <Route path="/practice" element={<Practice />} />
                        <Route path="/quests" element={<Quests />} />
                        <Route path="/inventory" element={<Inventory />} />
                        <Route path="/shop" element={<Shop />} />
                        <Route path="/settings" element={<Profile initialSection="settings" />} />
                        <Route path="/profile" element={<Profile initialSection="profile" />} />
                        <Route element={<AdminRoute />}><Route path="/admin" element={<AdminConsole />} /><Route path="/admin/analytics" element={<AdminConsole initialTab="analytics" />} /><Route path="/admin/zones" element={<AdminConsole initialTab="zones" />} /><Route path="/admin/content" element={<AdminConsole initialTab="content" />} /><Route path="/admin/pairs" element={<AdminConsole initialTab="pairs" />} /><Route path="/admin/accounts" element={<AdminConsole initialTab="accounts" />} /></Route>
                        <Route path="/test-tts" element={<TtsTestPage />} />
                        <Route path="*" element={<NotFound />} />
                    </Route>
                </Route>
            </Routes>
        </AuthProvider>
    );
}

export default App;
