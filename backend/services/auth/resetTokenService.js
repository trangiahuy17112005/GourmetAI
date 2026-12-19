import crypto from "crypto";

export const RESET_TOKEN_TTL_MS = 15 * 60 * 1000; // security requirement: 15 minutes

// Raw token goes into the reset link; only its SHA-256 hash is persisted.
export const generateResetToken = () => crypto.randomBytes(32).toString("hex");

export const hashResetToken = (token) =>
  crypto.createHash("sha256").update(String(token)).digest("hex");
