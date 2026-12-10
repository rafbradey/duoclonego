import { forwardRef, useEffect, useId, useMemo, useRef, useState } from "react";
import {
    AlertCircle,
    Calendar,
    Check,
    ChevronDown,
    Eye,
    EyeOff,
    KeyRound,
    Loader2,
    Mail,
    ShieldCheck,
    UserRound,
    X
} from "lucide-react";
import { updateOwnProfile } from "../../services/userService.js";
import {
    changePassword,
    hasPasswordProvider,
    sendPasswordResetEmail
} from "../../services/authService.js";
import {
    MIN_PASSWORD_LENGTH,
    validatePasswordChange,
    validateProfileDraft
} from "../../services/profileValidation.js";
import { getLocalTodayDate } from "../../services/streakService.js";
import { IS_DEMO_MODE } from "../../services/supabaseClient.js";
import { playNavTapSound } from "../../utils/uiSfx.js";

function toDraft(user) {
    const rawDisplay = String(user?.display_name || "").trim();
    const cleanDisplay = /^(pharmacy\s+student|pharmacy\s+intern)$/i.test(rawDisplay) ? "Learner" : rawDisplay;
    return {
        firstName: user?.first_name || "",
        lastName: user?.last_name || "",
        displayName: cleanDisplay || "",
        username: user?.username || "",
        birthday: user?.birthday || ""
    };
}

function PasswordInputField({
    id,
    name,
    label,
    hint,
    value,
    onChange,
    onBlur,
    error,
    autoComplete,
    enterKeyHint,
    disabled,
    inputRef
}) {
    const [visible, setVisible] = useState(false);
    const hintId = hint ? `${id}-hint` : undefined;
    const errorId = `${id}-error`;
    const describedBy = [hintId, error ? errorId : null].filter(Boolean).join(" ") || undefined;

    return (
        <div className="profile-settings-field">
            <label className="profile-settings-label" htmlFor={id}>
                {label}
            </label>
            {hint && (
                <span id={hintId} className="profile-settings-hint">
                    {hint}
                </span>
            )}
            <div className={`profile-settings-input-wrap has-action${error ? " is-invalid" : ""}`}>
                <input
                    ref={inputRef}
                    id={id}
                    name={name}
                    type={visible ? "text" : "password"}
                    className="profile-settings-input"
                    value={value}
                    onChange={onChange}
                    onBlur={onBlur}
                    autoComplete={autoComplete}
                    enterKeyHint={enterKeyHint}
                    disabled={disabled}
                    aria-invalid={error ? "true" : "false"}
                    aria-describedby={describedBy}
                    required
                />
                <button
                    type="button"
                    className="profile-settings-eye-btn"
                    onClick={() => setVisible((prev) => !prev)}
                    aria-pressed={visible}
                    aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
                    disabled={disabled}
                >
                    {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                </button>
            </div>
            {error && (
                <p id={errorId} className="profile-settings-field-error">
                    <AlertCircle size={13} aria-hidden="true" />
                    <span>{error}</span>
                </p>
            )}
        </div>
    );
}

const ProfileSettingsPanel = forwardRef(function ProfileSettingsPanel(
    { user, authUser, isOpen = false, onToggleOpen },
    ref
) {
    const baseId = useId();
    const [activeTab, setActiveTab] = useState("personal");
    const maxBirthday = getLocalTodayDate();

    // Personal Info state (derived against userKey to avoid cascading setState in effects)
    const baseline = useMemo(() => toDraft(user), [user]);
    const userKey = `${user?.id || ""}|${user?.first_name || ""}|${user?.last_name || ""}|${user?.display_name || ""}|${user?.username || ""}|${user?.birthday || ""}`;
    const [draftState, setDraftState] = useState(() => ({ ownerKey: userKey, values: baseline }));
    const [touchedPersonal, setTouchedPersonal] = useState({});
    const [personalErrors, setPersonalErrors] = useState({});
    const [savingPersonal, setSavingPersonal] = useState(false);
    const [personalStatus, setPersonalStatus] = useState("");
    const [personalErrorBanner, setPersonalErrorBanner] = useState("");

    const firstNameRef = useRef(null);
    const lastNameRef = useRef(null);
    const displayNameRef = useRef(null);
    const usernameRef = useRef(null);
    const birthdayRef = useRef(null);

    const draft = draftState.ownerKey === userKey ? draftState.values : baseline;
    const updateDraft = (updater) => {
        setDraftState((prev) => {
            const current = prev.ownerKey === userKey ? prev.values : baseline;
            const nextValues = typeof updater === "function" ? updater(current) : updater;
            return { ownerKey: userKey, values: nextValues };
        });
    };

    const isPersonalDirty = draft.firstName !== baseline.firstName
        || draft.lastName !== baseline.lastName
        || draft.displayName !== baseline.displayName
        || draft.username !== baseline.username
        || draft.birthday !== baseline.birthday;

    const handlePersonalChange = (field) => (event) => {
        const nextVal = event.target.value;
        setPersonalStatus("");
        setPersonalErrorBanner("");
        updateDraft((prev) => {
            const next = { ...prev, [field]: nextVal };
            if (field === "firstName" || field === "lastName") {
                const prevCombined = [prev.firstName.trim(), prev.lastName.trim()].filter(Boolean).join(" ").trim();
                const displayMatchesPrevCombined = !prev.displayName.trim() || prev.displayName.trim() === prevCombined;
                if (displayMatchesPrevCombined) {
                    const nextCombined = [next.firstName.trim(), next.lastName.trim()].filter(Boolean).join(" ").trim();
                    if (nextCombined) next.displayName = nextCombined;
                }
            }
            if (personalErrors[field]) {
                const recheck = validateProfileDraft(next, { today: maxBirthday });
                setPersonalErrors((errs) => ({ ...errs, [field]: recheck.errors[field] || "" }));
            }
            return next;
        });
    };

    const handlePersonalBlur = (field) => () => {
        setTouchedPersonal((prev) => ({ ...prev, [field]: true }));
        const check = validateProfileDraft(draft, { today: maxBirthday });
        setPersonalErrors((prev) => ({ ...prev, [field]: check.errors[field] || "" }));
    };

    const handlePersonalDiscard = () => {
        playNavTapSound();
        setDraftState({ ownerKey: userKey, values: baseline });
        setTouchedPersonal({});
        setPersonalErrors({});
        setPersonalStatus("");
        setPersonalErrorBanner("");
    };

    const focusFirstPersonalError = (errors) => {
        const order = [
            ["firstName", firstNameRef],
            ["lastName", lastNameRef],
            ["displayName", displayNameRef],
            ["username", usernameRef],
            ["birthday", birthdayRef]
        ];
        for (const [key, fieldRef] of order) {
            if (errors[key] && fieldRef.current) {
                fieldRef.current.focus();
                break;
            }
        }
    };

    const handlePersonalSubmit = async (event) => {
        event.preventDefault();
        setPersonalStatus("");
        setPersonalErrorBanner("");
        const check = validateProfileDraft(draft, { today: maxBirthday });
        if (!check.valid) {
            setPersonalErrors(check.errors);
            focusFirstPersonalError(check.errors);
            return;
        }
        setSavingPersonal(true);
        try {
            const res = await updateOwnProfile(draft);
            if (!res.ok) {
                if (res.errors) {
                    setPersonalErrors(res.errors);
                    focusFirstPersonalError(res.errors);
                }
                setPersonalErrorBanner(res.error || "Could not save profile changes.");
                return;
            }
            setPersonalErrors({});
            setTouchedPersonal({});
            setPersonalStatus(
                res.demo
                    ? "Profile details saved locally (Demo Mode)."
                    : "Profile details updated."
            );
        } finally {
            setSavingPersonal(false);
        }
    };

    // Password & Security state
    const accountEmail = authUser?.email || user?.email || "";
    const passwordProviderAvailable = IS_DEMO_MODE || hasPasswordProvider(authUser);
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [passwordErrors, setPasswordErrors] = useState({});
    const [savingPassword, setSavingPassword] = useState(false);
    const [passwordStatus, setPasswordStatus] = useState("");
    const [passwordErrorBanner, setPasswordErrorBanner] = useState("");

    const currentPasswordRef = useRef(null);
    const newPasswordRef = useRef(null);
    const confirmPasswordRef = useRef(null);

    const [sendingReset, setSendingReset] = useState(false);
    const [resetCooldown, setResetCooldown] = useState(0);
    const [resetStatus, setResetStatus] = useState("");
    const [resetError, setResetError] = useState("");

    useEffect(() => {
        if (resetCooldown <= 0) return undefined;
        const timer = window.setInterval(() => {
            setResetCooldown((sec) => (sec <= 1 ? 0 : sec - 1));
        }, 1000);
        return () => window.clearInterval(timer);
    }, [resetCooldown]);

    const handlePasswordBlur = (field) => () => {
        const check = validatePasswordChange({
            currentPassword,
            newPassword,
            confirmPassword,
            requireCurrentPassword: passwordProviderAvailable
        });
        setPasswordErrors((prev) => ({ ...prev, [field]: check.errors[field] || "" }));
    };

    const focusFirstPasswordError = (errors) => {
        const order = [
            ["currentPassword", currentPasswordRef],
            ["newPassword", newPasswordRef],
            ["confirmPassword", confirmPasswordRef]
        ];
        for (const [key, fieldRef] of order) {
            if (errors[key] && fieldRef.current) {
                fieldRef.current.focus();
                break;
            }
        }
    };

    const handlePasswordSubmit = async (event) => {
        event.preventDefault();
        setPasswordStatus("");
        setPasswordErrorBanner("");
        const check = validatePasswordChange({
            currentPassword,
            newPassword,
            confirmPassword,
            requireCurrentPassword: passwordProviderAvailable
        });
        if (!check.valid) {
            setPasswordErrors(check.errors);
            focusFirstPasswordError(check.errors);
            return;
        }
        setSavingPassword(true);
        try {
            const res = await changePassword({
                email: accountEmail,
                currentPassword,
                newPassword,
                confirmPassword,
                requireCurrentPassword: passwordProviderAvailable
            });
            if (!res.ok) {
                if (res.errors) {
                    setPasswordErrors(res.errors);
                    focusFirstPasswordError(res.errors);
                }
                setPasswordErrorBanner(res.error || "Could not update your password.");
                return;
            }
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setPasswordErrors({});
            setPasswordStatus(res.message || "Your password has been updated.");
        } finally {
            setSavingPassword(false);
        }
    };

    const handleSendResetEmail = async () => {
        if (!accountEmail || sendingReset || resetCooldown > 0) return;
        playNavTapSound();
        setResetStatus("");
        setResetError("");
        setSendingReset(true);
        try {
            const res = await sendPasswordResetEmail(accountEmail);
            if (!res.ok) {
                setResetError(res.error || "Could not send password reset email.");
                return;
            }
            setResetStatus(
                res.demo
                    ? (res.message || "Password reset link queued locally (Demo Mode).")
                    : `Password reset link sent to ${accountEmail}. Check your inbox to set a new password.`
            );
            setResetCooldown(60);
        } finally {
            setSendingReset(false);
        }
    };

    const switchTab = (tab) => {
        playNavTapSound();
        setActiveTab(tab);
    };

    const providerLabel = IS_DEMO_MODE
        ? "Demo Account"
        : (passwordProviderAvailable ? "Email & Password" : "Google Sign-In");

    const personalPanelId = `${baseId}-panel-personal`;
    const securityPanelId = `${baseId}-panel-security`;
    const personalTabId = `${baseId}-tab-personal`;
    const securityTabId = `${baseId}-tab-security`;

    return (
        <details
            ref={ref}
            id="profile-settings"
            tabIndex={-1}
            open={isOpen}
            onToggle={(event) => {
                onToggleOpen?.(event.currentTarget.open);
            }}
            className="lasa-milestone-accordion profile-settings-card"
            data-testid="profile-settings-panel"
        >
            <summary className="lasa-milestone-summary">
                <div className="lasa-milestone-summary-left">
                    <span className="lasa-quest-icon tone-primary"><ShieldCheck size={24} strokeWidth={2.3} aria-hidden="true" /></span>
                    <div className="lasa-milestone-summary-copy">
                        <span id="profile-settings-title" className="profile-expandable-heading">Account &amp; Security</span>
                        <p>Update your name, username, birthdate, or password</p>
                    </div>
                </div>
                <span className="lasa-milestone-summary-right"><ChevronDown size={18} className="lasa-milestone-chevron" aria-hidden="true" /></span>
            </summary>

            <div className="lasa-milestone-body profile-settings-body">
                <div className="profile-settings-toolbar">
                    <div className="profile-settings-tabs" role="tablist" aria-label="Profile settings sections">
                        <button
                            id={personalTabId}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === "personal"}
                            aria-controls={personalPanelId}
                            className={`profile-settings-tab${activeTab === "personal" ? " is-active" : ""}`}
                            onClick={() => switchTab("personal")}
                        >
                            <UserRound size={15} aria-hidden="true" />
                            <span>Personal Info</span>
                        </button>
                        <button
                            id={securityTabId}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === "security"}
                            aria-controls={securityPanelId}
                            className={`profile-settings-tab${activeTab === "security" ? " is-active" : ""}`}
                            onClick={() => switchTab("security")}
                        >
                            <KeyRound size={15} aria-hidden="true" />
                            <span>Password &amp; Security</span>
                        </button>
                    </div>
                </div>

                {/* Account Identity Bar */}
                <div className="profile-settings-account-bar">
                    <div className="profile-settings-email-group">
                        <Mail size={15} aria-hidden="true" />
                        <span className="profile-settings-email-label">Account Email</span>
                        <strong className="profile-settings-email-value">{accountEmail || "Not set"}</strong>
                    </div>
                    <span className="profile-settings-provider-pill">
                        <ShieldCheck size={13} aria-hidden="true" />
                        <span>{providerLabel}</span>
                    </span>
                </div>

            {/* TAB 1: Personal Info */}
            {activeTab === "personal" && (
                <div
                    id={personalPanelId}
                    role="tabpanel"
                    aria-labelledby={personalTabId}
                    className="profile-settings-tabpanel"
                >
                    <form
                        className="profile-settings-form"
                        aria-labelledby={personalTabId}
                        noValidate
                        onSubmit={handlePersonalSubmit}
                    >
                        <div className="profile-settings-grid">
                            <div className="profile-settings-field">
                                <label className="profile-settings-label" htmlFor="settings-first-name">
                                    First Name
                                </label>
                                <span id="settings-first-name-hint" className="profile-settings-hint">
                                    Optional · up to 40 characters
                                </span>
                                <input
                                    ref={firstNameRef}
                                    id="settings-first-name"
                                    name="firstName"
                                    type="text"
                                    className={`profile-settings-input${personalErrors.firstName ? " is-invalid" : ""}`}
                                    value={draft.firstName}
                                    onChange={handlePersonalChange("firstName")}
                                    onBlur={handlePersonalBlur("firstName")}
                                    maxLength={40}
                                    autoComplete="given-name"
                                    enterKeyHint="next"
                                    placeholder="e.g. Clara"
                                    disabled={savingPersonal}
                                    aria-invalid={personalErrors.firstName ? "true" : "false"}
                                    aria-describedby={personalErrors.firstName ? "settings-first-name-hint settings-first-name-error" : "settings-first-name-hint"}
                                />
                                {personalErrors.firstName && (
                                    <p id="settings-first-name-error" className="profile-settings-field-error">
                                        <AlertCircle size={13} aria-hidden="true" />
                                        <span>{personalErrors.firstName}</span>
                                    </p>
                                )}
                            </div>

                            <div className="profile-settings-field">
                                <label className="profile-settings-label" htmlFor="settings-last-name">
                                    Last Name
                                </label>
                                <span id="settings-last-name-hint" className="profile-settings-hint">
                                    Optional · up to 40 characters
                                </span>
                                <input
                                    ref={lastNameRef}
                                    id="settings-last-name"
                                    name="lastName"
                                    type="text"
                                    className={`profile-settings-input${personalErrors.lastName ? " is-invalid" : ""}`}
                                    value={draft.lastName}
                                    onChange={handlePersonalChange("lastName")}
                                    onBlur={handlePersonalBlur("lastName")}
                                    maxLength={40}
                                    autoComplete="family-name"
                                    enterKeyHint="next"
                                    placeholder="e.g. Santos"
                                    disabled={savingPersonal}
                                    aria-invalid={personalErrors.lastName ? "true" : "false"}
                                    aria-describedby={personalErrors.lastName ? "settings-last-name-hint settings-last-name-error" : "settings-last-name-hint"}
                                />
                                {personalErrors.lastName && (
                                    <p id="settings-last-name-error" className="profile-settings-field-error">
                                        <AlertCircle size={13} aria-hidden="true" />
                                        <span>{personalErrors.lastName}</span>
                                    </p>
                                )}
                            </div>

                            <div className="profile-settings-field">
                                <label className="profile-settings-label" htmlFor="settings-display-name">
                                    Display Name <span className="profile-settings-req" aria-hidden="true">*</span>
                                </label>
                                <span id="settings-display-name-hint" className="profile-settings-hint">
                                    Shown on your profile header (2–60 characters)
                                </span>
                                <input
                                    ref={displayNameRef}
                                    id="settings-display-name"
                                    name="displayName"
                                    type="text"
                                    className={`profile-settings-input${personalErrors.displayName ? " is-invalid" : ""}`}
                                    value={draft.displayName}
                                    onChange={handlePersonalChange("displayName")}
                                    onBlur={handlePersonalBlur("displayName")}
                                    maxLength={60}
                                    autoComplete="name"
                                    enterKeyHint="next"
                                    placeholder="How your name appears in LASA-Quest"
                                    disabled={savingPersonal}
                                    required
                                    aria-invalid={personalErrors.displayName ? "true" : "false"}
                                    aria-describedby={personalErrors.displayName ? "settings-display-name-hint settings-display-name-error" : "settings-display-name-hint"}
                                />
                                {personalErrors.displayName && (
                                    <p id="settings-display-name-error" className="profile-settings-field-error">
                                        <AlertCircle size={13} aria-hidden="true" />
                                        <span>{personalErrors.displayName}</span>
                                    </p>
                                )}
                            </div>

                            <div className="profile-settings-field">
                                <label className="profile-settings-label" htmlFor="settings-username">
                                    Username <span className="profile-settings-req" aria-hidden="true">*</span>
                                </label>
                                <span id="settings-username-hint" className="profile-settings-hint">
                                    3–32 characters: letters, numbers, dots, underscores, or hyphens
                                </span>
                                <div className={`profile-settings-input-wrap has-prefix${personalErrors.username ? " is-invalid" : ""}`}>
                                    <span className="profile-settings-input-prefix" aria-hidden="true">@</span>
                                    <input
                                        ref={usernameRef}
                                        id="settings-username"
                                        name="username"
                                        type="text"
                                        className="profile-settings-input"
                                        value={draft.username}
                                        onChange={handlePersonalChange("username")}
                                        onBlur={handlePersonalBlur("username")}
                                        maxLength={32}
                                        autoComplete="username"
                                        autoCorrect="off"
                                        autoCapitalize="none"
                                        spellCheck={false}
                                        enterKeyHint="next"
                                        placeholder="lasa_learner"
                                        disabled={savingPersonal}
                                        required
                                        aria-invalid={personalErrors.username ? "true" : "false"}
                                        aria-describedby={personalErrors.username ? "settings-username-hint settings-username-error" : "settings-username-hint"}
                                    />
                                </div>
                                {personalErrors.username && (
                                    <p id="settings-username-error" className="profile-settings-field-error">
                                        <AlertCircle size={13} aria-hidden="true" />
                                        <span>{personalErrors.username}</span>
                                    </p>
                                )}
                            </div>

                            <div className="profile-settings-field profile-settings-field-full">
                                <label className="profile-settings-label" htmlFor="settings-birthday">
                                    <Calendar size={14} aria-hidden="true" />
                                    <span>Birthdate</span>
                                </label>
                                <span id="settings-birthday-hint" className="profile-settings-hint">
                                    Optional · must be today or earlier
                                </span>
                                <div className="profile-settings-date-row">
                                    <input
                                        ref={birthdayRef}
                                        id="settings-birthday"
                                        name="birthday"
                                        type="date"
                                        className={`profile-settings-input${personalErrors.birthday ? " is-invalid" : ""}`}
                                        value={draft.birthday}
                                        onChange={handlePersonalChange("birthday")}
                                        onBlur={handlePersonalBlur("birthday")}
                                        min="1900-01-01"
                                        max={maxBirthday}
                                        autoComplete="bday"
                                        enterKeyHint="done"
                                        disabled={savingPersonal}
                                        aria-invalid={personalErrors.birthday ? "true" : "false"}
                                        aria-describedby={personalErrors.birthday ? "settings-birthday-hint settings-birthday-error" : "settings-birthday-hint"}
                                    />
                                    {draft.birthday && (
                                        <button
                                            type="button"
                                            className="duo-button duo-button-secondary profile-settings-clear-date-btn"
                                            onClick={() => {
                                                updateDraft((prev) => ({ ...prev, birthday: "" }));
                                                setPersonalErrors((prev) => ({ ...prev, birthday: "" }));
                                                setPersonalStatus("");
                                            }}
                                            disabled={savingPersonal}
                                            aria-label="Clear birthdate"
                                        >
                                            <X size={14} aria-hidden="true" />
                                            <span>Clear</span>
                                        </button>
                                    )}
                                </div>
                                {personalErrors.birthday && (
                                    <p id="settings-birthday-error" className="profile-settings-field-error">
                                        <AlertCircle size={13} aria-hidden="true" />
                                        <span>{personalErrors.birthday}</span>
                                    </p>
                                )}
                            </div>
                        </div>

                        {personalErrorBanner && (
                            <div className="profile-settings-alert is-error" role="alert">
                                <AlertCircle size={16} aria-hidden="true" />
                                <span>{personalErrorBanner}</span>
                            </div>
                        )}
                        {personalStatus && (
                            <div className="profile-settings-alert is-success" role="status">
                                <Check size={16} aria-hidden="true" />
                                <span>{personalStatus}</span>
                            </div>
                        )}

                        <div className="profile-settings-actions">
                            <button
                                type="submit"
                                className="duo-button duo-button-primary"
                                disabled={savingPersonal || (!isPersonalDirty && Object.keys(touchedPersonal).length === 0)}
                            >
                                {savingPersonal && <Loader2 size={15} className="profile-settings-spinner" aria-hidden="true" />}
                                <span>{savingPersonal ? "Saving..." : "Save Profile Changes"}</span>
                            </button>
                            <button
                                type="button"
                                className="duo-button duo-button-secondary"
                                onClick={handlePersonalDiscard}
                                disabled={savingPersonal || !isPersonalDirty}
                            >
                                Discard Changes
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* TAB 2: Password & Security */}
            {activeTab === "security" && (
                <div
                    id={securityPanelId}
                    role="tabpanel"
                    aria-labelledby={securityTabId}
                    className="profile-settings-tabpanel profile-settings-security-stack"
                >
                    <form
                        className="profile-settings-form"
                        aria-labelledby="profile-settings-password-heading"
                        noValidate
                        onSubmit={handlePasswordSubmit}
                    >
                        <div className="profile-settings-subhead">
                            <h3 id="profile-settings-password-heading" className="heading-xs">
                                {passwordProviderAvailable ? "Change Password" : "Set an Account Password"}
                            </h3>
                            <p className="body-text-muted">
                                {passwordProviderAvailable
                                    ? "Verify your current password, then choose a new password of at least 8 characters."
                                    : "Your account currently signs in with Google. You can optionally add a password below so you can sign in with email too."}
                            </p>
                        </div>

                        <div className="profile-settings-grid">
                            {passwordProviderAvailable && (
                                <div className="profile-settings-field-full">
                                    <PasswordInputField
                                        id="settings-current-password"
                                        name="currentPassword"
                                        label="Current Password"
                                        value={currentPassword}
                                        onChange={(e) => {
                                            setCurrentPassword(e.target.value);
                                            setPasswordStatus("");
                                            setPasswordErrorBanner("");
                                            if (passwordErrors.currentPassword) {
                                                setPasswordErrors((prev) => ({ ...prev, currentPassword: "" }));
                                            }
                                        }}
                                        onBlur={handlePasswordBlur("currentPassword")}
                                        error={passwordErrors.currentPassword}
                                        autoComplete="current-password"
                                        enterKeyHint="next"
                                        disabled={savingPassword}
                                        inputRef={currentPasswordRef}
                                    />
                                </div>
                            )}

                            <PasswordInputField
                                id="settings-new-password"
                                name="newPassword"
                                label="New Password"
                                hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
                                value={newPassword}
                                onChange={(e) => {
                                    setNewPassword(e.target.value);
                                    setPasswordStatus("");
                                    setPasswordErrorBanner("");
                                    if (passwordErrors.newPassword) {
                                        setPasswordErrors((prev) => ({ ...prev, newPassword: "" }));
                                    }
                                }}
                                onBlur={handlePasswordBlur("newPassword")}
                                error={passwordErrors.newPassword}
                                autoComplete="new-password"
                                enterKeyHint="next"
                                disabled={savingPassword}
                                inputRef={newPasswordRef}
                            />

                            <PasswordInputField
                                id="settings-confirm-password"
                                name="confirmPassword"
                                label="Confirm New Password"
                                hint="Re-enter your new password to confirm."
                                value={confirmPassword}
                                onChange={(e) => {
                                    setConfirmPassword(e.target.value);
                                    setPasswordStatus("");
                                    setPasswordErrorBanner("");
                                    if (passwordErrors.confirmPassword) {
                                        setPasswordErrors((prev) => ({ ...prev, confirmPassword: "" }));
                                    }
                                }}
                                onBlur={handlePasswordBlur("confirmPassword")}
                                error={passwordErrors.confirmPassword}
                                autoComplete="new-password"
                                enterKeyHint="done"
                                disabled={savingPassword}
                                inputRef={confirmPasswordRef}
                            />
                        </div>

                        {passwordErrorBanner && (
                            <div className="profile-settings-alert is-error" role="alert">
                                <AlertCircle size={16} aria-hidden="true" />
                                <span>{passwordErrorBanner}</span>
                            </div>
                        )}
                        {passwordStatus && (
                            <div className="profile-settings-alert is-success" role="status">
                                <Check size={16} aria-hidden="true" />
                                <span>{passwordStatus}</span>
                            </div>
                        )}

                        <div className="profile-settings-actions">
                            <button
                                type="submit"
                                className="duo-button duo-button-primary"
                                disabled={savingPassword}
                            >
                                {savingPassword && <Loader2 size={15} className="profile-settings-spinner" aria-hidden="true" />}
                                <span>
                                    {savingPassword
                                        ? "Updating..."
                                        : (passwordProviderAvailable ? "Update Password" : "Set Account Password")}
                                </span>
                            </button>
                        </div>
                    </form>

                    {/* Email Reset Flow */}
                    <div className="profile-settings-reset-box">
                        <div className="profile-settings-subhead">
                            <h3 className="heading-xs">Reset Password via Email</h3>
                            <p className="body-text-muted">
                                Don&apos;t remember your current password? Send a secure reset link to{" "}
                                <strong>{accountEmail || "your account email"}</strong>.
                            </p>
                        </div>

                        {resetError && (
                            <div className="profile-settings-alert is-error" role="alert">
                                <AlertCircle size={16} aria-hidden="true" />
                                <span>{resetError}</span>
                            </div>
                        )}
                        {resetStatus && (
                            <div className="profile-settings-alert is-success" role="status">
                                <Check size={16} aria-hidden="true" />
                                <span>{resetStatus}</span>
                            </div>
                        )}

                        <div className="profile-settings-actions">
                            <button
                                type="button"
                                className="duo-button duo-button-secondary"
                                onClick={handleSendResetEmail}
                                disabled={!accountEmail || sendingReset || resetCooldown > 0}
                            >
                                {sendingReset
                                    ? <Loader2 size={15} className="profile-settings-spinner" aria-hidden="true" />
                                    : <Mail size={15} aria-hidden="true" />}
                                <span>
                                    {sendingReset
                                        ? "Sending Link..."
                                        : resetCooldown > 0
                                            ? `Resend Available in ${resetCooldown}s`
                                            : "Send Password Reset Email"}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
            </div>
        </details>
    );
});

export default ProfileSettingsPanel;
