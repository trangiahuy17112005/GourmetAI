import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

// User-scoped write limiter for community mutations (POST/PUT/PATCH/DELETE).
// Keeps spam (likes, comments, connection requests) in check without blocking
// read-only feeds. Skipped during tests.
export const communityWriteLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV === 'test' || req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS',
  keyGenerator: (req) => `community:${req.user?.id || ipKeyGenerator(req.ip)}`,
  message: {
    success: false,
    message: 'Too many community actions, please try again later'
  }
});

export default communityWriteLimiter;
