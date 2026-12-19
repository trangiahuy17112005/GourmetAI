import rateLimit from "express-rate-limit";

// Auth paths that accept credentials / tokens and therefore deserve a stricter
// limit than the global one. Session checks (/me, /refresh, /logout) and the
// OAuth redirects are not listed on purpose.
export const SENSITIVE_AUTH_PATHS = [
  "/login",
  "/signup",
  "/reset-password",
  "/oauth/exchange",
];

export const AUTH_RATE_LIMIT = {
  windowMs: 15 * 60 * 1000,
  maxFailedRequests: 30,
};

// Requesting a reset email costs a real email, so it gets its own small quota
// that counts every request (including the generic 200 responses).
export const RESET_REQUEST_PATH = "/reset-password";
export const RESET_REQUEST_RATE_LIMIT = {
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
};

const normalizePath = (req) => {
  const requestPath = String(req.path || "").toLowerCase().replace(/\/+$/, "");
  return requestPath || "/";
};

export const isResetRequest = (req) =>
  String(req.method || "").toUpperCase() === "POST" &&
  normalizePath(req) === RESET_REQUEST_PATH;

export const isSensitiveAuthRequest = (req) => {
  const requestPath = normalizePath(req);
  return SENSITIVE_AUTH_PATHS.some(
    (prefix) => requestPath === prefix || requestPath.startsWith(`${prefix}/`)
  );
};

export const createAuthLimiter = () =>
  rateLimit({
    windowMs: AUTH_RATE_LIMIT.windowMs,
    max: AUTH_RATE_LIMIT.maxFailedRequests,
    standardHeaders: true,
    legacyHeaders: false,
    // Only failed attempts count: successful logins must not lock users out.
    skipSuccessfulRequests: true,
    message: {
      success: false,
      message: "Too many failed auth attempts, please try again in 15 minutes",
    },
  });

export const createResetRequestLimiter = () =>
  rateLimit({
    windowMs: RESET_REQUEST_RATE_LIMIT.windowMs,
    max: RESET_REQUEST_RATE_LIMIT.maxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    // Every request counts: the generic 200 is returned for both known and
    // unknown emails, and each one can trigger an email to a real inbox.
    skipSuccessfulRequests: false,
    message: {
      success: false,
      message: "Too many password reset requests, please try again in 15 minutes",
    },
  });

/**
 * Mounted at /api/auth: password reset requests use their own all-requests
 * quota, other sensitive auth paths go to the strict failed-attempts limiter,
 * everything else passes through.
 */
export const createAuthRateLimit = ({
  limiter = createAuthLimiter(),
  resetRequestLimiter = createResetRequestLimiter(),
} = {}) => {
  const authRateLimit = (req, res, next) => {
    if (isResetRequest(req)) return resetRequestLimiter(req, res, next);
    if (isSensitiveAuthRequest(req)) return limiter(req, res, next);
    return next();
  };
  authRateLimit.limiter = limiter;
  authRateLimit.resetRequestLimiter = resetRequestLimiter;
  return authRateLimit;
};

export const authLimiter = createAuthLimiter();

export default createAuthRateLimit({ limiter: authLimiter });
