// utils/generateToken.js
// Utility functions for JWT access and refresh token generation

const jwt = require("jsonwebtoken");
const crypto = require("crypto");

/**
 * Generates a signed JWT access token (short-lived)
 * @param {string} userId - The MongoDB _id of the user
 * @returns {string} Signed JWT token string
 */
const generateAccessToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || "15m" }
  );
};

/**
 * Generates a cryptographically random refresh token (long-lived)
 * The raw token is returned to the client; a hashed version is stored in DB.
 * @returns {{ raw: string, hashed: string }}
 */
const generateRefreshToken = () => {
  const raw = crypto.randomBytes(64).toString("hex");
  const hashed = crypto.createHash("sha256").update(raw).digest("hex");
  return { raw, hashed };
};

/**
 * Hashes a raw refresh token for comparison against stored hashes
 * @param {string} rawToken
 * @returns {string}
 */
const hashToken = (rawToken) => {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
};

// Backward-compatible default export for existing code
const generateToken = generateAccessToken;

module.exports = generateToken;
module.exports.generateAccessToken = generateAccessToken;
module.exports.generateRefreshToken = generateRefreshToken;
module.exports.hashToken = hashToken;
