import crypto from "crypto";

export const OAUTH_STATE_COOKIE = "oauth_state";
export const OAUTH_STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes

const isProduction = () => process.env.NODE_ENV === "production";

const getStateCookieOptions = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: isProduction() ? "none" : "lax",
  path: "/api/auth",
  maxAge: OAUTH_STATE_TTL_MS,
});

const getClearCookieOptions = () => {
  const { httpOnly, secure, sameSite, path } = getStateCookieOptions();
  return { httpOnly, secure, sameSite, path };
};

export const generateState = () => crypto.randomBytes(32).toString("hex");

export const safeEqual = (a, b) => {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  if (bufferA.length !== bufferB.length) return false;
  return crypto.timingSafeEqual(bufferA, bufferB);
};

export const clearStateCookie = (res) => {
  res.clearCookie(OAUTH_STATE_COOKIE, getClearCookieOptions());
};

/**
 * Create a state value bound to the provider, store it in a short-lived
 * httpOnly cookie and return it so the caller can put it in the authorize URL.
 */
export const issueState = (res, providerKey) => {
  const state = generateState();
  res.cookie(OAUTH_STATE_COOKIE, `${providerKey}.${state}`, getStateCookieOptions());
  return state;
};

/**
 * Read and immediately clear the state cookie so it can only be used once.
 */
export const takeStateCookie = (req, res) => {
  const cookieValue = req.cookies?.[OAUTH_STATE_COOKIE];
  clearStateCookie(res);

  if (typeof cookieValue !== "string") return null;

  const separatorIndex = cookieValue.indexOf(".");
  if (separatorIndex <= 0 || separatorIndex === cookieValue.length - 1) {
    return null;
  }

  return {
    provider: cookieValue.slice(0, separatorIndex),
    state: cookieValue.slice(separatorIndex + 1),
  };
};

/**
 * Validate the `state` query parameter against the one-time cookie for the
 * expected provider (protects the callback against CSRF / provider mix-ups).
 */
export const verifyState = (req, res, expectedProvider) => {
  const stored = takeStateCookie(req, res);
  const received = req.query?.state;

  if (!stored || stored.provider !== expectedProvider) return false;
  return safeEqual(stored.state, typeof received === "string" ? received : "");
};
