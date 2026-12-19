import User from "../../models/User.js";
import RefreshToken from "../../models/RefreshToken.js";
import { sendPasswordResetEmail } from "../email/emailService.js";
import {
  generateResetToken,
  hashResetToken,
  RESET_TOKEN_TTL_MS,
} from "./resetTokenService.js";

const GENERIC_RESULT = Object.freeze({ ok: true });

/**
 * Start a password reset. Never reveals whether the email belongs to an
 * account: unknown emails, delivery failures and success all return { ok: true }.
 */
export const requestPasswordReset = async ({ email }, deps = {}) => {
  const {
    userModel = User,
    sendResetEmail = sendPasswordResetEmail,
  } = deps;

  const user = await userModel.findByEmail(email);
  if (!user) return { ...GENERIC_RESULT };

  const token = generateResetToken();
  const tokenHash = hashResetToken(token);
  // The model turns the TTL into a DB-side expiry (NOW() + ttl), avoiding
  // time zone skew on the timezone-less reset_token_expires column.
  await userModel.storeResetToken(email, tokenHash, RESET_TOKEN_TTL_MS);

  try {
    await sendResetEmail(email, token, user.name);
  } catch (error) {
    console.error("Failed to send reset email:", error?.message || error);
    // The user never received this token: invalidate it, but only if it is
    // still the stored one (a newer request may have replaced it meanwhile).
    await userModel.clearResetToken(user.id, tokenHash).catch(() => {});
  }

  return { ...GENERIC_RESULT };
};

/**
 * Complete a password reset with a raw token from the emailed link.
 */
export const confirmPasswordReset = async ({ token, newPassword }, deps = {}) => {
  const { userModel = User, refreshTokenModel = RefreshToken } = deps;

  // Single UPDATE: validates expiry, changes the password and consumes the
  // token atomically, so the same link cannot be used twice in parallel.
  const userId = await userModel.resetPasswordWithToken(
    hashResetToken(token),
    newPassword
  );
  if (!userId) return { ok: false, reason: "invalid_token" };

  // Revoke every existing session: anyone logged in before the reset
  // (including an attacker) must sign in again with the new password.
  // The password is already changed and the token consumed, so a revocation
  // failure is logged but must not turn the reset into an error response.
  try {
    await refreshTokenModel.revokeAllForUser(userId);
  } catch (error) {
    console.error("Failed to revoke sessions after password reset:", error?.message || error);
  }

  return { ok: true };
};
