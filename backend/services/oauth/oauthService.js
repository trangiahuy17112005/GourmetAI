import crypto from "crypto";
import jwt from "jsonwebtoken";
import User from "../../models/User.js";
import UserPreference from "../../models/UserPreference.js";

export const EXCHANGE_CODE_TTL = "60s";
const EXCHANGE_CODE_PURPOSE = "oauth_exchange";

const DEFAULT_PREFERENCES = {
  dietary_restrictions: [],
  allergies: [],
  preferred_cuisines: [],
  default_servings: 4,
  measurement_unit: "metric",
};

export const findOrCreateOAuthUser = async (
  { email, name },
  { userModel = User, preferenceModel = UserPreference } = {}
) => {
  const existing = await userModel.findByEmail(email);
  if (existing) return existing;

  let user;
  try {
    user = await userModel.createOAuth({ email, name });
  } catch (error) {
    // Two concurrent callbacks for the same new email: reuse the created user.
    if (error?.code === "23505") {
      const raced = await userModel.findByEmail(email);
      if (raced) return raced;
    }
    throw error;
  }

  await preferenceModel.upsert(user.id, DEFAULT_PREFERENCES);
  return user;
};

// Single-use exchange codes: jti -> expiry timestamp (ms).
const consumedExchangeCodes = new Map();

const pruneConsumedCodes = (now) => {
  for (const [jti, expiresAt] of consumedExchangeCodes) {
    if (expiresAt <= now) consumedExchangeCodes.delete(jti);
  }
};

export const resetExchangeCodeStore = () => consumedExchangeCodes.clear();

/**
 * Short-lived JWT handed to the frontend in the OAuth redirect URL.
 * It can be exchanged for session tokens exactly once.
 */
export const issueExchangeCode = (user) =>
  jwt.sign(
    {
      sub: user.id,
      email: user.email,
      purpose: EXCHANGE_CODE_PURPOSE,
      jti: crypto.randomUUID(),
    },
    process.env.JWT_SECRET,
    { expiresIn: EXCHANGE_CODE_TTL }
  );

/**
 * Verify an exchange code and consume it. Returns the decoded payload, or
 * null when the code is invalid, expired, already used, or not an exchange code.
 */
export const verifyExchangeCode = (code) => {
  let decoded;
  try {
    decoded = jwt.verify(code, process.env.JWT_SECRET);
  } catch {
    return null;
  }

  if (
    decoded?.purpose !== EXCHANGE_CODE_PURPOSE ||
    !decoded?.sub ||
    !decoded?.jti
  ) {
    return null;
  }

  const now = Date.now();
  pruneConsumedCodes(now);
  if (consumedExchangeCodes.has(decoded.jti)) return null;

  const expiresAt = decoded.exp ? decoded.exp * 1000 : now + 60_000;
  consumedExchangeCodes.set(decoded.jti, expiresAt);
  return decoded;
};
