/**
 * Full-color illustrated pharmacy vector icons (24x24 viewBox).
 * Each icon uses vibrant multi-stop gradients, specular highlights, and crisp
 * tinted outlines with per-instance unique gradient IDs (`uid`) so multiple
 * icons on the same screen never collide and stay razor-sharp from 16px to 48px.
 */

export const PHARMACY_ICONS = Object.freeze({
    // --- Primary Navigation & HUD ---

    /** Learn: Warm parchment & teal folded pharmacy map with coral compass needle & gold pin */
    learn: ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-p1`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fff7d6" />
                    <stop offset="100%" stopColor="#ebd08f" />
                </linearGradient>
                <linearGradient id={`${uid}-p2`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#6ee7c8" />
                    <stop offset="100%" stopColor="#209e78" />
                </linearGradient>
                <linearGradient id={`${uid}-p3`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f5e6ba" />
                    <stop offset="100%" stopColor="#d8b975" />
                </linearGradient>
                <linearGradient id={`${uid}-needle`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#ff7477" />
                    <stop offset="100%" stopColor="#d92b44" />
                </linearGradient>
                <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffe770" />
                    <stop offset="100%" stopColor="#e09100" />
                </linearGradient>
            </defs>
            <path d="M2.8 6.4 8.8 4v13.8l-6 2.3V6.4Z" fill={`url(#${uid}-p1)`} stroke="#334155" strokeWidth="1.35" strokeLinejoin="round" />
            <path d="M8.8 4 15.2 6.3v13.8l-6.4-2.3V4Z" fill={`url(#${uid}-p2)`} stroke="#334155" strokeWidth="1.35" strokeLinejoin="round" />
            <path d="M15.2 6.3 21.2 4v13.8l-6 2.3V6.3Z" fill={`url(#${uid}-p3)`} stroke="#334155" strokeWidth="1.35" strokeLinejoin="round" />
            <path d="M4.6 10.6c1.5-.9 2.6.6 4.2-.2" stroke="#1e7a62" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="1.8 1.8" opacity="0.65" />
            <circle cx="12" cy="11.9" r="4.6" fill="#fffdf7" stroke="#284654" strokeWidth="1.3" />
            <path d="m14.5 9.4-1.35 3.85-3.85 1.35 1.35-3.85 3.85-1.35Z" fill="#e2e8f0" stroke="#334155" strokeWidth="0.9" strokeLinejoin="round" />
            <path d="m14.5 9.4-1.35 3.85-2.5-2.5 3.85-1.35Z" fill={`url(#${uid}-needle)`} />
            <circle cx="12" cy="11.9" r="1.45" fill={`url(#${uid}-gold)`} stroke="#7c4700" strokeWidth="0.85" />
            <circle cx="11.6" cy="11.5" r="0.45" fill="#ffffff" opacity="0.9" />
        </>
    ),

    /** Practice: Glossy split coral-pink & mint-teal pharmaceutical capsule with golden sparkle */
    practice: ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-pink`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#ff8fb1" />
                    <stop offset="55%" stopColor="#f4437a" />
                    <stop offset="100%" stopColor="#c81d58" />
                </linearGradient>
                <linearGradient id={`${uid}-mint`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#6ef5cc" />
                    <stop offset="55%" stopColor="#1ec495" />
                    <stop offset="100%" stopColor="#0f8a69" />
                </linearGradient>
                <linearGradient id={`${uid}-spark`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fff49c" />
                    <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
            </defs>
            <g transform="rotate(-45 11.6 12.4)">
                <path d="M4.2 8.4h7.4v8H4.2a4 4 0 0 1 0-8Z" fill={`url(#${uid}-pink)`} stroke="#36263a" strokeWidth="1.4" strokeLinejoin="round" />
                <path d="M11.6 8.4H19a4 4 0 0 1 0 8h-7.4v-8Z" fill={`url(#${uid}-mint)`} stroke="#36263a" strokeWidth="1.4" strokeLinejoin="round" />
                <line x1="11.6" y1="8.5" x2="11.6" y2="16.3" stroke="#36263a" strokeWidth="1.25" />
                <path d="M5.4 10.3h4.7" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" opacity="0.72" />
                <path d="M13.2 10.3h4.6" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
                <path d="M5.4 14.5h12.2" stroke="#0f172a" strokeWidth="1.15" strokeLinecap="round" opacity="0.16" />
            </g>
            <path d="m18.6 2.7.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7.7-1.9Z" fill={`url(#${uid}-spark)`} stroke="#8c4f00" strokeWidth="0.75" strokeLinejoin="round" />
            <circle cx="5.2" cy="5.6" r="1.15" fill="#7dd3fc" stroke="#0369a1" strokeWidth="0.7" />
        </>
    ),

    /** Quests: Polished gold apothecary crest shield with emerald pharmacy cross & ribbon */
    quests: ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fff08a" />
                    <stop offset="50%" stopColor="#f5b81d" />
                    <stop offset="100%" stopColor="#c47104" />
                </linearGradient>
                <linearGradient id={`${uid}-em`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#45e396" />
                    <stop offset="100%" stopColor="#148552" />
                </linearGradient>
                <linearGradient id={`${uid}-rib`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ff7388" />
                    <stop offset="100%" stopColor="#cc2447" />
                </linearGradient>
            </defs>
            <path d="M8.8 16.4 6.6 21.8l2.7-1.2 1.4 1.6 1.3-4.6Z" fill={`url(#${uid}-rib)`} stroke="#6b152a" strokeWidth="1.1" strokeLinejoin="round" />
            <path d="m15.2 16.4 2.2 5.4-2.7-1.2-1.4 1.6-1.3-4.6Z" fill={`url(#${uid}-rib)`} stroke="#6b152a" strokeWidth="1.1" strokeLinejoin="round" />
            <path d="M12 2.4 19.2 5.2v5.8c0 4.35-2.95 7.55-7.2 9.25-4.25-1.7-7.2-4.9-7.2-9.25V5.2L12 2.4Z" fill={`url(#${uid}-gold)`} stroke="#6e3e00" strokeWidth="1.35" strokeLinejoin="round" />
            <path d="M12 4.6 17.1 6.6v4.3c0 3.15-2.1 5.55-5.1 6.85-3-1.3-5.1-3.7-5.1-6.85V6.6L12 4.6Z" fill={`url(#${uid}-em)`} stroke="#0f5e3b" strokeWidth="1.05" strokeLinejoin="round" />
            <path d="M10.7 8.1h2.6v2.1h2.1v2.6h-2.1v2.1h-2.6v-2.1H8.6v-2.6h2.1V8.1Z" fill="#ffffff" />
            <path d="M7.6 5.9 11.4 4.3" stroke="#ffffff" strokeWidth="1.15" strokeLinecap="round" opacity="0.72" />
        </>
    ),

    /** Shop: Warm wood & indigo pharmacy supply chest with gleaming gold trim & glowing crystal */
    shop: ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-lid`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#d4874c" />
                    <stop offset="100%" stopColor="#8c481c" />
                </linearGradient>
                <linearGradient id={`${uid}-base`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a35828" />
                    <stop offset="100%" stopColor="#693212" />
                </linearGradient>
                <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fff085" />
                    <stop offset="100%" stopColor="#d98906" />
                </linearGradient>
                <linearGradient id={`${uid}-gem`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#a5fbff" />
                    <stop offset="100%" stopColor="#14b8a6" />
                </linearGradient>
            </defs>
            <path d="M4.2 10.2C4.2 6.8 7 4.8 12 4.8s7.8 2 7.8 5.4v1.1H4.2v-1.1Z" fill={`url(#${uid}-lid)`} stroke="#42200a" strokeWidth="1.35" strokeLinejoin="round" />
            <rect x="3.8" y="11.2" width="16.4" height="9.2" rx="2.1" fill={`url(#${uid}-base)`} stroke="#42200a" strokeWidth="1.35" />
            <path d="M7.1 5.6v14.6M16.9 5.6v14.6" stroke={`url(#${uid}-gold)`} strokeWidth="2.1" />
            <path d="M3.8 11.2h16.4" stroke={`url(#${uid}-gold)`} strokeWidth="2.2" />
            <path d="m12 7.4 2.2 2.4L12 12.1 9.8 9.8 12 7.4Z" fill={`url(#${uid}-gem)`} stroke="#0f5c5c" strokeWidth="1" strokeLinejoin="round" />
            <rect x="9.6" y="11.6" width="4.8" height="4.2" rx="1.2" fill={`url(#${uid}-gold)`} stroke="#693b00" strokeWidth="1.15" />
            <circle cx="12" cy="13.7" r="0.85" fill="#42200a" />
            <path d="M6.4 7.1c1.6-.9 3.5-1.3 5.6-1.3" stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" opacity="0.45" />
        </>
    ),

    /** Profile: Crisp ice-blue medical ID badge with teal lanyard clip, avatar & emerald Rx mark */
    profile: ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-card`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#dbeeff" />
                </linearGradient>
                <linearGradient id={`${uid}-clip`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4ee4c2" />
                    <stop offset="100%" stopColor="#148f7d" />
                </linearGradient>
                <linearGradient id={`${uid}-av`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#60a5fa" />
                    <stop offset="100%" stopColor="#2563eb" />
                </linearGradient>
            </defs>
            <rect x="8.8" y="2.4" width="6.4" height="4.2" rx="1.4" fill={`url(#${uid}-clip)`} stroke="#134e4a" strokeWidth="1.25" />
            <rect x="10.7" y="3.8" width="2.6" height="1.1" rx="0.55" fill="#ffffff" opacity="0.85" />
            <rect x="3.4" y="6" width="17.2" height="14.8" rx="2.7" fill={`url(#${uid}-card)`} stroke="#2c4a63" strokeWidth="1.4" />
            <rect x="5.4" y="8.4" width="6.4" height="9.8" rx="1.6" fill="#bfdbfe" stroke="#60a5fa" strokeWidth="0.9" />
            <circle cx="8.6" cy="11.5" r="1.9" fill={`url(#${uid}-av)`} />
            <path d="M6.1 17.5c.35-1.85 1.35-2.75 2.5-2.75s2.15.9 2.5 2.75" fill={`url(#${uid}-av)`} />
            <rect x="13.2" y="8.8" width="5.4" height="2.4" rx="1" fill="#22c55e" />
            <path d="M14.7 10h2.4" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M13.4 13.4h4.8M13.4 15.8h3.4" stroke="#64748b" strokeWidth="1.45" strokeLinecap="round" />
            <circle cx="17.5" cy="16.9" r="1.45" fill="#fbbf24" stroke="#92400e" strokeWidth="0.85" />
        </>
    ),

    /** Streak: Vibrant amber-orange to golden-yellow flame with cream inner core */
    streak: ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-out`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffb703" />
                    <stop offset="48%" stopColor="#ff6b1a" />
                    <stop offset="100%" stopColor="#d62828" />
                </linearGradient>
                <linearGradient id={`${uid}-mid`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fff38a" />
                    <stop offset="100%" stopColor="#ff9e00" />
                </linearGradient>
            </defs>
            <path
                d="M12.7 2.2c.65 3.35-1.5 5.2-2.95 6.85-2 2.25-3.65 4.2-3.65 6.95a5.9 5.9 0 0 0 11.8 0c0-3.35-1.95-5.95-3.25-7.6-.45 1.3-1.2 2.2-2.2 2.55.85-2.45 1.55-5.3.25-8.75Z"
                fill={`url(#${uid}-out)`}
                stroke="#7a1c0a"
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <path
                d="M12.1 10.6c2 1.65 3.15 3.45 3.15 5.3a3.25 3.25 0 0 1-6.5 0c0-1.85 1.25-3.65 3.35-5.3Z"
                fill={`url(#${uid}-mid)`}
            />
            <path
                d="M12 14.2c1.05.95 1.55 1.85 1.55 2.75a1.55 1.55 0 0 1-3.1 0c0-.9.5-1.8 1.55-2.75Z"
                fill="#fffbeb"
            />
        </>
    ),

    /** Heart: Glossy ruby-rose heart with soft pink specular shine */
    heart: ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-h`} x1="0.2" y1="0" x2="0.8" y2="1">
                    <stop offset="0%" stopColor="#ff7c9d" />
                    <stop offset="42%" stopColor="#f42c5c" />
                    <stop offset="100%" stopColor="#b9123b" />
                </linearGradient>
            </defs>
            <g className="app-icon-heart-beat">
                <path
                    d="M12 20.8c-5.15-3.3-8.6-6.65-8.6-10.55A4.85 4.85 0 0 1 12 7.1a4.85 4.85 0 0 1 8.6 3.15c0 3.9-3.45 7.25-8.6 10.55Z"
                    fill={`url(#${uid}-h)`}
                    stroke="#700f29"
                    strokeWidth="1.35"
                    strokeLinejoin="round"
                />
                <path
                    d="M6.4 9.7c.25-1.45 1.25-2.35 2.6-2.55"
                    stroke="#ffffff"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    opacity="0.8"
                />
                <circle cx="9.9" cy="7.8" r="0.7" fill="#ffffff" opacity="0.85" />
                <path
                    d="M12 19.1c3.4-2.3 5.95-4.7 6.8-7.45-.5 3.2-3.2 5.95-6.8 8.3Z"
                    fill="#7f0c29"
                    opacity="0.28"
                />
            </g>
        </>
    ),

    /** Diamond: Faceted cyan-turquoise to sky-blue apothecary crystal with white facet highlights */
    diamond: ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-top`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#c8fdff" />
                    <stop offset="100%" stopColor="#38d9f5" />
                </linearGradient>
                <linearGradient id={`${uid}-mid`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#5ceeff" />
                    <stop offset="100%" stopColor="#0284c7" />
                </linearGradient>
                <linearGradient id={`${uid}-right`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#0ea5e9" />
                    <stop offset="100%" stopColor="#0369a1" />
                </linearGradient>
                <clipPath id={`${uid}-clip`}>
                    <path d="M6.3 3.8h11.4l3.5 5.1L12 20.8 2.8 8.9l3.5-5.1Z" />
                </clipPath>
            </defs>
            <path d="M6.3 3.8h11.4l3.5 5.1L12 20.8 2.8 8.9l3.5-5.1Z" fill={`url(#${uid}-top)`} stroke="#0c4a6e" strokeWidth="1.35" strokeLinejoin="round" />
            <path d="M2.8 8.9h5.6L12 20.8 2.8 8.9Z" fill="#22d3ee" opacity="0.85" />
            <path d="M15.6 8.9h5.6L12 20.8l3.6-11.9Z" fill={`url(#${uid}-right)`} />
            <path d="M8.4 8.9 12 3.8l3.6 5.1L12 20.8 8.4 8.9Z" fill={`url(#${uid}-mid)`} stroke="#075985" strokeWidth="0.85" strokeLinejoin="round" />
            <path d="M6.3 3.8h11.4l3.5 5.1H2.8l3.5-5.1Z" fill="none" stroke="#0c4a6e" strokeWidth="1.1" strokeLinejoin="round" />
            <path d="m8.8 8.4 2.7-3.6h1.2l-1.5 3.6H8.8Z" fill="#ffffff" opacity="0.68" />
            <path d="M6.4 6.1h2.4" stroke="#ffffff" strokeWidth="1.35" strokeLinecap="round" opacity="0.9" />
            <g clipPath={`url(#${uid}-clip)`} aria-hidden="true">
                <rect className="app-icon-diamond-sheen" x="-8" y="-2" width="5.2" height="28" fill="#ffffff" />
            </g>
            <path
                className="app-icon-diamond-spark"
                d="m19.2 2.2.42 1.08 1.08.42-1.08.42-.42 1.08-.42-1.08-1.08-.42 1.08-.42.42-1.08Z"
                fill="#ffffff"
                aria-hidden="true"
            />
        </>
    ),

    /** XP / Level: Warm golden-amber 5-point mastery star with sunny yellow inner bevel */
    xp: ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-s`} x1="0" y1="0" x2="0.8" y2="1">
                    <stop offset="0%" stopColor="#fff496" />
                    <stop offset="50%" stopColor="#ffc824" />
                    <stop offset="100%" stopColor="#e07c00" />
                </linearGradient>
                <linearGradient id={`${uid}-in`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fffbe0" />
                    <stop offset="100%" stopColor="#ffdb4d" />
                </linearGradient>
            </defs>
            <path
                d="m12 2.4 2.85 5.8 6.4.93-4.62 4.5 1.1 6.37L12 17l-5.73 3 1.1-6.37-4.62-4.5 6.4-.93L12 2.4Z"
                fill={`url(#${uid}-s)`}
                stroke="#7a4100"
                strokeWidth="1.35"
                strokeLinejoin="round"
            />
            <path
                d="m12 5.9 1.65 3.35 3.7.54-2.68 2.61.63 3.69L12 14.35l-3.3 1.74.63-3.69-2.68-2.61 3.7-.54L12 5.9Z"
                fill={`url(#${uid}-in)`}
                opacity="0.85"
            />
            <path d="M12 4.3 10.6 7.8" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />
        </>
    ),

    /** Sound On: Teal & slate acoustic speaker with bright cyan soundwaves */
    "sound-on": ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#64748b" />
                    <stop offset="100%" stopColor="#334155" />
                </linearGradient>
                <linearGradient id={`${uid}-cone`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#5eead4" />
                    <stop offset="100%" stopColor="#0d9488" />
                </linearGradient>
            </defs>
            <rect x="2.8" y="9" width="4.4" height="6" rx="1.2" fill={`url(#${uid}-body)`} stroke="#1e293b" strokeWidth="1.3" />
            <path d="M7 9.1 12.2 4.9a.85.85 0 0 1 1.4.66v12.88a.85.85 0 0 1-1.4.66L7 14.9V9.1Z" fill={`url(#${uid}-cone)`} stroke="#134e4a" strokeWidth="1.35" strokeLinejoin="round" />
            <path d="M16.2 8.7a4.6 4.6 0 0 1 0 6.6" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
            <path d="M19.1 6a8.2 8.2 0 0 1 0 12" stroke="#7dd3fc" strokeWidth="1.85" strokeLinecap="round" />
        </>
    ),

    /** Sound Off: Muted slate speaker with bold coral-red mute cross */
    "sound-off": ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#94a3b8" />
                    <stop offset="100%" stopColor="#475569" />
                </linearGradient>
            </defs>
            <rect x="2.8" y="9" width="4.4" height="6" rx="1.2" fill={`url(#${uid}-body)`} stroke="#1e293b" strokeWidth="1.3" />
            <path d="M7 9.1 12.2 4.9a.85.85 0 0 1 1.4.66v12.88a.85.85 0 0 1-1.4.66L7 14.9V9.1Z" fill={`url(#${uid}-body)`} stroke="#1e293b" strokeWidth="1.35" strokeLinejoin="round" />
            <path d="m16.2 9.2 5 5.6M21.2 9.2l-5 5.6" stroke="#f43f5e" strokeWidth="2.3" strokeLinecap="round" />
        </>
    ),

    // --- Map, Modals & Gameplay ---

    /** Briefing: Warm oak clipboard with brushed steel clip & mint checklist */
    briefing: ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-oak`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#df9f5d" />
                    <stop offset="100%" stopColor="#9c5b22" />
                </linearGradient>
                <linearGradient id={`${uid}-clip`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f1f5f9" />
                    <stop offset="100%" stopColor="#94a3b8" />
                </linearGradient>
            </defs>
            <rect x="4.2" y="4.5" width="15.6" height="17.2" rx="2.4" fill={`url(#${uid}-oak)`} stroke="#59300e" strokeWidth="1.35" />
            <rect x="6.2" y="6.8" width="11.6" height="12.9" rx="1.2" fill="#f3fdf7" stroke="#228b5e" strokeWidth="0.95" />
            <path d="M8.8 2.6h6.4a1.2 1.2 0 0 1 1.2 1.2v2.4H7.6V3.8a1.2 1.2 0 0 1 1.2-1.2Z" fill={`url(#${uid}-clip)`} stroke="#475569" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="m8.2 11 1.15 1.2 2.25-2.4" stroke="#16a34a" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M13 11.1h3.2M8.4 15.2h7.8M8.4 17.5h5.2" stroke="#475569" strokeWidth="1.35" strokeLinecap="round" />
        </>
    ),

    /** Overview: Cobalt-teal architectural zone blueprint with coral-gold station pin */
    overview: ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-bp`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" />
                    <stop offset="100%" stopColor="#1d4ed8" />
                </linearGradient>
                <linearGradient id={`${uid}-pin`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ff7477" />
                    <stop offset="100%" stopColor="#e11d48" />
                </linearGradient>
            </defs>
            <rect x="3" y="4" width="18" height="16" rx="2.4" fill={`url(#${uid}-bp)`} stroke="#1e3a8a" strokeWidth="1.35" />
            <path d="M3.5 11.2h8.2v8.4M11.7 11.2h8.8M11.7 4.4v3.4" stroke="#93c5fd" strokeWidth="1.35" strokeLinecap="round" />
            <path d="M5.8 7.5h3.2M5.8 14.8h3.4" stroke="#dbeafe" strokeWidth="1.35" strokeLinecap="round" />
            <path d="M16.2 17.8c-1.8-1.9-2.8-3.35-2.8-4.7a2.8 2.8 0 1 1 5.6 0c0 1.35-1 2.8-2.8 4.7Z" fill={`url(#${uid}-pin)`} stroke="#7f1d1d" strokeWidth="1.1" strokeLinejoin="round" />
            <circle cx="16.2" cy="13.1" r="1.05" fill="#fef08a" />
        </>
    ),

    /** Guidebook: Indigo & emerald Tall Man Reference Codex with cream pages & coral ribbon */
    guidebook: ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-cov`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#4f46e5" />
                    <stop offset="100%" stopColor="#1e3a8a" />
                </linearGradient>
                <linearGradient id={`${uid}-pg`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fffef5" />
                    <stop offset="100%" stopColor="#f3e6c2" />
                </linearGradient>
            </defs>
            <rect x="2.6" y="4.6" width="18.8" height="15.4" rx="2.2" fill={`url(#${uid}-cov)`} stroke="#1e1b4b" strokeWidth="1.3" />
            <path d="M12 6.1c-1.9-1.3-4.5-1.75-7.4-1.35v12.8c2.9-.4 5.5.05 7.4 1.35 1.9-1.3 4.5-1.75 7.4-1.35V4.75c-2.9-.4-5.5.05-7.4 1.35Z" fill={`url(#${uid}-pg)`} stroke="#334155" strokeWidth="1.25" strokeLinejoin="round" />
            <line x1="12" y1="6.2" x2="12" y2="18.7" stroke="#0d9488" strokeWidth="1.4" />
            <path d="M14.4 4.8v5.5l1.6-1.25 1.6 1.25V4.8" fill="#f43f5e" stroke="#881337" strokeWidth="1" strokeLinejoin="round" />
            <path d="M6.4 8.8h3.6M6.4 11.6h3.6M6.4 14.4h2.5" stroke="#0f766e" strokeWidth="1.35" strokeLinecap="round" />
            <path d="M14.2 13.6h3.4M14.2 15.8h2.6" stroke="#64748b" strokeWidth="1.25" strokeLinecap="round" />
        </>
    ),

    /** VN Log: Warm parchment dialogue scroll with gold-crimson wax seal */
    "vn-log": ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-sc`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fff9e2" />
                    <stop offset="100%" stopColor="#ebd194" />
                </linearGradient>
                <linearGradient id={`${uid}-roll`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e2bc70" />
                    <stop offset="100%" stopColor="#b88839" />
                </linearGradient>
            </defs>
            <path d="M6.5 4.2h11.3a2 2 0 0 1 2 2v1.8h-2.5v9.8a2.2 2.2 0 0 1-2.2 2.2H5.6V6.4a2.2 2.2 0 0 1 .9-2.2Z" fill={`url(#${uid}-sc)`} stroke="#63451d" strokeWidth="1.35" strokeLinejoin="round" />
            <path d="M3.6 17.6h10.2v.4a2 2 0 0 0 2 2H5.8a2.2 2.2 0 0 1-2.2-2.2v-.2Z" fill={`url(#${uid}-roll)`} stroke="#63451d" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M6.8 4.2h11a2 2 0 0 1 2 2v1.6h-4V6.2a2 2 0 0 0-2-2" fill={`url(#${uid}-roll)`} stroke="#63451d" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M8.1 9.1h6.4M8.1 12.1h4.6" stroke="#6b4e2e" strokeWidth="1.45" strokeLinecap="round" />
            <circle cx="14.4" cy="14.2" r="2.2" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.05" />
            <circle cx="14.4" cy="14.2" r="0.95" fill="#fde047" />
        </>
    ),

    /** Citation: Emerald-green & gold official FDA/ISMP verified shield seal */
    citation: ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fef08a" />
                    <stop offset="100%" stopColor="#d97706" />
                </linearGradient>
                <linearGradient id={`${uid}-sh`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" />
                    <stop offset="100%" stopColor="#15803d" />
                </linearGradient>
            </defs>
            <path d="M12 2.4 19.6 5.4v5.7c0 4.7-3.15 8.4-7.6 10.35-4.45-1.95-7.6-5.65-7.6-10.35V5.4L12 2.4Z" fill={`url(#${uid}-rim)`} stroke="#78350f" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M12 4.4 17.7 6.6v4.4c0 3.6-2.35 6.45-5.7 8.05-3.35-1.6-5.7-4.45-5.7-8.05V6.6L12 4.4Z" fill={`url(#${uid}-sh)`} stroke="#14532d" strokeWidth="0.95" strokeLinejoin="round" />
            <path d="m8.8 11.7 2.2 2.25 4.4-4.65" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </>
    ),

    /** Insight (Did You Know?): Warm glowing golden lightbulb with sparkling rays */
    insight: ({ uid }) => (
        <>
            <defs>
                <radialGradient id={`${uid}-bulb`} cx="40%" cy="35%" r="65%">
                    <stop offset="0%" stopColor="#fffde0" />
                    <stop offset="48%" stopColor="#ffd43b" />
                    <stop offset="100%" stopColor="#f59e0b" />
                </radialGradient>
                <linearGradient id={`${uid}-base`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#94a3b8" />
                    <stop offset="100%" stopColor="#475569" />
                </linearGradient>
            </defs>
            <path d="M12 1.8v1.5M4.6 5.2l1.1 1.1M19.4 5.2l-1.1 1.1M2.5 11h1.5M20 11h1.5" stroke="#fbbf24" strokeWidth="1.75" strokeLinecap="round" />
            <path
                d="M8.8 15.2c-1.6-1.15-2.6-2.9-2.6-4.95a5.8 5.8 0 1 1 11.6 0c0 2.05-1 3.8-2.6 4.95-.55.45-.9 1.05-.95 1.75h-4.5c-.05-.7-.4-1.3-.95-1.75Z"
                fill={`url(#${uid}-bulb)`}
                stroke="#854d0e"
                strokeWidth="1.35"
                strokeLinejoin="round"
            />
            <path d="M9.6 17h4.8v2.1a1.9 1.9 0 0 1-1.9 1.9h-1a1.9 1.9 0 0 1-1.9-1.9V17Z" fill={`url(#${uid}-base)`} stroke="#334155" strokeWidth="1.25" strokeLinejoin="round" />
            <path d="M10.4 10.6c.45-1.1 1.1-1.6 1.6-1.6s1.15.5 1.6 1.6M12 12.2v2.4" stroke="#b45309" strokeWidth="1.3" strokeLinecap="round" />
            <path d="M8.6 8.3a3.6 3.6 0 0 1 2.2-2" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
        </>
    ),

    /** Lock: Brushed steel shackle with beveled amber-brass pharmacy padlock body */
    lock: ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-sh`} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#e2e8f0" />
                    <stop offset="50%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#94a3b8" />
                </linearGradient>
                <linearGradient id={`${uid}-br`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fde068" />
                    <stop offset="55%" stopColor="#e59a16" />
                    <stop offset="100%" stopColor="#b45309" />
                </linearGradient>
            </defs>
            <path d="M7.9 10.5V7.7a4.1 4.1 0 0 1 8.2 0v2.8" fill="none" stroke={`url(#${uid}-sh)`} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M7.9 10.5V7.7a4.1 4.1 0 0 1 8.2 0v2.8" fill="none" stroke="#475569" strokeWidth="0.95" strokeLinecap="round" />
            <rect x="4.6" y="10.2" width="14.8" height="10.8" rx="2.6" fill={`url(#${uid}-br)`} stroke="#6e3604" strokeWidth="1.35" />
            <path d="M7.2 12.1h9.6" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
            <circle cx="12" cy="14.7" r="1.65" fill="#451a03" />
            <path d="M12 16v2.3" stroke="#451a03" strokeWidth="1.9" strokeLinecap="round" />
        </>
    ),

    /** Trophy: Ceremonial gold mastery chalice with emerald crest & mahogany pedestal */
    trophy: ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-cup`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fff28c" />
                    <stop offset="55%" stopColor="#f5b818" />
                    <stop offset="100%" stopColor="#c97204" />
                </linearGradient>
                <linearGradient id={`${uid}-ped`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#92400e" />
                    <stop offset="100%" stopColor="#451a03" />
                </linearGradient>
            </defs>
            <path d="M7 5.8H4.3a1.2 1.2 0 0 0-1.2 1.2c0 2.55 1.55 4.25 4.1 4.5M17 5.8h2.7a1.2 1.2 0 0 1 1.2 1.2c0 2.55-1.55 4.25-4.1 4.5" stroke="#d98906" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M10.8 14.1h2.4v3.4h-2.4Z" fill="#e59a16" stroke="#78350f" strokeWidth="1.1" />
            <path d="M6.8 3.6h10.4v5.5a5.2 5.2 0 0 1-10.4 0V3.6Z" fill={`url(#${uid}-cup)`} stroke="#78350f" strokeWidth="1.35" strokeLinejoin="round" />
            <path d="M7.6 17.5h8.8l.9 2.9H6.7l.9-2.9Z" fill={`url(#${uid}-ped)`} stroke="#451a03" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="m12 6.2.8 1.65 1.85.26-1.35 1.3.32 1.84L12 10.4l-1.62.85.32-1.84-1.35-1.3 1.85-.26L12 6.2Z" fill="#22c55e" stroke="#14532d" strokeWidth="0.8" strokeLinejoin="round" />
            <path d="M8.8 5.4v3.4" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" opacity="0.7" />
        </>
    ),

    /** Hotspot: Teal & gold magnifying lens with glossy sky glass & inspection glint */
    hotspot: ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-gl`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#ecfeff" />
                    <stop offset="100%" stopColor="#67e8f9" />
                </linearGradient>
                <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fde047" />
                    <stop offset="100%" stopColor="#d97706" />
                </linearGradient>
            </defs>
            <path d="m14.8 14.8 5.2 5.2" stroke="#0f766e" strokeWidth="3.5" strokeLinecap="round" />
            <path d="m14.8 14.8 5.2 5.2" stroke="#2dd4bf" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="10.4" cy="10.4" r="6.4" fill={`url(#${uid}-rim)`} stroke="#78350f" strokeWidth="1.2" />
            <circle cx="10.4" cy="10.4" r="4.6" fill={`url(#${uid}-gl)`} stroke="#0e7490" strokeWidth="1" />
            <path d="m10.4 7.3.65 2.15 2.15.65-2.15.65-.65 2.15-.65-2.15-2.15-.65 2.15-.65.65-2.15Z" fill="#f59e0b" />
            <path d="M7.6 8.3a3.6 3.6 0 0 1 2-1.8" stroke="#ffffff" strokeWidth="1.35" strokeLinecap="round" opacity="0.9" />
        </>
    ),

    /** Star: Golden-amber (or Platinum cyan when tone="platinum") when filled; crisp translucent well when unfilled */
    star: ({ filled = false, tone = "inherit", uid }) => {
        const isPlatinum = tone === "platinum";
        return (
            <>
                <defs>
                    <linearGradient id={`${uid}-f`} x1="0" y1="0" x2="0.8" y2="1">
                        <stop offset="0%" stopColor={isPlatinum ? "#F8FAFC" : "#fff499"} />
                        <stop offset={isPlatinum ? "52%" : "50%"} stopColor={isPlatinum ? "#BAE6FD" : "#ffc928"} />
                        <stop offset="100%" stopColor={isPlatinum ? "#38BDF8" : "#e08100"} />
                    </linearGradient>
                </defs>
                <path
                    d="m12 2.8 2.8 5.65 6.25.91-4.52 4.4 1.07 6.22L12 17.04l-5.6 2.94 1.07-6.22-4.52-4.4 6.25-.91L12 2.8Z"
                    fill={filled ? `url(#${uid}-f)` : "rgba(148, 163, 184, 0.22)"}
                    stroke={filled ? (isPlatinum ? "#334155" : "#804600") : "#94a3b8"}
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                />
                {filled && (
                    <path d="M12 5.4 10.9 8.7" stroke={isPlatinum ? "#FFFFFF" : "#ffffff"} strokeWidth="1.35" strokeLinecap="round" opacity="0.85" />
                )}
            </>
        );
    },

    /** Check Seal: Glossy emerald clearance medallion with crisp white checkmark */
    "check-seal": ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-c`} x1="0" y1="0" x2="0.8" y2="1">
                    <stop offset="0%" stopColor="#4ade80" />
                    <stop offset="55%" stopColor="#22c55e" />
                    <stop offset="100%" stopColor="#15803d" />
                </linearGradient>
            </defs>
            <circle cx="12" cy="12" r="9.2" fill={`url(#${uid}-c)`} stroke="#14532d" strokeWidth="1.35" />
            <path d="M6.4 8.1a6.9 6.9 0 0 1 4.4-3.1" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.5" />
            <path d="m8 12.2 2.65 2.7 5.35-5.6" stroke="#ffffff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </>
    ),

    /** Alert Seal: High-visibility amber-gold caution triangle with crisp dark exclamation */
    "alert-seal": ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-a`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fef08a" />
                    <stop offset="50%" stopColor="#fbbf24" />
                    <stop offset="100%" stopColor="#ea580c" />
                </linearGradient>
            </defs>
            <path d="M10.6 3.9a1.6 1.6 0 0 1 2.8 0l7.5 13.2a1.6 1.6 0 0 1-1.4 2.4H4.5a1.6 1.6 0 0 1-1.4-2.4l7.5-13.2Z" fill={`url(#${uid}-a)`} stroke="#7c2d12" strokeWidth="1.35" strokeLinejoin="round" />
            <path d="M12 8.7v4.6" stroke="#451a03" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="12" cy="16.2" r="1.25" fill="#451a03" />
        </>
    ),

    /** Audio Wave: Vibrant multi-tone teal-to-cyan spoken read-back waveform */
    "audio-wave": ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-w`} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#2dd4bf" />
                    <stop offset="50%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#818cf8" />
                </linearGradient>
            </defs>
            <rect x="2.8" y="9.4" width="2.6" height="5.2" rx="1.3" fill={`url(#${uid}-w)`} stroke="#0f4c5c" strokeWidth="0.9" />
            <rect x="6.8" y="6.6" width="2.6" height="10.8" rx="1.3" fill={`url(#${uid}-w)`} stroke="#0f4c5c" strokeWidth="0.9" />
            <rect x="10.7" y="3.8" width="2.6" height="16.4" rx="1.3" fill={`url(#${uid}-w)`} stroke="#0f4c5c" strokeWidth="0.9" />
            <rect x="14.6" y="7.1" width="2.6" height="9.8" rx="1.3" fill={`url(#${uid}-w)`} stroke="#0f4c5c" strokeWidth="0.9" />
            <rect x="18.6" y="9.4" width="2.6" height="5.2" rx="1.3" fill={`url(#${uid}-w)`} stroke="#0f4c5c" strokeWidth="0.9" />
        </>
    ),

    /** Theme Palette: Warm wooden artist palette with vibrant coral, gold, mint & sky pigment wells */
    "theme-palette": ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-pal`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fff4d2" />
                    <stop offset="100%" stopColor="#e6bd7c" />
                </linearGradient>
            </defs>
            <path
                d="M12 3.1a8.9 8.9 0 1 0 0 17.8h1.4a2.25 2.25 0 0 0 1.65-3.75c-.55-.65-.1-1.65.75-1.65h1.55a3.55 3.55 0 0 0 3.55-3.55C20.9 6.95 16.95 3.1 12 3.1Z"
                fill={`url(#${uid}-pal)`}
                stroke="#78491e"
                strokeWidth="1.35"
                strokeLinejoin="round"
            />
            <circle cx="8" cy="10.2" r="1.55" fill="#fb7185" stroke="#9f1239" strokeWidth="0.8" />
            <circle cx="11.8" cy="7.3" r="1.55" fill="#facc15" stroke="#a16207" strokeWidth="0.8" />
            <circle cx="16" cy="9.6" r="1.55" fill="#34d399" stroke="#065f46" strokeWidth="0.8" />
            <circle cx="8.6" cy="14.7" r="1.55" fill="#38bdf8" stroke="#075985" strokeWidth="0.8" />
            <circle cx="13.8" cy="14.4" r="1.4" fill="#ffffff" stroke="#a16207" strokeWidth="0.85" opacity="0.85" />
        </>
    ),

    /** Inventory: Polished indigo & emerald apothecary satchel / locker with gold buckle & hanger star */
    inventory: ({ uid }) => (
        <>
            <defs>
                <linearGradient id={`${uid}-bag`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#60a5fa" />
                    <stop offset="100%" stopColor="#2563eb" />
                </linearGradient>
                <linearGradient id={`${uid}-flap`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#93c5fd" />
                    <stop offset="100%" stopColor="#3b82f6" />
                </linearGradient>
                <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fff085" />
                    <stop offset="100%" stopColor="#d98906" />
                </linearGradient>
            </defs>
            <path d="M8.5 7V5.6a3.5 3.5 0 0 1 7 0V7" stroke="#1e3a8a" strokeWidth="1.6" strokeLinecap="round" />
            <rect x="3.5" y="7.2" width="17" height="13.3" rx="2.6" fill={`url(#${uid}-bag)`} stroke="#1e3a8a" strokeWidth="1.35" />
            <path d="M3.6 9.8c0-1.45 1.15-2.6 2.6-2.6h11.6c1.45 0 2.6 1.15 2.6 2.6v1.8c0 1.25-1.05 2.25-2.3 2.25H5.9c-1.25 0-2.3-1-2.3-2.25V9.8Z" fill={`url(#${uid}-flap)`} stroke="#1e3a8a" strokeWidth="1.25" />
            <rect x="9.8" y="11.6" width="4.4" height="3.6" rx="1.1" fill={`url(#${uid}-gold)`} stroke="#78350f" strokeWidth="1.05" />
            <circle cx="12" cy="13.4" r="0.7" fill="#451a03" />
            <path d="M6.3 9.2h4.2" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" opacity="0.7" />
        </>
    )
});

export const APP_ICON_NAMES = Object.freeze(Object.keys(PHARMACY_ICONS));

export function hasAppIcon(name) {
    return typeof name === "string" && Object.hasOwn(PHARMACY_ICONS, name);
}
