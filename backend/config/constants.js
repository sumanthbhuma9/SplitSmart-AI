// config/constants.js
// Centralized application constants — single source of truth

module.exports = {
  // Expense categories enum — used by model, validators, and frontend
  CATEGORIES: ["Food", "Travel", "Entertainment", "Shopping", "Bills", "Other"],

  // Notification types
  NOTIFICATION_TYPES: [
    "expense_added",
    "group_invite",
    "settlement_completed",
    "settlement_request",
    "member_added",
  ],

  // Settlement statuses
  SETTLEMENT_STATUS: ["pending", "confirmed"],

  // Recurring intervals
  RECURRING_INTERVALS: ["daily", "weekly", "biweekly", "monthly", "yearly"],

  // Pagination defaults
  PAGINATION: {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 20,
    MAX_LIMIT: 100,
  },

  // Rate limiting
  RATE_LIMITS: {
    GENERAL: {
      windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
      max: parseInt(process.env.RATE_LIMIT_MAX) || 500, // SPAs make many parallel requests
    },
    AUTH: {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 20, // 20 attempts per window
    },
    STRICT: {
      windowMs: 60 * 1000, // 1 minute
      max: 5, // 5 requests per minute (AI endpoints)
    },
  },

  // JWT expiry durations
  JWT: {
    ACCESS_EXPIRE: process.env.JWT_EXPIRE || "15m",
    REFRESH_EXPIRE: process.env.JWT_REFRESH_EXPIRE || "30d",
  },
};
