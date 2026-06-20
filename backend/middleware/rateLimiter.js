// middleware/rateLimiter.js
// Rate limiting middleware to prevent brute-force and abuse
// Uses express-rate-limit with different tiers for different route categories

const rateLimit = require("express-rate-limit");
const { RATE_LIMITS } = require("../config/constants");

/**
 * General rate limiter — applied globally
 * 100 requests per 15 minutes per IP
 */
const generalLimiter = rateLimit({
  windowMs: RATE_LIMITS.GENERAL.windowMs,
  max: RATE_LIMITS.GENERAL.max,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
});

/**
 * Auth rate limiter — applied to login, register, forgot-password
 * 10 attempts per 15 minutes per IP (prevents brute-force)
 */
const authLimiter = rateLimit({
  windowMs: RATE_LIMITS.AUTH.windowMs,
  max: RATE_LIMITS.AUTH.max,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again in 15 minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
  // Skip successful requests from counting toward the limit
  skipSuccessfulRequests: false,
});

/**
 * Strict rate limiter — applied to AI/expensive endpoints
 * 5 requests per minute per IP
 */
const strictLimiter = rateLimit({
  windowMs: RATE_LIMITS.STRICT.windowMs,
  max: RATE_LIMITS.STRICT.max,
  message: {
    success: false,
    message: "Rate limit exceeded for this resource. Please wait a moment.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { generalLimiter, authLimiter, strictLimiter };
