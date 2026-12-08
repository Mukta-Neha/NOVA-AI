import rateLimit from 'express-rate-limit';

/**
 * Rate limiter for AI chat and AI tools endpoints (/api/chat/*, /api/ai/*).
 */
export const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?._id?.toString() || req.ip,
  message: {
    success: false,
    message: 'Too many AI requests. Please wait a minute before trying again.',
  },
});

/**
 * Rate limiter for authentication endpoints.
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.',
  },
});
