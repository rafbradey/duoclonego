import { useId } from "react";
import { useTestUiMode } from "../testui/useTestUiMode.js";
import { AnimatedIcon } from "../testui/AnimatedIcons.jsx";
import AnimatedMedallion from "./AnimatedMedallion.jsx";
import "./CategoryEmblem.css";

const MAIN_ANIMATED_EMBLEMS = new Set(["daily", "progression", "achievements", "badges"]);

const EMBLEM_TONES = Object.freeze({
    daily: "amber",
    progression: "emerald",
    achievements: "gold-violet",
    badges: "cyan-indigo",
    profile: "emerald",
    analytics: "sky-indigo",
    inventory: "violet-gold",
    security: "teal-gold",
    audio: "cyan-violet",
    cohort: "sky-indigo",
    admin: "gold-violet",
    demo: "slate-teal"
});

const EMBLEM_ART = Object.freeze({
    /** Daily Quests: Illuminated cosmic flame & solar crest emblem */
    daily: (uid) => (
        <>
            <defs>
                <radialGradient id={`${uid}-halo`} cx="50%" cy="54%" r="48%">
                    <stop offset="0%" stopColor="#fde68a" stopOpacity="0.45" />
                    <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                </radialGradient>
                <linearGradient id={`${uid}-outer`} x1="0.2" y1="0" x2="0.8" y2="1">
                    <stop offset="0%" stopColor="#fff3b0" />
                    <stop offset="42%" stopColor="#fb923c" />
                    <stop offset="100%" stopColor="#dc2626" />
                </linearGradient>
                <linearGradient id={`${uid}-inner`} x1="0.5" y1="0" x2="0.5" y2="1">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="45%" stopColor="#fef08a" />
                    <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
                <linearGradient id={`${uid}-ring`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fde68a" />
                    <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
            </defs>
            <circle cx="24" cy="25" r="21" fill={`url(#${uid}-halo)`} />
            <circle cx="24" cy="25" r="16.5" stroke={`url(#${uid}-ring)`} strokeWidth="1.2" strokeDasharray="3 4" opacity="0.55" />
            <path
                d="M24 6.5c2.2 4.6 7.8 8.3 9.7 14.3 1.4 4.4.4 9.5-2.6 12.8-2.1 2.4-4.7 3.7-7.1 3.9-2.8.2-6-1.1-8.2-3.7-3-3.5-3.8-8.6-1.9-13.2.8-2 2-3.9 3.4-5.7-.2 2.4.7 4.2 2.2 4.9-.5-4.9 1.6-9.5 4.5-13.3Z"
                fill={`url(#${uid}-outer)`}
                stroke="#7c2d12"
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            <path
                d="M24.2 16.5c1.5 2.8 4.4 5.2 4.8 8.7.4 3.4-1.5 6.8-4.9 7.3-3.1.4-5.7-1.9-5.9-5.1-.2-2.7 1.1-5.1 2.6-7.1.3 1.5 1.1 2.4 2.1 2.7-.2-2.4.4-4.6 1.3-6.5Z"
                fill={`url(#${uid}-inner)`}
            />
            <ellipse cx="24" cy="28.4" rx="2.4" ry="3.2" fill="#ffffff" opacity="0.88" />
            <path d="M36.5 9.5 37.6 12l2.5 1.1-2.5 1.1-1.1 2.5-1.1-2.5-2.5-1.1 2.5-1.1 1.1-2.5Z" fill="#fef08a" />
            <circle cx="11.5" cy="14" r="1.4" fill="#fde68a" opacity="0.85" />
        </>
    ),

    /** Progression Quests: Pharmacy shield + ascending star pathway crest */
    progression: (uid) => (
        <>
            <defs>
                <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#34d399" stopOpacity="0.4" />
                    <stop offset="65%" stopColor="#0d9488" stopOpacity="0.12" />
                    <stop offset="100%" stopColor="#0d9488" stopOpacity="0" />
                </radialGradient>
                <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#a7f3d0" />
                    <stop offset="50%" stopColor="#2dd4bf" />
                    <stop offset="100%" stopColor="#0f766e" />
                </linearGradient>
                <linearGradient id={`${uid}-core`} x1="0.2" y1="0" x2="0.8" y2="1">
                    <stop offset="0%" stopColor="#134e4a" />
                    <stop offset="55%" stopColor="#0f766e" />
                    <stop offset="100%" stopColor="#064e3b" />
                </linearGradient>
                <linearGradient id={`${uid}-star`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fef9c3" />
                    <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
            </defs>
            <circle cx="24" cy="24" r="21" fill={`url(#${uid}-halo)`} />
            <path
                d="M24 5.5 38.2 10.6v11.6c0 8.8-5.9 15.6-14.2 19.3C15.7 37.8 9.8 31 9.8 22.2V10.6L24 5.5Z"
                fill={`url(#${uid}-rim)`}
                stroke="#0f3f3a"
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            <path
                d="M24 8.8 35.1 12.8v9.1c0 6.9-4.5 12.4-11.1 15.5-6.6-3.1-11.1-8.6-11.1-15.5v-9.1L24 8.8Z"
                fill={`url(#${uid}-core)`}
            />
            <path d="M16.5 29.5c2.2-3.6 5.2-5.3 7.5-7.8 1.9-2 3.3-4.2 4.6-6.9" stroke="#5eead4" strokeWidth="2.1" strokeLinecap="round" strokeDasharray="0.1 4.2" opacity="0.9" />
            <path d="M21.4 20.6h5.2v3.3h3.3v5.2h-3.3v3.3h-5.2v-3.3h-3.3v-5.2h3.3v-3.3Z" fill="#34d399" opacity="0.28" />
            <path
                d="m24 12.2 2 4.1 4.5.7-3.3 3.2.8 4.5L24 22.5l-4 2.2.8-4.5-3.3-3.2 4.5-.7 2-4.1Z"
                fill={`url(#${uid}-star)`}
                stroke="#78350f"
                strokeWidth="1.1"
                strokeLinejoin="round"
            />
            <circle cx="17.8" cy="29.4" r="1.8" fill="#a7f3d0" />
            <circle cx="30.6" cy="27.2" r="1.4" fill="#fde68a" />
        </>
    ),

    /** Global Achievements: Engraved golden trophy + laurel star emblem */
    achievements: (uid) => (
        <>
            <defs>
                <radialGradient id={`${uid}-halo`} cx="50%" cy="48%" r="50%">
                    <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.42" />
                    <stop offset="58%" stopColor="#8b5cf6" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
                </radialGradient>
                <linearGradient id={`${uid}-gold`} x1="0.1" y1="0" x2="0.9" y2="1">
                    <stop offset="0%" stopColor="#fef9c3" />
                    <stop offset="45%" stopColor="#fbbf24" />
                    <stop offset="100%" stopColor="#b45309" />
                </linearGradient>
                <linearGradient id={`${uid}-base`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#a78bfa" />
                    <stop offset="100%" stopColor="#4c1d95" />
                </linearGradient>
            </defs>
            <circle cx="24" cy="24" r="21" fill={`url(#${uid}-halo)`} />
            <path d="M13 13.5h-3.6c-.5 5.4 2.2 9.4 6.6 10.2" stroke={`url(#${uid}-gold)`} strokeWidth="2.4" strokeLinecap="round" fill="none" />
            <path d="M35 13.5h3.6c.5 5.4-2.2 9.4-6.6 10.2" stroke={`url(#${uid}-gold)`} strokeWidth="2.4" strokeLinecap="round" fill="none" />
            <path
                d="M14.2 10h19.6v8.2c0 6.2-4.2 10.8-9.8 11.4-5.6-.6-9.8-5.2-9.8-11.4V10Z"
                fill={`url(#${uid}-gold)`}
                stroke="#78350f"
                strokeWidth="1.45"
                strokeLinejoin="round"
            />
            <path d="M21.4 29.2h5.2v5.4h-5.2z" fill={`url(#${uid}-gold)`} stroke="#78350f" strokeWidth="1.2" />
            <rect x="15.5" y="34.2" width="17" height="5.2" rx="2.2" fill={`url(#${uid}-base)`} stroke="#ede9fe" strokeWidth="1.1" />
            <path
                d="m24 14.3 1.4 2.9 3.2.5-2.3 2.2.5 3.1-2.8-1.5-2.8 1.5.5-3.1-2.3-2.2 3.2-.5 1.4-2.9Z"
                fill="#fffbeb"
                stroke="#92400e"
                strokeWidth="0.9"
                strokeLinejoin="round"
            />
            <path d="M17 12.8v4.2" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
            <path d="M37.4 7.8 38.2 9.8l2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z" fill="#fef08a" />
        </>
    ),

    /** LASA Mastery Badges: Radiant faceted star medal with ribbon accent */
    badges: (uid) => (
        <>
            <defs>
                <radialGradient id={`${uid}-halo`} cx="50%" cy="46%" r="50%">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.42" />
                    <stop offset="60%" stopColor="#6366f1" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                </radialGradient>
                <linearGradient id={`${uid}-ribbon`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#818cf8" />
                    <stop offset="100%" stopColor="#3730a3" />
                </linearGradient>
                <linearGradient id={`${uid}-medal`} x1="0.1" y1="0" x2="0.9" y2="1">
                    <stop offset="0%" stopColor="#e0f2fe" />
                    <stop offset="48%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#0284c7" />
                </linearGradient>
                <linearGradient id={`${uid}-gem`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#7dd3fc" />
                </linearGradient>
            </defs>
            <circle cx="24" cy="24" r="21" fill={`url(#${uid}-halo)`} />
            <path d="M16.8 29.2 13 41.2l5.6-2.4 3.4 3.4 2.2-11.2Z" fill={`url(#${uid}-ribbon)`} stroke="#1e1b4b" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M31.2 29.2 35 41.2l-5.6-2.4-3.4 3.4-2.2-11.2Z" fill={`url(#${uid}-ribbon)`} stroke="#1e1b4b" strokeWidth="1.3" strokeLinejoin="round" />
            <circle cx="24" cy="20.5" r="12.6" fill={`url(#${uid}-medal)`} stroke="#0c4a6e" strokeWidth="1.5" />
            <circle cx="24" cy="20.5" r="9.4" fill="#0f172a" fillOpacity="0.28" stroke="#e0f2fe" strokeWidth="1" opacity="0.85" />
            <path
                d="m24 12.6 2.1 4.6 5 .6-3.7 3.4 1 4.9L24 23.6l-4.4 2.5 1-4.9-3.7-3.4 5-.6 2.1-4.6Z"
                fill={`url(#${uid}-gem)`}
                stroke="#0369a1"
                strokeWidth="1"
                strokeLinejoin="round"
            />
            <circle cx="15.5" cy="11" r="1.4" fill="#bae6fd" />
            <circle cx="35.8" cy="13.5" r="1.2" fill="#c7d2fe" />
        </>
    ),

    /** Settings — Profile & LASA Mastery */
    profile: (uid) => (
        <>
            <defs>
                <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.38" />
                    <stop offset="65%" stopColor="#0ea5e9" stopOpacity="0.12" />
                    <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
                </radialGradient>
                <linearGradient id={`${uid}-disc`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#5eead4" />
                    <stop offset="55%" stopColor="#14b8a6" />
                    <stop offset="100%" stopColor="#0369a1" />
                </linearGradient>
                <linearGradient id={`${uid}-fig`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#ccfbf1" />
                </linearGradient>
            </defs>
            <circle cx="24" cy="24" r="21" fill={`url(#${uid}-halo)`} />
            <circle cx="24" cy="24" r="15.5" fill={`url(#${uid}-disc)`} stroke="#0f3f3a" strokeWidth="1.5" />
            <circle cx="24" cy="19.5" r="4.8" fill={`url(#${uid}-fig)`} />
            <path d="M14.5 34.4c1.6-4.7 5.1-7.2 9.5-7.2s7.9 2.5 9.5 7.2" fill={`url(#${uid}-fig)`} />
            <circle cx="35.2" cy="13.2" r="4.6" fill="#fbbf24" stroke="#78350f" strokeWidth="1.2" />
            <path d="m35.2 10.6.7 1.6 1.7.2-1.2 1.2.3 1.7-1.5-.8-1.5.8.3-1.7-1.2-1.2 1.7-.2.7-1.6Z" fill="#fffbeb" />
        </>
    ),

    /** Settings — Accuracy & Practice Analytics */
    analytics: (uid) => (
        <>
            <defs>
                <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.4" />
                    <stop offset="65%" stopColor="#6366f1" stopOpacity="0.12" />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                </radialGradient>
                <linearGradient id={`${uid}-b1`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7dd3fc" />
                    <stop offset="100%" stopColor="#2563eb" />
                </linearGradient>
                <linearGradient id={`${uid}-b2`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a5b4fc" />
                    <stop offset="100%" stopColor="#4f46e5" />
                </linearGradient>
                <linearGradient id={`${uid}-b3`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#5eead4" />
                    <stop offset="100%" stopColor="#0d9488" />
                </linearGradient>
            </defs>
            <circle cx="24" cy="24" r="21" fill={`url(#${uid}-halo)`} />
            <rect x="9.5" y="10" width="29" height="28" rx="7" fill="#1e293b" fillOpacity="0.72" stroke="#38bdf8" strokeWidth="1.35" strokeOpacity="0.7" />
            <rect x="14" y="25" width="4.6" height="9" rx="2" fill={`url(#${uid}-b1)`} />
            <rect x="21.7" y="20" width="4.6" height="14" rx="2" fill={`url(#${uid}-b2)`} />
            <rect x="29.4" y="15.5" width="4.6" height="18.5" rx="2" fill={`url(#${uid}-b3)`} />
            <path d="m14.8 19.5 6.8-4.5 9.6-2.2" stroke="#fde68a" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="31.7" cy="12.8" r="2.2" fill="#fef08a" stroke="#92400e" strokeWidth="0.9" />
        </>
    ),

    /** Settings — Inventory & Cosmetics */
    inventory: (uid) => (
        <>
            <defs>
                <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.4" />
                    <stop offset="65%" stopColor="#f59e0b" stopOpacity="0.12" />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                </radialGradient>
                <linearGradient id={`${uid}-bag`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#a78bfa" />
                    <stop offset="100%" stopColor="#4c1d95" />
                </linearGradient>
                <linearGradient id={`${uid}-flap`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#c4b5fd" />
                    <stop offset="100%" stopColor="#6d28d9" />
                </linearGradient>
                <linearGradient id={`${uid}-clasp`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fef08a" />
                    <stop offset="100%" stopColor="#d97706" />
                </linearGradient>
            </defs>
            <circle cx="24" cy="24" r="21" fill={`url(#${uid}-halo)`} />
            <path d="M18 15.5v-2.2a6 6 0 0 1 12 0v2.2" stroke="#ddd6fe" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            <rect x="10" y="15.5" width="28" height="22" rx="6" fill={`url(#${uid}-bag)`} stroke="#2e1065" strokeWidth="1.45" />
            <path d="M10 20.8c0-3 2.4-5.3 5.4-5.3h17.2c3 0 5.4 2.3 5.4 5.3v2.5c0 1.8-1.4 3.2-3.2 3.2H13.2c-1.8 0-3.2-1.4-3.2-3.2v-2.5Z" fill={`url(#${uid}-flap)`} stroke="#2e1065" strokeWidth="1.2" />
            <rect x="20.4" y="23.2" width="7.2" height="6.4" rx="2.1" fill={`url(#${uid}-clasp)`} stroke="#78350f" strokeWidth="1.2" />
            <circle cx="24" cy="26.4" r="1.2" fill="#451a03" />
            <path d="M36 9.5 37 11.7l2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1 1-2.2Z" fill="#fde68a" />
        </>
    ),

    /** Settings — Account & Security */
    security: (uid) => (
        <>
            <defs>
                <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.38" />
                    <stop offset="65%" stopColor="#fbbf24" stopOpacity="0.14" />
                    <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
                </radialGradient>
                <linearGradient id={`${uid}-shield`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#5eead4" />
                    <stop offset="55%" stopColor="#0d9488" />
                    <stop offset="100%" stopColor="#115e59" />
                </linearGradient>
                <linearGradient id={`${uid}-lock`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fef08a" />
                    <stop offset="100%" stopColor="#d97706" />
                </linearGradient>
            </defs>
            <circle cx="24" cy="24" r="21" fill={`url(#${uid}-halo)`} />
            <path
                d="M24 6.5 37.5 11.4v10.8c0 8.5-5.6 15-13.5 18.6-7.9-3.6-13.5-10.1-13.5-18.6V11.4L24 6.5Z"
                fill={`url(#${uid}-shield)`}
                stroke="#0f3f3a"
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            <path d="M19.8 22.5v-2.7a4.2 4.2 0 0 1 8.4 0v2.7" stroke="#fef9c3" strokeWidth="2.3" strokeLinecap="round" fill="none" />
            <rect x="17.5" y="22" width="13" height="10.2" rx="2.8" fill={`url(#${uid}-lock)`} stroke="#78350f" strokeWidth="1.25" />
            <circle cx="24" cy="26.4" r="1.5" fill="#451a03" />
            <path d="M24 27.6v2.1" stroke="#451a03" strokeWidth="1.4" strokeLinecap="round" />
        </>
    ),

    /** Settings — Audio & Sound Mixer */
    audio: (uid) => (
        <>
            <defs>
                <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.4" />
                    <stop offset="65%" stopColor="#a78bfa" stopOpacity="0.14" />
                    <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
                </radialGradient>
                <linearGradient id={`${uid}-spk`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#a5f3fc" />
                    <stop offset="55%" stopColor="#0ea5e9" />
                    <stop offset="100%" stopColor="#4f46e5" />
                </linearGradient>
            </defs>
            <circle cx="24" cy="24" r="21" fill={`url(#${uid}-halo)`} />
            <path
                d="M11.5 19.2h5.2l7.8-6.4v22.4l-7.8-6.4h-5.2a2.2 2.2 0 0 1-2.2-2.2v-5.2a2.2 2.2 0 0 1 2.2-2.2Z"
                fill={`url(#${uid}-spk)`}
                stroke="#1e1b4b"
                strokeWidth="1.45"
                strokeLinejoin="round"
            />
            <path d="M29.4 18.4a7.8 7.8 0 0 1 0 11.2" stroke="#7dd3fc" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            <path d="M33.6 14.2a13.5 13.5 0 0 1 0 19.6" stroke="#c4b5fd" strokeWidth="2.3" strokeLinecap="round" fill="none" />
            <circle cx="15" cy="24" r="1.2" fill="#ffffff" opacity="0.85" />
        </>
    ),

    /** Settings — Cohort / Class Code */
    cohort: (uid) => (
        <>
            <defs>
                <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#818cf8" stopOpacity="0.4" />
                    <stop offset="70%" stopColor="#38bdf8" stopOpacity="0.12" />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                </radialGradient>
                <linearGradient id={`${uid}-orb`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#c7d2fe" />
                    <stop offset="100%" stopColor="#4f46e5" />
                </linearGradient>
            </defs>
            <circle cx="24" cy="24" r="21" fill={`url(#${uid}-halo)`} />
            <path d="M15.5 29.5 24 15.5l8.5 14H15.5Z" stroke="#7dd3fc" strokeWidth="1.8" strokeLinejoin="round" fill="none" opacity="0.85" />
            <circle cx="24" cy="14.8" r="5" fill={`url(#${uid}-orb)`} stroke="#1e1b4b" strokeWidth="1.3" />
            <circle cx="15.2" cy="30" r="4.2" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.3" />
            <circle cx="32.8" cy="30" r="4.2" fill="#34d399" stroke="#064e3b" strokeWidth="1.3" />
        </>
    ),

    /** Settings — Administration & Admin Workshop */
    admin: (uid) => (
        <>
            <defs>
                <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.42" />
                    <stop offset="60%" stopColor="#a855f7" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
                </radialGradient>
                <linearGradient id={`${uid}-crest`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fef08a" />
                    <stop offset="48%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#b45309" />
                </linearGradient>
                <linearGradient id={`${uid}-inner`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#4c1d95" />
                    <stop offset="100%" stopColor="#1e1b4b" />
                </linearGradient>
            </defs>
            <circle cx="24" cy="24" r="21" fill={`url(#${uid}-halo)`} />
            <path
                d="M24 7 27.6 10.2l4.8-.6 1.5 4.5 4.2 2.4-.9 4.7 2.8 3.9-2.8 3.9.9 4.7-4.2 2.4-1.5 4.5-4.8-.6L24 41l-3.6-3.2-4.8.6-1.5-4.5-4.2-2.4.9-4.7-2.8-3.9 2.8-3.9-.9-4.7 4.2-2.4 1.5-4.5 4.8.6L24 7Z"
                fill={`url(#${uid}-crest)`}
                stroke="#78350f"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <circle cx="24" cy="24" r="9.4" fill={`url(#${uid}-inner)`} stroke="#fde68a" strokeWidth="1.2" />
            <path
                d="m24 17.5 1.8 3.8 4.1.6-3 2.8.7 4.1-3.6-2-3.6 2 .7-4.1-3-2.8 4.1-.6 1.8-3.8Z"
                fill="#fef08a"
            />
        </>
    ),

    /** Settings — Local Demo Controls */
    demo: (uid) => (
        <>
            <defs>
                <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0" />
                </radialGradient>
            </defs>
            <circle cx="24" cy="24" r="21" fill={`url(#${uid}-halo)`} />
            <rect x="10" y="13" width="28" height="22" rx="6.5" fill="#1e293b" stroke="#5eead4" strokeWidth="1.4" />
            <line x1="15.5" y1="20" x2="32.5" y2="20" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="15.5" y1="28" x2="32.5" y2="28" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="28" cy="20" r="3" fill="#2dd4bf" stroke="#0f172a" strokeWidth="1.1" />
            <circle cx="20" cy="28" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.1" />
        </>
    )
});

/**
 * Luminous custom multi-tone SVG emblem inside an open radial-glow medallion.
 * Replaces cramped dark-square icon boxes across Quests and Settings headers.
 */
export default function CategoryEmblem({ name = "daily", size = 48, className = "" }) {
    const isTestUi = useTestUiMode();
    const rawId = useId();
    const uid = `emblem-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
    const art = EMBLEM_ART[name] || EMBLEM_ART.daily;
    const tone = EMBLEM_TONES[name] || "amber";

    if (isTestUi) {
        const mappedName = name === "achievements" ? "global-achievements" : name;
        return <AnimatedIcon name={mappedName} size={Math.max(56, size + 8)} className={className} />;
    }

    if (MAIN_ANIMATED_EMBLEMS.has(name)) {
        return <AnimatedMedallion name={name} size={Math.max(52, size + 4)} className={className} />;
    }

    return (
        <span
            className={`category-emblem-medallion tone-${tone}${className ? ` ${className}` : ""}`}
            aria-hidden="true"
            data-emblem={name}
        >
            <svg
                width={size}
                height={size}
                viewBox="0 0 48 48"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="category-emblem-svg"
                focusable="false"
            >
                {art(uid)}
            </svg>
        </span>
    );
}
