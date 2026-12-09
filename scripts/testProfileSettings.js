import assert from "node:assert/strict";
import {
    validateOptionalBirthday,
    validateProfileDraft,
    validatePasswordChange
} from "../src/services/profileValidation.js";
import {
    hasPasswordProvider,
    changePassword,
    completePasswordRecovery
} from "../src/services/authService.js";
import {
    getCurrentUser,
    updateOwnProfile,
    resetDemoUserProgress
} from "../src/services/userService.js";

// 1. Birthdate validation
assert.deepEqual(validateOptionalBirthday("", "2026-12-10"), { valid: true, value: null, error: "" });
assert.deepEqual(validateOptionalBirthday("2003-04-19", "2026-12-10"), { valid: true, value: "2003-04-19", error: "" });
assert.equal(validateOptionalBirthday("2026-02-30", "2026-12-10").valid, false, "Invalid calendar date must fail");
assert.equal(validateOptionalBirthday("2027-01-01", "2026-12-10").valid, false, "Future birthdate must fail");
assert.equal(validateOptionalBirthday("1899-12-31", "2026-12-10").valid, false, "Pre-1900 birthdate must fail");
assert.equal(validateOptionalBirthday("04/19/2003", "2026-12-10").valid, false, "Non-ISO birthdate must fail");

// 2. Profile draft validation
const goodDraft = validateProfileDraft({
    firstName: "  Clara  ",
    lastName: " Santos ",
    displayName: "",
    username: "Clara.Santos_01",
    birthday: "2004-06-15"
}, { today: "2026-12-10" });
assert.equal(goodDraft.valid, true);
assert.equal(goodDraft.normalized.first_name, "Clara");
assert.equal(goodDraft.normalized.last_name, "Santos");
assert.equal(goodDraft.normalized.display_name, "Clara Santos");
assert.equal(goodDraft.normalized.username, "clara.santos_01");
assert.equal(goodDraft.normalized.birthday, "2004-06-15");

const badDraft = validateProfileDraft({
    firstName: "A".repeat(45),
    lastName: "B",
    displayName: "X",
    username: "bad handle!",
    birthday: "2099-01-01"
}, { today: "2026-12-10" });
assert.equal(badDraft.valid, false);
assert.ok(badDraft.errors.firstName);
assert.ok(badDraft.errors.displayName);
assert.ok(badDraft.errors.username);
assert.ok(badDraft.errors.birthday);

// 3. Password change validation
assert.equal(validatePasswordChange({ currentPassword: "", newPassword: "password123", confirmPassword: "password123" }).valid, false);
assert.equal(validatePasswordChange({ currentPassword: "oldpassword", newPassword: "short", confirmPassword: "short" }).valid, false);
assert.equal(validatePasswordChange({ currentPassword: "samepassword", newPassword: "samepassword", confirmPassword: "samepassword" }).valid, false);
assert.equal(validatePasswordChange({ currentPassword: "oldpassword", newPassword: "newpassword1", confirmPassword: "newpassword2" }).valid, false);
assert.equal(validatePasswordChange({ currentPassword: "oldpassword", newPassword: "newpassword1", confirmPassword: "newpassword1" }).valid, true);
assert.equal(validatePasswordChange({ newPassword: "newpassword1", confirmPassword: "newpassword1", requireCurrentPassword: false }).valid, true);

// 4. Provider detection
assert.equal(hasPasswordProvider({ app_metadata: { providers: ["google"] } }), false);
assert.equal(hasPasswordProvider({ app_metadata: { providers: ["google", "email"] } }), true);
assert.equal(hasPasswordProvider({ identities: [{ provider: "email" }] }), true);
assert.equal(hasPasswordProvider(null), true);

// 5. Demo mode updateOwnProfile & uniqueness check
const before = await getCurrentUser();
assert.ok(before?.id);

const dupRes = await updateOwnProfile({
    firstName: "Test",
    lastName: "Learner",
    displayName: "Test Learner",
    username: "mreyes_pharmd",
    birthday: "2003-05-12"
});
assert.equal(dupRes.ok, false, "Duplicate demo username must be rejected");
assert.ok(dupRes.errors?.username);

const okRes = await updateOwnProfile({
    firstName: "Kyla",
    lastName: "Sable",
    displayName: "Kyla Sable",
    username: "kyla_sable_rx",
    birthday: "2004-08-21"
});
assert.equal(okRes.ok, true);
assert.equal(okRes.user.first_name, "Kyla");
assert.equal(okRes.user.last_name, "Sable");
assert.equal(okRes.user.display_name, "Kyla Sable");
assert.equal(okRes.user.username, "kyla_sable_rx");
assert.equal(okRes.user.birthday, "2004-08-21");

const pwdRes = await changePassword({
    email: okRes.user.email,
    currentPassword: "oldpassword",
    newPassword: "newpassword123",
    confirmPassword: "newpassword123"
});
assert.equal(pwdRes.ok, true);

const recRes = await completePasswordRecovery({
    newPassword: "recoveredpassword1",
    confirmPassword: "recoveredpassword1"
});
assert.equal(recRes.ok, true);

resetDemoUserProgress();
console.log("PASS: Profile Settings & Password Recovery unit regression tests (all assertions passed!)");
