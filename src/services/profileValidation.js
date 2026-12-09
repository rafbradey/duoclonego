import { getLocalTodayDate } from "./streakService.js";

const USERNAME_PATTERN = /^[a-z0-9._-]{3,32}$/i;
const BIRTHDAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MIN_BIRTHDAY_DATE = "1900-01-01";
export const MIN_PASSWORD_LENGTH = 8;

function cleanString(value) {
    return typeof value === "string" ? value.trim() : "";
}

function hasControlChars(value) {
    for (let i = 0; i < value.length; i += 1) {
        const code = value.charCodeAt(i);
        if (code < 32 || code === 127) return true;
    }
    return false;
}

export function validateOptionalBirthday(rawBirthday, today = getLocalTodayDate()) {
    const clean = cleanString(rawBirthday);
    if (!clean) return { valid: true, value: null, error: "" };
    if (!BIRTHDAY_PATTERN.test(clean)) {
        return { valid: false, value: null, error: "Enter a valid birthdate (YYYY-MM-DD)." };
    }
    const [y, m, d] = clean.split("-").map(Number);
    const utcCheck = new Date(Date.UTC(y, m - 1, d));
    const isRealDate = utcCheck.getUTCFullYear() === y
        && utcCheck.getUTCMonth() === m - 1
        && utcCheck.getUTCDate() === d;
    if (!isRealDate) {
        return { valid: false, value: null, error: "Enter a real calendar date." };
    }
    if (clean < MIN_BIRTHDAY_DATE) {
        return { valid: false, value: null, error: "Enter a birthdate after 1900." };
    }
    if (clean > today) {
        return { valid: false, value: null, error: "Birthdate cannot be in the future." };
    }
    return { valid: true, value: clean, error: "" };
}

export function validateProfileDraft(draft = {}, { today = getLocalTodayDate() } = {}) {
    const errors = {};
    const firstName = cleanString(draft.firstName ?? draft.first_name);
    const lastName = cleanString(draft.lastName ?? draft.last_name);
    const rawDisplayName = cleanString(draft.displayName ?? draft.display_name);
    const username = cleanString(draft.username).toLowerCase();
    const birthdayCheck = validateOptionalBirthday(draft.birthday, today);

    if (firstName.length > 40 || hasControlChars(firstName)) {
        errors.firstName = "First name must be 40 characters or fewer.";
    }
    if (lastName.length > 40 || hasControlChars(lastName)) {
        errors.lastName = "Last name must be 40 characters or fewer.";
    }

    const combinedName = [firstName, lastName].filter(Boolean).join(" ").trim();
    const resolvedDisplayName = rawDisplayName || combinedName;
    if (resolvedDisplayName.length < 2 || resolvedDisplayName.length > 60 || hasControlChars(resolvedDisplayName)) {
        errors.displayName = "Display name must be between 2 and 60 characters.";
    }

    if (!USERNAME_PATTERN.test(username)) {
        errors.username = "Username must be 3–32 characters using letters, numbers, dots, underscores, or hyphens.";
    }

    if (!birthdayCheck.valid) {
        errors.birthday = birthdayCheck.error;
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors,
        normalized: {
            first_name: firstName || null,
            last_name: lastName || null,
            display_name: resolvedDisplayName,
            username,
            birthday: birthdayCheck.value
        }
    };
}

export function validatePasswordChange({
    currentPassword = "",
    newPassword = "",
    confirmPassword = "",
    requireCurrentPassword = true
} = {}) {
    const errors = {};
    if (requireCurrentPassword && !currentPassword) {
        errors.currentPassword = "Enter your current password to confirm this change.";
    }
    if (!newPassword || newPassword.length < MIN_PASSWORD_LENGTH) {
        errors.newPassword = `Use at least ${MIN_PASSWORD_LENGTH} characters for your new password.`;
    } else if (requireCurrentPassword && currentPassword && newPassword === currentPassword) {
        errors.newPassword = "Choose a new password that differs from your current password.";
    }
    if (!confirmPassword) {
        errors.confirmPassword = "Confirm your new password.";
    } else if (newPassword !== confirmPassword) {
        errors.confirmPassword = "Passwords do not match.";
    }
    return { valid: Object.keys(errors).length === 0, errors };
}
