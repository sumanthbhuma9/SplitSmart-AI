// middleware/sanitize.js
// Sanitizes request inputs to prevent NoSQL injection attacks
// Strips MongoDB operators ($gt, $ne, $in, etc.) from request body, query, and params

/**
 * Recursively removes keys that start with '$' from objects.
 * This prevents attackers from injecting MongoDB query operators
 * like { "email": { "$gt": "" } } to bypass authentication.
 *
 * @param {*} obj - The value to sanitize
 * @returns {*} Sanitized value
 */
const sanitizeValue = (obj) => {
  if (obj === null || obj === undefined) return obj;

  // Sanitize arrays
  if (Array.isArray(obj)) {
    return obj.map(sanitizeValue);
  }

  // Sanitize objects
  if (typeof obj === "object") {
    const sanitized = {};
    for (const [key, value] of Object.entries(obj)) {
      // Strip keys that start with '$' (MongoDB operators)
      if (key.startsWith("$")) {
        continue; // Skip this dangerous key
      }
      sanitized[key] = sanitizeValue(value);
    }
    return sanitized;
  }

  return obj;
};

/**
 * Express middleware that sanitizes req.body, req.query, and req.params
 * to prevent NoSQL injection attacks.
 */
const sanitize = (req, res, next) => {
  if (req.body) {
    req.body = sanitizeValue(req.body);
  }
  if (req.query) {
    req.query = sanitizeValue(req.query);
  }
  if (req.params) {
    req.params = sanitizeValue(req.params);
  }
  next();
};

module.exports = sanitize;
